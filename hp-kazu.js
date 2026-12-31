// ひらかれた数と、HPのプレーヤーで押された曲の数をかぞえる（GoatCounter https://numaken.goatcounter.com/ 。クッキーは使わない）。
// ヌマケンHP（loader.js、words.js、past.js、music/page.js）、歌の千羽鶴（senbazuru/loader.js）、フィールドフォーク（field-folk.github.io）が読みこむ。
// 千羽鶴は /senbazuru/、フィールドフォークは /field-folk/ を頭に付けて見分ける。ページの中の切りかえ（#〜）も一つずつ数える。
// 自分の分をかぞえないようにするには、その端末で、サイトごとにアドレスのうしろに #toggle-goatcounter を付けて一度ひらく。
(function(){
 if(window.__numakenKazu)return;window.__numakenKazu=true;
 var pre={"utanosenbazuru.weebly.com":"/senbazuru","field-folk.github.io":"/field-folk"}[location.hostname]||"";
 function michi(){return pre+location.pathname+(pre&&location.hash!=="#toggle-goatcounter"?location.hash:"");}
 window.goatcounter={path:michi()};
 var g=document.createElement("script");g.async=true;g.src="https://gc.zgo.at/count.js";g.setAttribute("data-goatcounter","https://numaken.goatcounter.com/count");
 var yomi=new Promise(function(ok){g.onload=ok;});document.head.appendChild(g);
 if(pre)window.addEventListener("hashchange",function(){yomi.then(function(){window.goatcounter.count({path:michi()});});});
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
