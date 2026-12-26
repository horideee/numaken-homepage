# ヌマケンHP 外部ファイル

- `schedule.json`: これからのライブ。日常更新はここだけ。`lives` に1件追加／削除する。
- `top-content.html`: トップ本文（ライブ一覧以外）
- `top.css`: デザイン（スマホ表示含む）
- `loader.js`: Weebly側に置く読み込み役。top.css / top-content.html / schedule.json を取得して描画する。
- `index.html`: GitHub Pages単体プレビュー

Weeblyトップへ入れるコード（切替時）:

```html
<div id="numaken-content"></div><script src="https://horideee.github.io/numaken-homepage/loader.js?v=1"></script>
```

ライブ追加例は schedule.json の既存1件を複製して date/md/yearWeekday/title/venue/details を書き換える。反映はGitHub Pages側で通常1分程度。
