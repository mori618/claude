# Claude とチャットで遊ぶゲーム集

このチャット上で、あなたと Claude の2人で遊べるゲーム集です。
遊びたいときは **「〇〇で遊ぼう」** と話しかけるだけ。Claude がルール説明から進行まで担当します。

## ゲーム一覧

| # | ゲーム | ジャンル | 所要時間 | ルール |
|---|--------|----------|----------|--------|
| 1 | ヒット＆ブロー | 数当て推理（攻守交代あり） | 5〜10分 | [games/hitblow.md](games/hitblow.md) |
| 2 | 星取りデュエル | 同時出しの心理戦カード | 5分 | [games/duel.md](games/duel.md) |
| 3 | 四目並べ | ボードゲーム（強さ3段階） | 5〜10分 | [games/connect4.md](games/connect4.md) |
| 4 | 灯火の迷宮 | ダンジョン探索RPG | 20〜40分 | [games/dungeon.md](games/dungeon.md) |
| 5 | 20の質問 | 質問推理（攻守交代あり） | 5〜10分 | [games/twenty-questions.md](games/twenty-questions.md) |
| 6 | 水平思考クイズ | 「はい／いいえ」で真相に迫る謎解き | 10〜20分 | [games/lateral.md](games/lateral.md) |
| 7 | 縛りしりとり | 言葉遊び | 5分〜 | [games/shiritori.md](games/shiritori.md) |
| 8 | 即興TRPG | ダイスで進む自由な物語 | 自由 | [games/trpg.md](games/trpg.md) |

## 公平性のしくみ

Claude は対戦相手と進行役を兼ねるので、「後出し」や「答えのすり替え」ができないようにしています。

- **乱数・盤面・勝敗判定** は `tools/play.py`（ゲームエンジン）が処理します。Claude の気分では決まりません。
- **隠し情報**（数当ての答え、同時出しの Claude の手、クイズの答え）は、あなたが手を出す**前に**封印され、
  封印ハッシュ（SHA-256）が表示されます。ゲーム終了時に答えと salt が公開されるので、
  下のコマンドでハッシュが一致することを確かめられます。

```bash
printf '%s' '<salt>:<答え>' | sha256sum
```

## エンジンを直接動かす

```bash
python3 tools/play.py help
```

```bash
python3 -m unittest discover -s tests
```

Python 3.9 以上・追加ライブラリ不要。進行中の状態は `.game_state/`（git 管理外）に保存されます。
