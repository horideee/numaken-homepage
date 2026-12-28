// 歌詞。HPの歌が、だれも見ていないあいだも、時計どおりに一行ずつ流れている。
// 開いたときに見えるのは、いま通りかかっている行。同じ時刻なら、だれが見ても同じ行になる。
window.NumakenKashi=(function(){
 // 長い行は、もとの空白のところで分けて出す（言葉は変えない）
 function cut(l){
  if(l.length<=24)return[l];
  var out=[],c="";
  l.split(/([ \u3000]+)/).forEach(function(p){
   if(c&&!/^[ \u3000]+$/.test(p)&&(c+p).length>24){out.push(c.trim());c=p;}else c+=p;
  });
  if(c.trim())out.push(c.trim());
  return out;
 }
 // 一周ぶんの時間割（秒）
 function table(songs){
  var a=[],t=0;
  function add(o,sec){o.at=t;t+=sec;o.end=t;a.push(o);}
  songs.forEach(function(s){
   add({s:s,t:"",p:""},4); // 曲のはじめは、題だけ
   s.s.forEach(function(v,k){
    var prev="";
    if(k)add({s:s,t:"",p:""},1.6);
    v.forEach(function(l){if((s.hide||[]).indexOf(l)>=0)return;cut(l).forEach(function(x){add({s:s,t:x,p:prev},Math.min(9,2.8+x.length*.17));prev=x;});});
   });
   add({s:s,t:"",p:""},3);
  });
  a.total=t;return a;
 }
 function at(tb,sec){
  var x=((sec%tb.total)+tb.total)%tb.total,lo=0,hi=tb.length-1;
  while(lo<hi){var m=(lo+hi)>>1;if(tb[m].end>x)hi=m;else lo=m+1;}
  return{o:tb[lo],left:tb[lo].end-x};
 }
 function link(u,t){ // その行のところまで開く
  var p=t.split(/[ \u3000]/)[0];
  return p.length<4?u:u+"#:~:text="+encodeURIComponent(p).replace(/-/g,"%2D");
 }
 function el(n,c,t){var e=document.createElement(n);e.className=c;if(t)e.textContent=t;return e;}
 function mount(box,songs,now){
  if(box._stop)box._stop();
  now=now||function(){return Date.now()/1000;};
  var tb=table(songs),timer=0,cur=null;
  box.textContent="";box.className="ksi";
  var w=el("div","ksiW"),p=el("div","ksiP"),t=el("div","ksiT"),f=el("div","ksiF"),a=el("a","ksiA"),b=el("button","ksiB","とめる");
  a.target="_blank";a.rel="noopener";b.type="button";
  w.appendChild(p);w.appendChild(t);f.appendChild(a);f.appendChild(b);
  box.appendChild(el("div","ksiH","歌詞"));box.appendChild(w);box.appendChild(f);
  function show(){
   clearTimeout(timer);
   var r=at(tb,now()),o=r.o;
   if(o!==cur){
    cur=o;p.textContent=o.p;
    var n=el("div","ksiT",o.t);w.replaceChild(n,t);t=n;
    a.textContent="「"+o.s.title+"」を読む";
   }
   a.href=o.t?link(o.s.u,o.t):o.s.u;
   timer=setTimeout(function(){if(box.isConnected)show();},r.left*1000+30);
  }
  b.addEventListener("click",function(){ // とめているあいだも歌は進む。うごかすと、いまの行にもどる
   if(timer){clearTimeout(timer);timer=0;b.textContent="うごかす";}
   else{b.textContent="とめる";show();}
  });
  function vis(){if(!document.hidden&&timer)show();}
  document.addEventListener("visibilitychange",vis);
  box._stop=function(){clearTimeout(timer);timer=0;document.removeEventListener("visibilitychange",vis);};
  show();
 }
 return{mount:mount,table:table,at:at};
})();
