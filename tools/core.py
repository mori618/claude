"""エンジン共通部品: 状態の保存、封印、乱数。"""
from __future__ import annotations

import hashlib
import json
import random
import secrets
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
