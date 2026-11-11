import contextlib
import hashlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import core  # noqa: E402
import play  # noqa: E402


def run(cmd, *args):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        cmd(list(args))
    return buf.getvalue()


class PlayTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self._orig = core.STATE_DIR
        core.STATE_DIR = Path(self.tmp.name)
        self.addCleanup(setattr, core, "STATE_DIR", self._orig)

    def test_hitblow_judge(self):
        self.assertEqual(play.hb_judge("1234", "1243"), (2, 2))
        self.assertEqual(play.hb_judge("1234", "5678"), (0, 0))
        self.assertEqual(play.hb_judge("1234", "1234"), (4, 0))

    def test_hitblow_seal_matches_secret(self):
        run(play.cmd_hitblow, "new")
        st = play.load("hitblow")
        digest = hashlib.sha256(f"{st['salt']}:{st['secret']}".encode()).hexdigest()
        self.assertEqual(digest, st["hash"])
        self.assertIn("正解", run(play.cmd_hitblow, "guess", st["secret"]))

    def test_hitblow_rejects_duplicates(self):
        run(play.cmd_hitblow, "new")
        with self.assertRaises(play.GameError):
            run(play.cmd_hitblow, "guess", "1123")

    def test_hitblow_solver_finds_answer(self):
        secret = "5079"
        run(play.cmd_hitblow, "solve")
        for _ in range(10):
            st = play.load("hitblow_solve")
            if st.get("done"):
                break
            h, b = play.hb_judge(secret, st["guess"])
            run(play.cmd_hitblow, "feedback", str(h), str(b))
        self.assertTrue(play.load("hitblow_solve").get("done"))

    def test_hitblow_solver_detects_contradiction(self):
        run(play.cmd_hitblow, "solve", "3")
        run(play.cmd_hitblow, "feedback", "0", "0")
        g = play.load("hitblow_solve")["guess"]
        run(play.cmd_hitblow, "feedback", "0", "0")
        # 6個の数字が除外済み。残り4個から3個選ぶので Hit+Blow=0 はありえない
        with self.assertRaises(play.GameError):
            run(play.cmd_hitblow, "feedback", "0", "0")
        self.assertNotEqual(g, "")

    def test_duel_full_game_and_seal(self):
        run(play.cmd_duel, "new")
        total = 0
        for _ in range(play.DUEL_N):
            st = play.load("duel")
            sealed = st["sealed"]
            digest = hashlib.sha256(f"{sealed['salt']}:{sealed['card']}".encode()).hexdigest()
            self.assertEqual(digest, sealed["hash"])
            self.assertIn(sealed["card"], st["ai_hand"])
            run(play.cmd_duel, "play", str(st["you_hand"][0]))
        st = play.load("duel")
        self.assertTrue(st["done"])
        total = st["you"] + st["ai"] + st["carry"]
        self.assertEqual(total, sum(range(1, play.DUEL_N + 1)))

    def test_duel_rejects_used_card(self):
        run(play.cmd_duel, "new")
        run(play.cmd_duel, "play", "3")
        with self.assertRaises(play.GameError):
            run(play.cmd_duel, "play", "3")

    def test_connect4_winner_detection(self):
        b = [[0] * play.C4_H for _ in range(play.C4_W)]
        for c in range(4):
            play.c4_drop(b, c, 1)
        self.assertEqual(play.c4_winner(b), 1)
        b = [[0] * play.C4_H for _ in range(play.C4_W)]
        for c in range(4):  # 右上がりの斜め
            for _ in range(c):
                play.c4_drop(b, c, 1)
            play.c4_drop(b, c, 2)
        self.assertEqual(play.c4_winner(b), 2)

    def test_connect4_ai_takes_win_and_blocks(self):
        b = [[0] * play.C4_H for _ in range(play.C4_W)]
        for _ in range(3):
            play.c4_drop(b, 0, 2)
        self.assertEqual(play.c4_ai_move(b, 4), 0)
        b = [[0] * play.C4_H for _ in range(play.C4_W)]
        for _ in range(3):
            play.c4_drop(b, 6, 1)
        self.assertEqual(play.c4_ai_move(b, 4), 6)

    def test_connect4_full_column(self):
        run(play.cmd_connect4, "new", "easy")
        st = play.load("connect4")
        st["board"][0] = [1, 2, 1, 2, 1, 2]
        play.save("connect4", st)
        with self.assertRaises(play.GameError):
            run(play.cmd_connect4, "move", "1")

    def test_dungeon_floor_layout(self):
        for floor in (1, play.DG_FLOORS):
            fl = play.dg_new_floor(floor)
            kinds = list(fl["rooms"].values())
            self.assertEqual(len(kinds), play.DG_SIZE ** 2)
            self.assertEqual(kinds.count("boss" if floor == play.DG_FLOORS else "stairs"), 1)

    def test_dungeon_blocks_move_in_combat_and_wall(self):
        run(play.cmd_dungeon, "new")
        st = play.load("dungeon")
        st["map"]["pos"] = [0, 0]
        play.save("dungeon", st)
        with self.assertRaises(play.GameError):
            run(play.cmd_dungeon, "go", "n")
        st["mon"] = play.dg_spawn(1)
        play.save("dungeon", st)
        with self.assertRaises(play.GameError):
            run(play.cmd_dungeon, "go", "s")

    def test_dungeon_boss_kill_wins(self):
        run(play.cmd_dungeon, "new")
        st = play.load("dungeon")
        st["mon"] = play.dg_spawn(5, boss=True)
        st["mon"]["hp"] = 1
        play.save("dungeon", st)
        run(play.cmd_dungeon, "attack")
        self.assertEqual(play.load("dungeon")["done"], "win")


if __name__ == "__main__":
    unittest.main()
