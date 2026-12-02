import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import casino  # noqa: E402
import core  # noqa: E402
import more  # noqa: E402
import play  # noqa: E402


def run(cmd, *args):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        cmd(list(args))
    return buf.getvalue()


def cs(*args):
    return run(casino.cmd_casino, *args)


def chips():
    return core.load("casino")["chips"]


class CasinoTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self._orig = core.STATE_DIR
        core.STATE_DIR = Path(self.tmp.name)
        self.addCleanup(setattr, core, "STATE_DIR", self._orig)
        cs("reset")

    def fix_rng(self, **methods):
        """乱数を固定する。"""
        class Fixed:
            pass
        fixed = Fixed()
        for name in ("randint", "choice", "choices", "shuffle", "sample", "uniform", "randrange", "random"):
            setattr(fixed, name, methods.get(name, getattr(casino.rng, name)))
        orig = casino.rng
        casino.rng = fixed
        self.addCleanup(setattr, casino, "rng", orig)

    # ---- 財布
    def test_wallet_is_shared_and_conserved(self):
        for _ in range(40):
            before = chips()
            if before < 10:
                break
            out = cs("chohan", "cho", "10")
            self.assertIn(chips() - before, (-10, 9), out)
        st = core.load("casino")
        self.assertEqual(sum(st["stats"]["by"].values()), st["chips"] - casino.START)

    def test_bet_validation(self):
        for args in (("slot", "101"), ("slot", "0"), ("slot", "abc"), ("slot",)):
            with self.assertRaises(core.GameError):
                cs(*args)
        self.assertEqual(chips(), 100)

    def test_all_and_half(self):
        self.fix_rng(choice=lambda seq: "🍋")
        cs("slot", "half")
        self.assertEqual(chips(), 50 + 50 * 8)
        self.fix_rng(choice=lambda seq: "🔔")

    def test_multi_step_blocks_other_games(self):
        cs("poker", "10")
        with self.assertRaises(core.GameError):
            cs("slot", "10")
        with self.assertRaises(core.GameError):
            cs("roulette", "red", "10")
        cs("hold", "all")
        cs("slot", "10")

    def test_loan_and_repay(self):
        st = core.load("casino")
        st["chips"] = 0
        core.save("casino", st)
        with self.assertRaises(core.GameError):
            cs("slot", "10")
        cs("loan")
        st = core.load("casino")
        self.assertEqual((st["chips"], st["debt"]), (50, 60))
        cs("repay", "20")
        st = core.load("casino")
        self.assertEqual((st["chips"], st["debt"]), (30, 40))
        for _ in range(9):
            cs("loan")
        with self.assertRaises(core.GameError):
            cs("loan")

    def test_export_import_roundtrip(self):
        cs("chohan", "han", "10")
        before = core.load("casino")
        code = casino.export_code(before)
        cs("reset")
        cs("import", code)
        after = core.load("casino")
        self.assertEqual(after["chips"], before["chips"])
        self.assertEqual(after["stats"], before["stats"])
        with self.assertRaises(core.GameError):
            cs("import", code[:-1] + ("0" if code[-1] != "0" else "1"))

    # ---- 種目
    def test_blackjack_totals(self):
        self.assertEqual(casino.bj_total([[1, 0], [13, 0]]), 21)
        self.assertEqual(casino.bj_total([[1, 0], [1, 1], [9, 0]]), 21)
        self.assertEqual(casino.bj_total([[10, 0], [9, 0], [5, 0]]), 24)

    def test_blackjack_settles(self):
        cs("bj", "10")
        if core.load("casino").get("bj"):
            cs("stand")
        st = core.load("casino")
        self.assertNotIn("bj", st)
        self.assertIn(st["chips"], (90, 100, 110, 115))

    def test_highlow(self):
        st = core.load("casino")
        st.update(chips=90, hl={"bet": 10, "pot": 10, "card": 13})
        core.save("casino", st)
        with self.assertRaises(core.GameError):
            cs("high")
        self.fix_rng(randint=lambda a, b: 1)
        self.assertIn("当たり", cs("low"))
        self.assertIn("ハズレ", cs("low") if core.load("casino")["hl"]["card"] > 1 else cs("high"))
        self.assertEqual(chips(), 90)

    def test_chinchiro_hands(self):
        self.assertEqual(casino.cc_hand([1, 1, 1])[2], "ピンゾロ")
        self.assertEqual(casino.cc_hand([6, 5, 4])[2], "シゴロ")
        self.assertEqual(casino.cc_hand([3, 2, 1])[2], "ヒフミ")
        self.assertEqual(casino.cc_hand([2, 5, 2])[2], "5の目")
        self.assertEqual(casino.cc_hand([1, 3, 5])[2], "目なし")
        self.assertGreater(casino.cc_hand([4, 4, 4])[0], casino.cc_hand([4, 5, 6])[0])
        self.assertGreater(casino.cc_hand([1, 3, 5])[0], casino.cc_hand([1, 2, 3])[0])

    def test_roulette_payouts(self):
        self.fix_rng(randint=lambda a, b: 17)  # 17 は黒・奇数・前半・d2
        cs("roulette", "17", "1", "red", "10", "black", "10", "odd", "5", "d2", "4", "d1", "3")
        self.assertEqual(chips(), 100 - 33 + 36 + 20 + 10 + 12)
        self.fix_rng(randint=lambda a, b: 0)
        cs("roulette", "even", "10", "low", "10", "0", "1")
        self.assertEqual(chips(), 145 - 21 + 36)
        with self.assertRaises(core.GameError):
            cs("roulette", "37", "1")
        with self.assertRaises(core.GameError):
            cs("roulette", "red", "9999")

    def test_slot_table(self):
        self.assertEqual(casino.slot_mult(["7️⃣"] * 3)[0], 300)
        self.assertEqual(casino.slot_mult(["🍒", "🍒", "🍋"])[0], 3)
        self.assertEqual(casino.slot_mult(["🍒", "🍋", "🍒"])[0], 1)
        self.assertEqual(casino.slot_mult(["🍋", "🍒", "🍒"])[0], 0)
        n = len(casino.SLOT_REEL)
        total = sum(casino.slot_mult([a, b, c])[0] for a in casino.SLOT_REEL
                    for b in casino.SLOT_REEL for c in casino.SLOT_REEL)
        self.assertTrue(0.85 < total / n ** 3 < 0.98, total / n ** 3)  # 還元率

    def test_sicbo(self):
        orig = casino.d
        self.addCleanup(setattr, casino, "d", orig)
        casino.d = lambda sides: 4
        self.assertIn("ハズレ", cs("sicbo", "big", "10"))  # ゾロ目は大小の負け
        self.assertIn("×31", cs("sicbo", "triple", "1"))
        self.assertIn("×7", cs("sicbo", "12", "1"))
        self.assertEqual(chips(), 100 - 10 + 30 + 6)

    def test_baccarat_rules(self):
        def deal(*ranks):  # 配られる順（P, P, B, B, 3枚目…）
            return casino.bc_deal([[r, 0] for r in reversed(ranks)])
        p, b = deal(4, 5, 2, 3)  # P=9 ナチュラル
        self.assertEqual((len(p), len(b)), (2, 2))
        p, b = deal(3, 4, 13, 13, 9)  # P=7 スタンド、B=0 は引く
        self.assertEqual((len(p), len(b)), (2, 3))
        p, b = deal(2, 3, 13, 3, 8, 5)  # P=5 が 8 を引く、B=3 は引かない
        self.assertEqual((len(p), len(b)), (3, 2))
        p, b = deal(2, 3, 13, 6, 6, 5)  # P が 6 を引く、B=6 は引く
        self.assertEqual((len(p), len(b)), (3, 3))
        self.assertEqual(casino.bc_value([[13, 0], [9, 0], [5, 0]]), 4)

    def test_poker_ranks(self):
        def hand(*cards):
            return casino.pk_rank([[r, s] for r, s in cards])[0]
        self.assertEqual(hand((1, 0), (10, 0), (11, 0), (12, 0), (13, 0)), "ロイヤルフラッシュ")
        self.assertEqual(hand((5, 1), (6, 1), (7, 1), (8, 1), (9, 1)), "ストレートフラッシュ")
        self.assertEqual(hand((5, 1), (5, 2), (5, 3), (5, 0), (9, 1)), "フォーカード")
        self.assertEqual(hand((5, 1), (5, 2), (5, 3), (9, 0), (9, 1)), "フルハウス")
        self.assertEqual(hand((1, 1), (2, 2), (3, 3), (4, 0), (5, 1)), "ストレート")
        self.assertEqual(hand((1, 1), (10, 2), (11, 3), (12, 0), (13, 1)), "ストレート")
        self.assertEqual(hand((11, 1), (12, 2), (13, 3), (1, 0), (2, 1)), "役なし")
        self.assertEqual(hand((5, 1), (5, 2), (9, 3), (9, 0), (2, 1)), "ツーペア")
        self.assertEqual(hand((11, 1), (11, 2), (9, 3), (3, 0), (2, 1)), "J以上のワンペア")
        self.assertEqual(hand((10, 1), (10, 2), (9, 3), (3, 0), (2, 1)), "役なし")

    def test_poker_flow(self):
        cs("poker", "10")
        with self.assertRaises(core.GameError):
            cs("hold", "6")
        hand = core.load("casino")["poker"]["hand"]
        out = cs("hold", "all")
        self.assertIn(casino.card_str(hand[0]), out)
        self.assertEqual(chips(), 90 + 10 * casino.pk_rank(hand)[1])

    def test_race(self):
        cs("race")
        card = core.load("casino")["race"]
        self.assertEqual(len(card), 6)
        implied = sum(1 / h["odds"] for h in card)
        self.assertGreater(implied, 1.05)  # 控除があるので合計確率は1を超える
        self.fix_rng(choices=lambda seq, weights: [seq[0]])
        cs("race", "1", "10")
        self.assertEqual(chips(), 90 + int(10 * card[0]["odds"]))
        self.assertNotIn("race", core.load("casino"))

    def test_doubleup(self):
        with self.assertRaises(core.GameError):
            cs("doubleup", "red")
        st = core.load("casino")
        st.update(chips=120, last_win=20)
        core.save("casino", st)
        self.fix_rng(randrange=lambda n: 1, randint=lambda a, b: 5)  # ♥ = 赤
        cs("doubleup", "red")
        self.assertEqual((chips(), core.load("casino")["last_win"]), (140, 40))
        cs("doubleup", "black")
        self.assertEqual((chips(), core.load("casino")["last_win"]), (100, 0))
        with self.assertRaises(core.GameError):
            cs("doubleup", "red")

    # ---- ほかのゲームへの賭け
    def test_wager_win_pays_by_level(self):
        cs("wager", "nim", "10")
        self.assertEqual(chips(), 90)
        run(more.cmd_nim, "new", "hard")
        core.save("nim", {"piles": [0, 2, 0], "level": "hard"})
        out = run(more.cmd_nim, "take", "2", "2")
        self.assertIn("賭けの精算", out)
        self.assertEqual(chips(), 90 + 10 + 30)
        self.assertNotIn("wager", core.load("casino"))

    def test_wager_lose_and_draw(self):
        cs("wager", "duel", "20")
        run(play.cmd_duel, "new")
        st = core.load("duel")
        st.update(round=6, you=0, ai=5, carry=0, you_hand=[1], ai_hand=[7], deck=[1, 2, 3, 4, 5, 6, 7])
        st["sealed"]["card"] = 7
        core.save("duel", st)
        run(play.cmd_duel, "play", "1")
        self.assertEqual(chips(), 80)
        cs("wager", "duel", "20")
        run(play.cmd_duel, "new")
        st = core.load("duel")
        st.update(round=6, you=5, ai=5, carry=0, you_hand=[7], ai_hand=[7], deck=[1, 2, 3, 4, 5, 6, 7])
        st["sealed"]["card"] = 7
        core.save("duel", st)
        run(play.cmd_duel, "play", "7")
        self.assertEqual(chips(), 80)

    def test_wager_rules(self):
        run(more.cmd_nim, "new")
        with self.assertRaises(core.GameError):
            cs("wager", "nim", "10")  # 進行中の勝負には賭けられない
        cs("wager", "connect4", "10")
        with self.assertRaises(core.GameError):
            cs("wager", "duel", "10")  # 同時に賭けられるのは1つ
        cs("wager", "cancel")
        self.assertEqual(chips(), 100)
        cs("wager", "connect4", "10")
        run(play.cmd_connect4, "new", "easy")
        with self.assertRaises(core.GameError):
            cs("wager", "cancel")
        out = run(play.cmd_connect4, "new", "easy")  # 放棄してやり直すと没収
        self.assertIn("没収", out)
        self.assertEqual(chips(), 90)
        self.assertNotIn("wager", core.load("casino"))

    def test_games_work_without_wallet(self):
        (core.STATE_DIR / "casino.json").unlink()
        run(more.cmd_nim, "new")
        core.save("nim", {"piles": [0, 2, 0], "level": "hard"})
        self.assertIn("あなたの勝ち", run(more.cmd_nim, "take", "2", "2"))


if __name__ == "__main__":
    unittest.main()
