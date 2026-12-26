(function(){
 if(window.__numakenLoader)return; window.__numakenLoader=true;
 var base="https://horideee.github.io/numaken-homepage/";
 var el=document.getElementById("numaken-content");
 if(!el){el=document.createElement("div");el.id="numaken-content";document.currentScript.parentNode.insertBefore(el,document.currentScript.nextSibling);}
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 Promise.all([
  fetch(base+"top.css?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
  fetch(base+"top-content.html?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}),
  fetch(base+"schedule.json?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
 ]).then(function(a){
  var st=document.createElement("style");st.textContent=a[0];document.head.appendChild(st);
  el.innerHTML=a[1];
  var ul=el.querySelector("[data-nk-schedule]");
  ul.innerHTML=(a[2].lives||[]).map(function(l){
   var details=(l.details||[]).map(function(x){return "<span>"+esc(x)+"</span>";}).join("");
   return '<li><div class="date"><span class="md">'+esc(l.md)+'</span><small>'+esc(l.yearWeekday)+'</small></div><div class="what">'+esc(l.title)+'<span>'+esc(l.venue)+'</span>'+details+'</div></li>';
  }).join("");
  var car=el.querySelector("[data-nk-carousel]");
  if(car){var imgs=[].slice.call(car.querySelectorAll("img")),i=0,count=car.querySelector("[data-nk-count]");
   function show(n){i=(n+imgs.length)%imgs.length;imgs.forEach(function(im,k){im.hidden=k!==i;});count.textContent=("0"+(i+1)).slice(-2)+" / "+("0"+imgs.length).slice(-2);}
   car.querySelector("[data-nk-prev]").addEventListener("click",function(){show(i-1);});
   car.querySelector("[data-nk-next]").addEventListener("click",function(){show(i+1);});}
 }).catch(function(e){el.textContent="読み込めませんでした。";console.error(e);});
})();
