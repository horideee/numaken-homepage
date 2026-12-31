// 音源のページ：いちばん上に music.json のライブ録音、その下にCDとSoundCloud
(function(){
 if(window.__numakenMusic)return;window.__numakenMusic=true;
 (function(){var s=document.createElement("script");s.src="https://horideee.github.io/numaken-homepage/hp-kazu.js?v=2";document.head.appendChild(s);})(); // ひらかれた数（hp-kazu.js）
 var base="https://horideee.github.io/numaken-homepage/";
 var el=document.getElementById("numaken-music");
 function get(f){return fetch(base+f+"?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();});}
 var js=new Promise(function(ok,ng){var s=document.createElement("script");s.src=base+"music/player.js?v=5";s.onload=ok;s.onerror=ng;document.head.appendChild(s);});
 Promise.all([get("words.css"),get("music/player.css"),get("music/music.json"),js]).then(function(a){
  var st=document.createElement("style");
  st.textContent=a[0]+a[1]+".nk .h3{font:600 21px/1.5 var(--m);letter-spacing:.06em;margin:0 0 4px}.nk .mpl{margin-bottom:0}"+
   ".nk .cd{display:flex;gap:24px;align-items:flex-start}.nk .cd img{width:180px;max-width:40%!important;height:auto;border-radius:0!important;box-shadow:1px 3px 10px rgba(36,26,16,.18)}.nk .cd p{margin:6px 0 0;font-size:14px;line-height:1.9!important;padding:0!important}.nk .cd small{font-size:12px;color:var(--sub)}";
  document.head.appendChild(st);
  el.innerHTML='<div class="nk"><div class="ttl">music</div>'+
   '<div class="blk" style="margin-top:26px"><div id="nkPlayer"></div></div>'+
   '<div class="blk"><div class="cd"><img src="https://numaken.weebly.com/uploads/2/5/1/2/25125902/1701108935_orig.jpg" alt="ローカルフォーク"><div><small>CD-R　全4曲</small><div class="h3">ローカルフォーク</div><p>01　町の家 整備士編<br>02　パークハイツからくりだして<br>03　父への弔辞<br>04　横で聞いた言葉</p><p>2026年12月18日発売　／　ライブ会場で販売</p><p><a href="https://horideee.github.io/numaken-homepage/cd/">試聴・買う</a></p></div></div></div>'+
   '<div class="blk"><div class="ln"><a href="https://soundcloud.com/numaken" target="_blank" rel="noopener">SoundCloud</a></div><div class="ln"><a href="https://numaken.weebly.com/words.html">歌詞（words）</a></div></div>'+
   '<div class="foot"><a href="https://numaken.weebly.com/">トップへ</a><a href="https://numaken.weebly.com/about.html">プロフィール</a></div></div>';
  window.NumakenPlayer.mount(el.querySelector("#nkPlayer"),JSON.parse(a[2]),{base:base,kashi:true});
 }).catch(function(e){el.textContent="読み込めませんでした。";console.error(e);});
})();
