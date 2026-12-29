# 峠レコード 開発メモ

スマートフォン向けの3Dレーシングゲーム。公開先は https://matsui1026.github.io/racing-game/ で、`main` に取り込むと自動で反映される。

## 進め方
- 利用者は iPhone から指示し、公開リンクで遊んで確かめる。返答は日本語で簡潔に。
- **`index.html` は生成物。直接編集しない。** `src/` を直し、`node tools/build.mjs` で作り直して、両方をコミットする。
- 変更後は `node tools/test/smoke.mjs` を実行する(ui・tilt・time を同時に実行、画像は `/tmp`、`OUT=` で変更可)。車・AI・性能調整を触ったら `node tools/test/cars.mjs` も実行する(全50台が8台レースを完走し、立ち往生しないこと)。操作を触ったら `node tools/test/touch.mjs`、ラリーや自由ドライブを触ったら `node tools/test/modes.mjs`(`rally`・`drive`・`cond` を個別に実行できる)も実行する。通信対戦や進行を触ったら `node tools/test/net.mjs` も実行する(模擬の仲介サーバーで2〜3画面をつなぐ。`race`・`drop`・`err` を個別に実行できる)。教習・どこまでも・追走・装い・写真・段位を触ったら `node tools/test/extra.mjs`(`school`・`rush`・`chase`・`look`)も実行する。道づくりを触ったら `node tools/test/make.mjs`(`draw`・`run`)、変わり種レース・腕だめし・逃げ切り・順番に遊ぶを触ったら `node tools/test/fun.mjs`(`race`・`trick`・`flee`・`turn`)も実行する。4コアの環境では、画面を開く検査を同時に4つより多く動かさない(遅れて失敗する)。見た目を変えたら画像を目で確認する。
- 実機の傾きセンサーと動作速度は、ここでは確認できない。確認できていないことはそう伝える。

## 構成(番号順に1つのスコープへ連結。外部依存は three.js 0.180 のみ)
| ファイル | 役割 |
| --- | --- |
| `00-core` `10-tracks` | 数学、コースの定義(`TRACKS`)と生成 |
| `12-terrain` | 地形の高さ(`makeTerrain`)と、道の外の地面・障害物(`FreeGround`)。描画と物理の両方が使う |
| `15-cars` | 車50台の諸元と形(`CARS`)。`odd: 1` は変わり種14台で、ふつうの相手選び(`CARS_N`)には出ない。挑戦状は配列の番号で車を指すので、**追加は末尾へ。並べ替えない** |
| `20-physics` | 改造(`PARTS`)、クラス分け(`CLASSES`)、走行の計算(120Hz固定)、AIの運転 |
| `28-balance` | 1周の予測(`lapEst`)と、速さをそろえる性能調整(`balanceTo`) |
| `30-race` | 順位、周回、脱落、補助、巻き戻し。描画に依存しない |
| `32-style` | 走りの評価(連鎖、倍率、秀・優・良・可)。描画に依存しない |
| `33-fun` | 変わり種レース12種(`FUNS`)。道具(`ITEMS`)、大きさ、重力、弾み。路面と重力は `applyFun(T, f)` で毎回元の値から掛け直す |
| `34-drive` | 自由ドライブの目印(スタンプ、ジャンプ台、荒野の競走)の配置と判定 |
| `35-rally` | ペースノート(`paceNotes`)と区間タイムの見積もり |
| `36-rush` `37-chase` `38-school` | どこまでも(流れる車と関門)、追走(2本制)、教習10課目(`LESSONS`)。計算のみ |
| `37b-flee` `38b-tricks` | 逃げ切り(`FLEE`、検問、囲まれ具合)、腕だめし6種(`TRICKS`、空港の滑走路が会場。目標は `trickTargets` が車ごとに計算)。計算のみ |
| `39-maker` | 道をつくる(指の線を道に直す計算、番号化)。道の id は `~` で始まり、中に道の全データが入る。道を引くときは `TRACKS.find` ではなく `trackOf(id)` を使う |
| `40-gfx` `45-nature` `50-world` `55-extras` | 画質(`QUAL`)、コースごとの光と色(`THEMES`)、空、草木、路面、建物 |
| `57-scenes` | 新しい6コースの景色(棚田、溶岩、提灯、花火など)と、自由ドライブの目印の絵 |
| `56-scenes2` `59b-funprops` | 第8版の6コースの景色、道具・検問・腕だめし会場の立体物(`{ root, step, dispose }` を `game.props` へ入れる) |
| `58-look` `59-props` | 装い(`FINISH`・`PATTERN` など、値段 `LOOK_P`、検査 `cleanLook`)、関門や停止線の門 |
| `61-oddcars` | 変わり種の車体(`BODY` の `odd` と `ODD` の描き手) |
| `60-carmodel` `70-fx` `80-audio` | 車体の形と塗装、煙や火花、音(すべて合成) |
| `85-data` | 保存データ、種目、賞金、難易度(`DIFFS`)、対戦の決まり(`RULES`)、出走表(`makeField`)、選手権、メダル |
| `87-tilt` `88-share` | 傾き操作、挑戦状リンクと結果カード |
| `86-net` | 通信対戦(仲介サーバー、WebRTC、部屋、時計合わせ、走行データの送受信、相手の車の動き `netStep`) |
| `89-progress` | 段位、今日の課題(`TASKS`)、走行手帳の印(`SEALS`) |
| `90-game` `92-replay` | 入力、カメラ、レースの進行、画質の自動調整、リプレイ |
| `93-modes` `97-modeui` | ラリーと自由ドライブの進行、その画面とHUD |
| `91b-funmodes` `98c-funui` | 変わり種レース・腕だめし・逃げ切りの進行と賞金、その画面とHUD、「順番に遊ぶ」(`ev.turn`。記録と賞金は動かさない) |
| `98b-makeui` | 道づくりの画面、道の一覧(`allRoads()`)、今日の道 |
| `91-newmodes` `94-photo` | 新しい3種目の進行と賞金、写真 |
| `98-newui` | ホーム、種目一覧、教習所、手帳、装い、写真の画面と、評価の表示 |
| `95-ui` `96-netui` `99-boot` | 画面とHUD、通信対戦の画面、起動 |
| `style.css` `shell.html` | 見た目、HTMLの外枠 |

## よくある調整
- 傾きの効き: `87-tilt` の `steer()`。`0.47` が最大舵角になる傾き(ラジアン)、`dead` が遊び。既定の感度は `85-data` の `tsens`
- 難しさ: `85-data` の `DIFFS`、`CHAPTERS` の `sk`(ライバルの速さ)
- 車の性能と形: `15-cars` の `CARS`。並び順(画面)は `85-data` の `CAR_ORDER`
- エンジン音: `80-audio` の `ENG`(車の `snd` が鍵)
- 改造費: `85-data` の `UP_K`(クラス別の倍率)

- 評価の厳しさ: `32-style` の `GRADES` と `gradeOf`(種目ごとの倍率)。タイム・ドリフト・ラリーは専用の目標があるので評価の印を出さない
- 追走の強さ: `91-newmodes` の `chaseEvent` の `sk`。決着の条件は `37-chase` の `CHASE`(合図の線 `PACE` までは間隔を保つ)
- どこまでもの時間: `36-rush` の `RUSH` と `rushGain`
- コース: `10-tracks` の `TRACKS` の**末尾へ**足す(挑戦状は番号で指す)。色は `40-gfx` の `THEMES`、画面の色は `95-ui` の `THEME_BG`、曲は `80-audio` の `SONGS`、相手は `85-data` の `BOSS`
- 道具レース: 道具の強さと時間は `33-fun` の `ITEM`、出やすさは `funPool`(後ろほど強い道具)
- 腕だめしの目標: `38b-tricks` の `TRICKS` の `sim`(その車の自動運転に対する倍率)か `tg`(固定)
- 逃げ切りの厳しさ: `37b-flee` の `FLEE` と `heat` の増え方。難易度の差は `91b-funmodes` の `funInit`
- 時刻と天気: `10-tracks` の `COND`、見え方は `40-gfx` の `themeFor`。ラリーの大会は `85-data` の `RALLIES`

- 通信対戦: 上限や待ち時間は `86-net` の `NET`、決まりは `NET_RULES`。送る項目を変えたら `NET.V` を上げる

## 約束事
- 通信で届いた値は必ず検査し(`cleanCar`、`cleanCfg`、`readState`)、名前は `esc()` を通して表示する。各端末は自分の車だけを計算し、相手の車を直接動かさない
- 座標は 前=(sinψ, cosψ)、右=(-cosψ, sinψ)。向きの更新は `psi -= r*dt`
- 保存キーは `touge-record-v1`。項目を増やすときは `DEFAULT_SAVE` に既定値を足し、既存の記録を壊さない
- 指の状態は、イベントのたびに `event.touches` から作り直す(`95-ui` の `touch()`)。押した・離したを数えて覚えると、離した知らせが消えたときにブレーキが残る
- 全車を最初から使える。お金は改造用。素材は手続き生成。実在メーカーの車名やロゴは使わない。色は道路標識の青・黄・赤・白
- 装いの値は保存・通信とも `cleanLook` を通す。鍵(f p c w …)の意味は変えない
- 縦(360×640、390×844)と横(844×390)の両方で崩れないこと
