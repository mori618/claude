"""追加ゲーム: nim / reversi / mines / kotoba / kaisen / casino。"""
from __future__ import annotations

from core import GameError, d, load, rng, save, seal
from words import WORDS

ZEN_DIGIT = "０１２３４５６７８９"
ZEN_ALPHA = "ａｂｃｄｅｆｇｈｉｊ"


def check_live(st: dict, name: str) -> None:
    if st.get("done"):
        raise GameError(f"このゲームは終了しています。`{name} new` で新しく始めてください。")


def parse_cell(text: str, size: int) -> tuple[int, int]:
    """'b3' → (1, 2)。列は英字、行は数字。"""
    t = text.strip().lower()
    if len(t) < 2 or not t[0].isalpha() or not t[1:].isdigit():
        raise GameError("マスは「b3」のように 列の英字＋行の数字 で指定してください。")
    x, y = ord(t[0]) - ord("a"), int(t[1:]) - 1
    if not (0 <= x < size and 0 <= y < size):
        raise GameError(f"盤の外です。列は a〜{'abcdefghij'[size - 1]}、行は 1〜{size} です。")
    return x, y


def cell_name(x: int, y: int) -> str:
    return f"{'abcdefghij'[x]}{y + 1}"


def grid(size: int, cell) -> str:
    lines = ["　" + "".join(ZEN_ALPHA[x] for x in range(size))]
    for y in range(size):
        lines.append(ZEN_DIGIT[y + 1] + "".join(cell(x, y) for x in range(size)))
    return "\n".join(lines)


# ---------------------------------------------------------------- nim（石取り）

def nim_show(st: dict) -> None:
    for i, n in enumerate(st["piles"], 1):
        print(f"山{i}: {'●' * n}{'　' if n else '（空）'}{n if n else ''}")


def nim_ai(piles: list[int], level: str) -> tuple[int, int]:
    x = 0
    for n in piles:
        x ^= n
    if x and (level == "hard" or rng.random() < 0.6):
        for i, n in enumerate(piles):
            if n ^ x < n:
                return i, n - (n ^ x)
    i = rng.choice([i for i, n in enumerate(piles) if n])
    return i, rng.randint(1, piles[i])


def cmd_nim(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        level, first = "normal", "you"
        for a in args[1:]:
            if a in ("normal", "hard"):
                level = a
            elif a in ("you", "ai"):
                first = a
            else:
                raise GameError("書式: nim new [normal|hard] [you|ai]")
        st = {"piles": [rng.randint(3, 7) for _ in range(3)], "level": level}
        print(f"🪨 石取りゲーム開始（強さ: {level}）。最後の石を取った方が勝ち。")
        if first == "ai":
            i, n = nim_ai(st["piles"], level)
            st["piles"][i] -= n
            print(f"Claude は 山{i + 1} から {n} 個取りました。")
        nim_show(st)
        save("nim", st)
    elif sub == "take":
        st = load("nim")
        check_live(st, "nim")
        try:
            i, n = int(args[1]) - 1, int(args[2])
        except (IndexError, ValueError):
            raise GameError("書式: nim take <山の番号> <個数>")
        piles = st["piles"]
        if not 0 <= i < len(piles) or not 1 <= n <= piles[i]:
            raise GameError("その山からその個数は取れません。")
        piles[i] -= n
        print(f"あなたは 山{i + 1} から {n} 個取りました。")
        if not any(piles):
            st["done"] = True
            print("🎉 最後の石を取った！ あなたの勝ち！")
        else:
            j, m = nim_ai(piles, st["level"])
            piles[j] -= m
            print(f"Claude は 山{j + 1} から {m} 個取りました。")
            if not any(piles):
                st["done"] = True
                print("🤖 Claude が最後の石を取りました。Claude の勝ち。")
        nim_show(st)
        save("nim", st)
    elif sub == "status":
        nim_show(load("nim"))
    else:
        raise GameError("書式: nim new [normal|hard] [you|ai] | take <山> <個数> | status")


# ---------------------------------------------------------------- reversi

RV = 8
RV_DIRS = [(dx, dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
RV_W = [
    120, -20, 20, 5, 5, 20, -20, 120,
    -20, -40, -5, -5, -5, -5, -40, -20,
    20, -5, 15, 3, 3, 15, -5, 20,
    5, -5, 3, 3, 3, 3, -5, 5,
    5, -5, 3, 3, 3, 3, -5, 5,
    20, -5, 15, 3, 3, 15, -5, 20,
    -20, -40, -5, -5, -5, -5, -40, -20,
    120, -20, 20, 5, 5, 20, -20, 120,
]
RV_LEVELS = {"easy": 1, "normal": 3, "hard": 4}


def rv_flips(b: list[int], x: int, y: int, who: int) -> list[int]:
    if b[y * RV + x]:
        return []
    out = []
    for dx, dy in RV_DIRS:
        line = []
        cx, cy = x + dx, y + dy
        while 0 <= cx < RV and 0 <= cy < RV and b[cy * RV + cx] == 3 - who:
            line.append(cy * RV + cx)
            cx, cy = cx + dx, cy + dy
        if line and 0 <= cx < RV and 0 <= cy < RV and b[cy * RV + cx] == who:
            out += line
    return out


def rv_moves(b: list[int], who: int) -> dict[int, list[int]]:
    res = {}
    for i in range(RV * RV):
        if not b[i]:
            f = rv_flips(b, i % RV, i // RV, who)
            if f:
                res[i] = f
    return res


def rv_apply(b: list[int], pos: int, flips: list[int], who: int) -> list[int]:
    nb = b[:]
    nb[pos] = who
    for i in flips:
        nb[i] = who
    return nb


def rv_search(b: list[int], who: int, depth: int, alpha: int, beta: int, passed: bool = False) -> int:
    """Claude(2) から見た評価値。"""
    moves = rv_moves(b, who)
    if not moves:
        if passed:
            diff = b.count(2) - b.count(1)
            return diff * 10000
        return rv_search(b, 3 - who, depth, alpha, beta, True)
    if depth == 0:
        score = sum(RV_W[i] * (1 if v == 2 else -1) for i, v in enumerate(b) if v)
        return score + 8 * len(moves) * (1 if who == 2 else -1)
    order = sorted(moves, key=lambda i: -RV_W[i])
    if who == 2:
        best = -10**9
        for i in order:
            best = max(best, rv_search(rv_apply(b, i, moves[i], 2), 1, depth - 1, alpha, beta))
            alpha = max(alpha, best)
            if alpha >= beta:
                break
    else:
        best = 10**9
        for i in order:
            best = min(best, rv_search(rv_apply(b, i, moves[i], 1), 2, depth - 1, alpha, beta))
            beta = min(beta, best)
            if alpha >= beta:
                break
    return best


def rv_ai(b: list[int], level: str) -> int:
    moves = rv_moves(b, 2)
    depth = RV_LEVELS[level]
    if b.count(0) <= 9:
        depth = 9  # 終盤は読み切る
    scored = [(rv_search(rv_apply(b, i, f, 2), 1, depth - 1, -10**9, 10**9), i) for i, f in moves.items()]
    top = max(s for s, _ in scored)
    return rng.choice([i for s, i in scored if s == top])


def rv_show(st: dict) -> None:
    b = st["board"]
    hints = rv_moves(b, 1) if not st.get("done") else {}
    mark = {0: "🟩", 1: "⚫", 2: "⚪"}
    print(grid(RV, lambda x, y: "🔹" if y * RV + x in hints else mark[b[y * RV + x]]))
    print(f"⚫ あなた {b.count(1)} - {b.count(2)} Claude ⚪" + ("　（🔹 = 置けるマス）" if hints else ""))


def rv_ai_turns(st: dict) -> None:
    """Claude の番を進める。あなたが置けない間は続けて打つ。"""
    b = st["board"]
    while True:
        if rv_moves(b, 2):
            pos = rv_ai(b, st["level"])
            st["board"] = b = rv_apply(b, pos, rv_moves(b, 2)[pos], 2)
            print(f"Claude は {cell_name(pos % RV, pos // RV)} に置きました。")
        elif rv_moves(b, 1):
            print("Claude は置けるマスがないのでパス。")
            return
        if rv_moves(b, 1):
            return
        if not rv_moves(b, 2):
            st["done"] = True
            you, ai = b.count(1), b.count(2)
            print("🏁 終局！ " + ("🎉 あなたの勝ち！" if you > ai else "🤖 Claude の勝ち。" if ai > you else "🤝 引き分け。"))
            return
        print("あなたは置けるマスがないのでパス。")


def cmd_reversi(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        level, first = "normal", "you"
        for a in args[1:]:
            if a in RV_LEVELS:
                level = a
            elif a in ("you", "ai"):
                first = a
            else:
                raise GameError("書式: reversi new [easy|normal|hard] [you|ai]")
        b = [0] * (RV * RV)
        b[27], b[36], b[28], b[35] = 2, 2, 1, 1
        st = {"board": b, "level": level}
        print(f"リバーシ開始（強さ: {level}）。あなた ⚫ / Claude ⚪")
        if first == "ai":
            rv_ai_turns(st)
        rv_show(st)
        save("reversi", st)
    elif sub == "move":
        st = load("reversi")
        check_live(st, "reversi")
        x, y = parse_cell(args[1] if len(args) > 1 else "", RV)
        moves = rv_moves(st["board"], 1)
        pos = y * RV + x
        if pos not in moves:
            names = " ".join(cell_name(i % RV, i // RV) for i in sorted(moves))
            raise GameError(f"そこには置けません。置けるマス: {names}")
        st["board"] = rv_apply(st["board"], pos, moves[pos], 1)
        print(f"あなたは {cell_name(x, y)} に置きました（{len(moves[pos])}枚返し）。")
        rv_ai_turns(st)
        rv_show(st)
        save("reversi", st)
    elif sub == "status":
        rv_show(load("reversi"))
    else:
        raise GameError("書式: reversi new [easy|normal|hard] [you|ai] | move <マス> | status")


# ---------------------------------------------------------------- mines（地雷さがし）

def mn_neighbors(x: int, y: int, size: int):
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if (dx or dy) and 0 <= x + dx < size and 0 <= y + dy < size:
                yield x + dx, y + dy


def mn_show(st: dict) -> None:
    size, mines, opened, flags = st["size"], st["mines"], st["open"], st["flags"]

    def cell(x, y):
        k = f"{x},{y}"
        if st.get("done") and k in mines:
            return "爆" if k == st.get("boom") else "雷"
        if k in opened:
            n = sum(f"{a},{b}" in mines for a, b in mn_neighbors(x, y, size))
            return ZEN_DIGIT[n] if n else "・"
        return "旗" if k in flags else "■"

    print(grid(size, cell))
    print(f"地雷 {st['count']} 個 / 旗 {len(flags)} 本 / 開けたマス {len(opened)}")


def cmd_mines(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        try:
            size = int(args[1]) if len(args) > 1 else 6
            count = int(args[2]) if len(args) > 2 else round(size * size / 6)
        except ValueError:
            raise GameError("書式: mines new [盤の大きさ 4-9] [地雷の数]")
        if not 4 <= size <= 9 or not 1 <= count <= size * size - 9:
            raise GameError("盤は4〜9、地雷は 1〜(マス数−9) 個で指定してください。")
        st = {"size": size, "count": count, "mines": [], "open": [], "flags": []}
        print("💣 地雷さがし開始。地雷以外のマスをすべて開ければ勝ち。")
        mn_show(st)
        save("mines", st)
        return
    st = load("mines")
    if sub == "status":
        mn_show(st)
        return
    check_live(st, "mines")
    size = st["size"]
    if sub == "flag":
        x, y = parse_cell(args[1] if len(args) > 1 else "", size)
        k = f"{x},{y}"
        if k in st["open"]:
            raise GameError("そのマスはもう開いています。")
        if k in st["flags"]:
            st["flags"].remove(k)
            print(f"{cell_name(x, y)} の旗を外しました。")
        else:
            st["flags"].append(k)
            print(f"{cell_name(x, y)} に旗を立てました。")
    elif sub == "open":
        if len(args) < 2:
            raise GameError("書式: mines open <マス> [マス ...]")
        for a in args[1:]:
            x, y = parse_cell(a, size)
            k = f"{x},{y}"
            if k in st["open"]:
                continue
            if k in st["flags"]:
                raise GameError(f"{cell_name(x, y)} には旗があります。開けるなら先に `flag` で外してください。")
            if not st["mines"]:  # 最初の1手とその周囲には地雷を置かない
                safe = {k} | {f"{a_},{b_}" for a_, b_ in mn_neighbors(x, y, size)}
                cells = [f"{i},{j}" for i in range(size) for j in range(size) if f"{i},{j}" not in safe]
                st["mines"] = rng.sample(cells, st["count"])
                salt, digest = seal(" ".join(sorted(st["mines"])))
                st["salt"], st["hash"] = salt, digest
                print(f"地雷を配置して封印しました: {digest[:16]}…")
            if k in st["mines"]:
                st["done"], st["boom"] = "lose", k
                print(f"💥 {cell_name(x, y)} は地雷だった……")
                break
            stack = [(x, y)]
            while stack:
                cx, cy = stack.pop()
                ck = f"{cx},{cy}"
                if ck in st["open"]:
                    continue
                st["open"].append(ck)
                if ck in st["flags"]:
                    st["flags"].remove(ck)
                if not any(f"{a_},{b_}" in st["mines"] for a_, b_ in mn_neighbors(cx, cy, size)):
                    stack += list(mn_neighbors(cx, cy, size))
        if not st.get("done") and len(st["open"]) == size * size - st["count"]:
            st["done"] = "win"
            print("🎉 すべての安全なマスを開けた！ クリア！")
    else:
        raise GameError("書式: mines new [大きさ] [地雷数] | open <マス...> | flag <マス> | status")
    mn_show(st)
    save("mines", st)


# ---------------------------------------------------------------- kotoba（ことば当て）

KT_TRIES = 6
HIRAGANA = set(chr(c) for c in range(0x3041, 0x3097)) | {"ー"}


def kt_judge(secret: str, guess: str) -> str:
    """◎=位置も文字も一致 ○=文字はあるが位置が違う ・=含まれない。"""
    res = ["・"] * len(secret)
    rest = []
    for i, (s, g) in enumerate(zip(secret, guess)):
        if s == g:
            res[i] = "◎"
        else:
            rest.append(s)
    for i, g in enumerate(guess):
        if res[i] != "◎" and g in rest:
            res[i] = "○"
            rest.remove(g)
    return "".join(res)


def cmd_kotoba(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        secret = rng.choice(WORDS)
        salt, digest = seal(secret)
        save("kotoba", {"secret": secret, "salt": salt, "hash": digest, "history": []})
        print(f"🔤 ひらがな5文字の言葉を決めました。{KT_TRIES}回以内に当ててください。")
        print("◎ 位置も文字も合っている　○ 文字はあるが位置が違う　・ 含まれない")
        print(f"封印ハッシュ: {digest}")
    elif sub == "guess":
        st = load("kotoba")
        check_live(st, "kotoba")
        guess = args[1] if len(args) > 1 else ""
        if len(guess) != 5 or not set(guess) <= HIRAGANA:
            raise GameError("ひらがな5文字で答えてください（例: さくらもち）。")
        st["history"].append([guess, kt_judge(st["secret"], guess)])
        for g, r in st["history"]:
            print(f"{'　'.join(g)}\n{'　'.join(r)}")
        used = sorted({c for g, r in st["history"] for c, m in zip(g, r) if m == "・"}
                      - {c for g, r in st["history"] for c, m in zip(g, r) if m != "・"})
        if used:
            print(f"答えに含まれない文字: {''.join(used)}")
        if guess == st["secret"]:
            st["done"] = True
            print(f"🎉 正解！ {len(st['history'])}回目で当てました。")
        elif len(st["history"]) >= KT_TRIES:
            st["done"] = True
            print(f"😢 残念。答えは「{st['secret']}」でした。")
        else:
            print(f"残り {KT_TRIES - len(st['history'])} 回")
        if st.get("done"):
            print(f"検証: sha256(\"{st['salt']}:{st['secret']}\") = {st['hash']}")
        save("kotoba", st)
    else:
        raise GameError("書式: kotoba new | guess <ひらがな5文字>")


# ---------------------------------------------------------------- kaisen（海戦）

KS = 6
KS_SHIPS = [3, 2, 2]


def ks_random_fleet() -> list[list[str]]:
    while True:
        fleet, used = [], set()
        for n in KS_SHIPS:
            horiz = rng.random() < 0.5
            x = rng.randrange(KS - (n - 1 if horiz else 0))
            y = rng.randrange(KS - (0 if horiz else n - 1))
            ship = [f"{x + (i if horiz else 0)},{y + (0 if horiz else i)}" for i in range(n)]
            if used & set(ship):
                break
            used |= set(ship)
            fleet.append(ship)
        else:
            return fleet


def ks_parse_fleet(specs: list[str]) -> list[list[str]]:
    fleet, used = [], set()
    for spec in specs:
        try:
            a, b = spec.split("-")
        except ValueError:
            raise GameError("艦は「a1-a3」のように両端のマスで指定してください。")
        (x1, y1), (x2, y2) = parse_cell(a, KS), parse_cell(b, KS)
        if x1 != x2 and y1 != y2:
            raise GameError(f"{spec}: 艦は縦か横にまっすぐ置いてください。")
        ship = [f"{x},{y}" for x in range(min(x1, x2), max(x1, x2) + 1)
                for y in range(min(y1, y2), max(y1, y2) + 1)]
        if used & set(ship):
            raise GameError(f"{spec}: ほかの艦と重なっています。")
        used |= set(ship)
        fleet.append(ship)
    if sorted(len(s) for s in fleet) != sorted(KS_SHIPS):
        raise GameError("艦は 3マス×1隻、2マス×2隻 の計3隻です（例: a1-a3 c2-c3 e5-f5）。")
    return fleet


def ks_show(st: dict) -> None:
    def enemy(x, y):
        k = f"{x},{y}"
        if k in st["you_shots"]:
            return "火" if any(k in s for s in st["ai_fleet"]) else "・"
        if st.get("done") and any(k in s for s in st["ai_fleet"]):
            return "艦"
        return "〜"

    def mine(x, y):
        k = f"{x},{y}"
        ship = any(k in s for s in st["you_fleet"])
        if k in st["ai_shots"]:
            return "火" if ship else "・"
        return "艦" if ship else "〜"

    print("【敵の海】")
    print(grid(KS, enemy))
    print("【あなたの海】")
    print(grid(KS, mine))
    print("〜 未知／海　・ ハズレ　火 命中　艦 無傷の艦")


def ks_sunk(fleet: list[list[str]], shots: list[str]) -> int:
    return sum(all(c in shots for c in ship) for ship in fleet)


def ks_ai_fire(st: dict) -> str:
    """Claude の砲撃。命中・ハズレの結果だけを手がかりにする。"""
    shots = st["ai_shots"]
    st["targets"] = [t for t in st["targets"] if t not in shots]
    if st["targets"]:
        k = st["targets"].pop(rng.randrange(len(st["targets"])))
    else:
        free = [f"{x},{y}" for x in range(KS) for y in range(KS) if f"{x},{y}" not in shots]
        parity = [c for c in free if sum(map(int, c.split(","))) % 2 == 0]
        k = rng.choice(parity or free)
    shots.append(k)
    x, y = map(int, k.split(","))
    ship = next((s for s in st["you_fleet"] if k in s), None)
    if not ship:
        return f"Claude の砲撃 {cell_name(x, y)} → ハズレ"
    if all(c in shots for c in ship):
        st["targets"] = [t for t in st["targets"] if ks_worth(st, t)]
        return f"Claude の砲撃 {cell_name(x, y)} → 命中！ あなたの{len(ship)}マス艦が沈んだ……"
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < KS and 0 <= ny < KS and f"{nx},{ny}" not in shots:
            st["targets"].append(f"{nx},{ny}")
    return f"Claude の砲撃 {cell_name(x, y)} → 命中！"


def ks_worth(st: dict, target: str) -> bool:
    """target が、まだ沈んでいない被弾マスの隣なら True（狙う価値が残っている）。"""
    tx, ty = map(int, target.split(","))
    for ship in st["you_fleet"]:
        if all(c in st["ai_shots"] for c in ship):
            continue
        for c in ship:
            if c in st["ai_shots"]:
                cx, cy = map(int, c.split(","))
                if abs(cx - tx) + abs(cy - ty) == 1:
                    return True
    return False


def cmd_kaisen(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        if len(args) < 2:
            raise GameError("書式: kaisen new random | kaisen new a1-a3 c2-c3 e5-f5")
        you = ks_random_fleet() if args[1] == "random" else ks_parse_fleet(args[1:])
        ai = ks_random_fleet()
        layout = " ".join(sorted(",".join(s) for s in ai))
        salt, digest = seal(layout)
        st = {"you_fleet": you, "ai_fleet": ai, "you_shots": [], "ai_shots": [], "targets": [],
              "salt": salt, "hash": digest}
        print("⚓ 海戦開始！ 敵艦は 3マス×1隻、2マス×2隻。先に全艦を沈めた方が勝ち。")
        print(f"敵艦の配置を封印しました: {digest[:16]}…")
        ks_show(st)
        save("kaisen", st)
    elif sub == "fire":
        st = load("kaisen")
        check_live(st, "kaisen")
        x, y = parse_cell(args[1] if len(args) > 1 else "", KS)
        k = f"{x},{y}"
        if k in st["you_shots"]:
            raise GameError("そこはもう撃っています。")
        st["you_shots"].append(k)
        ship = next((s for s in st["ai_fleet"] if k in s), None)
        if not ship:
            print(f"あなたの砲撃 {cell_name(x, y)} → ハズレ")
        elif all(c in st["you_shots"] for c in ship):
            print(f"あなたの砲撃 {cell_name(x, y)} → 命中！ 敵の{len(ship)}マス艦を撃沈！")
        else:
            print(f"あなたの砲撃 {cell_name(x, y)} → 命中！")
        if ks_sunk(st["ai_fleet"], st["you_shots"]) == len(KS_SHIPS):
            st["done"] = True
            print("🎉 敵艦隊を全滅させた！ あなたの勝ち！")
        else:
            print(ks_ai_fire(st))
            if ks_sunk(st["you_fleet"], st["ai_shots"]) == len(KS_SHIPS):
                st["done"] = True
                print("🤖 あなたの艦隊は全滅……Claude の勝ち。")
        ks_show(st)
        print(f"撃沈数  あなた {ks_sunk(st['ai_fleet'], st['you_shots'])} - "
              f"{ks_sunk(st['you_fleet'], st['ai_shots'])} Claude")
        if st.get("done"):
            layout = " ".join(sorted(",".join(s) for s in st["ai_fleet"]))
            print(f"検証: sha256(\"{st['salt']}:{layout}\") = {st['hash']}")
        save("kaisen", st)
    elif sub == "status":
        ks_show(load("kaisen"))
    else:
        raise GameError("書式: kaisen new random|<艦3隻> | fire <マス> | status")


# ---------------------------------------------------------------- casino

CS_START = 100
SUITS = "♠♥♦♣"
RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]


def cs_load() -> dict:
    try:
        return load("casino")
    except GameError:
        return {"chips": CS_START, "best": CS_START}


def cs_save(st: dict) -> None:
    st["best"] = max(st.get("best", 0), st["chips"])
    save("casino", st)


def cs_bet(st: dict, args: list[str], usage: str) -> int:
    if st.get("bj") or st.get("hl"):
        raise GameError("進行中の勝負があります。先にそちらを終わらせてください（casino status）。")
    try:
        bet = int(args[1])
    except (IndexError, ValueError):
        raise GameError(f"書式: {usage}")
    if st["chips"] <= 0:
        raise GameError("チップがありません。`casino new` で出直しましょう。")
    if not 1 <= bet <= st["chips"]:
        raise GameError(f"賭け金は 1〜{st['chips']} 枚で指定してください。")
    return bet


def card_str(c: list) -> str:
    return f"{SUITS[c[1]]}{RANKS[c[0] - 1]}"


def bj_total(cards: list) -> int:
    total = sum(min(c[0], 10) for c in cards)
    if any(c[0] == 1 for c in cards) and total + 10 <= 21:
        total += 10
    return total


def bj_show(bj: dict, reveal: bool) -> None:
    dealer = bj["dealer"] if reveal else bj["dealer"][:1]
    hidden = "" if reveal else " 🂠"
    print(f"ディーラー: {' '.join(map(card_str, dealer))}{hidden}" + (f"  （{bj_total(bj['dealer'])}）" if reveal else ""))
    print(f"あなた　　: {' '.join(map(card_str, bj['player']))}  （{bj_total(bj['player'])}）")


def bj_settle(st: dict) -> None:
    bj = st.pop("bj")
    p = bj_total(bj["player"])
    if p <= 21:
        while bj_total(bj["dealer"]) < 17:
            bj["dealer"].append(bj["deck"].pop())
    bj_show(bj, True)
    dl, bet = bj_total(bj["dealer"]), bj["bet"]
    natural = p == 21 and len(bj["player"]) == 2
    d_natural = dl == 21 and len(bj["dealer"]) == 2
    if p > 21:
        print(f"💥 バースト。{bet} 枚を失った。")
    elif natural and not d_natural:
        win = bet + bet * 3 // 2
        st["chips"] += win
        print(f"🃏 ブラックジャック！ +{win - bet} 枚。")
    elif dl > 21 or p > dl:
        st["chips"] += bet * 2
        print(f"🎉 勝ち！ +{bet} 枚。")
    elif p == dl and natural == d_natural:
        st["chips"] += bet
        print("🤝 引き分け。賭け金は戻った。")
    else:
        print(f"😢 負け。{bet} 枚を失った。")


def cc_hand(dice: list[int]) -> tuple[int, int, str]:
    """チンチロの役。(強さ, 倍率, 名前)"""
    s = sorted(dice)
    if s == [1, 1, 1]:
        return 100, 5, "ピンゾロ"
    if s[0] == s[2]:
        return 90 + s[0], 3, f"{s[0]}のゾロ目"
    if s == [4, 5, 6]:
        return 80, 2, "シゴロ"
    if s == [1, 2, 3]:
        return 0, 1, "ヒフミ"
    if s[0] == s[1]:
        return 10 + s[2], 1, f"{s[2]}の目"
    if s[1] == s[2]:
        return 10 + s[0], 1, f"{s[0]}の目"
    return 5, 1, "目なし"


def cc_roll(who: str) -> tuple[int, int, str]:
    for i in range(3):
        dice = [d(6) for _ in range(3)]
        hand = cc_hand(dice)
        print(f"{who} {i + 1}投目 🎲{dice} → {hand[2]}")
        if hand[2] != "目なし":
            break
    return hand


def cs_status(st: dict, detail: bool = True) -> None:
    print(f"💰 所持チップ: {st['chips']} 枚（最高記録 {max(st.get('best', 0), st['chips'])} 枚）")
    if st.get("bj") and detail:
        print("進行中: ブラックジャック → hit / stand / double")
        bj_show(st["bj"], False)
    if st.get("hl") and detail:
        hl = st["hl"]
        print(f"進行中: ハイ＆ロー（ポット {hl['pot']} 枚、今のカード {RANKS[hl['card'] - 1]}）→ high / low / take")
    if st["chips"] <= 0 and not st.get("bj") and not st.get("hl"):
        print("破産しました……`casino new` で 100 枚から出直せます。")


def cmd_casino(args: list[str]) -> None:
    sub = args[0] if args else ""
    if sub == "new":
        st = {"chips": CS_START, "best": CS_START}
        print(f"🎰 カジノへようこそ。チップ {CS_START} 枚からスタート。")
        print("遊べる種目: bj（ブラックジャック） / hl（ハイ＆ロー） / chinchiro（チンチロ）")
        cs_save(st)
        return
    st = cs_load()
    if sub == "status":
        pass
    elif sub == "bj":
        bet = cs_bet(st, args, "casino bj <賭け金>")
        deck = [[r, s] for r in range(1, 14) for s in range(4)]
        rng.shuffle(deck)
        st["chips"] -= bet
        st["bj"] = {"bet": bet, "deck": deck, "player": [deck.pop(), deck.pop()], "dealer": [deck.pop(), deck.pop()]}
        print(f"🃏 ブラックジャック（賭け金 {bet} 枚）")
        if bj_total(st["bj"]["player"]) == 21:
            bj_settle(st)
        else:
            bj_show(st["bj"], False)
            print("どうする？ hit（もう1枚） / stand（勝負） / double（賭け金2倍で1枚だけ引く）")
    elif sub in ("hit", "stand", "double"):
        bj = st.get("bj")
        if not bj:
            raise GameError("ブラックジャックは始まっていません（casino bj <賭け金>）。")
        if sub == "double":
            if len(bj["player"]) != 2:
                raise GameError("ダブルは最初の2枚のときだけです。")
            if st["chips"] < bj["bet"]:
                raise GameError("ダブルに必要なチップが足りません。")
            st["chips"] -= bj["bet"]
            bj["bet"] *= 2
        if sub in ("hit", "double"):
            bj["player"].append(bj["deck"].pop())
            print(f"引いたカード: {card_str(bj['player'][-1])}")
        if sub == "hit" and bj_total(bj["player"]) < 21:
            bj_show(bj, False)
        else:
            bj_settle(st)
    elif sub == "hl":
        bet = cs_bet(st, args, "casino hl <賭け金>")
        st["chips"] -= bet
        st["hl"] = {"pot": bet, "card": rng.randint(1, 13)}
        print(f"🔼🔽 ハイ＆ロー（賭け金 {bet} 枚）。最初のカードは {RANKS[st['hl']['card'] - 1]}（A=1 … K=13）")
        print("次のカードは high（大きい）？ low（小さい）？ 同じ数字なら負け。")
    elif sub in ("high", "low", "take"):
        hl = st.get("hl")
        if not hl:
            raise GameError("ハイ＆ローは始まっていません（casino hl <賭け金>）。")
        if sub == "take":
            st["chips"] += hl["pot"]
            print(f"💰 {hl['pot']} 枚を受け取った。")
            del st["hl"]
        else:
            cur = hl["card"]
            ways = 13 - cur if sub == "high" else cur - 1
            if ways == 0:
                raise GameError(f"{RANKS[cur - 1]} より{'大きい' if sub == 'high' else '小さい'}カードはありません。")
            nxt = rng.randint(1, 13)
            print(f"{RANKS[cur - 1]} → {RANKS[nxt - 1]}")
            if (nxt > cur) if sub == "high" else (nxt < cur):
                hl["pot"] = max(hl["pot"], int(hl["pot"] * 0.95 * 13 / ways))
                hl["card"] = nxt
                print(f"🎉 当たり！ ポットは {hl['pot']} 枚。続ける（high / low）か、受け取る（take）か。")
            else:
                print(f"😢 ハズレ。ポット {hl['pot']} 枚は没収。")
                del st["hl"]
    elif sub == "chinchiro":
        bet = cs_bet(st, args, "casino chinchiro <賭け金>")
        print(f"🎲 チンチロ（賭け金 {bet} 枚）")
        you, ai = cc_roll("あなた"), cc_roll("Claude")
        if you[0] == ai[0]:
            print("🤝 引き分け。")
        else:
            win = you[0] > ai[0]
            winner, loser = (you, ai) if win else (ai, you)
            mult = max(winner[1], 2 if loser[2] == "ヒフミ" else 1)
            delta = bet * mult if win else -min(st["chips"], bet * mult)
            st["chips"] += delta
            print(f"{'🎉 勝ち' if win else '😢 負け'}！ {winner[2]}（{mult}倍）→ {delta:+d} 枚")
    else:
        raise GameError("書式: casino new | status | bj <賭け金> | hit | stand | double | "
                        "hl <賭け金> | high | low | take | chinchiro <賭け金>")
    cs_status(st, detail=sub == "status")
    cs_save(st)


COMMANDS = {
    "nim": cmd_nim,
    "reversi": cmd_reversi,
    "mines": cmd_mines,
    "kotoba": cmd_kotoba,
    "kaisen": cmd_kaisen,
    "casino": cmd_casino,
}
