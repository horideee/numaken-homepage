// 過去のライブページの末尾：schedule.json のうち、日付が過ぎたライブを出す
(function(){
 if(window.__numakenPast)return; window.__numakenPast=true;
 (function(){var s=document.createElement("script");s.src="https://horideee.github.io/numaken-homepage/hp-kazu.js?v=1";document.head.appendChild(s);})(); // ひらかれた数（hp-kazu.js）
 var el=document.getElementById("numaken-past");
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 var today=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10); // 日本時間の今日
 fetch("https://horideee.github.io/numaken-homepage/schedule.json?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(function(d){
  var year="2026"; // Weeblyに直接書いてある最後の年
  var html=(d.lives||[]).filter(function(l){return l.date<today;}).sort(function(a,b){return a.date<b.date?-1:1;}).map(function(l){
   var y=l.date.slice(0,4),head=y!==year?'<b><font size="7">'+esc(y)+'年</font></b><br><br>':"";year=y;
   var day="日月火水木金土".charAt(new Date(l.date+"T00:00:00Z").getUTCDay());
   return head+"■"+[esc(l.md)+"("+day+")"+esc(l.venue),esc(l.title)].concat((l.details||[]).map(esc)).join("<br>");
  }).join("<br><br>");
  if(!html)return;
  el.className="paragraph";el.innerHTML="<br>"+html;
 }).catch(function(e){console.error(e);});
})();
