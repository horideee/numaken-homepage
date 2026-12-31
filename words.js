// wordsページ：words.json と words.css を読んで一覧を出す
(function(){
 if(window.__numakenWords)return; window.__numakenWords=true;
 (function(){var s=document.createElement("script");s.src="https://horideee.github.io/numaken-homepage/hp-kazu.js?v=2";document.head.appendChild(s);})(); // ひらかれた数（hp-kazu.js）
 var base="https://horideee.github.io/numaken-homepage/";
 var el=document.getElementById("numaken-words");
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 function get(f){return fetch(base+f+"?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();});}
 function item(i){
  var link='<a href="'+esc(i.url)+'">'+esc(i.title)+'</a>',note=i.note?"<small>"+esc(i.note)+"</small>":"";
  // date があるものは日付つきの行、ないものは一行だけの行
  if(i.date==null)return '<div class="ln">'+link+note+'</div>';
  return '<div class="it"><div class="d">'+esc(i.date)+'</div><div>'+link+(i["new"]?'<span class="new">あたらしい</span>':"")+note+'</div></div>';
 }
 Promise.all([get("words.css"),get("words.json")]).then(function(a){
  var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
  el.innerHTML='<div class="nk"><div class="ttl">words</div><p class="lead">書いてきたものを置いています。</p>'+
   JSON.parse(a[1]).sections.map(function(s){return '<div class="blk"><div class="h2">'+esc(s.title)+'</div>'+s.items.map(item).join("")+'</div>';}).join("")+
   '<div class="foot"><a href="https://numaken.weebly.com/">トップへ</a><a href="/about.html">プロフィール</a></div></div>';
 }).catch(function(e){el.textContent="読み込めませんでした。";console.error(e);});
})();
