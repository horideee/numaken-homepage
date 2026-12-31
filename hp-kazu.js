// HP（numaken.weebly.com のトップ、words、過去のライブ、music）がひらかれた数と、HPのプレーヤーで押された曲の数をかぞえる。
// GoatCounter（https://numaken.goatcounter.com/）。クッキーは使わない。loader.js、words.js、past.js、music/page.js が読みこむ。
// 自分の分をかぞえないようにするには、その端末で https://numaken.weebly.com/#toggle-goatcounter を一度ひらく。
(function(){
 if(window.__numakenKazu)return;window.__numakenKazu=true;
 window.goatcounter={path:location.pathname};
 var g=document.createElement("script");g.async=true;g.src="https://gc.zgo.at/count.js";g.setAttribute("data-goatcounter","https://numaken.goatcounter.com/count");
 var yomi=new Promise(function(ok){g.onload=ok;});document.head.appendChild(g);
 var mae="";
 document.addEventListener("click",function(e){
  if(!e.target.closest||!e.target.closest(".mplSong,.mplBig,.mplTop"))return;
  setTimeout(function(){
   var b=document.querySelector(".mplBig"),m=document.querySelector(".mplName");
   if(!b||!m||b.textContent!=="とめる"||m.textContent===mae)return;mae=m.textContent;
   var n="HP："+mae;yomi.then(function(){window.goatcounter.count({path:n,title:n,event:true});});
  },400);
 },true);
})();
