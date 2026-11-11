"""カジノ: 共通チップで遊ぶギャンブル種目と、ほかのゲームへの賭け。"""
from __future__ import annotations

import base64
import hashlib
import json
from collections import Counter

import core
from core import GameError, d, rng, save

START = 100
LOAN_UNIT, LOAN_COST, LOAN_LIMIT = 50, 60, 600
SUITS = "♠♥♦♣"
RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
MULTI_STEP = {"bj": "ブラックジャック", "hl": "ハイ＆ロー", "poker": "ポーカー"}
TITLES = [(0, "借金生活"), (50, "すってんてん"), (150, "見習いギャンブラー"), (300, "常連客"),
          (600, "勝負師"), (1500, "ハイローラー"), (10**12, "カジノの伝説")]
# ほかのゲームに賭けたときの配当率（勝つと 賭け金×率 の儲け）
WAGER_RATES = {
    "duel": 1, "kaisen": 1, "dungeon": 1, "kotoba": 0.5,
    "connect4": {"easy": 0.5, "normal": 1, "hard": 2},
    "reversi": {"easy": 0.5, "normal": 1, "hard": 2},
    "nim": {"normal": 1, "hard": 3},
}
WAGER_NAMES = {"duel": "星取りデュエル", "kaisen": "海戦ゲーム", "dungeon": "灯火の迷宮", "kotoba": "ことば当て",
               "connect4": "四目並べ", "reversi": "リバーシ", "nim": "石取りゲーム"}


# ---------------------------------------------------------------- 財布

def new_wallet() -> dict:
    return {"chips": START, "debt": 0, "best": START, "last_win": 0,
            "stats": {"plays": 0, "wins": 0, "losses": 0, "biggest": 0, "by": {}}}


def wallet() -> dict:
    try:
        return core.load("casino")
    except GameError:
        return new_wallet()


def keep(st: dict) -> None:
    st["best"] = max(st["best"], st["chips"] - st["debt"])
    save("casino", st)


def busy(st: dict) -> str | None:
    return next((name for key, name in MULTI_STEP.items() if st.get(key)), None)


def take_bet(st: dict, text: str | None, usage: str) -> int:
    """賭け金を検証してチップから引く。"""
    if busy(st):
        raise GameError(f"{busy(st)}の勝負が途中です。先にそちらを終わらせてください（casino status）。")
    if st["chips"] <= 0:
        raise GameError("チップがありません。`casino loan` で借りられます。")
    bet = parse_bet(st, text, usage)
    st["chips"] -= bet
    return bet


def parse_bet(st: dict, text: str | None, usage: str) -> int:
    if text in ("all", "allin", "全部"):
        return st["chips"]
    if text in ("half", "半分"):
        return max(1, st["chips"] // 2)
    try:
        bet = int(text)
    except (TypeError, ValueError):
        raise GameError(f"書式: {usage}")
    if not 1 <= bet <= st["chips"]:
        raise GameError(f"賭け金は 1〜{st['chips']} 枚で指定してください（all / half も可）。")
    return bet


def finish(st: dict, game: str, stake: int, payout: int) -> None:
    """1勝負の結果を財布と戦績に反映する。stake は既にチップから引いてある。"""
    st["chips"] += payout
    net = payout - stake
    s = st["stats"]
    s["plays"] += 1
    s["by"][game] = s["by"].get(game, 0) + net
    st["last_win"] = max(net, 0)
    st["streak"] = 0
    if net > 0:
        s["wins"] += 1
        s["biggest"] = max(s["biggest"], net)
        print(f"💰 {net:+d} 枚　（`casino doubleup red|black` で儲けを倍に挑戦できます）")
    elif net < 0:
        s["losses"] += 1
        print(f"💸 {net:+d} 枚")
    else:
        print("↔️ ±0 枚")


def title(net: int) -> str:
    return next(name for limit, name in TITLES if net < limit)


def show_status(st: dict, detail: bool = False) -> None:
    net = st["chips"] - st["debt"]
    debt = f" / 借金 {st['debt']} 枚" if st["debt"] else ""
    print(f"🪙 チップ {st['chips']} 枚{debt}　［{title(net)}］")
    if st.get("wager"):
        w = st["wager"]
        print(f"🎯 {WAGER_NAMES[w['game']]}に {w['bet']} 枚を賭け中")
    if not detail:
        if st["chips"] <= 0 and not busy(st) and not st.get("wager"):
            print("チップが尽きました。`casino loan` で 50 枚借りられます（返済は 60 枚）。")
        return
    s = st["stats"]
    print(f"純資産 {net} 枚（最高 {st['best']} 枚） / {s['plays']} 勝負 {s['wins']} 勝 {s['losses']} 敗 / 最大の儲け {s['biggest']} 枚")
    if s["by"]:
        print("種目別の収支: " + "　".join(f"{k} {v:+d}" for k, v in sorted(s["by"].items(), key=lambda kv: -kv[1])))
    if st.get("bj"):
        print("進行中: ブラックジャック → hit / stand / double")
        bj_show(st["bj"], False)
    if st.get("hl"):
        print(f"進行中: ハイ＆ロー（ポット {st['hl']['pot']} 枚、今のカード {RANKS[st['hl']['card'] - 1]}）→ high / low / take")
    if st.get("poker"):
        print("進行中: ポーカー → hold <残す札の番号...> / hold none / hold all")
        pk_show(st["poker"]["hand"])


def card_str(c: list) -> str:
    return f"{SUITS[c[1]]}{RANKS[c[0] - 1]}"


def new_deck() -> list:
    deck = [[r, s] for r in range(1, 14) for s in range(4)]
    rng.shuffle(deck)
    return deck


# ---------------------------------------------------------------- ブラックジャック

def bj_total(cards: list) -> int:
    total = sum(min(c[0], 10) for c in cards)
    if any(c[0] == 1 for c in cards) and total + 10 <= 21:
        total += 10
    return total


def bj_show(bj: dict, reveal: bool) -> None:
    dealer = bj["dealer"] if reveal else bj["dealer"][:1]
    tail = f"  （{bj_total(bj['dealer'])}）" if reveal else " 🂠"
    print(f"ディーラー: {' '.join(map(card_str, dealer))}{tail}")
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
        print("💥 バースト。")
        payout = 0
    elif natural and not d_natural:
        print("🃏 ブラックジャック！（配当1.5倍）")
        payout = bet + bet * 3 // 2
    elif dl > 21 or p > dl:
        print("🎉 勝ち！")
        payout = bet * 2
    elif p == dl and natural == d_natural:
        print("🤝 引き分け。")
        payout = bet
    else:
        print("😢 負け。")
        payout = 0
    finish(st, "bj", bet, payout)


def play_bj(st: dict, sub: str, args: list[str]) -> None:
    if sub == "bj":
        bet = take_bet(st, args[0] if args else None, "casino bj <賭け金>")
        deck = new_deck()
        st["bj"] = {"bet": bet, "deck": deck, "player": [deck.pop(), deck.pop()], "dealer": [deck.pop(), deck.pop()]}
        print(f"🃏 ブラックジャック（賭け金 {bet} 枚）")
        if bj_total(st["bj"]["player"]) == 21:
            bj_settle(st)
        else:
            bj_show(st["bj"], False)
            print("どうする？ hit（もう1枚） / stand（勝負） / double（賭け金2倍で1枚だけ引く）")
        return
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


# ---------------------------------------------------------------- ハイ＆ロー

def play_hl(st: dict, sub: str, args: list[str]) -> None:
    if sub == "hl":
        bet = take_bet(st, args[0] if args else None, "casino hl <賭け金>")
        st["hl"] = {"bet": bet, "pot": bet, "card": rng.randint(1, 13)}
        print(f"🔼🔽 ハイ＆ロー（賭け金 {bet} 枚）。最初のカードは {RANKS[st['hl']['card'] - 1]}（A=1 … K=13）")
        print("次のカードは high（大きい）？ low（小さい）？ 同じ数字なら負け。")
        return
    hl = st.get("hl")
    if not hl:
        raise GameError("ハイ＆ローは始まっていません（casino hl <賭け金>）。")
    if sub == "take":
        del st["hl"]
        print(f"ポット {hl['pot']} 枚を受け取った。")
        finish(st, "hl", hl["bet"], hl["pot"])
        return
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
        del st["hl"]
        print(f"😢 ハズレ。ポット {hl['pot']} 枚は没収。")
        finish(st, "hl", hl["bet"], 0)


# ---------------------------------------------------------------- チンチロ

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


def play_chinchiro(st: dict, args: list[str]) -> None:
    bet = take_bet(st, args[0] if args else None, "casino chinchiro <賭け金>")
    print(f"🎲 チンチロ（賭け金 {bet} 枚）")
    you, ai = cc_roll("あなた"), cc_roll("Claude")
    if you[0] == ai[0]:
        print("🤝 引き分け。")
        finish(st, "chinchiro", bet, bet)
        return
    win = you[0] > ai[0]
    winner, loser = (you, ai) if win else (ai, you)
    mult = max(winner[1], 2 if loser[2] == "ヒフミ" else 1)
    print(f"{'🎉 勝ち' if win else '😢 負け'}！ {winner[2]} vs {loser[2]}（{mult}倍）")
    if win:
        finish(st, "chinchiro", bet, bet + bet * mult)
    else:
        extra = min(st["chips"], bet * (mult - 1))  # 倍付けの追加払い（手持ちが上限）
        st["chips"] -= extra
        finish(st, "chinchiro", bet + extra, 0)


# ---------------------------------------------------------------- 丁半

def play_chohan(st: dict, args: list[str]) -> None:
    usage = "casino chohan cho|han <賭け金>"
    side = {"cho": "丁", "han": "半", "丁": "丁", "半": "半"}.get(args[0] if args else "")
    if not side:
        raise GameError(f"書式: {usage}（丁=偶数、半=奇数）")
    bet = take_bet(st, args[1] if len(args) > 1 else None, usage)
    a, b = d(6), d(6)
    result = "丁" if (a + b) % 2 == 0 else "半"
    print(f"🎲 丁半（{side}に {bet} 枚）　壺を開けて…… {a} と {b}、{a + b} の{result}！")
    if side == result:
        print("🎉 当たり！（テラ銭5%引き）")
        finish(st, "chohan", bet, bet + max(1, bet * 95 // 100))
    else:
        print("😢 ハズレ。")
        finish(st, "chohan", bet, 0)


# ---------------------------------------------------------------- ルーレット

REDS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
RL_ALIAS = {"赤": "red", "黒": "black", "奇数": "odd", "偶数": "even", "前半": "low", "後半": "high",
            "小": "low", "大": "high"}
RL_OUTSIDE = {
    "red": (2, lambda n: n in REDS), "black": (2, lambda n: n and n not in REDS),
    "odd": (2, lambda n: n % 2 == 1), "even": (2, lambda n: n and n % 2 == 0),
    "low": (2, lambda n: 1 <= n <= 18), "high": (2, lambda n: 19 <= n <= 36),
    "d1": (3, lambda n: 1 <= n <= 12), "d2": (3, lambda n: 13 <= n <= 24), "d3": (3, lambda n: 25 <= n <= 36),
}


def rl_color(n: int) -> str:
    return "🟢" if n == 0 else "🔴" if n in REDS else "⚫"


def play_roulette(st: dict, args: list[str]) -> None:
    usage = "casino roulette <賭け先> <枚数> [<賭け先> <枚数> ...]"
    if busy(st):
        raise GameError(f"{busy(st)}の勝負が途中です。先にそちらを終わらせてください。")
    if not args or len(args) % 2:
        raise GameError(f"書式: {usage}\n賭け先: 0〜36 / red black / odd even / low high / d1 d2 d3")
    bets = []
    for target, amount in zip(args[::2], args[1::2]):
        target = RL_ALIAS.get(target, target.lower())
        if target not in RL_OUTSIDE and not (target.isdigit() and 0 <= int(target) <= 36):
            raise GameError(f"「{target}」には賭けられません。賭け先: 0〜36 / red black / odd even / low high / d1 d2 d3")
        try:
            amount = int(amount)
        except ValueError:
            raise GameError(f"書式: {usage}")
        if amount < 1:
            raise GameError("賭け金は1枚以上です。")
        bets.append((target, amount))
    total = sum(a for _, a in bets)
    if total > st["chips"]:
        raise GameError(f"賭け金の合計 {total} 枚が手持ち {st['chips']} 枚を超えています。")
    st["chips"] -= total
    n = rng.randint(0, 36)
    print(f"🎡 ルーレット（合計 {total} 枚）　玉が止まったのは…… {rl_color(n)} {n}")
    payout = 0
    for target, amount in bets:
        if target.isdigit():
            mult, hit = 36, int(target) == n
        else:
            mult, hit = RL_OUTSIDE[target][0], bool(RL_OUTSIDE[target][1](n))
        if hit:
            payout += amount * mult
        print(f"  {target} に {amount} 枚 → {'当たり ×' + str(mult) if hit else 'ハズレ'}")
    finish(st, "roulette", total, payout)


# ---------------------------------------------------------------- スロット

SLOT_REEL = ["🍒"] * 6 + ["🍋"] * 5 + ["🔔"] * 4 + ["⭐"] * 3 + ["💎"] * 2 + ["7️⃣"]
SLOT_PAY = {"🍒": 5, "🍋": 8, "🔔": 15, "⭐": 30, "💎": 100, "7️⃣": 300}


def slot_mult(reels: list[str]) -> tuple[int, str]:
    a, b, c = reels
    if a == b == c:
        return SLOT_PAY[a], f"{a} が3つそろった！"
    if a == b == "🍒":
        return 3, "🍒 が2つ"
    if a == "🍒":
        return 1, "🍒 が1つ（賭け金が戻る）"
    return 0, "ハズレ"


def play_slot(st: dict, args: list[str]) -> None:
    bet = take_bet(st, args[0] if args else None, "casino slot <賭け金>")
    reels = [rng.choice(SLOT_REEL) for _ in range(3)]
    mult, name = slot_mult(reels)
    print(f"🎰 スロット（{bet} 枚）　［ {' | '.join(reels)} ］　{name}" + (f" ×{mult}" if mult > 1 else ""))
    finish(st, "slot", bet, bet * mult)


# ---------------------------------------------------------------- 大小（サイコロ3個）

SB_TOTAL = {4: 61, 17: 61, 5: 31, 16: 31, 6: 18, 15: 18, 7: 13, 14: 13, 8: 9, 13: 9, 9: 7, 12: 7, 10: 7, 11: 7}
SB_ALIAS = {"大": "big", "小": "small", "奇数": "odd", "偶数": "even", "ゾロ目": "triple", "ぞろ目": "triple"}


def play_sicbo(st: dict, args: list[str]) -> None:
    usage = "casino sicbo <big|small|odd|even|triple|合計4〜17> <賭け金>"
    target = SB_ALIAS.get(args[0], args[0].lower()) if args else ""
    if target not in ("big", "small", "odd", "even", "triple") and not (target.isdigit() and int(target) in SB_TOTAL):
        raise GameError(f"書式: {usage}")
    bet = take_bet(st, args[1] if len(args) > 1 else None, usage)
    dice = [d(6) for _ in range(3)]
    total, triple = sum(dice), len(set(dice)) == 1
    print(f"🎲 大小（{target} に {bet} 枚）　出目 {dice} 合計 {total}" + ("　ゾロ目！" if triple else ""))
    if target == "triple":
        mult = 31 if triple else 0
    elif target.isdigit():
        mult = SB_TOTAL[total] if int(target) == total else 0
    elif triple:
        mult = 0  # ゾロ目は大小・奇偶すべて親の総取り
    else:
        mult = 2 if {"big": total >= 11, "small": total <= 10, "odd": total % 2 == 1, "even": total % 2 == 0}[target] else 0
    print(f"{'🎉 当たり！ ×' + str(mult) if mult else '😢 ハズレ。'}")
    finish(st, "sicbo", bet, bet * mult)


# ---------------------------------------------------------------- バカラ

def bc_value(cards: list) -> int:
    return sum(min(c[0], 10) % 10 for c in cards) % 10


def bc_deal(deck: list) -> tuple[list, list]:
    """バカラの3枚目ルールに従って配る。(プレイヤー, バンカー)"""
    player, banker = [deck.pop(), deck.pop()], [deck.pop(), deck.pop()]
    p, b = bc_value(player), bc_value(banker)
    if p >= 8 or b >= 8:
        return player, banker
    third = None
    if p <= 5:
        player.append(deck.pop())
        third = min(player[2][0], 10) % 10
    if third is None:
        draw = b <= 5
    else:
        draw = (b <= 2 or (b == 3 and third != 8) or (b == 4 and 2 <= third <= 7)
                or (b == 5 and 4 <= third <= 7) or (b == 6 and third in (6, 7)))
    if draw:
        banker.append(deck.pop())
    return player, banker


def play_baccarat(st: dict, args: list[str]) -> None:
    usage = "casino baccarat player|banker|tie <賭け金>"
    side = {"player": "player", "banker": "banker", "tie": "tie", "p": "player", "b": "banker", "t": "tie",
            "プレイヤー": "player", "バンカー": "banker", "タイ": "tie"}.get(args[0].lower() if args else "")
    if not side:
        raise GameError(f"書式: {usage}")
    bet = take_bet(st, args[1] if len(args) > 1 else None, usage)
    player, banker = bc_deal(new_deck())
    p, b = bc_value(player), bc_value(banker)
    result = "player" if p > b else "banker" if b > p else "tie"
    jp = {"player": "プレイヤー", "banker": "バンカー", "tie": "タイ（引き分け）"}
    print(f"🎴 バカラ（{jp[side]}に {bet} 枚）")
    print(f"プレイヤー: {' '.join(map(card_str, player))}  （{p}）")
    print(f"バンカー　: {' '.join(map(card_str, banker))}  （{b}）")
    print(f"結果は {jp[result]}。")
    if side == result:
        payout = bet * 9 if side == "tie" else bet * 2 if side == "player" else bet + max(1, bet * 95 // 100)
    elif result == "tie":
        payout = bet  # タイのとき、プレイヤー／バンカーへの賭けは戻る
    else:
        payout = 0
    finish(st, "baccarat", bet, payout)


# ---------------------------------------------------------------- ポーカー（5枚引き直し）

PK_PAY = [("ロイヤルフラッシュ", 250), ("ストレートフラッシュ", 50), ("フォーカード", 25), ("フルハウス", 9),
          ("フラッシュ", 6), ("ストレート", 4), ("スリーカード", 3), ("ツーペア", 2), ("J以上のワンペア", 1)]


def pk_rank(cards: list) -> tuple[str, int]:
    ranks = sorted(c[0] for c in cards)
    flush = len({c[1] for c in cards}) == 1
    royal = ranks == [1, 10, 11, 12, 13]
    straight = len(set(ranks)) == 5 and (ranks[4] - ranks[0] == 4 or royal)
    count = Counter(ranks)
    shape = sorted(count.values(), reverse=True)
    if straight and flush:
        name = "ロイヤルフラッシュ" if royal else "ストレートフラッシュ"
    elif shape[0] == 4:
        name = "フォーカード"
    elif shape == [3, 2]:
        name = "フルハウス"
    elif flush:
        name = "フラッシュ"
    elif straight:
        name = "ストレート"
    elif shape[0] == 3:
        name = "スリーカード"
    elif shape == [2, 2, 1]:
        name = "ツーペア"
    elif shape[0] == 2 and any(n == 2 and r in (1, 11, 12, 13) for r, n in count.items()):
        name = "J以上のワンペア"
    else:
        return "役なし", 0
    return name, dict(PK_PAY)[name]


def pk_show(hand: list) -> None:
    print("　".join(f"{i}:{card_str(c)}" for i, c in enumerate(hand, 1)))


def play_poker(st: dict, sub: str, args: list[str]) -> None:
    if sub == "poker":
        bet = take_bet(st, args[0] if args else None, "casino poker <賭け金>")
        deck = new_deck()
        st["poker"] = {"bet": bet, "hand": [deck.pop() for _ in range(5)], "deck": deck}
        print(f"🂡 ポーカー（賭け金 {bet} 枚）")
        pk_show(st["poker"]["hand"])
        print(f"いまの役: {pk_rank(st['poker']['hand'])[0]}")
        print("残す札の番号を選んでください: hold 1 3 5 ／ hold none（全部替える）／ hold all（そのまま）")
        return
    pk = st.get("poker")
    if not pk:
        raise GameError("ポーカーは始まっていません（casino poker <賭け金>）。")
    if args == ["all"]:
        hold = {1, 2, 3, 4, 5}
    elif args in (["none"], []):
        if not args:
            raise GameError("書式: casino hold 1 3 5 ／ hold none ／ hold all")
        hold = set()
    else:
        try:
            hold = {int(a) for a in args}
        except ValueError:
            raise GameError("書式: casino hold 1 3 5 ／ hold none ／ hold all")
        if not hold <= {1, 2, 3, 4, 5}:
            raise GameError("札の番号は 1〜5 です。")
    del st["poker"]
    hand = [c if i in hold else pk["deck"].pop() for i, c in enumerate(pk["hand"], 1)]
    pk_show(hand)
    name, mult = pk_rank(hand)
    print(f"{'🎉 ' + name + '！ ×' + str(mult) if mult else '😢 役なし。'}")
    finish(st, "poker", pk["bet"], pk["bet"] * mult)


# ---------------------------------------------------------------- 競馬

HORSES = ["ハヤテマル", "ツキノシズク", "ドンブリキング", "ネムリヒメ", "カミナリコゾウ", "オチャノコサイ",
          "ユメミガチ", "ハラペコホープ", "アサツユ", "ノンビリヤ", "イダテンムスメ", "コバンザメ"]
RACE_TAKE = 0.9


def race_new() -> list[dict]:
    names = rng.sample(HORSES, 6)
    power = [rng.uniform(1, 6) for _ in names]
    total = sum(power)
    return [{"name": n, "power": p, "odds": max(1.1, round(RACE_TAKE * total / p, 1))} for n, p in zip(names, power)]


def race_order(card: list[dict]) -> list[int]:
    """強さに比例した確率で着順を決める。"""
    left, order = list(range(len(card))), []
    while left:
        pick = rng.choices(left, weights=[card[i]["power"] for i in left])[0]
        left.remove(pick)
        order.append(pick)
    return order


def race_show(card: list[dict]) -> None:
    print("🏇 本日のレース（単勝: 1着を当てる）")
    for i, h in enumerate(card, 1):
        print(f"  {i}番 {h['name']}　{h['odds']:.1f}倍")


def play_race(st: dict, args: list[str]) -> None:
    if not st.get("race"):
        st["race"] = race_new()
    card = st["race"]
    if not args:
        race_show(card)
        print("賭けるには: casino race <馬番> <賭け金>")
        return
    usage = "casino race <馬番 1-6> <賭け金>"
    if not args[0].isdigit() or not 1 <= int(args[0]) <= 6:
        raise GameError(f"書式: {usage}")
    pick = int(args[0]) - 1
    bet = take_bet(st, args[1] if len(args) > 1 else None, usage)
    del st["race"]
    race_show(card)
    print(f"あなたは {pick + 1}番 {card[pick]['name']} に {bet} 枚。")
    middle, final = race_order(card), race_order(card)
    print(f"スタート！ 向こう正面、先頭は {card[middle[0]]['name']}、続いて {card[middle[1]]['name']}。")
    print(f"最後の直線、{card[final[1]]['name']} と {card[final[0]]['name']} が抜け出した！")
    print("ゴール！　" + "　".join(f"{i}着 {n + 1}番{card[n]['name']}" for i, n in enumerate(final[:3], 1)))
    if final[0] == pick:
        print(f"🎉 的中！ {card[pick]['odds']:.1f}倍")
        finish(st, "race", bet, int(bet * card[pick]["odds"]))
    else:
        print("😢 ハズレ。")
        finish(st, "race", bet, 0)


# ---------------------------------------------------------------- ダブルアップ

DOUBLE_MAX = 5


def play_doubleup(st: dict, args: list[str]) -> None:
    color = {"red": "red", "black": "black", "赤": "red", "黒": "black"}.get(args[0] if args else "")
    if not color:
        raise GameError("書式: casino doubleup red|black")
    if busy(st):
        raise GameError(f"{busy(st)}の勝負が途中です。先にそちらを終わらせてください。")
    stake = st.get("last_win", 0)
    if stake <= 0:
        raise GameError("ダブルアップは、勝った直後にその儲けを賭けて挑戦できます。")
    if st.get("streak", 0) >= DOUBLE_MAX:
        raise GameError(f"ダブルアップは連続{DOUBLE_MAX}回までです。")
    if st["chips"] < stake:
        raise GameError("儲けたチップがもう手元にありません。")
    card = [rng.randint(1, 13), rng.randrange(4)]
    hit = (card[1] in (1, 2)) == (color == "red")
    print(f"🂠 ダブルアップ（{stake} 枚）　めくったカードは {card_str(card)}（{'赤' if card[1] in (1, 2) else '黒'}）")
    s = st["stats"]
    s["by"]["doubleup"] = s["by"].get("doubleup", 0) + (stake if hit else -stake)
    if hit:
        st["chips"] += stake
        st["last_win"] = stake * 2
        st["streak"] = st.get("streak", 0) + 1
        s["biggest"] = max(s["biggest"], st["last_win"])
        more = "さらに倍に挑戦できます。" if st["streak"] < DOUBLE_MAX else "ここまで！"
        print(f"🎉 当たり！ 儲けは {st['last_win']} 枚に。{more}")
    else:
        st["chips"] -= stake
        st["last_win"] = 0
        st["streak"] = 0
        print(f"😢 ハズレ。儲けの {stake} 枚が消えた。")


# ---------------------------------------------------------------- 借金・引き継ぎ

def do_loan(st: dict) -> None:
    if st["debt"] + LOAN_COST > LOAN_LIMIT:
        raise GameError(f"これ以上は貸せません（借金の上限 {LOAN_LIMIT} 枚）。`casino reset` で出直せます。")
    st["chips"] += LOAN_UNIT
    st["debt"] += LOAN_COST
    print(f"🏦 {LOAN_UNIT} 枚を借りた（返済額 {LOAN_COST} 枚）。")


def do_repay(st: dict, args: list[str]) -> None:
    if not st["debt"]:
        raise GameError("借金はありません。")
    amount = min(st["debt"], st["chips"]) if not args or args[0] == "all" else parse_bet(st, args[0], "casino repay [枚数|all]")
    amount = min(amount, st["debt"])
    if amount <= 0:
        raise GameError("返済に回せるチップがありません。")
    st["chips"] -= amount
    st["debt"] -= amount
    print(f"🏦 {amount} 枚を返済した。" + ("借金完済！" if not st["debt"] else ""))


def export_code(st: dict) -> str:
    data = {k: st[k] for k in ("chips", "debt", "best", "stats")}
    body = base64.urlsafe_b64encode(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()).decode()
    return f"{body}.{hashlib.sha256(body.encode()).hexdigest()[:8]}"


def import_code(code: str) -> dict:
    try:
        body, check = code.strip().rsplit(".", 1)
        if hashlib.sha256(body.encode()).hexdigest()[:8] != check:
            raise ValueError
        data = json.loads(base64.urlsafe_b64decode(body))
        st = new_wallet()
        st.update({k: data[k] for k in ("chips", "debt", "best", "stats")})
        return st
    except (ValueError, KeyError, TypeError):
        raise GameError("引き継ぎコードが正しくありません。")


# ---------------------------------------------------------------- ほかのゲームへの賭け

def game_running(game: str) -> bool:
    try:
        return not core.load(game).get("done")
    except GameError:
        return False


def do_wager(st: dict, args: list[str]) -> None:
    usage = "casino wager <ゲーム> <賭け金>　（ゲーム: " + " / ".join(WAGER_RATES) + "）"
    if args and args[0] == "cancel":
        w = st.get("wager")
        if not w:
            raise GameError("賭けている勝負はありません。")
        if w.get("started"):
            raise GameError("勝負が始まった後は取り消せません。")
        st["chips"] += w["bet"]
        del st["wager"]
        print("賭けを取り消し、チップを戻しました。")
        return
    game = args[0] if args else ""
    if game not in WAGER_RATES:
        raise GameError(f"書式: {usage}")
    if st.get("wager"):
        raise GameError("すでに別の勝負に賭けています（開始前なら `casino wager cancel` で取り消せます）。")
    if game_running(game):
        raise GameError("そのゲームは進行中です。賭けられるのは、新しい勝負を始める前だけです。")
    bet = take_bet(st, args[1] if len(args) > 1 else None, usage)
    st["wager"] = {"game": game, "bet": bet}
    rate = WAGER_RATES[game]
    odds = " / ".join(f"{k} ×{v + 1:g}" for k, v in rate.items()) if isinstance(rate, dict) else f"×{rate + 1:g}"
    print(f"🎯 {WAGER_NAMES[game]}の次の勝負に {bet} 枚を賭けました。勝てば {odds}、引き分けは返金。")
    print(f"`{game} new` で勝負を始めてください。")


def on_new(game: str, level: str | None = None) -> None:
    """各ゲームの new から呼ばれる。賭けがあれば勝負開始を記録する。"""
    try:
        st = core.load("casino")
    except GameError:
        return
    w = st.get("wager")
    if not w or w["game"] != game:
        return
    if w.get("started"):
        print(f"⚠️ 賭けていた前の勝負を途中で放棄したので、{w['bet']} 枚は没収です。")
        del st["wager"]
        finish(st, "wager", w["bet"], 0)
    else:
        rate = WAGER_RATES[game]
        w["rate"] = rate[level] if isinstance(rate, dict) else rate
        w["started"] = True
        print(f"🎯 この勝負に {w['bet']} 枚を賭けています（勝てば +{int(w['bet'] * w['rate'])} 枚）。")
    keep(st)


def report(game: str, result: str) -> None:
    """各ゲームの決着時に呼ばれる。result は win / lose / draw（プレイヤーから見て）。"""
    try:
        st = core.load("casino")
    except GameError:
        return
    w = st.get("wager")
    if not w or w["game"] != game or not w.get("started"):
        return
    del st["wager"]
    payout = {"win": w["bet"] + int(w["bet"] * w["rate"]), "draw": w["bet"], "lose": 0}[result]
    print(f"🎯 賭けの精算（{w['bet']} 枚）")
    finish(st, "wager", w["bet"], payout)
    show_status(st)
    keep(st)


# ---------------------------------------------------------------- 入口

MENU = """🎰 カジノの種目（チップは全種目で共通）
【カード】
  bj <賭け金>                    ブラックジャック → hit / stand / double
  hl <賭け金>                    ハイ＆ロー → high / low / take（当たりにくい方ほど高配当）
  baccarat player|banker|tie <賭け金>  バカラ（タイ的中は9倍）
  poker <賭け金>                 ポーカー → hold <残す札...>（J以上のワンペアから配当）
【サイコロ】
  chinchiro <賭け金>             チンチロ（Claude と役で勝負。ピンゾロ5倍）
  chohan cho|han <賭け金>        丁半（偶数か奇数か）
  sicbo <賭け先> <賭け金>        大小: big small odd even ×2 / triple ×31 / 合計4〜17 ×7〜61
【マシン・レース】
  roulette <賭け先> <枚数> ...   ルーレット: 数字 ×36 / red black odd even low high ×2 / d1 d2 d3 ×3
  slot <賭け金>                  スロット（7️⃣7️⃣7️⃣ で300倍）
  race                           競馬の出走表を見る → race <馬番> <賭け金>
【そのほか】
  doubleup red|black             勝った直後、儲けを賭けて倍に挑戦（連続5回まで）
  wager <ゲーム> <賭け金>        ほかのゲームの勝敗にチップを賭ける
  loan / repay [枚数]            50枚借りる（返済60枚） / 返す
  status / export / import <コード> / reset
賭け金は all（全部）・half（半分）も使えます。"""


def cmd_casino(args: list[str]) -> None:
    sub, rest = (args[0] if args else ""), args[1:]
    if sub == "reset":
        st = new_wallet()
        print(f"🎰 チップ {START} 枚から出直しです。")
    elif sub == "import":
        st = import_code(rest[0] if rest else "")
        print("🎰 チップと戦績を引き継ぎました。")
    else:
        st = wallet()
        if sub in ("new", "menu", ""):
            print(MENU)
        elif sub == "status":
            pass
        elif sub in ("bj", "hit", "stand", "double"):
            play_bj(st, sub, rest)
        elif sub in ("hl", "high", "low", "take"):
            play_hl(st, sub, rest)
        elif sub in ("poker", "hold"):
            play_poker(st, sub, rest)
        elif sub == "chinchiro":
            play_chinchiro(st, rest)
        elif sub == "chohan":
            play_chohan(st, rest)
        elif sub == "roulette":
            play_roulette(st, rest)
        elif sub == "slot":
            play_slot(st, rest)
        elif sub == "sicbo":
            play_sicbo(st, rest)
        elif sub == "baccarat":
            play_baccarat(st, rest)
        elif sub == "race":
            play_race(st, rest)
        elif sub == "doubleup":
            play_doubleup(st, rest)
        elif sub == "wager":
            do_wager(st, rest)
        elif sub == "loan":
            do_loan(st)
        elif sub == "repay":
            do_repay(st, rest)
        elif sub == "export":
            print(f"引き継ぎコード（次回 `casino import <コード>` で再開）:\n{export_code(st)}")
        else:
            raise GameError("不明な種目です。`casino menu` で一覧を見られます。")
    show_status(st, detail=sub == "status")
    keep(st)


COMMANDS = {"casino": cmd_casino}
