(function(){
 if(window.__numakenLoader)return; window.__numakenLoader=true;
 (function(){var s=document.createElement("script");s.src="https://horideee.github.io/numaken-homepage/hp-kazu.js?v=2";document.head.appendChild(s);})(); // ひらかれた数（hp-kazu.js）
 var base="https://horideee.github.io/numaken-homepage/";
 var el=document.getElementById("numaken-content");
 if(!el){el=document.createElement("div");el.id="numaken-content";document.currentScript.parentNode.insertBefore(el,document.currentScript.nextSibling);}
 // 予約フォーム。entry.～ は「予約したいライブの日付・会場」の欄で、ライブ名を入れた状態で開く
 var form="https://docs.google.com/forms/d/e/1FAIpQLScg5tNCMSAuVad9qPJ8fd_HpSXezQ6sba-BNOX0M6bRZA8-xw/viewform?usp=pp_url&entry.206652467=";
 function reserveUrl(l){var d=l.date.split("-");return form+encodeURIComponent(+d[1]+"/"+ +d[2]+" "+l.title+(l.venue?"（"+l.venue+"）":""));}
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 // 覗き穴（nozoki/）。読めなくても、ほかの表示には影響しない
 function nozoki(){
  var box=el.querySelector("#nkNozoki");if(!box)return;
  function j(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});}
  var js=new Promise(function(ok,ng){var s=document.createElement("script");s.src=base+"nozoki/nozoki.js?v=2";s.onload=ok;s.onerror=ng;document.head.appendChild(s);});
  Promise.all([
   fetch(base+"nozoki/nozoki.css?v=1").then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
   j(base+"nozoki/nozoki.json?v="+Date.now()),
   j("https://raw.githubusercontent.com/horideee/numaken-homepage/ima/ima.json").catch(function(){return null;}),
   js
  ]).then(function(a){
   var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
   a[1].ima=a[2];window.NumakenNozoki.mount(box,a[1]);
  }).catch(function(e){console.error(e);});
 }
 // 歌詞（kashi/）。読めなくても、ほかの表示には影響しない
 function kashi(){
  var box=el.querySelector("#nkKashi");if(!box)return;
  var js=new Promise(function(ok,ng){var s=document.createElement("script");s.src=base+"kashi/kashi.js?v=1";s.onload=ok;s.onerror=ng;document.head.appendChild(s);});
  Promise.all([
   fetch(base+"kashi/kashi.css?v=1").then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
   fetch(base+"kashi/kashi.json?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}),
   js
  ]).then(function(a){
   var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
   window.NumakenKashi.mount(box,a[1]);
  }).catch(function(e){console.error(e);});
 }
 // ライブ録音（music/）。読めなくても、ほかの表示には影響しない
 function music(){
  var box=el.querySelector("#nkPlayer");if(!box)return;
  var js=new Promise(function(ok,ng){var s=document.createElement("script");s.src=base+"music/player.js?v=5";s.onload=ok;s.onerror=ng;document.head.appendChild(s);});
  Promise.all([
   fetch(base+"music/player.css?v=2").then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
   fetch(base+"music/music.json?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}),
   js
  ]).then(function(a){
   var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
   window.NumakenPlayer.mount(box,a[1],{base:base,few:5,label:"ワンマン「仮埋葬」のライブ録音を聴く",button:el.querySelector("#nkListen")});
  }).catch(function(e){console.error(e);});
 }
 Promise.all([
  fetch(base+"top.css?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
  fetch(base+"top-content.html?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
  fetch(base+"schedule.json?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
 ]).then(function(a){
  var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
  el.innerHTML=a[1];
  // 日付が過ぎたライブは出さない（過去のライブページに past.js が出す）
  var today=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10); // 日本時間の今日
  el.querySelector("[data-nk-schedule]").innerHTML=(a[2].lives||[]).filter(function(l){return l.date>=today;}).sort(function(x,y){return x.date<y.date?-1:1;}).map(function(l){
   var lines=[l.venue].concat(l.details||[]).filter(Boolean).map(esc).join("<br>");
   var flyer=l.flyer?'<img class="nkFlyer" src="'+esc(l.flyer)+'" alt="'+esc(l.title)+' フライヤー" title="押すと拡大">':"";
   return '<div class="row"><div class="date"><span class="md">'+esc(l.md)+'</span><small>'+esc(l.yearWeekday)+'</small></div><div class="what">'+esc(l.title)+'<span>'+lines+'</span><a class="nkReserve" href="'+esc(reserveUrl(l))+'" target="_blank" rel="noopener" aria-label="'+esc(l.md+" "+l.title)+'を予約する">予約する</a></div>'+flyer+'</div>';
  }).join("");
  nozoki();
  kashi();
  music();
  // 写真の切り替え
  var imgs=el.querySelectorAll("#nkStage img"),num=el.querySelector("#nkNum"),i=0;
  function go(d){imgs[i].className="";i=(i+d+imgs.length)%imgs.length;imgs[i].className="on";num.textContent="0"+(i+1)+" / 0"+imgs.length;}
  if(imgs.length){
   el.querySelector("#nkPrev").addEventListener("click",function(){go(-1);});
   el.querySelector("#nkNext").addEventListener("click",function(){go(1);});
  }
  // フライヤーの拡大
  var box=document.createElement("div");box.id="nkLightbox";box.innerHTML='<img alt="">';document.body.appendChild(box);
  function close(){box.className="";}
  box.addEventListener("click",close);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
  el.addEventListener("click",function(e){
   if(!e.target.classList.contains("nkFlyer"))return;
   box.firstChild.src=e.target.src;box.firstChild.alt=e.target.alt;box.className="open";
  });
 }).catch(function(e){el.textContent="読み込めませんでした。";console.error(e);});
})();
