# ヌマケンHP 外部ファイル

- `schedule.json`: これからのライブ。日常更新はここだけ。`lives` に1件追加／削除する。
- `top-content.html`: トップ本文（ライブ一覧以外）
- `top.css`: デザイン（スマホ表示含む）
- `loader.js`: Weebly側に置く読み込み役。top.css / top-content.html / schedule.json を取得して描画する。
- `index.html`: GitHub Pages単体プレビュー。題字とメニュー（home/words/about）はここにある。Weeblyでは元のヘッダーが出るので top-content.html には入れない。

Weeblyトップに入っているコード（2026-12-26に切替済み。普段は触らない）:

```html
<style>#numaken-content{min-height:100vh}#wsite-content .imageGallery,#wsite-content [class*="gallery"],#wsite-content [class*="Gallery"]{display:none!important}</style><div id="numaken-content"></div><script src="https://horideee.github.io/numaken-homepage/loader.js?v=2"></script>
```

ライブ追加例は schedule.json の既存1件を複製して date/md/yearWeekday/title/venue/details/flyer を書き換える。`flyer` はフライヤー画像のURL。無いときは `""`。反映はGitHub Pages側で通常1分程度。

`loader.js` を直したときだけ、`index.html`（とWeeblyのコード）の `loader.js?v=` の数字を1つ上げる。上げないと古い版がブラウザに残って表示が崩れる。他のファイルは上げなくてよい。
