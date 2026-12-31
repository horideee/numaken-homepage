# ヌマケンHP 外部ファイル

- `schedule.json`: これからのライブ。日常更新はここだけ。`lives` に1件追加する。終わったライブは消さない（日本時間で翌日になると、自動でトップから消えて過去のライブに出る）。日付は必ず `date` を2026-12-29の形で入れる。
- 各ライブの「予約する」は `loader.js` が schedule.json の date/title/venue から自動で出す。ライブ名の入ったGoogleフォームが開く。フォームのライブ欄を作り直したら、`loader.js` の `entry.206652467` を新しい番号に直す。
- `top-content.html`: トップ本文（ライブ一覧以外）
- `top.css`: デザイン（スマホ表示含む）
- `loader.js`: Weebly側に置く読み込み役。top.css / top-content.html / schedule.json を取得して描画する。
- `words.json`: wordsページの一覧。1行が1件。`date` を書くと日付つきの行、書かないと一行だけの行になる。`note` は小さい説明、`"new": true` で「あたらしい」が付く。
- `words.css` / `words.js`: wordsページのデザインと、読み込み役
- `past.js`: 過去のライブ（past-live.html）の末尾に、終わったライブを schedule.json から出す。2026年12月23日までの分はWeeblyに直接書いてある。
- `hp-kazu.js`: HPがひらかれた数と、HPのプレーヤーで押された曲の数（https://numaken.goatcounter.com/）。`loader.js`、`words.js`、`past.js`、`music/page.js`、`senbazuru/loader.js`、フィールドフォークが読みこむ。Weeblyに直接書いたページ（about、仮埋葬のあとがきなど）は数えない。
- `index.html`: GitHub Pages単体プレビュー。題字とメニュー（home/music/words/about）はここにある。Weeblyでは元のヘッダーが出るので top-content.html には入れない。

Weeblyトップに入っているコード（2026-12-26に切替済み。普段は触らない）:

```html
<style>#numaken-content{min-height:100vh}#wsite-content .imageGallery,#wsite-content [class*="gallery"],#wsite-content [class*="Gallery"]{display:none!important}</style><div id="numaken-content"></div><script src="https://horideee.github.io/numaken-homepage/loader.js?v=2"></script>
```

words（words.html）:

```html
<style>#numaken-words{min-height:100vh}</style><div id="numaken-words"></div><script src="https://horideee.github.io/numaken-homepage/words.js"></script>
```

過去のライブ（past-live.html）の本文のすぐ下:

```html
<div id="numaken-past"></div><script src="https://horideee.github.io/numaken-homepage/past.js"></script>
```

ライブ追加例は schedule.json の既存1件を複製して date/md/yearWeekday/title/venue/details/flyer を書き換える。`flyer` はフライヤー画像のURL。画像は `flyers/` に入れて `https://horideee.github.io/numaken-homepage/flyers/ファイル名` と書く。無いときは `""`。反映はGitHub Pages側で通常1分程度。

`loader.js` を直したら `index.html` の `loader.js?v=` の数字を1つ上げる。Weebly側は、最大10分ほどで自然に新しくなる。ただし `top-content.html` と組で変えて古い版では動かないときは、Weeblyのコードの数字も上げて公開する。

## ライブ録音（live/）

ライブの録音を曲ごとに聴くページ。フォルダが一晩ぶんで、名前はライブの日付（`live/2026-12-18/`）。トップの「ワンマン『仮埋葬』」の段から入る。

- 音は2本。`zenhan.mp3`（休憩の前）と `kohan.mp3`（休憩の後）に、話も入れて切れ目なくつないである。「曲だけつづけて聴く」とトップ、musicページは、同じ音のなかで話のところを飛ばす（定住ボーイズと同じ作り）。
- いまどの曲かは時刻で決める。`index.html` の `const T=[…]` の `s`〜`e` が、そのなかの秒。
- 曲をはずすときは、音の2本からもその曲を切って作りなおし、`T` と `music/music.json` の時刻も入れなおす（作り方は手もとの「ライブ録音/道具/tsunagi/」）。急ぐときは、まず行を消せば一覧からは出なくなるが、音には残る。
- 歌、話、朗読はラインの録音だけ。客席の録音は、拍手のところにうすく足すだけ（演奏には重ねない。2026-12-31 本人）。
- 時間は切らない（2026-12-31 本人「無修正」）。外すのは、開演前、休憩、終演後の店のBGMだけ。いちばん終わりの拍手は客席の録音。いちばん頭の拍手6秒も客席の録音（2026-12-31 本人が選んだ始まり方）。式辞の前の話の8:30、客席の「おおー」約3秒と、4:12〜4:35のリスのところの客席の声も客席の録音（2026-12-31 本人）。
- 音量を区間ごとにそろえない。拍手だけの短い区間がヒスノイズごと大きく持ちあがり、曲の境で段差になる。増幅は前後の曲と同じにして、声のところだけなだらかに上げる。
- 録音のページは、パソコンのスペースキーで再生と停止（`live/kashi.js`。2026-12-31 本人）。`live/kashi.js` を直したら、両方のページの `kashi.js?v=` を上げる。
- 仮埋葬の録音は、音の部品を二つ（第1部と第2部）持ち、鳴っていないほうを先に読んでおく。別の曲の歌詞の行を押しても、その行だけを読む。曲目を押すときは `tobu`、曲の終わりや「次」は同じ部品のまま `load`（スマホの画面を消していても続くように）。
- 写真は押すと同じページで大きく出る（`#oki`）。元山さんの写真は「ここからの写真　Photo: Genki Motoyama」の線の下だけに置く。ほかの写真や映像の静止画は線の上へ。
- 録音のページのリンクは、どれも新しいタブでひらく（`<base target="_blank">`。演奏が途切れないように。2026-12-31 本人）。
- 音を差しかえたら、`index.html` と `music/music.json` のファイル名のうしろの `?v=` を上げる。
- 2本で約140MB。GitHub Pagesは全部で1GBまでなので、増やすときは置き場所を先に考える。GitHubに置けるのは1本100MBまで。
- 曲のあいだの話も入っている（2026-12-29 本人の希望）。休憩のBGMだけ切ってある。
- 仮埋葬のページの作りは定住ボーイズ「長いさよなら」にそろえてある（リピート、上の写真、イントロとアンコールの題、`en.`）。片方を直したら、もう片方も見る。総時間は、仮埋葬には出さない（休憩もあるので。2026-12-31 本人）。写真はGenki Motoyamaさんの撮影で、名前を必ず添える。
- 仮埋葬の曲目（`#list`）には、鳴らせるもの（曲、話、朗読）と「休憩」の一行だけを置く。物販、リンク、写真は挟まず、曲目の下にまとめる（2026-12-31 本人）。元山さんの写真には `Photo: Genki Motoyama` を必ず添える。
- 仮埋葬の歌詞は `live/2026-12-18/kashi.json` に題ごとに書く（形は定住ボーイズの `live/teiju/kashi.json` と同じ。題は `index.html` の `T` の `t` と同じ字にする）。文は本人の原稿とHPの歌詞ページから。HPの歌詞ページを直したら、ここも直す。朗読の式辞も同じ所に書き、「全文」を押すと開く。式辞を直すときは、HPの仮埋葬のページ（Weebly）も同じに直す。
- 仮埋葬の歌詞の行ごとの時刻は `live/2026-12-18/jikan.json`（形は定住ボーイズと同じ、秒は曲の始まりから）。曲の始まり（`T` の `s`）を動かしたら、時刻も同じだけずらす。
- 題の下の「▶ 聴く」（`#kiku`）は、下の「聴く／とめる」と同じ。イントロから鳴る（2027-01-01 本人が選んだ）。ふたつのページで同じ作り。
- 一曲へのリンクは、アドレスのうしろに `#5`（五つめの曲。朗読とアンコールの曲も数える）、`#w3`（三つめの話）。選んでひらくだけで、勝手には鳴らない。
- ひらかれた数と、押された曲の数は `live/kazu.js`（GoatCounter）。数は https://numaken.goatcounter.com/ で見る。「曲名（8割）」は、その曲が8割ぶん鳴った数（2027-01-01）。直したら、両方のページの `kazu.js?v=` を上げる。

### 定住ボーイズ「長いさよなら」（live/nagai-sayonara/）

トップの写真のすぐ下と、「仮埋葬」の段の上からリンクしている（2026-12-31 17時から、本人）。検索にも出す（2027-01-01 本人）。転送だけの `live/teiju/` は noindex のまま。

- ページは `live/nagai-sayonara/index.html`。音、写真、`nights.json` は `live/teiju/` に置いたまま（`<base>` で読む）。`live/teiju/` を開くと新しいほうへ移る。先に送ったアドレスなので消さない。
- `live/teiju/nights.json`: 1行が1回のライブ。`tracks` に曲を足すと、その日が聴けるようになる。音は `live/teiju/日付/` に置く。
- ラストライブの音は `all`（一晩を切れ目なくつないだ `live/teiju/2026-02-17/all.mp3`）で鳴らし、各曲の `s` がそのなかの始まりの秒。1曲ずつのmp3（`f`）は控え。`all` がない日は `f` で鳴る。音を直すときは `all.mp3` も作りなおす。
- 番号のかわりに文字を出すときは `n` に書く（アンコールは `"n": "en."`）。話に題を付けるときは `t` に書く（空なら「話」と出る）。
- 歌詞は `live/teiju/kashi.json` に題ごとに書く（行は `\n`、連のあいだは `\n\n`）。書いた曲だけ、曲の下に「歌詞」が出て、押すと開く。文は本人の原文から、ライブで歌っている形に合わせる（本人が直したところは、HPの歌詞ページとちがう）。録音の文字起こしからは書かない。
- 歌詞の行ごとの時刻は `live/teiju/jikan.json`（`"題":[[始,終,"行"],…]`、秒は曲の始まりから。紙より多くくりかえして歌った行は、4つめに `[[始,終],…]`）。行を押すとその時間に飛び、歌っている行にうすい灰色の印がつく（黄色は「派手すぎる」と本人、2026-12-31）。部品は `live/kashi.js`（録音のページで共通）。歌詞を直したら、時刻のほうの行も同じ文に直す（忘れても、その行の時刻は前後から割りふる）。
- 曲をはずすときは、`nights.json` からその曲を消し、mp3も消す（GitHubの履歴には残る）。
- 2026/12/30 からラストライブを聴かせるページ。題は「長いさよなら」（3本目の話の終わり「長いさよならになります」から）。`nights.json` の最後の日が主役になり、ほかの日はその下の「これまでのライブ」に並ぶ。写真は各日の `photos` に足す。`"u"` に元の投稿のアドレスを書くと、名前がリンクになる。Xの動画へのリンクは `douga` に `{"u":アドレス,"t":"〇〇さんのXから"}` で足す。 `"bangai":1` の日は日付の左に「番外編」と出し、一覧に出すが、回数に数えない（定住横丁）。`"x":[{"t","u"}]` は、その日の人へのリンク。

## 音源（music/）

トップの「音源と本」で、ライブ録音をそのまま聴けるところ。写真の下の「聴く」のボタンは、同じものを鳴らして、ここまで画面をすべらせる。

- `music/music.json`: 出す録音と曲。1曲が1行で、`t` 題、`f` 音のファイル（`dir` の中）、`d` 長さ、`s` 始まりの秒、`e` 終わりの秒、`kashi` 歌詞のページ。曲と朗読（追悼式辞も曲として扱う。2026-12-31 本人）だけで、話は入れない（話まで聴くのは `live/` のページ）。
- `music/index.html` と `page.js`: 音源だけのページ（https://horideee.github.io/numaken-homepage/music/ ）。Weeblyに置くときは、ページに `<div id="numaken-music"></div><script src="https://horideee.github.io/numaken-homepage/music/page.js"></script>` を入れる。
- `player.js` か `player.css` を直したら、`loader.js` と `page.js` の中の `?v=` を上げる。

## 日記本（hon/）

『墓穴と石　避難日記二〇二六』のページ（https://horideee.github.io/numaken-homepage/hon/ ）。トップの「音源と本」から入る。

- 文、値段、買い方は `hon/page.js` の中。「はじめに」と「あとがき」は本の原文のまま。会場で買えるライブは schedule.json から三つ自動で出る。
- `hyoshi.jpg` は表紙、`jitsu1.jpg` などは実物の写真、`p5.jpg` などは立ち読みのページ（`_s` は小さい画像）。
- BOOTHができたら、`page.js` の「準備中」をリンクに替える。
- Weeblyに置くときは `<div id="numaken-hon"></div><script src="https://horideee.github.io/numaken-homepage/hon/page.js"></script>`。

## CD（cd/）

『ローカルフォーク』のページ（https://horideee.github.io/numaken-homepage/cd/ ）。トップの「音源と本」と、musicページから入る。

- 値段と買い方は `cd/page.js`、試聴の曲は `cd/shicho.json`。`01.mp3`〜`03.mp3` は連の切れ目までの試聴、`04.mp3` は全曲。音を差しかえたら shicho.json の `f` に `?v=2` をつける。
- 歌詞カードの画像は、住所と人の名前が出ないページだけを使う。

## 覗き穴（nozoki/）

トップの黒い穴。毎日、日記の一節が変わる。手もAIもいらない。

- `nozoki/nozoki.json`: 穴に出る一節。`nikki` は日記（`d` 日付、`t` 文、`u` 元のページ）。1行が1件。足すときも消すときもここだけ直す。文は公開ずみのものを原文のまま。人の名前、亡くなった人、職場、恋愛、酒、政治の話は入れない。
- 日本時間の日付で決まる。何年か前の同じ月日の日記があればそれ、なければ別の日の日記。
- 穴の下の「いまの日記」は `.github/workflows/ima.yml` が3時間おきにはてなの新しい日記を見て、`nozoki/now.py` が拾った一文を `ima` ブランチの `ima.json` に置く。`nozoki/ok-words.txt` にある言葉だけでできた文しか出さない（知らない人名を出さないため）。
- 60日間だれもこのリポジトリを更新しないと、GitHubがこの自動更新を止める。そのときはActionsの画面で ima を有効に戻す。
- `nozoki.js` か `nozoki.css` を直したら、`loader.js` の中の `?v=` を上げる。

## 歌詞（kashi/）

覗き穴の下。歌詞が時計どおりに一行ずつ流れる。一周は約68分で、同じ時刻ならだれが見ても同じ行になる。手もAIもいらない。

- `kashi/kashi.json`: 流れる歌。1曲が1行。`title` 題、`u` 歌詞のページ、`s` 歌詞（連ごと、行ごと）。上から順に流れる。文はHPの歌詞ページの原文のまま。
- `hide` に書いた行は、流れには出ない（歌詞のページには残る）。いまは住所の行と、同級生の名前の行。
- `kashi.js` か `kashi.css` を直したら、`loader.js` の中の `?v=` を上げる。

## 歌の千羽鶴（utanosenbazuru.weebly.com）

`senbazuru/` に置いてある。2026-12-27 にWeeblyから移した。

- `senbazuru/schedule.json`: 次の回と出演者募集の日程。日常更新はここだけ。`rounds` に1件足す（`date` は2027-02-15の形、`no` は回、`md` は「2月15日（月）」）。`recruit: true` で「出演者募集中」と、その日付が入った出演申し込みフォームのボタンが出る。出演者が決まったら `cast` を書いて `recruit` を false にする。`time` `price` `flyer` `flyerAlt` は分かったら書く。日付が過ぎた回は自動で消える。一番近い回に「来場予約」ボタン（ヌマケンと共通の予約フォーム）が出る。
- `schedule.json` の `totals`: 「ここまでの道」の数字。ライブのあとに `done`（終わった回の数）、`cranes`（折り鶴の累計）、`yen`（投げ銭の累計）を直す。「越谷での回数 第◯回へ」は done+1 で自動。
- 出演者募集のビラは schedule.json の `recruitFlyer`。画像は `senbazuru/flyers/` に置き、`src` と `alt` を直す。募集中の回がなくなると自動で消える。
- `senbazuru/content.html`: サイトの本文（全ページ、ハッシュで切替）。回の記録・感想・合計の数字はここを直す。
- `senbazuru/photos.json`: 「能登の写真」ページ。1行が1枚。`file` は `senbazuru/photos/` の画像名（拡張子なし）、`w` `h` は大きい画像の縦横、`day` は撮った日（2025-01-02の形）、`place` は市町、`spot` は絵地図の場所の名前（地図にない場所なら書かない）、`caption` は説明（空でよい）。日か市町が変わるところで自動で段が分かれる。各回の `cover` はページ上の見出しに使う画像名。画像は1枚につき2つ、長辺1600pxの `名前.jpg` と640pxの `名前_s.jpg` を置く。撮影場所などのExif情報は消してから置く。
- `senbazuru/noto-map.svg`: 能登の絵地図。`data-spot` が photos.json の `spot` と対応し、押すとその写真が出る。
- `senbazuru/loader.js`: Weebly側の読み込み役。content.html と schedule.json を取って描画する。出演フォームの希望日欄は `entry.55016862`、予約フォームは `entry.206652467`。
- `senbazuru/weebly-original/`: 移す前のWeeblyのファイルの控え（使っていない）。

## フィールドフォーク（能登・越谷・千葉）

原本は https://github.com/field-folk/field-folk.github.io 。URLは https://field-folk.github.io/ 。千羽鶴のメニューとヌマケンの「読みもの」から入る。直し方はそちらの README.md を見る。

ここの `noto-koshigaya-chiba/index.html` は、前のアドレスから新しいほうへ飛ばすだけのもの。消さない。
