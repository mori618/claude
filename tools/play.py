#!/usr/bin/env python3
"""チャットゲーム用エンジン。

Claude (GM) がチャットの裏で実行し、乱数・隠し情報・盤面判定を公平に処理する。
状態は .game_state/ 以下の JSON に保存される（git 管理外）。

使い方: python3 tools/play.py <game> <command> [args...]
        python3 tools/play.py help
"""
from __future__ import annotations

import hashlib
import itertools
import json
import random
import secrets
import sys
from pathlib import Path

STATE_DIR = Path(__file__).resolve().parent.parent / ".game_state"
rng = random.SystemRandom()


class GameError(Exception):
    """プレイヤーに見せてよい入力エラー。"""


# ---------------------------------------------------------------- 共通

def load(name: str) -> dict:
    path = STATE_DIR / f"{name}.json"
    if not path.exists():
        raise GameError(f"{name} はまだ始まっていません。先に `{name} new` を実行してください。")
    return json.loads(path.read_text(encoding="utf-8"))


def save(name: str, state: dict) -> None:
    STATE_DIR.mkdir(exist_ok=True)
    (STATE_DIR / f"{name}.json").write_text(
        json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8"
    )


def seal(value: str) -> tuple[str, str]:
    """値を封印する。(salt, sha256(salt:value)) を返す。"""
    salt = secrets.token_hex(8)
    return salt, hashlib.sha256(f"{salt}:{value}".encode()).hexdigest()


def d(sides: int) -> int:
    return rng.randint(1, sides)


# ---------------------------------------------------------------- dice

def cmd_dice(args: list[str]) -> None:
    spec = (args[0] if args else "1d6").lower()
    try:
        n, sides = spec.split("d")
        n, sides = int(n or 1), int(sides)
    except ValueError:
        raise GameError("書式: dice 2d6")
    if not (1 <= n <= 100 and 2 <= sides <= 1000):
        raise GameError("個数は1〜100、面数は2〜1000で指定してください。")
    rolls = [d(sides) for _ in range(n)]
    print(f"🎲 {n}d{sides} → {rolls} 合計 {sum(rolls)}")


# ---------------------------------------------------------------- commit

def cmd_commit(args: list[str]) -> None:
    """GM が決めた答えを封印し、後から改ざんしていないことを証明する。"""
    if not args:
        raise GameError("書式: commit new <答え> | commit reveal")
    if args[0] == "new":
        if len(args) < 2:
            raise GameError("書式: commit new <答え>")
        value = " ".join(args[1:])
        salt, digest = seal(value)
        save("commit", {"value": value, "salt": salt, "hash": digest})
        print(f"🔒 答えを封印しました。封印ハッシュ: {digest}")
    elif args[0] == "reveal":
        st = load("commit")
        print(f"🔓 答え: {st['value']}")
        print(f"   salt: {st['salt']}")
        print(f"   検証: sha256(\"{st['salt']}:{st['value']}\") = {st['hash']}")
    else:
        raise GameError("書式: commit new <答え> | commit reveal")


# ---------------------------------------------------------------- hitblow

def hb_judge(secret: str, guess: str) -> tuple[int, int]:
    hit = sum(a == b for a, b in zip(secret, guess))
    blow = len(set(secret) & set(guess)) - hit
    return hit, blow


def hb_validate(guess: str, n: int) -> None:
    if len(guess) != n or not guess.isdigit() or len(set(guess)) != n:
        raise GameError(f"重複のない{n}桁の数字で答えてください（例: {'0123456789'[:n]}）。")


def cmd_hitblow(args: list[str]) -> None:
    if not args:
        raise GameError("書式: hitblow new [桁数] | guess <数字> | giveup | solve [桁数] | feedback <hit> <blow>")
    sub = args[0]
    if sub == "new":
        n = int(args[1]) if len(args) > 1 else 4
        if not 3 <= n <= 6:
            raise GameError("桁数は3〜6です。")
        secret = "".join(rng.sample("0123456789", n))
        salt, digest = seal(secret)
        save("hitblow", {"secret": secret, "salt": salt, "hash": digest, "n": n, "history": []})
        print(f"🔢 {n}桁の数字（各桁は重複なし・0始まりあり）を決めました。")
        print(f"封印ハッシュ: {digest}")
    elif sub == "guess":
        st = load("hitblow")
        if st.get("done"):
            raise GameError("このゲームは終了しています。`hitblow new` で新しく始めてください。")
        guess = args[1] if len(args) > 1 else ""
        hb_validate(guess, st["n"])
        hit, blow = hb_judge(st["secret"], guess)
        st["history"].append([guess, hit, blow])
        for i, (g, h, b) in enumerate(st["history"], 1):
            print(f"{i:>2}手目  {g}  →  {h} Hit / {b} Blow")
        if hit == st["n"]:
            st["done"] = True
            print(f"🎉 正解！ {len(st['history'])}手でクリア。")
            print(f"検証: sha256(\"{st['salt']}:{st['secret']}\") = {st['hash']}")
        save("hitblow", st)
    elif sub == "giveup":
        st = load("hitblow")
        st["done"] = True
        save("hitblow", st)
        print(f"🏳️ 答えは {st['secret']} でした。")
        print(f"検証: sha256(\"{st['salt']}:{st['secret']}\") = {st['hash']}")
    elif sub == "solve":
        # 攻守交代: プレイヤーが数字を決め、エンジンが当てる
        n = int(args[1]) if len(args) > 1 else 4
        if not 3 <= n <= 5:
            raise GameError("当てるモードの桁数は3〜5です。")
        guess = "".join(rng.sample("0123456789", n))
        save("hitblow_solve", {"n": n, "history": [], "guess": guess})
        print(f"🤖 1手目の予想: {guess}")
    elif sub == "feedback":
        st = load("hitblow_solve")
        if st.get("done"):
            raise GameError("このゲームは終了しています。`hitblow solve` で新しく始めてください。")
        try:
            hit, blow = int(args[1]), int(args[2])
        except (IndexError, ValueError):
            raise GameError("書式: hitblow feedback <hit> <blow>")
        n = st["n"]
        if hit < 0 or blow < 0 or hit + blow > n:
            raise GameError(f"Hit と Blow の合計は 0〜{n} です。")
        st["history"].append([st["guess"], hit, blow])
        if hit == n:
            st["done"] = True
            save("hitblow_solve", st)
            print(f"🤖 {len(st['history'])}手で当てました！")
            return
        cands = [
            "".join(p)
            for p in itertools.permutations("0123456789", n)
            if all(hb_judge("".join(p), g) == (h, b) for g, h, b in st["history"])
        ]
        if not cands:
            st["history"].pop()
            save("hitblow_solve", st)
            raise GameError("これまでの判定と矛盾しています。Hit/Blow を数え直してください。")
        st["guess"] = rng.choice(cands)
        save("hitblow_solve", st)
        print(f"🤖 {len(st['history']) + 1}手目の予想: {st['guess']}  （残り候補 {len(cands)}）")
    else:
        raise GameError(f"不明なコマンド: hitblow {sub}")


# ---------------------------------------------------------------- duel（星取りデュエル）

DUEL_N = 7


def duel_ai_pick(hand: list[int], prize: int, carry: int) -> int:
    """AI の手。公開情報（賞品・持ち越し・自分の手札）だけで決める。"""
    worth = prize + carry
    if worth >= 6 and rng.random() < 0.15:
        return min(hand)  # 高額をあえて捨てるブラフ
    target = worth + rng.choice([-1, 0, 0, 1, 1, 2])
    return min(hand, key=lambda c: (abs(c - target), rng.random()))


def duel_seal_next(st: dict) -> None:
    prize = st["deck"][st["round"]]
    card = duel_ai_pick(st["ai_hand"], prize, st["carry"])
    salt, digest = seal(str(card))
    st["sealed"] = {"card": card, "salt": salt, "hash": digest}


def duel_show(st: dict) -> None:
    prize = st["deck"][st["round"]]
    carry = f"（＋持ち越し {st['carry']}）" if st["carry"] else ""
    print(f"\n── 第{st['round'] + 1}ラウンド ──  賞品 ⭐{prize}{carry}")
    print(f"スコア  あなた {st['you']} - {st['ai']} Claude")
    print(f"あなたの手札: {st['you_hand']}")
    print(f"Claudeの手札: {st['ai_hand']}")
    print(f"Claudeは手を封印済み: {st['sealed']['hash'][:16]}…")


def cmd_duel(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        deck = list(range(1, DUEL_N + 1))
        rng.shuffle(deck)
        st = {
            "deck": deck, "round": 0, "carry": 0, "you": 0, "ai": 0,
            "you_hand": list(range(1, DUEL_N + 1)),
            "ai_hand": list(range(1, DUEL_N + 1)),
        }
        duel_seal_next(st)
        save("duel", st)
        print("⭐ 星取りデュエル開始！")
        duel_show(st)
    elif sub == "play":
        st = load("duel")
        if st.get("done"):
            raise GameError("このゲームは終了しています。`duel new` で新しく始めてください。")
        try:
            card = int(args[1])
        except (IndexError, ValueError):
            raise GameError("書式: duel play <カードの数字>")
        if card not in st["you_hand"]:
            raise GameError(f"そのカードは手札にありません。手札: {st['you_hand']}")
        sealed = st["sealed"]
        ai_card = sealed["card"]
        prize = st["deck"][st["round"]] + st["carry"]
        st["you_hand"].remove(card)
        st["ai_hand"].remove(ai_card)
        print(f"あなた [{card}]  vs  [{ai_card}] Claude")
        print(f"  （封印の検証: sha256(\"{sealed['salt']}:{ai_card}\") = {sealed['hash']}）")
        if card > ai_card:
            st["you"] += prize
            st["carry"] = 0
            print(f"→ あなたが ⭐{prize} を獲得！")
        elif card < ai_card:
            st["ai"] += prize
            st["carry"] = 0
            print(f"→ Claude が ⭐{prize} を獲得。")
        else:
            st["carry"] = prize
            print(f"→ 引き分け！ ⭐{prize} は次のラウンドへ持ち越し。")
        st["round"] += 1
        if st["round"] >= DUEL_N:
            st["done"] = True
            if st["carry"]:
                print(f"（持ち越しの ⭐{st['carry']} は誰のものにもなりませんでした）")
            print(f"\n🏁 最終スコア  あなた {st['you']} - {st['ai']} Claude")
            if st["you"] > st["ai"]:
                print("🎉 あなたの勝ち！")
            elif st["you"] < st["ai"]:
                print("🤖 Claude の勝ち。")
            else:
                print("🤝 引き分け。")
        else:
            duel_seal_next(st)
            duel_show(st)
        save("duel", st)
    elif sub == "status":
        st = load("duel")
        if st.get("done"):
            print(f"終了済み。最終スコア  あなた {st['you']} - {st['ai']} Claude")
        else:
            duel_show(st)
    else:
        raise GameError("書式: duel new | play <カード> | status")


# ---------------------------------------------------------------- connect4（四目並べ）

C4_W, C4_H = 7, 6
C4_MARK = {0: "⚪", 1: "🔴", 2: "🟡"}  # 1=あなた 2=Claude
C4_LINES = [
    [(x + i * dx, y + i * dy) for i in range(4)]
    for x in range(C4_W) for y in range(C4_H)
    for dx, dy in ((1, 0), (0, 1), (1, 1), (1, -1))
    if 0 <= x + 3 * dx < C4_W and 0 <= y + 3 * dy < C4_H
]


def c4_render(b: list[list[int]]) -> str:
    rows = ["".join(C4_MARK[b[x][y]] for x in range(C4_W)) for y in range(C4_H - 1, -1, -1)]
    return "\n".join(rows) + "\n" + "".join(f"{i}️⃣" for i in range(1, C4_W + 1))


def c4_drop(b: list[list[int]], col: int, who: int) -> int:
    for y in range(C4_H):
        if b[col][y] == 0:
            b[col][y] = who
            return y
    raise GameError("その列はもう一杯です。")


def c4_winner(b: list[list[int]]) -> int:
    for line in C4_LINES:
        v = b[line[0][0]][line[0][1]]
        if v and all(b[x][y] == v for x, y in line):
            return v
    return 0


def c4_moves(b: list[list[int]]) -> list[int]:
    return [c for c in (3, 2, 4, 1, 5, 0, 6) if b[c][C4_H - 1] == 0]


def c4_eval(b: list[list[int]]) -> int:
    score = 0
    for line in C4_LINES:
        vals = [b[x][y] for x, y in line]
        ai, you = vals.count(2), vals.count(1)
        if ai and not you:
            score += (0, 1, 8, 60)[ai] if ai < 4 else 0
        elif you and not ai:
            score -= (0, 1, 8, 60)[you] if you < 4 else 0
    return score


def c4_search(b, depth: int, alpha: int, beta: int, who: int) -> int:
    w = c4_winner(b)
    if w:
        return (100000 + depth) if w == 2 else -(100000 + depth)
    moves = c4_moves(b)
    if not moves:
        return 0
    if depth == 0:
        return c4_eval(b)
    best = -10**9 if who == 2 else 10**9
    for c in moves:
        y = c4_drop(b, c, who)
        val = c4_search(b, depth - 1, alpha, beta, 3 - who)
        b[c][y] = 0
        if who == 2:
            best = max(best, val)
            alpha = max(alpha, val)
        else:
            best = min(best, val)
            beta = min(beta, val)
        if alpha >= beta:
            break
    return best


def c4_ai_move(b, depth: int) -> int:
    scored = []
    for c in c4_moves(b):
        y = c4_drop(b, c, 2)
        scored.append((c4_search(b, depth - 1, -10**9, 10**9, 1), c))
        b[c][y] = 0
    top = max(s for s, _ in scored)
    return rng.choice([c for s, c in scored if s == top])


C4_LEVELS = {"easy": 2, "normal": 4, "hard": 6}


def c4_finish(st: dict) -> bool:
    w = c4_winner(st["board"])
    if w or not c4_moves(st["board"]):
        st["done"] = True
        print({1: "🎉 あなたの勝ち！", 2: "🤖 Claude の勝ち。", 0: "🤝 引き分け。"}[w])
        return True
    return False


def cmd_connect4(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        level = "normal"
        first = "you"
        for a in args[1:]:
            if a in C4_LEVELS:
                level = a
            elif a in ("you", "ai"):
                first = a
            else:
                raise GameError("書式: connect4 new [easy|normal|hard] [you|ai]")
        st = {"board": [[0] * C4_H for _ in range(C4_W)], "level": level}
        print(f"四目並べ開始（強さ: {level}）。あなた 🔴 / Claude 🟡")
        if first == "ai":
            c = c4_ai_move(st["board"], C4_LEVELS[level])
            c4_drop(st["board"], c, 2)
            print(f"Claude は {c + 1} 列に置きました。")
        print(c4_render(st["board"]))
        save("connect4", st)
    elif sub == "move":
        st = load("connect4")
        if st.get("done"):
            raise GameError("このゲームは終了しています。`connect4 new` で新しく始めてください。")
        try:
            col = int(args[1]) - 1
        except (IndexError, ValueError):
            raise GameError("書式: connect4 move <列 1-7>")
        if not 0 <= col < C4_W:
            raise GameError("列は 1〜7 で指定してください。")
        b = st["board"]
        c4_drop(b, col, 1)
        print(f"あなたは {col + 1} 列に置きました。")
        if not c4_finish(st):
            c = c4_ai_move(b, C4_LEVELS[st["level"]])
            c4_drop(b, c, 2)
            print(f"Claude は {c + 1} 列に置きました。")
            c4_finish(st)
        print(c4_render(b))
        save("connect4", st)
    elif sub == "status":
        print(c4_render(load("connect4")["board"]))
    else:
        raise GameError("書式: connect4 new [easy|normal|hard] [you|ai] | move <列> | status")


# ---------------------------------------------------------------- dungeon（灯火の迷宮）

DG_SIZE = 4
DG_FLOORS = 5
DG_DIRS = {"n": (0, -1), "s": (0, 1), "e": (1, 0), "w": (-1, 0)}
DG_DIR_JP = {"n": "北", "s": "南", "e": "東", "w": "西"}
DG_MONSTERS = [
    # 名前, HP, 攻撃, 防御, 経験値  （階層で補正）
    ("ぬめり苔", 8, 2, 0, 3),
    ("洞窟コウモリ", 7, 3, 0, 3),
    ("骨の番兵", 12, 3, 1, 5),
    ("影オオカミ", 14, 4, 1, 6),
    ("石くれゴーレム", 20, 4, 3, 8),
    ("迷い火の魔術師", 15, 6, 1, 9),
]
DG_BOSS = ("深淵の灯守り", 90, 13, 4, 0)
DG_SHOP = {"potion": ("回復薬", 10), "whet": ("砥石（攻撃+1）", 25), "shield": ("小盾（防御+1）", 25)}


def dg_new_floor(floor: int) -> dict:
    cells = [(x, y) for x in range(DG_SIZE) for y in range(DG_SIZE)]
    rng.shuffle(cells)
    start, stairs, rest = cells[0], cells[1], cells[2:]
    kinds = ["monster"] * 5 + ["treasure"] * 3 + ["trap"] * 2 + ["fountain", "merchant"] + ["empty"] * 2
    rng.shuffle(kinds)
    rooms = {f"{x},{y}": k for (x, y), k in zip(rest, kinds)}
    rooms[f"{start[0]},{start[1]}"] = "empty"
    rooms[f"{stairs[0]},{stairs[1]}"] = "boss" if floor == DG_FLOORS else "stairs"
    return {"rooms": rooms, "seen": [f"{start[0]},{start[1]}"], "pos": list(start), "prev": list(start)}


def dg_spawn(floor: int, boss: bool = False) -> dict:
    if boss:
        name, hp, atk, df, xp = DG_BOSS
    else:
        pool = DG_MONSTERS[: min(len(DG_MONSTERS), floor + 2)]
        name, hp, atk, df, xp = rng.choice(pool)
        hp += (floor - 1) * 5
        atk += (floor - 1) * 2
        xp += (floor - 1) * 2
    return {"name": name, "hp": hp, "atk": atk, "def": df, "xp": xp, "boss": boss}


def dg_map(st: dict) -> str:
    fl = st["map"]
    icon = {"stairs": "階", "boss": "主", "fountain": "泉", "merchant": "商",
            "used": "・", "empty": "・", "monster": "敵", "treasure": "宝", "trap": "罠"}
    lines = []
    for y in range(DG_SIZE):
        row = []
        for x in range(DG_SIZE):
            key = f"{x},{y}"
            if [x, y] == fl["pos"]:
                row.append("＠")
            elif key in fl["seen"]:
                row.append(icon[fl["rooms"][key]])
            else:
                row.append("？")
        lines.append(" ".join(row))
    return "\n".join(lines)


def dg_status(st: dict) -> None:
    p = st["p"]
    print(f"\n【地下{st['floor']}階】 Lv{p['lv']}  HP {p['hp']}/{p['maxhp']}  MP {p['mp']}/{p['maxmp']}  "
          f"攻{p['atk']} 防{p['def']}  回復薬×{p['potion']}  {p['gold']}G  EXP {p['xp']}/{p['lv'] * 10}")
    print(dg_map(st))
    if st.get("mon"):
        m = st["mon"]
        print(f"⚔️ 戦闘中: {m['name']}（HP {m['hp']}）  行動: attack / skill / guard / potion / flee")
    else:
        x, y = st["map"]["pos"]
        exits = [DG_DIR_JP[k] + f"({k})" for k, (dx, dy) in DG_DIRS.items()
                 if 0 <= x + dx < DG_SIZE and 0 <= y + dy < DG_SIZE]
        here = st["map"]["rooms"][f"{x},{y}"]
        extra = {"stairs": " / descend（下り階段）", "merchant": " / buy potion|whet|shield",
                 "fountain": " / drink（泉）"}.get(here, "")
        print(f"進める方向: {' '.join(exits)}{extra}" + (" / potion" if p["potion"] else ""))


def dg_gain_xp(st: dict, xp: int) -> None:
    p = st["p"]
    p["xp"] += xp
    while p["xp"] >= p["lv"] * 10:
        p["xp"] -= p["lv"] * 10
        p["lv"] += 1
        p["maxhp"] += 4
        p["hp"] = min(p["maxhp"], p["hp"] + 4)
        p["maxmp"] += 1
        p["mp"] = p["maxmp"]
        p["atk"] += 1
        if p["lv"] % 2 == 1:
            p["def"] += 1
        print(f"✨ レベルアップ！ Lv{p['lv']} になった。")


def dg_enemy_turn(st: dict, guard: bool = False) -> None:
    p, m = st["p"], st["mon"]
    roll = d(6)
    dmg = max(1, m["atk"] + roll - p["def"] - 1)
    if m["boss"] and roll == 6:
        dmg += 4
        print(f"🔥 {m['name']} の灯火が燃え上がる！")
    if guard:
        dmg = max(0, dmg // 2)
    p["hp"] -= dmg
    print(f"{m['name']} の攻撃（🎲{roll}）→ {dmg} ダメージを受けた。")
    if p["hp"] <= 0:
        p["hp"] = 0
        st["done"] = "dead"
        print(f"💀 あなたは地下{st['floor']}階で力尽きた……  （Lv{p['lv']} / {p['gold']}G）")


def dg_hit(st: dict, mult: int = 1) -> None:
    p, m = st["p"], st["mon"]
    roll = d(6)
    dmg = max(1, (p["atk"] + roll) * mult - m["def"])
    if roll == 6:
        dmg += 3
        print("💥 会心の一撃！")
    m["hp"] -= dmg
    print(f"あなたの攻撃（🎲{roll}）→ {m['name']} に {dmg} ダメージ。")


def dg_check_kill(st: dict) -> bool:
    p, m = st["p"], st["mon"]
    if m["hp"] > 0:
        return False
    x, y = st["map"]["pos"]
    st["mon"] = None
    if m["boss"]:
        st["done"] = "win"
        print(f"🏆 {m['name']} を倒した！ 迷宮の最深部に灯火が戻る。クリアおめでとう！  （Lv{p['lv']} / {p['gold']}G）")
        return True
    gold = d(6) + st["floor"] * 2
    p["gold"] += gold
    st["map"]["rooms"][f"{x},{y}"] = "used"
    print(f"🗡️ {m['name']} を倒した！ {m['xp']} EXP と {gold}G を得た。")
    dg_gain_xp(st, m["xp"])
    return True


def dg_enter(st: dict) -> None:
    """現在地の部屋イベントを処理する。"""
    p, fl = st["p"], st["map"]
    key = f"{fl['pos'][0]},{fl['pos'][1]}"
    first = key not in fl["seen"]
    if first:
        fl["seen"].append(key)
    kind = fl["rooms"][key]
    if kind == "monster":
        st["mon"] = dg_spawn(st["floor"])
        print(f"👹 {st['mon']['name']} が現れた！")
    elif kind == "boss":
        st["mon"] = dg_spawn(st["floor"], boss=True)
        print(f"🕯️ 最深部の主、{st['mon']['name']} が立ちはだかる！")
    elif kind == "treasure":
        roll = d(6)
        if roll <= 3:
            gold = (d(6) + 4) * st["floor"]
            p["gold"] += gold
            print(f"💰 宝箱だ！ {gold}G を手に入れた。")
        elif roll <= 5:
            p["potion"] += 1
            print("🧪 宝箱だ！ 回復薬を手に入れた。")
        else:
            p["atk"] += 1
            print("⚔️ 宝箱だ！ 古い名剣を見つけた。攻撃+1。")
        fl["rooms"][key] = "used"
    elif kind == "trap":
        dmg = d(4) + st["floor"]
        p["hp"] = max(1, p["hp"] - dmg)
        print(f"🪤 罠だ！ {dmg} ダメージ（HPは1未満にならない）。")
        fl["rooms"][key] = "used"
    elif kind == "fountain":
        print("⛲ 澄んだ泉がある。`drink` で一度だけ全回復できる。")
    elif kind == "merchant":
        items = " / ".join(f"{k}: {n} {c}G" for k, (n, c) in DG_SHOP.items())
        print(f"🧙 行商人がいる。 {items}")
    elif kind == "stairs":
        print("🪜 下り階段を見つけた。`descend` で次の階へ。")
    elif first:
        print("……何もない部屋だ。")


def cmd_dungeon(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        st = {
            "floor": 1, "mon": None,
            "p": {"lv": 1, "hp": 30, "maxhp": 30, "mp": 5, "maxmp": 5, "atk": 4, "def": 1,
                  "potion": 2, "gold": 0, "xp": 0},
            "map": dg_new_floor(1),
        }
        print("🕯️ 灯火の迷宮へようこそ。地下5階の主を倒し、失われた灯火を取り戻せ。")
        dg_status(st)
        save("dungeon", st)
        return
    st = load("dungeon")
    if sub == "status":
        if st.get("done"):
            print("この冒険は終了しています。" + ("（クリア）" if st["done"] == "win" else "（全滅）"))
        dg_status(st)
        return
    if st.get("done"):
        raise GameError("この冒険は終了しています。`dungeon new` で新しく始めてください。")
    p, fl, mon = st["p"], st["map"], st.get("mon")
    here = fl["rooms"][f"{fl['pos'][0]},{fl['pos'][1]}"]

    if sub == "go":
        if mon:
            raise GameError("戦闘中は移動できません（attack / skill / guard / potion / flee）。")
        k = (args[1] if len(args) > 1 else "").lower()[:1]
        if k not in DG_DIRS:
            raise GameError("書式: dungeon go n|s|e|w")
        nx, ny = fl["pos"][0] + DG_DIRS[k][0], fl["pos"][1] + DG_DIRS[k][1]
        if not (0 <= nx < DG_SIZE and 0 <= ny < DG_SIZE):
            raise GameError("そちらは壁です。")
        fl["prev"], fl["pos"] = fl["pos"], [nx, ny]
        print(f"{DG_DIR_JP[k]}へ進んだ。")
        dg_enter(st)
    elif sub == "attack":
        if not mon:
            raise GameError("ここに敵はいません。")
        dg_hit(st)
        if not dg_check_kill(st):
            dg_enemy_turn(st)
    elif sub == "skill":
        if not mon:
            raise GameError("ここに敵はいません。")
        if p["mp"] < 3:
            raise GameError(f"MPが足りません（強撃はMP3、現在{p['mp']}）。")
        p["mp"] -= 3
        print("🌟 強撃！")
        dg_hit(st, mult=2)
        if not dg_check_kill(st):
            dg_enemy_turn(st)
    elif sub == "guard":
        if not mon:
            raise GameError("ここに敵はいません。")
        p["mp"] = min(p["maxmp"], p["mp"] + 2)
        print("🛡️ 身を守りつつ息を整えた（MP+2）。")
        dg_enemy_turn(st, guard=True)
    elif sub == "potion":
        if p["potion"] <= 0:
            raise GameError("回復薬を持っていません。")
        p["potion"] -= 1
        heal = min(p["maxhp"] - p["hp"], 15)
        p["hp"] += heal
        print(f"🧪 回復薬を飲んだ。HP+{heal}。")
        if mon:
            dg_enemy_turn(st)
    elif sub == "flee":
        if not mon:
            raise GameError("ここに敵はいません。")
        if mon["boss"]:
            raise GameError("主からは逃げられない！")
        if d(6) >= 3:
            st["mon"] = None
            fl["pos"] = fl["prev"]
            print("💨 うまく逃げ切り、ひとつ前の部屋に戻った。")
        else:
            print("逃げ道をふさがれた！")
            dg_enemy_turn(st)
    elif sub == "drink":
        if mon or here != "fountain":
            raise GameError("ここに使える泉はありません。")
        p["hp"], p["mp"] = p["maxhp"], p["maxmp"]
        fl["rooms"][f"{fl['pos'][0]},{fl['pos'][1]}"] = "used"
        print("⛲ 泉の水を飲んだ。HPとMPが全回復した。泉は枯れてしまった。")
    elif sub == "buy":
        if mon or here != "merchant":
            raise GameError("ここに行商人はいません。")
        item = args[1] if len(args) > 1 else ""
        if item not in DG_SHOP:
            raise GameError("書式: dungeon buy potion|whet|shield")
        name, cost = DG_SHOP[item]
        if p["gold"] < cost:
            raise GameError(f"お金が足りません（{name}は{cost}G、所持{p['gold']}G）。")
        p["gold"] -= cost
        if item == "potion":
            p["potion"] += 1
        elif item == "whet":
            p["atk"] += 1
        else:
            p["def"] += 1
        print(f"🧙 {name} を買った。")
    elif sub == "descend":
        if mon or here != "stairs":
            raise GameError("ここに下り階段はありません。")
        st["floor"] += 1
        st["map"] = dg_new_floor(st["floor"])
        print(f"🪜 地下{st['floor']}階へ降りた。")
    else:
        raise GameError("書式: dungeon new | status | go <n|s|e|w> | attack | skill | guard | potion | flee | drink | buy <品> | descend")
    dg_status(st)
    save("dungeon", st)


# ---------------------------------------------------------------- main

COMMANDS = {
    "dice": cmd_dice,
    "commit": cmd_commit,
    "hitblow": cmd_hitblow,
    "duel": cmd_duel,
    "connect4": cmd_connect4,
    "dungeon": cmd_dungeon,
}


def main(argv: list[str]) -> int:
    if not argv or argv[0] in ("help", "-h", "--help") or argv[0] not in COMMANDS:
        print(__doc__)
        print("ゲーム:", ", ".join(COMMANDS))
        return 0 if argv and argv[0] in ("help", "-h", "--help") else 1
    try:
        COMMANDS[argv[0]](argv[1:])
    except GameError as e:
        print(f"⚠️ {e}")
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
