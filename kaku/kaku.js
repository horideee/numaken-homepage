'use strict';
const $ = id => document.getElementById(id);
const ed = $('ed'), titleEl = $('title');
const MAX_SEC = 600;                       // 一本の録音は10分まで
const MAX_FILE = 900;                      // 外から貼る音は15分まで
let doc = null;                            // いま書いている日記 {id, edit, base, draft, title, html}
let caret = null, rec = null, busy = false;

/* ---------- この端末への保存 ---------- */
const dbp = new Promise((ok, ng) => {
  const r = indexedDB.open('kaku', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('koe'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error);
});
async function store(name, mode, f) {
  const t = (await dbp).transaction(name, mode), q = f(t.objectStore(name));
  return new Promise((ok, ng) => { t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ng(t.error); });
}
const get = (s, k) => store(s, 'readonly', o => o.get(k));
const put = (s, k, v) => store(s, 'readwrite', o => o.put(v, k));

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const state = s => { $('state').textContent = s || ''; };
const p2 = n => String(n).padStart(2, '0');

/* ---------- 窓 ---------- */
function ask(msg, { yes = 'OK', no = 'もどる', body = null } = {}) {
  return new Promise(ok => {
    const d = $('dlg');
    $('dlg-msg').textContent = msg;
    $('dlg-body').replaceChildren(...(body || []));
    $('dlg-yes').textContent = yes; $('dlg-yes').hidden = !yes;
    $('dlg-no').textContent = no; $('dlg-no').hidden = !no;
    const end = v => { d.oncancel = null; if (d.open) d.close(); ok(v); };
    $('dlg-yes').onclick = () => end(true);
    $('dlg-no').onclick = () => end(false);
    d.oncancel = e => { e.preventDefault(); end(false); };
    d.pick = end;
    if (d.open) d.close();
    d.showModal();
  });
}

/* ---------- 中継役との話 ---------- */
async function settings(force) {
  let s = await get('kv', 'settings');
  if (s && !force) return s;
  const mk = (t, id, v) => { const l = document.createElement('label'), i = document.createElement('input'); l.textContent = t; i.id = id; i.value = v || ''; i.autocapitalize = 'off'; i.autocomplete = 'off'; i.spellcheck = false; l.append(i); return l; };
  const ok = await ask('最初の一回だけの設定です。', { yes: '保存', body: [mk('中継役のアドレス', 's-url', s && s.url), mk('合言葉', 's-pass', s && s.pass)] });
  if (!ok) return null;
  s = { url: $('s-url').value.trim(), pass: $('s-pass').value.trim() };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(s.url) && !/^\/[\w-]+$/.test(s.url)) { await ask('アドレスは https://script.google.com/ で始まり /exec で終わるものを貼ってください。', { no: '' }); return settings(true); }
  await put('kv', 'settings', s);
  return s;
}
async function call(action, data) {
  const s = await settings();
  if (!s) throw new Error('設定がまだです。');
  let r;
  try {
    // text/plain にすると、Googleの中継役へそのまま届く
    r = await fetch(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...data, action, pass: s.pass }) });
    r = await r.json();
  } catch { throw new Error('つながりませんでした。書いたものと録音は、この端末に残っています。'); }
  if (!r.ok) {
    if (r.code === 'pass') { await store('kv', 'readwrite', o => o.delete('settings')); }
    throw new Error(r.error || 'うまくいきませんでした。');
  }
  return r;
}

/* ---------- 声の部品 ---------- */
const KOE = 'https://horideee.github.io/numaken-homepage/koe/';
/* id：この端末で録ったばかりの声。file：もう置いてある声。html：よその音声（中身を変えずに持っておく） */
function widget({ id, file, html, src, title = '', song, z }) {
  const w = document.createElement('span');
  w.className = 'koe'; w.contentEditable = 'false';
  if (id) w.dataset.koe = id; else if (file) w.dataset.file = file; else w.dataset.html = html;
  if (song) w.dataset.song = song === true ? '1' : song; // 1 は弾き語り、2 はまわりの音
  const a = document.createElement('audio');
  a.controls = true; a.preload = 'metadata'; a.src = src || KOE + file;
  const mk = (t, c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c; return b; };
  if (!html) {
    const n = document.createElement('input');
    n.type = 'text'; n.placeholder = '声の題名'; n.setAttribute('aria-label', '声の題名'); n.value = w.dataset.title = title; n.enterKeyHint = 'done';
    n.oninput = () => { w.dataset.title = n.value; };
    n.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); n.blur(); } };
    w.append(n);
  }
  w.append(a);
  if (!html) { const b = mk('文字', 'mj'); w.append(b); setMoji(w, z); }
  w.append(mk('移動', 'mv'), mk('消す', 'del'));
  return w;
}
/* 声の文字。z は [[[はじまる秒, 文], …], …段落] を縮めたもので、日記に出すアドレスの # のうしろに入れる */
function setMoji(w, z) {
  if (z) w.dataset.z = z; else delete w.dataset.z;
  const b = w.querySelector('.mj'); b.textContent = z ? '文字あり' : '文字'; b.classList.toggle('has', !!z);
}
async function pack(ps) {
  const b = new Uint8Array(await new Response(new Blob([JSON.stringify(ps)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(z) {
  const b = Uint8Array.from(atob(z.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
}
const plain = ps => ps.map(p => p.map(x => x[1]).join('')).join('\n\n');
/* 日記に出す、開け閉めできる文字 */
function mojiBox(w, file) {
  const d = document.createElement('details'), s = document.createElement('summary'), f = document.createElement('iframe');
  s.textContent = '文字で読む'; s.setAttribute('style', 'cursor:pointer;font-size:85%');
  f.setAttribute('src', `${KOE}m.html?k=${file}#${w.dataset.z}`); f.setAttribute('title', '声の文字');
  f.setAttribute('style', 'display:block;width:100%;max-width:480px;height:240px;border:0;margin:6px 0');
  d.append(s, f); return d;
}
ed.addEventListener('click', async e => {
  const b = e.target.closest('.mj'); if (!b || rec || busy || moving) return;
  const w = b.closest('.koe'), song = w.dataset.song === '1'; busy = true; lock(true);
  const sound = async () => {
    const own = w.dataset.koe && await get('koe', w.dataset.koe);
    return own ? [own.buf.slice(0), own.type] : [await fetch(w.querySelector('audio').src).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), 'audio/mp3'];
  };
  const lines = text => text.split(/\n{2,}/).map(p => p.match(/.+\n?/g) || [p]), len = () => w.querySelector('audio').duration || 3600;
  try {
    let old = w.dataset.z ? await unpack(w.dataset.z) : [], text = plain(old), ps = null, note = '', into = '';
    const mk = (t, id) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (id) b.id = id; return b; };
    // 渡す音は先に用意しておく。押してから読みに行くと、iPhoneでは共有の画面が開かない
    let file = null; const ready = sound().then(([buf, type]) => { file = namedFile(buf, type, w.dataset.title); });
    for (;;) {
      const t = document.createElement('textarea'); t.id = 'mj-t'; t.rows = 10; t.placeholder = song ? 'ここに詩を貼る' : 'ここに文字を貼る'; t.setAttribute('aria-label', '声の文字'); t.value = text;
      const g = mk('', 'mj-g'), e = mk('いつものGeminiへ、音を渡してやる', 'mj-h'), k = mk('「僕」「俺」をひらがなにする'), o = mk('よく使う言葉', 'mj-w'), n1 = mk('本文にも入れる（声も残す）', 'mj-both'), n2 = mk('本文にだけ入れる（声は消す）', 'mj-only'), c = mk('頼み文だけ、もう一度コピー', 'mj-c'), tip = document.createElement('div'); tip.id = 'mj-n'; tip.textContent = note; tip.hidden = c.hidden = !note;
      const see = () => { const none = !t.value.trim(); g.hidden = e.hidden = !none && !song; g.textContent = none ? 'Geminiで文字にする' : 'Geminiで歌と合わせる'; o.hidden = !none; n1.hidden = n2.hidden = none; k.hidden = kana(t.value) === t.value; };
      const tell = x => { tip.textContent = note = x; tip.hidden = c.hidden = false; };
      const h = await hint(), order = () => song ? orderSong(t.value.trim(), h) : orderTalk(h);
      const copy = () => navigator.clipboard.writeText(order()).then(() => true, () => false);
      k.onclick = () => { t.value = kana(t.value); see(); }; o.onclick = () => $('dlg').pick('words'); t.oninput = see; see();
      c.onclick = async () => { c.textContent = await copy() ? 'コピーしました' : 'コピーできませんでした'; };
      e.disabled = !file; ready.then(() => { e.disabled = false; }, () => tell('音を読めませんでした。電波のあるところで、開きなおしてください。'));
      e.onclick = () => handoff(file, order(), tell);
      g.onclick = () => $('dlg').pick('gem'); n1.onclick = () => $('dlg').pick('both'); n2.onclick = () => $('dlg').pick('only');
      const v = await ask(song ? '歌の詩。空にして保存すると、消えます。' : '声の文字。空にして保存すると、消えます。', { yes: '保存', body: [g, t, k, n1, n2, e, tip, c, o] });
      if (!v) return;
      text = t.value.replace(/\r/g, '').trim();
      if (v === 'words') { await editWords(); continue; }
      if (v === 'only' && !await ask('文を本文に入れて、声は日記から消しますか。声はもとにもどせません。', { yes: '声を消す' })) continue;
      if (v === 'both' || v === 'only') { into = v; break; }
      if (v !== 'gem') break;
      try {
        if (text) { const x = carry(old, lines(text), len()); if (await timeSong(x, ...await sound(), len())) { old = x; break; } }
        else { const x = song ? await hearSong(...await sound(), len()) : await hear(...await sound()); if (x) { old = x; text = plain(x); } }
      } catch (e) { if (!e.told) throw e; if (!e.halted) await ask(e.message, { no: '' }); }
      state('');
    }
    text = text.replace(/^```\w*\n|\n?```$/g, '').trim();
    if (into) { // 文を、声の下のふつうの本文にする
      const say = ((song && timed(text, len())) || lines(text)).map(p => p.map(x => typeof x === 'string' ? x : x[1]).join(''));
      caret = document.createRange(); caret.setStart(w, 0); put1(song ? say.flatMap(p => [...p.split('\n').filter(x => x.trim()), '']).slice(0, -1) : say.map(p => p.replace(/\n/g, '').trim()));
      if (into === 'only') {
        const box = w.closest('li') || block(w); w.remove();
        if (empty(box)) box.remove();
        gaps(); await save(); return;
      }
    }
    if (!text) setMoji(w, '');
    else if (song) {
      const got = timed(text, len()); // [00:12] のついた詩なら、時間に直してはずす
      setMoji(w, await pack(got || carry(old, lines(text), len())));
    } else {
      state('声と文字を合わせています');
      if (!w.dataset.song) ps = await fit(text, (await sound())[0]).catch(() => null); // まわりの音には時間をつけない
      setMoji(w, await pack(ps || text.split(/\n{2,}/).map(p => [[null, p]])));
    }
    await save();
  } catch { await ask('文字をつけられませんでした。電波のあるところで、もう一度ためしてください。', { no: '' }); }
  finally { busy = false; lock(false); state(''); }
});
const namedFile = (buf, type, title) => { const [x, t] = /mp4|m4a/.test(type) ? ['.m4a', 'audio/mp4'] : /webm/.test(type) ? ['.webm', 'audio/webm'] : ['.mp3', 'audio/mpeg']; return new File([buf], ((title || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) || '声') + x, { type: t }); };
/* 音と頼み文を、いつものGemini（別の窓かアプリ）へ渡す。押してすぐに呼ぶ */
async function handoff(file, order, tell) {
  const copied = navigator.clipboard.writeText(order).catch(() => {});
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    const sent = await navigator.share({ files: [file] }).then(() => true, e => e.name !== 'AbortError' && null);
    if (sent === false) return;
    if (sent) { await copied; tell('頼み文はコピーしてあります。Geminiに音をつけて、頼み文を貼って送ってください。返ってきた文を、上の欄に貼ります。'); return; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  const b = document.createElement('a'); b.href = 'https://gemini.google.com/app'; b.target = '_blank'; b.rel = 'noopener'; b.click();
  await copied; tell(`Geminiを開きました。ダウンロードに入った「${file.name}」をGeminiに入れ、コピーずみの頼み文を貼って送ってください。返ってきた文を、上の欄に貼ります。`);
}
/* いつものGeminiへの頼み文 */
const orderTalk = h => `つけた音は、日本語の話し声です。話した言葉を、そのまま文字に起こしてください。
・要約しない。言いかえない。きれいな書き言葉に直さない。「まあ」「なんか」「うーん」や言いなおしも、口調として残す。
・句読点をつける。人の言葉や会話は「」でくくる。
・話が変わるところで段落を分け、あいだを一行あける。
・聞きとれないところは、想像で埋めずに（聞きとれず）と書く。
・${RULE}${h}
返事は、起こした文字だけにしてください。前置きや説明はいりません。`;
const orderSong = (poem, h) => `つけた音は、日本語の弾き語りの歌です。${poem ? '下に、その詩があります。詩は一字も、改行も変えずに、' : '歌っている詩を文字に起こし、'}行の頭に、その行を歌いはじめる時刻を [00:12.5] の形でつけてください。
・前奏や間奏では、歌いだすまで待つ。くり返しの行は、歌われる順番どおりに合わせる。
${poem ? '・一行あけてあるところは、そのままあける。' : `・歌の息つぎで行を分ける。詩のまとまりの変わり目は、一行あける。行の終わりに句読点はつけない。
・聞きとれないところは、想像で埋めずに（聞きとれず）と書く。
・${RULE}${h}`}
返事は、時刻のついた詩だけにしてください。前置きや説明はいりません。${poem ? `\n\n${poem}` : ''}`;
/* 時刻のついた詩を読む。半分より多くの行に時刻がなければ、ふつうの詩とみなす */
function timed(text, len) {
  const T = /^\s*(?:[\[［(（]\s*([\d:：.]+)\s*[\]］)）]|(\d{1,2}[:：]\d{2}(?:\.\d+)?)(?=\s))\s*/;
  const ps = text.split(/\n{2,}/).map(p => p.split('\n').filter(x => x.trim()).map(l => { const m = l.match(T), t = m && sec((m[1] || m[2]).replace(/：/g, ':')); return t == null ? [null, l.trim()] : [t, l.replace(T, '').trim()]; }).filter(x => x[1])).filter(p => p.length);
  const rows = ps.flat(); if (rows.filter(x => x[0] != null).length * 2 <= rows.length) return null;
  ps.forEach(p => p.forEach((x, i) => { if (i < p.length - 1) x[1] += '\n'; }));
  sane(rows, len); return ps;
}
/* 詩を直しても、時間は残す。変わっていない行を目印にして、直した行は、もとの行の時間をつぐ。くり返しの行があるので、順番ごと見くらべる */
function carry(old, ps, len = 3600) {
  const a = old.flat(), b = ps.flat(), n = a.length, m = b.length, same = (i, j) => a[i][1].trim() === b[j].trim();
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = same(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const t = b.map(() => null);
  if (n === m && b.filter((x, i) => same(i, i)).length === L[0][0]) a.forEach((x, i) => { t[i] = x[0]; }); // 言葉を直しただけ
  else for (let i = 0, j = 0, i0 = 0, j0 = 0; ;) {
    const end = i >= n || j >= m;
    if (end || same(i, j)) { // 目印と目印のあいだ。行の数がおなじなら一行ずつ、ちがえば頭の行だけつぐ
      const i1 = end ? n : i, j1 = end ? m : j;
      if (i1 > i0) for (let k = j0; k < (i1 - i0 === j1 - j0 ? j1 : Math.min(j1, j0 + 1)); k++) t[k] = a[i0 + k - j0][0];
      if (end) break;
      t[j++] = a[i++][0]; i0 = i; j0 = j;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  let q = 0; const out = ps.map(p => p.map(x => [t[q++], x])); spread(out.flat(), true); out.flat().forEach(x => { if (x[0] > len - .5) x[0] = Math.max(0, len - .5); }); return out;
}
/* ---------- Gemini（鍵は本人のもの。この端末の中だけに置き、Googleにしか送らない） ---------- */
const GEM = 'https://generativelanguage.googleapis.com/v1beta/models/', MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'], WAIT = [4, 10];
const oops = m => Object.assign(new Error(m), { told: true });
async function gemKey() {
  let k = await get('kv', 'gemini'); if (k) return k;
  const l = document.createElement('label'), i = document.createElement('input'), a = document.createElement('a');
  l.textContent = 'Geminiの鍵'; i.id = 's-gem'; i.type = 'password'; i.autocomplete = 'off'; l.append(i);
  a.href = 'https://aistudio.google.com/apikey'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '鍵を作るページをひらく';
  if (!await ask('この端末で最初の一回だけ、Geminiの鍵を貼ってください。無料で作れます。', { yes: '保存', body: [a, l] })) return null;
  k = i.value.trim(); if (!k) return null;
  await put('kv', 'gemini', k); return k;
}
async function gemini(buf, type, prompt, schema) {
  if (buf.byteLength > 14e6) throw oops('この音は長すぎて、Geminiに送れません。');
  const key = await gemKey(); if (!key) return null;
  const data = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(new Blob([buf])); });
  return JSON.parse(await post(key, { contents: [{ parts: [{ inlineData: { mimeType: /webm|mp4|m4a/.exec(type || '') ? type.split(';')[0] : 'audio/mp3', data } }, { text: prompt }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: schema } }, s => { JSON.parse(s); }, { say: 'Geminiが聞いています', slow: 25 + buf.byteLength / 1e5, limit: 180, models: MODELS.slice(0, 2) }));
}
const QUICK = { thinkingConfig: { thinkingLevel: 'low' } }; // 長く考えこませない
let halt = null; // 待っているあいだだけ、やめるための関数が入る
$('b-halt').addEventListener('click', () => { if (halt) halt(); });
/* 少しずつ届く返事を読む。終わったら、まとめて届いたときと同じ形にして返す */
async function flow(r, show) {
  const rd = r.body.getReader(), td = new TextDecoder(); let rest = '', text = '', why;
  for (;;) {
    const { done, value } = await rd.read(); rest += done ? td.decode() + '\n' : td.decode(value, { stream: true });
    const ls = rest.split(/\r?\n/); rest = ls.pop();
    for (const l of ls) if (l.startsWith('data:')) {
      const c = (JSON.parse(l.slice(5)).candidates || [])[0]; if (!c) continue;
      const t = ((c.content && c.content.parts) || []).filter(x => !x.thought).map(x => x.text || '').join('');
      if (c.finishReason) why = c.finishReason; if (t) { text += t; show(text); }
    }
    if (done) return { candidates: [{ finishReason: why, content: { parts: [{ text }] } }] };
  }
}
/* Geminiに頼んで、返ってきた文を返す。check は、使える返事かを見る。
   show があれば、できた字から順に渡す。
   slow 秒たっても返事がなければ、ほかの型にも同時に頼み、先に返ってきたほうを使う。limit 秒であきらめる */
function post(key, what, check, { say, slow, limit, show, models = MODELS }) {
  const body = JSON.stringify(what), order = [...models, WAIT[0], ...models, WAIT[1], ...models], skip = new Set(), live = new Map(), timers = new Set();
  return new Promise((ok, no) => {
    let i = 0, over = false, last = 'busy', rest = false, first = null; const t0 = Date.now();
    const later = (f, s) => { const t = setTimeout(() => { timers.delete(t); if (!over) f(); }, s * 1000); timers.add(t); };
    const clock = setInterval(() => state(`${say} ${Math.floor((Date.now() - t0) / 1000)}秒`), 500); state(say); document.body.classList.add('asking');
    const end = f => { if (over) return; over = true; clearInterval(clock); timers.forEach(clearTimeout); live.forEach(c => c.abort()); halt = null; state(''); document.body.classList.remove('asking'); f(); };
    const fail = m => end(() => no(oops(m)));
    halt = () => end(() => no(Object.assign(oops('やめました。'), { halted: true })));
    const lost = () => fail(last === 'none' ? 'Geminiから文字が返ってきませんでした。もう一度ためしてください。' : last === 'spent' ? 'Geminiの無料で使える分を使いきったようです。時間をおいてためしてください。' : 'Geminiが混んでいて、返事がありませんでした。鍵は合っています。しばらくしてから、もう一度押してください。');
    later(lost, limit);
    const next = () => {
      if (skip.size === models.length) { if (!over) lost(); return; } // どれも、もう頼めない
      while (!over && !rest && i < order.length) {
        const m = order[i];
        if (typeof m === 'number') { if (live.size) return; i++; rest = true; later(() => { rest = false; next(); }, m); return; }
        i++; if (skip.has(m) || live.has(m)) continue;
        run(m); return;
      }
      if (!over && !rest && !live.size) lost();
    };
    const run = async m => {
      const c = new AbortController(); let moved = false; const go = () => { if (!moved && !over) { moved = true; next(); } };
      live.set(m, c); later(go, slow);
      let r, j; try { r = await fetch(GEM + m + (show ? ':streamGenerateContent?alt=sse' : ':generateContent'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: c.signal }); j = show && r.ok ? await flow(r, t => { if (over || (first && first !== m)) return; if (!first) { first = m; moved = true; live.forEach((x, k) => { if (k !== m) x.abort(); }); } show(t); }) : await r.json(); } catch { r = null; }
      live.delete(m); if (over || (first && first !== m)) return; // 先に話しはじめたほうだけを使う
      if (!r) { if (!live.size) fail('Geminiにつながりませんでした。電波のあるところで、もう一度ためしてください。'); return; }
      if (r.ok) {
        const a = (j.candidates || [])[0], out = a && a.content && (a.content.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
        try { if (a.finishReason !== 'STOP') throw 0; check(out); end(() => ok(out)); return; } catch { last = 'none'; skip.add(m); if (first === m) { first = null; show(''); moved = false; } }
      } else if ([404, 429, 500, 503, 504].includes(r.status)) {
        if (r.status === 404 || r.status === 429) skip.add(m); // 使えない、使いきった
        last = r.status === 429 ? 'spent' : 'busy';
      } else if (r.status === 401 || r.status === 403 || /API_KEY|API key/.test(JSON.stringify(j.error || ''))) {
        await store('kv', 'readwrite', o => o.delete('gemini')); fail('Geminiの鍵がちがうようです。もう一度押して、鍵を貼りなおしてください。'); return;
      } else { fail(`Geminiがうまく動きませんでした（${r.status}）。`); return; }
      if (moved) { if (!live.size) next(); } else go();
    };
    next();
  });
}
const S = (type, more) => ({ type, ...more }), STR = S('STRING'), list = items => S('ARRAY', { items });
const kana = t => t.replace(/([公下忠従]僕)|僕/g, (m, x) => x || 'ぼく').replace(/俺/g, 'おれ');
const RULE = '一人称の「僕」「俺」は、かならずひらがなで「ぼく」「おれ」と書く。言っていない言葉は足さない。';
/* よく使う言葉。声といっしょにGeminiへ渡す。直したものはこの端末に残る */
const WORDS = ['能登（のと）', '珠洲（すず）', '飯田町（いいだまち）', '千羽鶴（せんばづる）', '歌の千羽鶴', '越谷（こしがや）', 'ごりごりハウス', '沼田謙二朗（ぬまたけんじろう）', 'ヌマケン', 'ホリデーくん', 'ローカルフォーク', 'サイレンスゲリラ', 'フィールドフォーク', '定住ボーイズ', '仮埋葬（かりまいそう）', '避難日記', 'はてなブログ', 'Gemini（ジェミニ）', 'Claude（クロード）'].join('\n');
const words = async () => await get('kv', 'words') ?? WORDS;
async function editWords() {
  const t = document.createElement('textarea'); t.id = 'wd-t'; t.rows = 12; t.value = await words(); t.setAttribute('aria-label', 'よく使う言葉');
  if (await ask('よく使う言葉。一行に一つ。まちがえやすいものは、（ ）に読みを入れてください。', { yes: '保存', body: [t] })) await put('kv', 'words', t.value.trim());
}
const hint = async () => { const w = (await words()).split('\n').map(x => x.trim()).filter(Boolean); return w.length ? `
・つぎの言葉がよく出てくる。（ ）の中は読み。音が近く、話の流れに合うときは、この字で書く。読みは書かない。言っていないのに入れない。
${w.join('、')}` : ''; };
/* しゃべり：段落の並び */
async function hear(buf, type) {
  const r = await gemini(buf, type, `日本語の話し声です。話した言葉を、そのまま文字にしてください。
・要約しない。言いかえない。きれいな書き言葉に直さない。「まあ」「なんか」「うーん」や言いなおしも、口調として残す。
・句読点をつける。人の言葉や会話は「」でくくる。
・話が変わるところで段落を分ける。
・聞きとれないところは、想像で埋めずに（聞きとれず）と書く。
・${RULE}${await hint()}`, S('OBJECT', { properties: { paragraphs: list(STR) }, required: ['paragraphs'] }));
  if (!r) return null;
  const p = (r.paragraphs || []).map(x => kana(String(x)).trim()).filter(Boolean); if (!p.length) throw oops('しゃべっている声が見つかりませんでした。');
  return p.map(x => [[null, x]]);
}
/* ---------- 相談：いま書いている日記を読ませて話す。日記に入れるAIの文は、それとわかる引用にする ---------- */
async function reading() { // 日記を文字だけにする。声は、題名と文字起こしに
  const c = ed.cloneNode(true);
  for (const w of c.querySelectorAll('.koe')) w.replaceWith(`\n［声「${w.dataset.title || '題名なし'}」${w.dataset.z ? '：' + plain(await unpack(w.dataset.z).catch(() => [])) : ''}］\n`);
  for (const e of c.querySelectorAll('li')) e.prepend('・');
  for (const e of c.querySelectorAll('li,p,h1,h2,h3,h4,h5,h6,blockquote,div')) e.append('\n');
  return `${titleEl.value}\n${c.textContent.replace(/\n{3,}/g, '\n\n').trim() || '（まだ何も書いていない）'}`;
}
const ASKME = 'この日記を読んで、ぼくに質問して。', READ = 'この日記を読んで、どう思う？', MORE = 'つづけて。', AUTO = [ASKME, READ, MORE];
const tidy = t => kana(t.replace(/\*\*/g, '').trim());
async function answer(key, msgs, show) {
  const sys = `あなたは、ミュージシャン沼田謙二朗の公開日記の相談相手です。いま書いている途中の日記を、下に載せます。
・日記に書いてあることをよく読み、その人の言葉を短く引いて、具体的に答える。
・ほめるだけ、励ますだけ、きれいにまとめるだけの返事はしない。弱いところは率直に言い、どう直せるかも言う。
・質問を頼まれたら、一度に一つだけ聞く。だれが、どこで、何を言ったか、何が見えたか、など、書いてある場面のつづきを思い出せる質問にする。答えが返ってきたら、短く受けて、次の質問を一つ。
・日記の文を代わりに書くのは、頼まれたときだけ。前向きな結論や教訓をつけ足さない。
・知らないこと、日記から分からないことは、分からないと言う。作り話をしない。
・話し言葉で、ふつうは三、四文。記号の飾り（*や#）は使わない。${RULE}${await hint()}

【いま書いている日記】
${await reading()}`;
  return tidy(await post(key, { systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(m => ({ role: m.me ? 'user' : 'model', parts: [{ text: m.text }] })), generationConfig: QUICK }, s => { if (!s.trim()) throw 0; }, { say: '読んでいます', slow: 7, limit: 60, show: t => show(tidy(t)) }));
}
$('b-ai').addEventListener('click', async () => {
  if (rec || busy || moving) return;
  busy = true; lock(true); let put = null;
  try {
    const key = await gemKey(); if (!key) return;
    let t = await get('kv', 'talk'); if (!t || t.day !== titleEl.value) t = { day: titleEl.value, msgs: [] }; // 日記ごとに一つ
    const mk = (tag, c, x) => { const e = document.createElement(tag); if (c) e.className = c; if (x) e.textContent = x; if (tag === 'button') e.type = 'button'; return e; };
    const log = mk('div', 'log'), box = mk('textarea'), go = mk('button', 'main', '送る'), q = mk('button', '', '質問して'), clear = mk('button', '', 'はじめから'), row = mk('div', 'say');
    box.id = 'ai-t'; box.rows = 2; box.placeholder = '相談したいこと、質問の答え'; box.setAttribute('aria-label', '相談'); go.id = 'ai-go'; q.id = 'ai-q'; log.setAttribute('role', 'log');
    row.append(q, clear, go); let wait = false;
    const draw = why => {
      log.replaceChildren(...(t.msgs.length ? t.msgs.map(m => {
        const e = mk('div', m.me ? 'me' : 'ai'), x = mk('div', '', m.text); e.append(x);
        if (!AUTO.includes(m.text)) { const b = mk('button', 'in', '日記に入れる'); b.onclick = () => { if (!wait) $('dlg').pick({ put: m.text, ai: !m.me }); }; e.append(b); }
        return e;
      }) : [mk('div', 'ai', 'いま書いている日記を読んで答えます。「質問して」を押すと、日記のことを聞きます。何も書かずに「送る」と、感想を言います。日記の文は、Googleへ送られます。')]));
      if (wait || why) log.append(mk('div', 'ai wait', why || '読んでいます…'));
      go.textContent = wait ? 'やめる' : '送る'; q.disabled = clear.disabled = wait; clear.hidden = !t.msgs.length; log.scrollTop = log.scrollHeight;
    };
    const say = async text => {
      if (wait || !text) return;
      wait = true; t.msgs.push({ me: true, text }); box.value = ''; draw();
      let why = '';
      try { t.msgs.push({ text: await answer(key, t.msgs.slice(-30), x => { const e = log.lastElementChild; e.classList.toggle('wait', !x); const end = log.scrollHeight - log.scrollTop - log.clientHeight < 40; e.textContent = x || '読んでいます…'; if (end) log.scrollTop = log.scrollHeight; }) }); await store('kv', 'readwrite', o => o.put(t, 'talk')); }
      catch (e) { t.msgs.pop(); if (!AUTO.includes(text)) box.value = text; why = e.halted ? '' : e.told ? e.message : 'うまくいきませんでした。もう一度ためしてください。'; }
      wait = false; state(''); draw(why);
    };
    go.onclick = () => wait ? halt && halt() : say(box.value.trim() || (t.msgs.length ? MORE : READ)); // 空のままなら、感想か、話のつづき
    q.onclick = () => say(ASKME);
    box.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) { e.preventDefault(); go.click(); } };
    clear.onclick = async () => { t.msgs = []; draw(); await store('kv', 'readwrite', o => o.delete('talk')); };
    draw(); $('dlg').classList.add('sodan');
    const done = ask('相談', { yes: '', no: 'とじる', body: [log, box, row] }); log.scrollTop = log.scrollHeight;
    const v = await done; if (wait && halt) halt(); if (v && v.put) put = v;
  } catch { ask('相談をひらけませんでした。', { no: '' }); }
  finally { $('dlg').classList.remove('sodan'); busy = false; lock(false); state(''); }
  if (put) {
    const ps = put.put.split(/\n+/).map(x => x.trim()).filter(Boolean);
    if (put.ai) putAi(ps); else put1(ps);
    await save();
  }
});
/* AIの文は「Gemini：」をつけた引用にして、書いているかたまりの下に入れる */
function putAi(ps) {
  const q = document.createElement('blockquote'), at = caret && ed.contains(caret.endContainer) && caret.endContainer !== ed ? block(caret.endContainer) : null;
  ps.forEach((t, i) => { const p = document.createElement('p'); if (!i) { const b = document.createElement('strong'); b.textContent = 'Gemini：'; p.append(b); } p.append(t); q.append(p); });
  const ref = at || ed.lastElementChild; if (ref) ref.after(q); else ed.append(q);
  if (ref && ref.tagName === 'P' && empty(ref)) ref.remove();
  let n = q.nextElementSibling; if (!n || !empty(n)) { n = document.createElement('p'); n.append(document.createElement('br')); q.after(n); n.dataset.gap = '1'; } // 続きを書く行。書かなければ送らない
  ed.focus({ preventScroll: true }); setCaret(n); gaps(); q.scrollIntoView({ block: 'center' });
}
/* 歌：詩を起こす */
const sec = t => { const m = String(t ?? '').match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/); return m ? (+m[1] || 0) * 3600 + m[2] * 60 + +m[3] : null; };
async function hearSong(buf, type, len) {
  const r = await gemini(buf, type, `日本語の弾き語りの歌です。歌っている詩を文字にしてください。
・歌の息つぎで行を分ける。伴奏だけのところや、詩のまとまりの変わり目で連を分ける。
・行の終わりに句読点はつけない。くり返しも、歌ったとおりに書く。
・time には、その行を歌いはじめる時刻を MM:SS.s の形で書く。
・聞きとれないところは、想像で埋めずに（聞きとれず）と書く。
・${RULE}${await hint()}`, S('OBJECT', { properties: { stanzas: list(S('OBJECT', { properties: { lines: list(S('OBJECT', { properties: { time: STR, text: STR }, required: ['time', 'text'] })) }, required: ['lines'] })) }, required: ['stanzas'] }));
  if (!r) return null;
  const ps = (r.stanzas || []).map(p => (p.lines || []).filter(x => String(x.text || '').trim()).map((x, i, a) => [sec(x.time), kana(String(x.text)).trim() + (i < a.length - 1 ? '\n' : '')])).filter(p => p.length);
  if (!ps.length) throw oops('歌っている声が見つかりませんでした。');
  sane(ps.flat(), len); return ps;
}
/* 歌：できている詩に、歌いはじめる時間だけをつける。詩は一字も変えない */
async function timeSong(ps, buf, type, len) {
  const rows = ps.flat();
  const r = await gemini(buf, type, `日本語の弾き語りの歌と、その詩です。詩の行ごとに、歌いはじめる時刻を聞いて MM:SS.s の形で答えてください。n は行の番号です。
・前奏や間奏では、歌いだすまで待つ。くり返しの行は、歌われる順番どおりに合わせる。
・歌われていない行は、答えに入れない。
${rows.map((x, i) => `${i + 1}: ${x[1].trim()}`).join('\n')}`, S('OBJECT', { properties: { lines: list(S('OBJECT', { properties: { n: S('INTEGER'), time: STR }, required: ['n', 'time'] })) }, required: ['lines'] }));
  if (!r) return false;
  rows.forEach(x => { x[0] = null; });
  for (const x of r.lines || []) if (rows[x.n - 1]) rows[x.n - 1][0] = sec(x.time);
  sane(rows, len);
  if (!rows.some(x => x[0] != null)) throw oops('歌と詩を、うまく合わせられませんでした。詩だけつけておきます。');
  return true;
}
/* 順番が前後した時間と、歌より長い時間は捨てる。いちばん多く残る並びをえらぶ */
function sane(rows, len) {
  const c = rows.filter(x => { if (x[0] == null || x[0] >= len) x[0] = null; return x[0] != null; }), best = c.map(() => 1), from = c.map(() => -1);
  let end = -1;
  c.forEach((x, i) => { for (let j = 0; j < i; j++) if (c[j][0] < x[0] && best[j] + 1 > best[i]) { best[i] = best[j] + 1; from[i] = j; } if (end < 0 || best[i] > best[end]) end = i; });
  const keep = new Set(); for (; end >= 0; end = from[end]) keep.add(c[end]);
  c.forEach(x => { if (!keep.has(x)) x[0] = null; });
  spread(rows);
}
/* 前後の行の時間がわかっていれば、あいだの行は字の長さで割りふる。ends なら、頭と終わりの行も、ほかの行の速さから見当をつける */
function spread(rows, ends) {
  const at = rows.flatMap((x, i) => x[0] == null ? [] : [i]), sum = (a, b) => rows.slice(a, b).reduce((w, x) => w + weight(x[1]), 0), r = t => Math.round(t * 10) / 10;
  if (!at.length) return;
  const f = at[0], z = at[at.length - 1], pace = z > f ? (rows[z][0] - rows[f][0]) / sum(f, z) : .3;
  for (let n = 1; n < at.length; n++) {
    const i = at[n - 1], e = at[n], a = rows[i][0], d = rows[e][0] - a, W = sum(i, e);
    for (let k = i + 1; k < e; k++) rows[k][0] = r(a + d * sum(i, k) / W);
  }
  if (!ends) return;
  for (let k = f - 1; k >= 0; k--) rows[k][0] = r(Math.max(0, rows[f][0] - pace * sum(k, f)));
  for (let k = z + 1; k < rows.length; k++) rows[k][0] = r(rows[z][0] + pace * sum(z, k));
}
/* 文を短く切って、声の切れ目に合わせる。声の長さと文の長さがいちばん釣り合う切り方を選ぶ */
function phrases(p) {
  const out = []; let x = '', deep = 0;
  const words = s => s.replace(/[。！？!?、…\n\s」』「『（）()]/g, '').length;
  for (let i = 0; i < p.length; i++) {
    const c = p[i]; x += c;
    if (/[「『（(]/.test(c)) deep++; else if (/[」』）)]/.test(c)) deep = Math.max(0, deep - 1);
    if (/[。！？!?、…\n]/.test(p[i + 1] || '') || /[」』）)]/.test(p[i + 1] || '')) continue; // 句読点と閉じ括弧は前の文につける
    // 括弧の中の「、」では切らない。短すぎるもの（「まあ、」など）は、つぎとつなぐ
    const stop = /[。！？!?…\n][」』）)]*$/.test(x);
    if ((stop && (!deep || x.length > 30) || (/、$/.test(x) && !deep && words(x) > 2)) && words(x) > 1) { out.push(x); x = ''; }
  }
  if (x) { if (words(x) || !out.length) out.push(x); else out[out.length - 1] += x; }
  return out;
}
const weight = s => { let w = 0; for (const c of s) w += /[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(c) ? .2 : /[ぁ-んァ-ヶー]/.test(c) ? 1 : /[一-龠々]/.test(c) ? 1.8 : /[0-9０-９]/.test(c) ? 2 : /[A-Za-z]/.test(c) ? .8 : 0; return Math.max(.5, w); };
async function fit(text, buf) {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let c; for (const r of [8000, 22050, 44100]) try { c = new O(1, 1, r); break; } catch { /* 次の細かさで */ }
  const a = await c.decodeAudioData(buf);
  return align(text, a.getChannelData(0), a.sampleRate);
}
function align(text, d, rate) {
  const F = .02, n = Math.round(rate * F), v = [];
  for (let i = 0; i + n <= d.length; i += n) { let x = 0; for (let j = i; j < i + n; j++) x += d[j] * d[j]; v.push(Math.sqrt(x / n)); }
  const s = [...v].sort((x, y) => x - y), floor = Math.max(s[Math.floor(v.length * .92)] * .07, s[Math.floor(v.length * .05)] * 2);
  const on = v.map(x => x > floor);
  // V[i]：i までに声が出ていた長さ。切れ目の候補は、黙ったあとの出だしと、声の途中の0.3秒ごと
  const V = [0]; for (const x of on) V.push(V[V.length - 1] + (x ? F : 0));
  const cand = []; let quiet = 9, begun = false;
  on.forEach((x, i) => {
    if (x) { if (quiet >= .12 || !begun) cand.push([i, begun ? quiet : 9]); else if (i % 15 === 0) cand.push([i, 0]); quiet = 0; begun = true; } else quiet += F;
  });
  if (!cand.length) throw new Error('声がない');
  const ps = text.split(/\n{2,}/).map(phrases), seg = ps.flat(), last = ps.map(p => p.length); { let q = 0; last.forEach((x, i) => { q += x; last[i] = q; }); }
  const w = seg.map(weight), W = w.reduce((x, y) => x + y, 0), all = V[V.length - 1], per = all / W;
  const reach = Math.max(12, all * .12); // 平均の速さからのずれは、ここまで許す
  let acc = 0, prev = [{ c: 0, j: 0, from: null }];
  const back = [];
  for (let i = 1; i < seg.length; i++) { // i 番目の文が始まる場所を決める
    acc += w[i - 1]; const want = acc * per, e = w[i - 1] * per, end = seg[i - 1], big = last.includes(i) ? 2 : /[。！？!?\n]/.test(end) ? 1.4 : .7, cur = [];
    for (let j = 1; j < cand.length; j++) {
      const [f, q] = cand[j]; if (Math.abs(V[f] - want) > reach) continue;
      const gap = q ? big * Math.max(0, 1 - q / (big > 1 ? .7 : .35)) : big * 2.2; let b = null;
      for (const p of prev) {
        if (p.j >= j) break;
        const u = V[f] - V[cand[p.j][0]]; if (u < e * .3 || u > e * 3 + .6) continue;
        const l = Math.log((u + .15) / (e + .15)), x = p.c + l * l * 3 * Math.min(2, .5 + e / 2) + gap; if (!b || x < b.c) b = { c: x, j, from: p };
      }
      if (b) cur.push(b);
    }
    if (!cur.length) return plan(ps, w, V, per); // うまく合わないときは、長さの割合で
    prev = cur; back.push(cur);
  }
  let best = null; for (const p of prev) { const u = all - V[cand[p.j][0]], e = w[w.length - 1] * per, l = Math.log((u + .15) / (e + .15)), x = p.c + l * l * 3; if (!best || x < best.x) best = { x, p }; }
  const t = []; for (let p = best.p; p; p = p.from) t.unshift(cand[p.j][0] * F);
  let q = 0; return ps.map((p, i) => p.map(x => [Math.round(t[q++] * 10) / 10, x]));
}
function plan(ps, w, V, per) {
  let acc = 0, i = 0, q = 0;
  return ps.map(p => p.map(x => { while (i < V.length - 1 && V[i] < acc * per) i++; acc += w[q++]; return [Math.round(i * .2) / 10, x]; }));
}
/* 日記に出す再生の形。見た目は koe/p.html を直せば、前の日記も全部変わる */
function player(w, file) {
  const f = document.createElement('iframe'), t = (w.dataset.title || '').trim(), song = w.dataset.song;
  f.setAttribute('src', `${KOE}p.html?k=${file}${t ? '&t=' + encodeURIComponent(t) : ''}${song ? '&s=' + song : ''}`);
  f.setAttribute('title', t || '声');
  f.setAttribute('style', `display:block;width:100%;max-width:480px;height:${110 + (t ? 28 : 0)}px;border:0;margin:8px 0`);
  return f;
}
ed.addEventListener('click', async e => {
  const b = e.target.closest('.del');
  if (!b || rec || busy || moving) return;
  if (await ask('この声を消しますか。', { yes: '消す' })) { b.closest('.koe').remove(); gaps(); save(); }
});

/* 移動：「移動」を押してから、置きたい行を押す。その行の下に入る。題名を押すと一番上 */
let moving = null;
function move(w) {
  moving = w; document.activeElement.blur();
  ed.contentEditable = 'false'; titleEl.readOnly = true; lock(true);
  w.classList.add('going'); document.body.classList.add('moving');
  $('tools').hidden = true; $('mvbar').hidden = false;
}
function moved(to) {
  const w = moving; if (!w) return; moving = null;
  w.classList.remove('going'); if (!w.className) w.className = 'koe';
  document.body.classList.remove('moving');
  $('tools').hidden = false; $('mvbar').hidden = true;
  ed.contentEditable = 'true'; titleEl.readOnly = false; lock(false);
  if (!to || w.contains(to)) return;
  const from = w.closest('li') || block(w);
  const line = to !== titleEl && (to.closest('li') || block(to));
  if (line === from && !textAfter(w, from)) return;
  if (!line || isHead(line) || !/^(LI|P|DIV)$/.test(line.tagName)) {
    const p = document.createElement('p'); p.append(w);
    if (line) line.after(p); else ed.prepend(p);
  } else {
    if (empty(line)) line.replaceChildren(w); else line.append(w);
  }
  // 声だけの行だったら、抜けたあとの空の行を残さない
  if (from !== line && empty(from)) { const u = from.parentNode; from.remove(); if (u !== ed && !u.children.length) u.remove(); }
  caret = null; gaps(); w.scrollIntoView({ block: 'nearest' }); save();
}
document.addEventListener('click', e => {
  const m = !moving && e.target.closest('.mv');
  if (m) { if (!rec && !busy) move(m.closest('.koe')); return; }
  if (!moving) return;
  if (e.target === titleEl) moved(titleEl);
  else if (e.target === ed) { // 行のすき間や余白を押したときは、いちばん近い上の行
    const l = [...ed.querySelectorAll('li,p,h1,h2,h3,h4,h5,h6,blockquote')].filter(x => x.getBoundingClientRect().top <= e.clientY).pop();
    moved(l || titleEl);
  } else if (ed.contains(e.target)) moved(e.target);
});
$('b-mvno').addEventListener('click', () => moved(null));

/* はてなから来た、またはこの端末に残していた本文を、書ける形にする */
/* 日記の中の「文字で読む」をはずして、声ごとの文字をかえす */
function readMojis(t) {
  const m = {};
  for (const f of t.querySelectorAll(`details iframe[src^="${KOE}m.html"]`)) { const u = new URL(f.getAttribute('src')); m[u.searchParams.get('k')] = u.hash.slice(1); f.closest('details').remove(); }
  return m;
}
/* なくした文字を、はてなにある日記から取りもどす */
async function heal() {
  if (!doc.lost) return;
  const e = doc.edit && (await call('list', {})).entries.find(e => e.edit === doc.edit);
  const m = e && e.html ? readMojis(new DOMParser().parseFromString(e.html, 'text/html').body) : {};
  for (const w of ed.querySelectorAll('.koe[data-file]')) if (!w.dataset.z && m[w.dataset.file]) setMoji(w, m[w.dataset.file]);
  delete doc.lost; await save(false);
}
async function show(html) {
  const t = new DOMParser().parseFromString(html, 'text/html').body;
  for (const w of t.querySelectorAll('.koe')) {
    if (w.dataset.koe) {
      const k = await get('koe', w.dataset.koe);
      if (k) w.replaceWith(widget({ id: w.dataset.koe, title: w.dataset.title, song: w.dataset.song, z: w.dataset.z, src: URL.createObjectURL(new Blob([k.buf], { type: k.type })) })); else w.remove();
    } else if (w.dataset.file) w.replaceWith(widget({ file: w.dataset.file, title: w.dataset.title, song: w.dataset.song, z: w.dataset.z }));
    else if (w.dataset.html) w.replaceWith(new DOMParser().parseFromString(w.dataset.html, 'text/html').body.firstChild);
  }
  const mojis = readMojis(t);
  // 古い版で開いて、文字の欄が声の部品に化けたもの。はずして、文字は heal で取りもどす
  for (const w of t.querySelectorAll('details .koe[data-file]')) { const d = w.closest('details'); if (d && d.querySelector('summary')?.textContent === '文字で読む') { d.remove(); doc.lost = true; } }
  for (const f of t.querySelectorAll('iframe[src], audio[src]')) {
    const src = f.getAttribute('src'); if (f.closest('.koe') || !src.startsWith(KOE)) continue;
    const u = new URL(src), file = f.tagName === 'IFRAME' ? u.searchParams.get('k') || '' : u.pathname.split('/').pop();
    if (/^[0-9a-f]{16}\.\w+$/.test(file)) f.replaceWith(widget({ file, title: u.searchParams.get('t') || '', song: u.searchParams.get('s'), z: mojis[file] }));
  }
  for (const a of t.querySelectorAll('audio[src]')) if (!a.closest('.koe')) a.replaceWith(widget({ html: a.outerHTML, src: a.getAttribute('src') }));
  ed.replaceChildren(...t.childNodes);
  caret = null; gaps();
}
const empty = n => !n.textContent.trim() && !n.querySelector('img,audio,iframe,video,.koe,hr,embed,object');
/* 行をつなぐと、ブラウザが画面の色を文に書きこむことがある。日記に残らないよう、画面の色だけ落とす */
const INK = ['rgb(17, 17, 17)', 'rgb(230, 229, 225)', 'rgb(11, 11, 11)'];
function wash(box) {
  for (const x of box.querySelectorAll('[style*="color"],font[color]')) {
    if (x.closest('.koe')) continue;
    for (const k of ['color', 'background-color', 'caret-color']) if (INK.includes(x.style.getPropertyValue(k))) x.style.removeProperty(k);
    if (/^#(111111|e6e5e1|0b0b0b)$/i.test(x.getAttribute('color') || '')) x.removeAttribute('color');
    if (!x.getAttribute('style')) x.removeAttribute('style');
    if (!x.attributes.length && /^(SPAN|FONT)$/.test(x.tagName) && box !== ed) x.replaceWith(...x.childNodes);
  }
}
/* はてなへ送る形にする。urls は {録音のid: 公開アドレス} */
function output(urls) {
  const c = ed.cloneNode(true); wash(c); for (const x of c.querySelectorAll('span')) if (!x.attributes.length) x.replaceWith(...x.childNodes);
  for (const p of c.querySelectorAll('[data-gap]')) if (empty(p)) p.remove(); else p.removeAttribute('data-gap');
  for (const w of c.querySelectorAll('.koe')) {
    const t = document.createElement('template');
    const file = w.dataset.koe ? urls[w.dataset.koe].split('/').pop() : w.dataset.file;
    if (file) {
      t.content.append(player(w, file));
      if (w.dataset.z) { const p = w.closest('p'), box = mojiBox(w, file); if (p) p.after(box); else t.content.append(box); } // p の中には置けない
    }
    else t.innerHTML = w.dataset.html;
    w.replaceWith(t.content);
  }
  for (const [from, to] of [['b', 'strong'], ['i', 'em']]) for (const x of c.querySelectorAll(from + ':not([class])')) { const y = document.createElement(to); y.append(...x.childNodes); x.replaceWith(y); }
  // 末尾に残った空の行だけ落とす
  for (let l; (l = c.lastElementChild) && l === c.lastChild && /^(P|UL|OL|DIV)$/.test(l.tagName);) {
    if (empty(l)) { l.remove(); continue; }
    const li = /^[UO]L$/.test(l.tagName) && l.lastElementChild;
    if (li && li.tagName === 'LI' && empty(li)) { li.remove(); continue; }
    break;
  }
  return c.innerHTML;
}

/* ---------- 書く ---------- */
let saving = Promise.resolve();
function save(mine = true) { // mine: 本人が書いた、録ったとき
  clearTimeout(tm); if (!doc) return saving;
  doc.title = titleEl.value; doc.html = ed.innerHTML; if (mine) doc.touched = true;
  const copy = { ...doc };
  return saving = saving.then(() => put('kv', 'doc', copy)).catch(() => state('この端末に保存できていません'));
}
let tm; const later = () => { if (doc) doc.touched = true; clearTimeout(tm); tm = setTimeout(() => save(), 400); };
ed.addEventListener('input', later); titleEl.addEventListener('input', later);
document.addEventListener('visibilitychange', () => { if (document.hidden) { moved(null); if (rec) finish(true); save(false); } });

// 開きっぱなしのページへ戻ってきたとき、書くページが新しくなっていたら読み直す（書きかけと録音は残る）
let mine = null;
async function fresher() {
  const t = await fetch('kaku.js', { cache: 'no-cache' }).then(r => r.ok ? r.text() : null).catch(() => null);
  if (!t) return; if (!mine) { mine = t; return; }
  if (t === mine || rec || busy || moving || document.hidden || !document.body.dataset.ready || $('dlg').open) return;
  await save(false); location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) fresher(); }); fresher();

document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if (!rec && s.rangeCount && ed.contains(s.getRangeAt(0).startContainer)) caret = s.getRangeAt(0).cloneRange();
});
function setCaret(n, end) {
  const r = document.createRange(); r.selectNodeContents(n); r.collapse(!end);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r); caret = r.cloneRange();
}
// 道具のボタンで、書いている場所とキーボードを失わないように
for (const b of document.querySelectorAll('#tools button, #pen button')) b.addEventListener('pointerdown', e => e.preventDefault());

const isHead = e => /^H\d$/.test(e.tagName) || (e.tagName === 'P' && /^▼\s*\d[\d:：]*\s*$/.test(e.textContent));
function block(n) { while (n && n.parentNode !== ed) n = n.parentNode; return n; }
const newLi = () => { const u = document.createElement('ul'), l = document.createElement('li'); l.append(document.createElement('br')); u.append(l); return u; };
/* いつもの▼時刻と同じ見出しの付け方をまねる */
let headHtml = null;
function timeHead() {
  const d = new Date(), text = `▼${d.getHours()}:${p2(d.getMinutes())}`;
  const like = [...ed.children].reverse().find(e => /^▼\s*\d/.test(e.textContent) && !/^[UO]L$/.test(e.tagName));
  const html = like ? like.outerHTML : headHtml;
  if (html) {
    const n = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild;
    let x = n; while (x.firstElementChild && x.textContent === x.firstElementChild.textContent) x = x.firstElementChild;
    if (x.closest('b,strong,h1,h2,h3,h4,h5,h6')) x.textContent = text;
    else { const b = document.createElement('strong'); b.textContent = text; x.replaceChildren(b); } // まねた▼が太字でなくても、かならず太字
    n.removeAttribute('id'); return n;
  }
  const h = document.createElement('p'), b = document.createElement('strong'); b.textContent = text; h.append(b); return h; // 本人の書き方：太字の一行
}
$('b-time').addEventListener('click', () => {
  const h = timeHead(), u = newLi(), at = caret && block(caret.endContainer);
  if (at) at.after(h, u); else ed.append(h, u);
  if (at && empty(at)) at.remove();
  ed.focus(); setCaret(u.firstChild); h.scrollIntoView({ block: 'nearest' }); save();
});
function deco(f) { ed.focus(); if (caret) { const s = getSelection(); s.removeAllRanges(); s.addRange(caret); } f(); save(); }
const cmd = (c, v) => document.execCommand(c, false, v);
$('b-li').addEventListener('click', () => deco(() => cmd('insertUnorderedList')));
$('b-b').addEventListener('click', () => deco(() => cmd('bold')));
$('b-i').addEventListener('click', () => deco(() => cmd('italic')));
$('b-q').addEventListener('click', () => deco(() => { // もう一度押すと引用をほどく
  const n = caret && caret.startContainer, q = n && (n.closest ? n : n.parentNode).closest('blockquote');
  if (q && ed.contains(q)) {
    const last = q.lastChild;
    if ([...q.childNodes].some(x => x.nodeType === 3 && x.data.trim())) { const p = document.createElement('p'); p.append(...q.childNodes); q.replaceWith(p); setCaret(p, true); }
    else { q.replaceWith(...q.childNodes); if (last) setCaret(last, true); }
  } else cmd('formatBlock', 'blockquote');
}));
ed.addEventListener('paste', e => { // 貼りつけは文字だけ
  if (e.target.tagName === 'INPUT') return;
  e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
});

/* ---------- 録る ---------- */
$('b-rec').addEventListener('click', () => start(false));
/* 段落の並びを、カーソルのところに入れる。中黒の中なら、段落ごとに中黒にする */
function put1(ps) {
  const mk = (tag, t) => { const e = document.createElement(tag); e.append(t.data ? t : document.createElement('br')); return e; }, nodes = ps.map(t => document.createTextNode(t));
  const at = caret && ed.contains(caret.endContainer) && caret.endContainer !== ed ? caret.cloneRange() : null;
  const near = q => { const n = at.endContainer, e = (n.closest ? n : n.parentNode).closest(q); return e && e !== ed && ed.contains(e) ? e : null; };
  const koe = at && near('.koe'), top = at && block(at.endContainer), cell = at && near('li,p,div,h2,h3,h4,h5,h6');
  if (!at || koe || isHead(top)) { // 書く場所が決まっていない、声の中、▼時刻の行：その下（または一番下）に
    let ref = koe ? koe.closest('li') || top : top || ed.lastElementChild; const tag = ref && ref.tagName === 'LI' ? 'li' : 'p';
    if (!at && ref && ref.tagName === 'P' && empty(ref)) { const e = ref.previousElementSibling; ref.remove(); ref = e; }
    for (const n of nodes) { const e = mk(tag, n); if (ref) ref.after(e); else ed.append(e); ref = e; }
  } else if (cell) {
    at.collapse(false);
    const rest = document.createRange(); rest.selectNodeContents(cell); rest.setStart(at.endContainer, at.endOffset);
    const tail = rest.extractContents(), full = tail.textContent || tail.querySelector('.koe,img,iframe');
    if (!cell.textContent && !cell.querySelector('.koe,img,iframe')) cell.replaceChildren();
    cell.append(nodes[0]); let ref = cell;
    for (const n of nodes.slice(1)) { const e = mk(cell.tagName === 'LI' ? 'li' : 'p', n); ref.after(e); ref = e; }
    if (full) ref.append(tail);
  } else { at.collapse(false); const f = document.createDocumentFragment(); nodes.forEach((n, i) => { if (i) f.append(document.createElement('br')); f.append(n); }); at.insertNode(f); }
  const last = nodes[nodes.length - 1], c = document.createRange(), s = getSelection();
  ed.focus({ preventScroll: true }); c.setStart(last, last.length); c.collapse(true); s.removeAllRanges(); s.addRange(c); caret = c.cloneRange();
  gaps(); last.parentElement.scrollIntoView({ block: 'center' });
}
$('b-uta').addEventListener('click', () => start(true)); // 弾き語り
async function start(song) {
  if (rec || busy) return;
  busy = true;
  try {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw 0;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: song ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : true }); // 歌は、通話用の雑音消しを切る
    const type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const m = new MediaRecorder(stream, { ...(type && { mimeType: type }), ...(song && { audioBitsPerSecond: 256000 }) });
    rec = { m, stream, song, chunks: [], t0: Date.now() };
    m.ondataavailable = e => { if (e.data.size) rec.chunks.push(e.data); };
    m.onstop = () => done();
    stream.getTracks()[0].onended = () => finish(true); // 電話などで切れても、そこまでを残す
    m.start(1000);
    ed.contentEditable = 'false'; titleEl.readOnly = true; // 本文は読みながら録れる。録っている間は書きかえない
    document.activeElement.blur();
    $('tools').hidden = $('pen').hidden = true; $('recbar').hidden = false; lock(true);
    const tick = () => { const s = Math.floor((Date.now() - rec.t0) / 1000); $('clock').textContent = `${Math.floor(s / 60)}:${p2(s % 60)}`; if (s >= MAX_SEC) finish(true); };
    tick(); rec.timer = setInterval(tick, 500);
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { if (rec) rec.wake = w; else w.release(); }).catch(() => {});
  } catch {
    if (rec) { rec.stream.getTracks().forEach(t => t.stop()); rec = null; }
    ask('マイクが使えません。iPhoneの設定で、このページのマイクを許可してください。', { no: '' });
  } finally { busy = false; }
}
$('b-stop').addEventListener('click', () => finish(true));
$('b-cancel').addEventListener('click', async () => {
  if (rec && await ask('録った声を捨てますか。録音はつづいています。', { yes: '捨てる' })) finish(false);
});
function finish(keep) {
  if (!rec || rec.ending) return;
  rec.ending = true; rec.keep = keep; clearInterval(rec.timer);
  if (rec.m.state !== 'inactive') rec.m.stop(); else done();
}
async function done() {
  const r = rec; if (!r || r.closed) return; r.closed = true;
  clearInterval(r.timer); r.stream.getTracks().forEach(t => { t.onended = null; t.stop(); });
  if (r.wake) r.wake.release().catch(() => {});
  let got = false;
  try {
    if (r.keep !== false && r.chunks.length) {
      got = true;
      const id = newId(), raw = new Blob(r.chunks, { type: r.m.mimeType });
      const type = raw.type.split(';')[0] || 'audio/mp4';
      await put('koe', id, { buf: await raw.arrayBuffer(), type }); // まず元の声を残してから
      state('声を整えています');
      const mp3 = await toMp3(raw, r.song).catch(() => null);
      if (mp3) await put('koe', id, { buf: await mp3.arrayBuffer(), type: 'audio/mpeg' });
      paste(widget({ id, song: r.song, src: URL.createObjectURL(mp3 || raw) }));
    }
  } catch { ask('声を残せませんでした。端末の空きを見てください。', { no: '' }); }
  finally {
    rec = null; state(''); ed.contentEditable = 'true'; titleEl.readOnly = false;
    $('tools').hidden = $('pen').hidden = false; $('recbar').hidden = true; lock(false); await save(got);
  }
}

/* ---------- 録っておいた音を貼る ---------- */
// 変換した音だけを残す。もとのファイルについている場所や名前は、公開のほうへ行かない
async function add(files) {
  if (rec || busy || moving) return;
  busy = true; lock(true);
  let got = false;
  try {
    for (const f of files) {
      const row = (t, v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => $('dlg').pick(v); return b; };
      const pick = await ask(`「${f.name}」は、どの音ですか。`, { yes: '', no: 'やめる', body: [row('しゃべり', 'v'), row('弾き語り', '1'), row('まわりの音（波、風、町など）', '2')] });
      if (!pick) continue;
      const song = pick === 'v' ? '' : pick;
      state('音を整えています');
      const url = URL.createObjectURL(f), sec = await new Promise(ok => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok(0); setTimeout(() => ok(0), 8000); a.src = url; });
      URL.revokeObjectURL(url);
      if ((isFinite(sec) && sec > MAX_FILE) || f.size > 2e8) { state(''); await ask('長すぎて貼れません。15分までです。ボイスメモの「編集」で切ってから、もう一度選んでください。', { no: '' }); continue; }
      const mp3 = await toMp3(f, song).catch(() => null);
      state('');
      if (!mp3) { await ask('この音は読めませんでした。別の形（m4a、mp3、wav）で書き出してみてください。', { no: '' }); continue; }
      const id = newId();
      try { await put('koe', id, { buf: await mp3.arrayBuffer(), type: 'audio/mpeg' }); } catch { await ask('音を残せませんでした。端末の空きを見てください。', { no: '' }); continue; }
      paste(widget({ id, song, src: URL.createObjectURL(mp3) })); got = true;
    }
  } finally { busy = false; lock(false); state(''); if (got) await save(); }
}
$('b-file').addEventListener('click', () => { if (!rec && !busy) $('file').click(); });
$('file').addEventListener('change', async e => { const l = [...e.target.files]; e.target.value = ''; await add(l); });
// パソコンでは、音のファイルを引っぱってきて落としてもいい
const isAudio = f => /^audio\//.test(f.type) || /\.(m4a|mp3|wav|aac|caf|qta)$/i.test(f.name);
document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.body.classList.add('drop'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
document.addEventListener('drop', e => {
  document.body.classList.remove('drop');
  if (!e.dataTransfer.files.length) return; e.preventDefault();
  const at = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY);
  if (at && ed.contains(at.startContainer) && !(at.startContainer.closest || (s => at.startContainer.parentNode.closest(s))).call(at.startContainer, '.koe')) caret = at;
  add([...e.dataTransfer.files].filter(isAudio));
});
function lock(on) { for (const i of ['b-list', 'b-draft', 'b-pub']) $(i).disabled = on; }
function paste(w) {
  const at = caret && ed.contains(caret.endContainer) ? caret.cloneRange() : null;
  let head = at && at.endContainer !== ed && block(at.endContainer); // ▼時刻や見出しの中には入れず、下に置く
  if (head && !isHead(head)) head = null;
  if (!at || at.endContainer === ed || head) {
    const p = document.createElement('p'); p.append(w);
    const t = head ? head : at && ed.childNodes[at.endOffset - 1];
    if (t) t.after(p); else ed.append(p);
  } else { at.collapse(false); at.insertNode(w); }
  // すぐ続きを書けるように、最後なら次の行を用意する
  const li = w.closest('li'), box = li || block(w);
  if (!textAfter(w, box)) {
    for (let n = w.nextSibling; n;) { const x = n.nextSibling; if (n.nodeName === 'BR' || !n.textContent) n.remove(); n = x; }
    if (!box.nextElementSibling) { const n = document.createElement(li ? 'li' : 'p'); n.append(document.createElement('br')); box.after(n); setCaret(n); }
  }
  gaps(); w.scrollIntoView({ block: 'center' });
}
/* 声の下と、声と声のあいだと、先頭の声の上に、書くための空の行を置く。何も書かなければ、はてなには送らない */
function gaps() {
  for (const p of ed.querySelectorAll('[data-gap]')) if (!empty(p)) p.removeAttribute('data-gap'); else if (!caret || !p.contains(caret.endContainer)) p.remove();
  const gap = () => { const p = document.createElement('p'); p.dataset.gap = '1'; p.append(document.createElement('br')); return p; };
  const only = b => { const c = b.cloneNode(true), k = c.querySelectorAll('.koe'); k.forEach(x => x.remove()); return k.length && empty(c); };
  for (const w of ed.querySelectorAll('.koe')) {
    const b = block(w), n = b.nextElementSibling;
    if (textAfter(w, b)) continue;
    if ((!n || only(n)) && !(b.lastElementChild && b.lastElementChild.tagName === 'LI' && empty(b.lastElementChild))) b.after(gap());
  }
  const f = ed.firstElementChild; if (f && only(f)) f.before(gap());
}
ed.addEventListener('input', () => { wash(ed); for (const p of ed.querySelectorAll('[data-gap]')) if (!empty(p)) p.removeAttribute('data-gap'); });
// 本文より下の余白を押したら、最後の行へ
document.querySelector('main').addEventListener('click', e => {
  if (moving || rec || busy || (e.target !== ed && e.target !== e.currentTarget)) return;
  const l = ed.lastElementChild; if (!l || e.clientY <= l.getBoundingClientRect().bottom) return;
  ed.focus(); setCaret(/^[UO]L$/.test(l.tagName) && l.lastElementChild || l, true);
});
function textAfter(w, box) { const r = document.createRange(); r.selectNodeContents(box); r.setStartAfter(w); return r.toString().trim(); }

/* 音の高さごとの手当て。type: hp 低い音を切る、lp 高い音を切る、ls 低い側を増減、hs 高い側を増減 */
function filter(type, rate, hz, dB = 0) {
  const w = 2 * Math.PI * hz / rate, c = Math.cos(w), q = Math.sin(w) / Math.SQRT2, A = 10 ** (dB / 40), k = 2 * Math.sqrt(A) * q;
  let b0, b1, b2, a0 = 1 + q, a1 = -2 * c, a2 = 1 - q;
  if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); }
  else if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; }
  else {
    const d = type === 'ls' ? 1 : -1;
    b0 = A * (A + 1 - d * (A - 1) * c + k); b1 = d * 2 * A * (A - 1 - d * (A + 1) * c); b2 = A * (A + 1 - d * (A - 1) * c - k);
    a0 = A + 1 + d * (A - 1) * c + k; a1 = -d * 2 * (A - 1 + d * (A + 1) * c); a2 = A + 1 + d * (A - 1) * c - k;
  }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
/* こもった録音だけ、声の立つところ（1〜6kHz）を起こす。スマホのようにもう立っている音は変えない */
function clear(f, rate, song) {
  const l1 = filter('hp', rate, 60), l2 = filter('lp', rate, 500), m1 = filter('hp', rate, 1000), m2 = filter('lp', rate, 6000);
  const B = Math.round(rate * .4), L = [], M = [];
  for (let i = 0; i + B <= f.length; i += B) {
    let l = 0, m = 0; for (let j = i; j < i + B; j++) { const a = l2(l1(f[j])), b = m2(m1(f[j])); l += a * a; m += b * b; }
    L.push(l); M.push(m);
  }
  const loud = Math.max(0, ...L.map((l, i) => l + M[i])) / 30; let l = 0, m = 0;
  L.forEach((x, i) => { if (x + M[i] > loud) { l += x; m += M[i]; } });
  if (!l || !m) return 0;
  const lack = Math.min(10, -6.5 - 10 * Math.log10(m / l)); // スマホの録音と比べて足りない分。10dBまで
  if (lack < 2) return 0;
  if (song) { // 歌はひかえめに。上は4dBまで、下は少しだけ
    const k = Math.min(4, lack / 2), a = filter('ls', rate, 280, -k / 2), b = filter('hs', rate, 1300, k);
    for (let i = 0; i < f.length; i++) f[i] = b(a(f[i]));
    return lack;
  }
  const h = filter('hp', rate, 75), a = filter('ls', rate, 280, -lack / 2), b = filter('hs', rate, 1300, lack / 2);
  for (let i = 0; i < f.length; i++) f[i] = b(a(h(f[i])));
  return lack;
}
/* 端末がちがっても、声の大きさをそろえる。黙っているところは測らず、全体を同じだけ持ち上げ、割れる山だけおさえる */
function even(f, rate) {
  const B = Math.round(rate * .4), db = x => 10 * Math.log10(x + 1e-12), pow = [];
  for (let i = 0; i + B <= f.length; i += B) { let p = 0; for (let j = i; j < i + B; j++) p += f[j] * f[j]; pow.push(p / B); }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  let v = pow.filter(p => db(p) > -60); if (!v.length) return; // 無音
  const m = db(mean(v)); v = v.filter(p => db(p) > m - 10);
  const g = 10 ** (Math.max(-6, Math.min(24, -15.5 - db(mean(v)))) / 20); // 上げるのは24dBまで
  limit(f, rate, g);
}
/* g倍にする。はみ出す山だけ、少し手前からなだらかに下げる */
function limit(f, rate, g) {
  const top = .89;
  const H = Math.round(rate * .005), n = Math.ceil(f.length / H), lim = new Float32Array(n + 1).fill(1);
  for (let k = 0; k < n; k++) { let p = 0; for (let j = k * H, e = Math.min(f.length, j + H); j < e; j++) p = Math.max(p, Math.abs(f[j])); if (p * g > top) lim[k] = top / (p * g); }
  const low = lim.map((_, k) => Math.min(lim[Math.max(0, k - 1)], lim[k], lim[Math.min(n, k + 1)]));
  const up = 1 - Math.exp(-5 / 120); // ゆっくり戻す
  for (let k = 1; k <= n; k++) low[k] = Math.min(low[k], low[k - 1] + (1 - low[k - 1]) * up);
  for (let k = n - 1; k >= 0; k--) low[k] = Math.min(low[k], low[k + 1] * 1.12); // 山の少し手前から下げる
  for (let i = 0; i < f.length; i++) { const k = Math.floor(i / H), t = i / H - k; f[i] *= g * (low[k] + (low[k + 1] - low[k]) * t); }
}

/* 弾き語り：強弱は残す。全体を同じだけ上げて、飛び出した山だけ少し下げる */
function level(f, rate, goal = -13, over = 3.5) {
  let p = 0, e = 0, n = 0; const B = Math.round(rate * .4);
  for (let i = 0; i + B <= f.length; i += B) { let q = 0; for (let j = i; j < i + B; j++) { q += f[j] * f[j]; p = Math.max(p, Math.abs(f[j])); } if (q / B > 1e-6) { e += q / B; n++; } }
  for (let i = f.length - f.length % B; i < f.length; i++) p = Math.max(p, Math.abs(f[i]));
  if (!n || !p) return;
  // 声の録音より少し大きめに（本人の耳で決めた）。いちばん大きい山は、下げても11dBまで
  limit(f, rate, Math.min(.89 / p * over, 10 ** ((goal - 10 * Math.log10(e / n)) / 20), 16));
}

/* どの端末でも鳴り、長さも正しく出るよう、MP3にする */
async function toMp3(blob, song) {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  let buf; try { buf = await ac.decodeAudioData(await blob.arrayBuffer()); } finally { ac.close(); }
  const rate = [44100, 48000, 32000].includes(buf.sampleRate) ? buf.sampleRate : 0;
  if (!rate) return null;
  const f = buf.getChannelData(0), ch = buf.numberOfChannels;
  for (let c = 1; c < ch; c++) { const o = buf.getChannelData(c); for (let i = 0; i < f.length; i++) f[i] += o[i]; }
  if (ch > 1) for (let i = 0; i < f.length; i++) f[i] /= ch;
  if (song === '2') level(f, rate, -20, 1); // まわりの音は、割れない範囲で大きさだけ
  else { clear(f, rate, song); if (song) level(f, rate); else even(f, rate); }
  const enc = new lamejs.Mp3Encoder(1, rate, song ? 192 : 96), out = [], N = 1152, s = new Int16Array(N);
  for (let i = 0; i < f.length; i += N) {
    const n = Math.min(N, f.length - i);
    for (let j = 0; j < n; j++) s[j] = Math.max(-1, Math.min(1, f[i + j])) * 32767;
    const b = enc.encodeBuffer(n === N ? s : s.subarray(0, n)); if (b.length) out.push(new Uint8Array(b));
    if (i % (N * 400) === 0) await new Promise(r => setTimeout(r));
  }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e));
  return new Blob(out, { type: 'audio/mpeg' });
}

/* ---------- 開く、出す ---------- */
function buttons() {
  const live = doc.edit && !doc.draft;
  $('b-draft').hidden = !!live; $('b-pub').textContent = live ? '更新' : '公開';
}
async function fresh() {
  const d = new Date();
  doc = { id: newId(), edit: null, draft: true };
  titleEl.value = `${d.getMonth() + 1}月${d.getDate()}日(${'日月火水木金土'[d.getDay()]})`;
  await show('<p><br></p>'); // 白紙から。▼時刻も中黒も、押したときだけ
  buttons();
}
const today = () => new Date().toDateString();
async function open(e) { doc = { id: newId(), edit: e.edit, base: e.base, draft: e.draft, day: today() }; titleEl.value = e.title; await show(e.html); buttons(); }
$('b-list').addEventListener('click', async () => {
  if (busy || rec) return; busy = true;
  try {
    await save(false); state('読んでいます');
    const r = await call('list', {}); state('');
    for (const e of r.entries) { // ▼時刻の付け方を覚えておく
      const h = e.html && [...new DOMParser().parseFromString(e.html, 'text/html').body.children].find(x => /^▼\s*\d/.test(x.textContent) && !/^[UO]L$/.test(x.tagName));
      if (h) { headHtml = h.outerHTML; await put('kv', 'head', headHtml); break; }
    }
    const row = (t, v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => $('dlg').pick(v); return b; };
    const pick = await ask('どの日記を開きますか。', { yes: '', body: [row('新しい日記', 'new'), ...r.entries.map(e => row(`${e.draft ? '［下書き］' : ''}${e.title || '（題名なし）'}`, e)), ...(await get('kv', 'spoken') ? [row('前にしゃべって残っている声を貼る', 'spoken')] : []), row('よく使う言葉', 'words'), row('設定', 'set')] });
    if (!pick) return;
    if (pick === 'words') { await editWords(); return; }
    if (pick === 'spoken') { // 「声で書く」があったころの、文字にならなかった声
      const v = await get('kv', 'spoken'), id = newId(); await put('koe', id, { buf: v.buf, type: v.type });
      paste(widget({ id, src: URL.createObjectURL(new Blob([v.buf], { type: v.type })) })); await save(); await store('kv', 'readwrite', o => o.delete('spoken')); return;
    }
    if (pick === 'set') { await settings(true); return; }
    if (pick !== 'new' && pick.html == null) { await ask('この日記は「見たまま」ではないので、ここでは開けません。', { no: '' }); return; }
    if (doc.touched && !await ask('いま書いているものは、まだ送っていません。捨てて開きますか。', { yes: '捨てて開く' })) return;
    if (pick === 'new') await fresh();
    else await open(pick);
    await store('koe', 'readwrite', o => o.clear());
    await save(false);
  } catch (e) { state(''); await ask(e.message, { no: '' }); }
  finally { busy = false; }
});

const b64 = buf => new Promise((ok, ng) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = ng; r.readAsDataURL(new Blob([buf])); });
async function send(draft) {
  if (busy || rec) return; busy = true;
  try {
    const ks = [...ed.querySelectorAll('.koe[data-koe]')].map(w => w.dataset.koe);
    const koe = ks.length ? `\n新しい声${ks.length}本は、だれでも聞ける場所に置かれます。` : '';
    const live = doc.edit && !doc.draft;
    if (!await ask((draft ? 'はてなの下書きに入れますか。' : live ? '公開中の日記を更新しますか。' : 'はてなに公開しますか。') + koe, { yes: draft ? '下書きに入れる' : live ? '更新する' : '公開する' })) return;
    await save(); lock(true); ed.contentEditable = 'false';
    await heal();
    const urls = {};
    for (const [i, id] of ks.entries()) {
      const k = await get('koe', id);
      if (!k) throw new Error('声が一本、見つかりません。録り直してください。');
      if (!k.url) {
        state(`声を送っています ${i + 1}/${ks.length}`);
        k.url = (await call('koe', { id, type: k.type, data: await b64(k.buf) })).url;
        await put('koe', id, k);
      }
      urls[id] = k.url;
    }
    state('日記を送っています');
    const r = await call('save', { id: doc.id, edit: doc.edit, base: doc.base, title: titleEl.value, html: output(urls), draft });
    // 送った日記を、そのまま開いておく。読み直せなければ白紙へ（送るのは済んでいる）
    const was = doc.edit, now = await call('list', {}).then(l => l.entries.find(e => was ? e.edit === was : e.url === r.url)).catch(() => null);
    state('');
    const a = document.createElement('a'); a.href = r.url; a.textContent = draft ? '' : '日記を見る'; a.target = '_blank'; a.rel = 'noopener';
    if (now && now.html != null) await open(now); else await fresh();
    await save(false); await store('koe', 'readwrite', o => o.clear());
    await ask((draft ? '下書きに入れました。はてなアプリの下書きで見られます。' : live ? '更新しました。' : '公開しました。') + (ks.length ? '\n声が鳴るまで、1、2分かかります。' : ''), { no: '', body: draft ? [] : [a] });
  } catch (e) { state(''); await ask(e.message, { no: '' }); }
  finally { busy = false; lock(false); ed.contentEditable = 'true'; }
}
$('b-draft').addEventListener('click', () => send(true));
$('b-pub').addEventListener('click', () => send(false));
kuro.show(kuro.on); $('b-kuro').addEventListener('mousedown', e => e.preventDefault()); $('b-kuro').addEventListener('click', kuro.turn); // キーボードは出したまま

/* ---------- はじめ ---------- */
const vv = window.visualViewport;
if (vv) { // キーボードの上に道具を出す
  const fit = () => { const a = $('app'); a.style.height = vv.height + 'px'; a.style.top = vv.offsetTop + 'px'; $('dlg').style.setProperty('--vh', vv.height + 'px'); $('dlg').style.setProperty('--vt', vv.offsetTop + 'px'); document.body.classList.toggle('kb', window.innerHeight - vv.height > 120); };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
(async () => {
  document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  headHtml = await get('kv', 'head');
  const d = await get('kv', 'doc');
  // 前の日に開いたまま、直していない日記なら、新しい日記から
  if (d && (d.touched || (d.edit && (!d.day || d.day === today())))) { doc = d; titleEl.value = d.title; await show(d.html); buttons(); heal().catch(() => {}); }
  else await fresh();
  document.body.dataset.ready = '1';
})().catch(() => ask('このブラウザでは書きかけを残せません。Safariのふつうの画面で開いてください。', { no: '' }));
