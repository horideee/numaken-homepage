// CDのページ。試聴の曲は shicho.json、次のライブは schedule.json から出る
(function(){
 if(window.__numakenCd)return;window.__numakenCd=true;
 var here=document.currentScript.src.replace(/[^\/]*$/,""),base=here.replace(/cd\/$/,"");
 var el=document.getElementById("numaken-cd");
 var css=`.nk .top1{display:flex;gap:48px;align-items:center;margin:30px 0 44px}.nk .hy{width:270px;flex:none;height:auto;border:1px solid #e6e1d6;box-shadow:1px 3px 12px rgba(36,26,16,.2)}
.nk .top1 small{font-size:12px;color:var(--sub)}.nk .top1 .ttl{font-size:38px;margin:4px 0 0}.nk .sub{font:600 18px var(--m);letter-spacing:.12em}
.nk p{padding:0!important}.nk .au{font:16px var(--m)!important;letter-spacing:.1em;margin:12px 0 0}.nk .sp{font-size:13.5px;color:var(--sub)!important;margin:14px 0 0}.nk .yen{font:600 24px var(--m)!important;margin:12px 0 0}
.nk .buy{display:inline-block;margin-top:14px;padding:8px 38px;border:1px solid var(--ink);text-decoration:none!important}
.nk .bun p{font:16.5px/2.1 var(--m)!important;color:var(--ink);margin:0 0 .5em}.nk .nt{font-size:13px;color:var(--sub)!important;margin:18px 0 0}

.nk .ji{display:grid;grid-template-columns:1fr 1.52fr;gap:10px;margin:14px 0 6px;align-items:start}.nk .ji img{display:block;width:100%;height:auto}.nk .jt{grid-template-columns:1fr 1fr!important;margin:0 0 40px!important}.nk .jt a{border:0!important}.nk .ji a{border:1px solid var(--l)!important;text-decoration:none!important}
.nk .kr{display:flex;gap:16px;padding:12px 0;border-top:1px solid var(--l)}.nk .kr>b{flex:0 0 92px;font-weight:600}.nk .kr small{display:block;font-size:13px;color:var(--sub)}
.nk .h3{font:600 21px/1.5 var(--m);letter-spacing:.06em;margin:0 0 4px}.nk .mpl{margin-bottom:0}.nk .mpl .h3,.nk .mplFoot{display:none!important}
@media(max-width:600px){.nk .top1{gap:20px;margin:14px 0 30px;align-items:flex-start}.nk .hy{width:42%}.nk .top1 .ttl{font-size:21px;letter-spacing:.04em;white-space:nowrap}.nk .sub{font-size:14px;letter-spacing:.06em}.nk .sp{font-size:12px}.nk .buy{padding:7px 26px}.nk .ji{grid-template-columns:1fr;margin-bottom:0}}`;
 var html=`<div class="nk">
<div class="top1">
<img class="hy" src="{B}hyoshi.jpg" alt="『ローカルフォーク』のジャケット">
<div>
<small>CD-R　全4曲</small>
<div class="ttl">ローカルフォーク</div>
<p class="au">沼田謙二朗</p>
<p class="sp">2026年12月18日発売<br>歌詞カード8ページ<br>音源データ（MP3・WAV）つき</p>
<p class="yen">1,500円</p>
<a class="buy" href="#kau">買う</a>
</div>
</div>
<div class="ji jt"><a href="{B}jitsu1.jpg" target="_blank" rel="noopener"><img src="{B}jitsu1_s.jpg" alt="ケースに入ったCD"></a><a href="{B}jitsu2.jpg" target="_blank" rel="noopener"><img src="{B}jitsu2_s.jpg" alt="CDと、日記本『墓穴と石』と、アクリルのストラップ三つ"></a></div>
<div class="blk"><div class="h2">試聴</div><div id="nkCdPlayer"></div></div>
<div class="blk"><div class="h2">歌詞カード<small>押すと大きくなります</small></div>
<div class="ji"><img src="{B}ato.jpg" alt="裏表紙の写真。実家のあった敷地"><a href="{B}kashi67.jpg" target="_blank" rel="noopener"><img src="{B}kashi67_s.jpg" alt="歌詞カードの6、7ページ。父への弔辞の後半と、横で聞いた言葉"></a></div></div>
<div class="blk" id="kau"><div class="h2">買う</div>
<div class="kr"><b>ライブ会場</b><div>1,500円<div id="nkCdLive"></div></div></div>
<div class="kr"><b>郵送</b><div><a href="https://x.com/numata_kenjirou" target="_blank" rel="noopener">X</a>か<a href="https://www.instagram.com/numata_kenjirou/" target="_blank" rel="noopener">Instagram</a>のDMで</div></div>
<div class="kr"><b>BOOTH</b><div>準備中</div></div>
</div>
<div class="foot"><a href="https://numaken.weebly.com/">トップへ</a><a href="https://horideee.github.io/numaken-homepage/hon/">日記本</a><a href="https://numaken.weebly.com/music.html">ライブ録音</a><a href="https://numaken.weebly.com/about.html">プロフィール</a></div>
</div>`;
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 function get(f){return fetch(base+f+"?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();});}
 var js=new Promise(function(ok,ng){var s=document.createElement("script");s.src=base+"music/player.js?v=2";s.onload=ok;s.onerror=ng;document.head.appendChild(s);});
 Promise.all([get("words.css"),get("music/player.css"),get("cd/shicho.json"),js]).then(function(a){
  var st=document.createElement("style");st.textContent=a[0]+a[1]+css;document.head.appendChild(st);
  el.innerHTML=html.split("{B}").join(here);
  window.NumakenPlayer.mount(el.querySelector("#nkCdPlayer"),JSON.parse(a[2]),{base:base,kashi:true});
  return get("schedule.json");
 }).then(function(s){
  var today=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10);
  el.querySelector("#nkCdLive").innerHTML=JSON.parse(s).lives.filter(function(l){return l.date>=today;}).sort(function(a,b){return a.date<b.date?-1:1;}).slice(0,3).map(function(l){return "<small>"+esc(l.md+"　"+l.title+(l.venue?"　"+l.venue:""))+"</small>";}).join("")+'<small><a href="https://numaken.weebly.com/">ライブの予定</a></small>';
 }).catch(function(e){if(!el.innerHTML)el.textContent="読み込めませんでした。";console.error(e);});
})();
