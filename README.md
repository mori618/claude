# Claude とチャットで遊ぶゲーム集

このチャット上で、あなたと Claude の2人で遊べるゲーム集です。
遊びたいときは **「〇〇で遊ぼう」** と話しかけるだけ。Claude がルール説明から進行まで担当します。

## ゲーム一覧

### 対戦（あなた vs Claude）

| ゲーム | ジャンル | 所要時間 | ルール |
|--------|----------|----------|--------|
| ヒット＆ブロー | 数当て推理（攻守交代あり） | 5〜10分 | [games/hitblow.md](games/hitblow.md) |
| 星取りデュエル | 同時出しの心理戦カード | 5分 | [games/duel.md](games/duel.md) |
| 四目並べ | ボードゲーム（強さ3段階） | 5〜10分 | [games/connect4.md](games/connect4.md) |
| リバーシ | ボードゲーム（強さ3段階） | 15〜20分 | [games/reversi.md](games/reversi.md) |
| 石取りゲーム | 必勝法を探す数理ゲーム | 3分 | [games/nim.md](games/nim.md) |
| 海戦ゲーム | 隠した艦隊を撃ち合う | 10分 | [games/kaisen.md](games/kaisen.md) |
| NGワード | 雑談しながら言わせ合う | 5〜10分 | [games/ng-word.md](games/ng-word.md) |
| 縛りしりとり | 言葉遊び | 5分〜 | [games/shiritori.md](games/shiritori.md) |
| 大喜利 | お題に面白く答える | 10分 | [games/oogiri.md](games/oogiri.md) |

### ひとりで挑戦（Claude は進行役）

| ゲーム | ジャンル | 所要時間 | ルール |
|--------|----------|----------|--------|
| 灯火の迷宮 | ダンジョン探索RPG | 20〜40分 | [games/dungeon.md](games/dungeon.md) |
| 地雷さがし | 推理パズル | 5〜10分 | [games/mines.md](games/mines.md) |
| ことば当て | ひらがな5文字の言葉を推理 | 5分 | [games/kotoba.md](games/kotoba.md) |

### カジノ（共通チップで賭ける）

チップ100枚から始めて、全種目で同じチップを増やしたり減らしたりできます。
くわしくは [games/casino.md](games/casino.md)。

| 分類 | 種目 |
|------|------|
| カード | ブラックジャック／ハイ＆ロー／バカラ／ポーカー |
| サイコロ | チンチロ／丁半／大小 |
| マシン・レース | ルーレット／スロット／競馬 |
| そのほか | ダブルアップ（勝った儲けを倍に挑戦）／借金／次回への引き継ぎコード |

リバーシや四目並べなど、**ほかのゲームの勝敗にもチップを賭けられます**。

### 推理・謎解き

| ゲーム | ジャンル | 所要時間 | ルール |
|--------|----------|----------|--------|
| 20の質問 | 質問推理（攻守交代あり） | 5〜10分 | [games/twenty-questions.md](games/twenty-questions.md) |
| 水平思考クイズ | 「はい／いいえ」で真相に迫る | 10〜20分 | [games/lateral.md](games/lateral.md) |
| 尋問ミステリー | 容疑者3人に質問して犯人を当てる | 15〜20分 | [games/mystery.md](games/mystery.md) |
| テキスト脱出ゲーム | 部屋を調べて謎を解く | 20〜30分 | [games/escape.md](games/escape.md) |
| うそつき豆知識 | 3つの豆知識から嘘を見抜く | 10分 | [games/usotsuki.md](games/usotsuki.md) |
| 絵文字クイズ | 絵文字からことわざなどを当てる | 10分 | [games/emoji-quiz.md](games/emoji-quiz.md) |

### 協力・物語

| ゲーム | ジャンル | 所要時間 | ルール |
|--------|----------|----------|--------|
| 以心伝心 | 同じ答えをそろえる協力ゲーム | 5分 | [games/ishin-denshin.md](games/ishin-denshin.md) |
| 即興TRPG | ダイスで進む自由な物語 | 自由 | [games/trpg.md](games/trpg.md) |

## 公平性のしくみ

Claude は対戦相手と進行役を兼ねるので、「後出し」や「答えのすり替え」ができないようにしています。

- **乱数・盤面・勝敗判定** は `tools/play.py`（ゲームエンジン）が処理します。Claude の気分では決まりません。
- **隠し情報**（数当てや言葉当ての答え、同時出しの Claude の手、敵艦や地雷の位置、クイズの答え）は、あなたが手を出す**前に**封印され、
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
