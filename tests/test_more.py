import contextlib
import hashlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import core  # noqa: E402
import more  # noqa: E402


def run(cmd, *args):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        cmd(list(args))
    return buf.getvalue()


class MoreTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self._orig = core.STATE_DIR
        core.STATE_DIR = Path(self.tmp.name)
        self.addCleanup(setattr, core, "STATE_DIR", self._orig)

    # ---- nim
    def test_nim_hard_plays_winning_move(self):
        for _ in range(20):
            i, n = more.nim_ai([3, 4, 5], "hard")
            piles = [3, 4, 5]
            piles[i] -= n
            self.assertEqual(piles[0] ^ piles[1] ^ piles[2], 0)

    def test_nim_last_stone_wins(self):
        run(more.cmd_nim, "new")
        core.save("nim", {"piles": [0, 2, 0], "level": "hard"})
        self.assertIn("あなたの勝ち", run(more.cmd_nim, "take", "2", "2"))
        with self.assertRaises(core.GameError):
            run(more.cmd_nim, "take", "2", "1")

    def test_nim_rejects_too_many(self):
        run(more.cmd_nim, "new")
        with self.assertRaises(core.GameError):
            run(more.cmd_nim, "take", "1", "99")

    # ---- reversi
    def test_reversi_opening_moves(self):
        run(more.cmd_reversi, "new")
        b = core.load("reversi")["board"]
        names = sorted(more.cell_name(i % 8, i // 8) for i in more.rv_moves(b, 1))
        self.assertEqual(names, ["c4", "d3", "e6", "f5"])

    def test_reversi_flips_and_rejects_illegal(self):
        run(more.cmd_reversi, "new")
        with self.assertRaises(core.GameError):
            run(more.cmd_reversi, "move", "a1")
        run(more.cmd_reversi, "move", "d3")
        b = core.load("reversi")["board"]
        self.assertEqual(b.count(1) + b.count(2), 6)

    def test_reversi_game_ends_when_board_decided(self):
        b = [1] * 64
        b[63], b[62] = 0, 2  # h8 に置けば g8 を返して終局
        core.save("reversi", {"board": b, "level": "easy"})
        out = run(more.cmd_reversi, "move", "h8")
        self.assertIn("あなたの勝ち", out)
        self.assertTrue(core.load("reversi")["done"])

    # ---- mines
    def test_mines_first_open_is_safe_and_sealed(self):
        for _ in range(20):
            run(more.cmd_mines, "new")
            run(more.cmd_mines, "open", "c3")
            st = core.load("mines")
            self.assertFalse(st.get("done") == "lose")
            self.assertEqual(len(st["mines"]), 6)
            self.assertNotIn("2,2", st["mines"])
            digest = hashlib.sha256(f"{st['salt']}:{' '.join(sorted(st['mines']))}".encode()).hexdigest()
            self.assertEqual(digest, st["hash"])

    def test_mines_lose_and_win(self):
        base = {"size": 4, "count": 1, "mines": ["0,0"], "open": [], "flags": []}
        core.save("mines", dict(base))
        self.assertIn("地雷だった", run(more.cmd_mines, "open", "a1"))
        core.save("mines", dict(base, open=[], flags=[]))
        self.assertIn("クリア", run(more.cmd_mines, "open", "d4"))

    def test_mines_flag_blocks_open(self):
        run(more.cmd_mines, "new")
        run(more.cmd_mines, "flag", "a1")
        with self.assertRaises(core.GameError):
            run(more.cmd_mines, "open", "a1")

    # ---- kotoba
    def test_kotoba_word_list(self):
        self.assertGreaterEqual(len(more.WORDS), 100)
        self.assertEqual(len(set(more.WORDS)), len(more.WORDS))
        for w in more.WORDS:
            self.assertEqual(len(w), 5, w)
            self.assertTrue(set(w) <= more.HIRAGANA, w)

    def test_kotoba_judge_handles_duplicates(self):
        self.assertEqual(more.kt_judge("さくらもち", "さくらもち"), "◎◎◎◎◎")
        self.assertEqual(more.kt_judge("さくらもち", "くくさささ"), "・◎○・・")
        self.assertEqual(more.kt_judge("おかあさん", "あかちゃん"), "○◎・・◎")

    def test_kotoba_runs_out_of_tries(self):
        run(more.cmd_kotoba, "new")
        st = core.load("kotoba")
        st["secret"] = "さくらもち"
        core.save("kotoba", st)
        for _ in range(more.KT_TRIES - 1):
            run(more.cmd_kotoba, "guess", "あいうえお")
        self.assertIn("さくらもち", run(more.cmd_kotoba, "guess", "あいうえお"))
        with self.assertRaises(core.GameError):
            run(more.cmd_kotoba, "guess", "あいうえお")

    # ---- kaisen
    def test_kaisen_fleet_parsing(self):
        fleet = more.ks_parse_fleet(["a1-a3", "c2-c3", "e5-f5"])
        self.assertEqual(sorted(map(len, fleet)), [2, 2, 3])
        for bad in (["a1-a3", "a3-b3", "e5-f5"], ["a1-b2", "c2-c3", "e5-f5"], ["a1-a3", "c2-c3"]):
            with self.assertRaises(core.GameError):
                more.ks_parse_fleet(bad)

    def test_kaisen_random_fleet_valid(self):
        for _ in range(50):
            cells = [c for s in more.ks_random_fleet() for c in s]
            self.assertEqual(len(cells), 7)
            self.assertEqual(len(set(cells)), 7)

    def test_kaisen_sinking_all_wins(self):
        run(more.cmd_kaisen, "new", "random")
        st = core.load("kaisen")
        out = ""
        for ship in st["ai_fleet"]:
            for c in ship:
                x, y = map(int, c.split(","))
                out = run(more.cmd_kaisen, "fire", more.cell_name(x, y))
        self.assertIn("あなたの勝ち", out)

    # ---- casino
    def test_blackjack_totals(self):
        self.assertEqual(more.bj_total([[1, 0], [13, 0]]), 21)
        self.assertEqual(more.bj_total([[1, 0], [1, 1], [9, 0]]), 21)
        self.assertEqual(more.bj_total([[10, 0], [9, 0], [5, 0]]), 24)

    def test_blackjack_bet_is_settled(self):
        run(more.cmd_casino, "new")
        run(more.cmd_casino, "bj", "10")
        if core.load("casino").get("bj"):
            with self.assertRaises(core.GameError):
                run(more.cmd_casino, "hl", "10")
            run(more.cmd_casino, "stand")
        st = core.load("casino")
        self.assertNotIn("bj", st)
        self.assertIn(st["chips"], (90, 100, 110, 115))

    def test_casino_rejects_overbet(self):
        run(more.cmd_casino, "new")
        with self.assertRaises(core.GameError):
            run(more.cmd_casino, "chinchiro", "101")

    def test_highlow_impossible_direction(self):
        run(more.cmd_casino, "new")
        core.save("casino", {"chips": 90, "best": 100, "hl": {"pot": 10, "card": 13}})
        with self.assertRaises(core.GameError):
            run(more.cmd_casino, "high")
        run(more.cmd_casino, "take")
        self.assertEqual(core.load("casino")["chips"], 100)

    def test_chinchiro_hands(self):
        self.assertEqual(more.cc_hand([1, 1, 1])[2], "ピンゾロ")
        self.assertEqual(more.cc_hand([6, 5, 4])[2], "シゴロ")
        self.assertEqual(more.cc_hand([3, 2, 1])[2], "ヒフミ")
        self.assertEqual(more.cc_hand([2, 5, 2])[2], "5の目")
        self.assertEqual(more.cc_hand([1, 3, 5])[2], "目なし")
        self.assertGreater(more.cc_hand([4, 4, 4])[0], more.cc_hand([4, 5, 6])[0])
        self.assertGreater(more.cc_hand([1, 3, 5])[0], more.cc_hand([1, 2, 3])[0])


if __name__ == "__main__":
    unittest.main()
