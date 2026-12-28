/**
 * 日記を書くページと、はてなブログ・GitHubの間の中継役（Google Apps Script）。
 * 鍵はここに書かない。「プロジェクトの設定 > スクリプト プロパティ」に入れる。
 *   HATENA_ENDPOINT  はてなの詳細設定にあるAtomPubのルートエンドポイント
 *   HATENA_KEY       はてなのAPIキー
 *   GITHUB_TOKEN     numaken-homepage だけに Contents の読み書きを許したトークン
 *   PASS             junbi を実行すると自動で入る合言葉
 */
var REPO = 'horideee/numaken-homepage';
var KOE_URL = 'https://horideee.github.io/numaken-homepage/koe/';

/** 最初に一回、これを実行する。つながりを確かめて、合言葉を出す。何も公開しない。 */
function junbi() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('PASS')) p.setProperty('PASS', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40));
  var n = listEntries_().length;
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO, { headers: ghHead_(), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('GitHubのトークンが合っていません（' + r.getResponseCode() + '）');
  console.log('はてな：日記が' + n + '件見えました\nGitHub：つながりました\n合言葉：' + p.getProperty('PASS'));
}

function doPost(e) {
  var out;
  try {
    var q = JSON.parse(e.postData.contents), pass = PropertiesService.getScriptProperties().getProperty('PASS');
    if (!pass || q.pass !== pass) out = { ok: false, code: 'pass', error: '合言葉がちがいます。もう一度入れてください。' };
    else if (q.action === 'list') out = { ok: true, entries: listEntries_() };
    else if (q.action === 'koe') out = { ok: true, url: putKoe_(q) };
    else if (q.action === 'save') out = saveEntry_(q);
    else throw new Error('知らない頼みごとです。');
  } catch (x) { out = { ok: false, error: String(x.message || x) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function prop_(k) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error('中継役の ' + k + ' が空です。');
  return v.trim();
}

/* ---- 声：GitHubに置く ---- */
function ghHead_() { return { Authorization: 'Bearer ' + prop_('GITHUB_TOKEN'), Accept: 'application/vnd.github+json' }; }
function putKoe_(q) {
  var ext = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/webm': 'webm' }[q.type];
  if (!ext || !/^[0-9a-f]{16}$/.test(q.id) || !q.data) throw new Error('声の形が合いません。');
  var name = q.id + '.' + ext;
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + '/contents/koe/' + name, {
    method: 'put', contentType: 'application/json', headers: ghHead_(), muteHttpExceptions: true,
    payload: JSON.stringify({ message: '日記の声を置く', content: q.data })
  });
  var c = r.getResponseCode();
  // 422は、前に送った同じ声がもう置いてあるとき
  if (c !== 201 && c !== 200 && !(c === 422 && /sha/.test(r.getContentText()))) throw new Error('声を置けませんでした（GitHub ' + c + '）');
  return KOE_URL + name;
}

/* ---- 日記：はてなへ ---- */
function hatena_(method, url, xml) {
  var root = prop_('HATENA_ENDPOINT').replace(/\/$/, '');
  var m = root.match(/^https:\/\/blog\.hatena\.ne\.jp\/([^\/]+)\/[^\/]+\/atom$/);
  if (!m) throw new Error('HATENA_ENDPOINT の形が合いません。');
  url = url || root + '/entry';
  if (url.indexOf(root + '/entry') !== 0) throw new Error('ほかのブログは触りません。');
  var o = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(m[1] + ':' + prop_('HATENA_KEY')) } };
  if (xml) { o.payload = xml; o.contentType = 'application/xml; charset=utf-8'; }
  var r = UrlFetchApp.fetch(url, o), c = r.getResponseCode();
  if (c === 401) throw new Error('はてなのAPIキーが合っていません。');
  if (c < 200 || c > 299) throw new Error('はてなから断られました（' + c + '）');
  return r.getContentText('UTF-8');
}
function esc_(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function unesc_(s) {
  var c = s.match(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/); if (c) return c[1];
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(lt|gt|quot|apos|amp));/gi, function (_, d, x, n) {
    return n ? { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()] : String.fromCodePoint(d ? +d : parseInt(x, 16));
  });
}
var CONTENT = /<content\b([^>]*)>([\s\S]*?)<\/content>/, TITLE = /<title\b[^>]*>([\s\S]*?)<\/title>|<title\b[^>]*\/>/;
function link_(x, rel) {
  var t = (x.match(/<link\b[^>]*>/g) || []).filter(function (l) { return l.indexOf('rel="' + rel + '"') > 0; })[0];
  return t ? unesc_(t.match(/href="([^"]*)"/)[1]) : '';
}
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function parse_(x) {
  var c = x.match(CONTENT), t = x.match(TITLE);
  if (!c || !t) throw new Error('はてなの日記を読み取れませんでした。');
  var html = unesc_(c[2]), title = unesc_(t[1] || '');
  return {
    edit: link_(x, 'edit'), url: link_(x, 'alternate'), title: title,
    draft: /<app:draft>\s*yes\s*<\/app:draft>/.test(x),
    html: /type="text\/html"/.test(c[1]) ? html : null, base: hash_(title + '\n' + html)
  };
}
function listEntries_() { return (hatena_('get').match(/<entry\b[\s\S]*?<\/entry>/g) || []).map(parse_); }

function saveEntry_(q) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (!/^[0-9a-f]{16}$/.test(q.id) || typeof q.html !== 'string' || typeof q.draft !== 'boolean') throw new Error('日記の形が合いません。');
    // 同じ日記を二度送っても、二つにならないようにする
    var props = PropertiesService.getScriptProperties(), last = JSON.parse(props.getProperty('LAST') || '{}');
    var again = last.id === q.id, edit = q.edit || (again && last.edit), res;
    if (edit) {
      var now = hatena_('get', edit), cur = parse_(now);
      if (cur.html === null) throw new Error('この日記は「見たまま」ではないので、直しません。');
      if (cur.base !== (again ? last.base : q.base)) throw new Error('はてなのほうで日記が変わっています。上書きしないで止めました。「日記一覧」から開き直してください。');
      // 題名、本文、下書きの印だけを入れかえ、日付やカテゴリーは元のまま返す
      var x = now.replace(/<hatena:formatted-content\b[\s\S]*?<\/hatena:formatted-content>/, '')
        .replace(TITLE, function () { return '<title>' + esc_(q.title) + '</title>'; })
        .replace(CONTENT, function () { return '<content type="text/html">' + esc_(q.html) + '</content>'; })
        .replace(/<app:draft>[\s\S]*?<\/app:draft>/, '<app:draft>' + (q.draft ? 'yes' : 'no') + '</app:draft>');
      res = hatena_('put', edit, x);
    } else {
      res = hatena_('post', null, '<?xml version="1.0" encoding="utf-8"?><entry xmlns="http://www.w3.org/2005/Atom" xmlns:app="http://www.w3.org/2007/app"><title>' + esc_(q.title) +
        '</title><content type="text/html">' + esc_(q.html) + '</content><app:control><app:draft>' + (q.draft ? 'yes' : 'no') + '</app:draft></app:control></entry>');
    }
    var r = parse_(res);
    props.setProperty('LAST', JSON.stringify({ id: q.id, edit: r.edit || edit, base: r.base }));
    return { ok: true, url: r.url, draft: r.draft };
  } finally { lock.releaseLock(); }
}
