// ライブ録音をHPの中でそのまま聴くところ。曲と音は music.json に書いてある。
window.NumakenPlayer=(function(){
 function el(n,c,t){var e=document.createElement(n);if(c)e.className=c;if(t)e.textContent=t;return e;}
 function mmss(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+("0"+s%60).slice(-2);}
 // opt.few：はじめに見せる曲の数（書かなければ全部）　opt.button：写真の下の「聴く」を置く場所　opt.kashi：歌詞へのリンクを出す
 function mount(box,data,opt){
  var S=data.songs,cur=0,drag=false,want=S[0].s,src="",tid=0,a=new Audio(),dir=opt.base+data.dir;
  a.preload="metadata";  // 押してすぐ鳴るように、頭だけ先に読んでおく
  box.textContent="";box.className="mpl";
  var bar=el("div","mplBar"),big=el("button","mplBig"),mid=el("div","mplMid"),name=el("div","mplName"),seek=el("input","mplSeek"),time=el("div","mplTime");
  big.type="button";seek.type="range";seek.min=0;seek.step=1;seek.setAttribute("aria-label","再生位置");
  mid.appendChild(name);mid.appendChild(seek);bar.appendChild(big);bar.appendChild(mid);bar.appendChild(time);
  box.appendChild(el("div","h3",data.title));box.appendChild(el("div","mplSub",data.sub));box.appendChild(bar);
  var list=el("div","mplList"),rows=S.map(function(s,i){
   var r=el("div","mplRow"),b=el("button","mplSong");b.type="button";
   b.appendChild(el("i","",String(i+1)));b.appendChild(el("span","",s.t));b.appendChild(el("i","",mmss(s.d)));
   b.addEventListener("click",function(){if(i===cur&&!a.paused)a.pause();else if(i===cur)play();else load(i,true);});
   r.appendChild(b);
   if(opt.kashi){if(s.kashi){var k=el("a","mplK","歌詞");k.href=s.kashi;k.setAttribute("aria-label",s.t+"の歌詞");r.appendChild(k);}else r.appendChild(el("span","mplK"));}
   if(opt.few&&i>=opt.few)r.hidden=true;
   list.appendChild(r);return r;
  });
  box.appendChild(list);
  var foot=el("div","mplFoot");
  if(opt.few&&S.length>opt.few){
   var more=el("button","mplMore",S.length+"曲ぜんぶ出す");more.type="button";
   more.addEventListener("click",function(){rows.forEach(function(r){r.hidden=false;});more.remove();});foot.appendChild(more);
  }
  var full=el("a","","曲のあいだの話も入った録音");full.href=dir;full.target="_blank";full.rel="noopener";foot.appendChild(full);box.appendChild(foot);
  if(opt.button){
   // 押すと鳴りはじめて、下のプレーヤーまで画面がすべる
   var top=el("button","mplTop",opt.label);top.type="button";opt.button.appendChild(top);
   top.addEventListener("click",function(){
    if(a.paused)play();
    var still=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
    box.scrollIntoView({behavior:still?"auto":"smooth",block:"start"});
   });
  }
  // 一晩をつないだ音（f）を鳴らし、いまどの曲かは時刻（s から e）で決める。話のところは飛ばす
  function len(){return S[cur].e?S[cur].e-S[cur].s:S[cur].d;}
  function pos(){return Math.max(0,(want===null?a.currentTime:want)-S[cur].s);}
  function draw(){
   var on=!a.paused;
   big.textContent=on?"とめる":"聴く";
   big.setAttribute("aria-label",(on?"とめる　":"聴く　")+S[cur].t);
   name.textContent=S[cur].t;
   if(!drag){seek.max=Math.round(len());seek.value=Math.round(pos());}
   seek.setAttribute("aria-valuetext",mmss(+seek.value));
   time.textContent=mmss(+seek.value)+" / "+mmss(len());
   rows.forEach(function(r,i){r.classList.toggle("on",i===cur);});
  }
  function play(){a.play().catch(function(e){if(e.name!=="AbortError"){time.textContent="鳴らせませんでした";console.error(e);}});}
  function jump(){if(want!==null&&a.readyState){a.currentTime=want;want=null;draw();}}
  function mark(i){
   cur=i;rows[i].hidden=false;
   if("mediaSession" in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:S[i].t,artist:"沼田謙二朗",album:data.title});
   draw();
  }
  function open(i){if(S[i].f!==src){src=S[i].f;a.src=dir+src;}}
  function load(i,go){open(i);want=S[i].s;mark(i);jump();if(go)play();}
  function over(){
   if(cur+1>=S.length){a.pause();load(0,false);}
   else if(S[cur+1].f===src&&S[cur+1].s===S[cur].e&&!a.ended)mark(cur+1);
   else load(cur+1,true);
  }
  function tick(){
   if(want!==null||a.seeking)return;
   var r=S[cur].e?S[cur].e-a.currentTime:9;clearTimeout(tid);
   if(r<=.01)over();else{if(r<1.5&&!a.paused)tid=setTimeout(tick,r*1000);draw();}
  }
  big.addEventListener("click",function(){if(a.paused)play();else a.pause();});
  seek.addEventListener("input",function(){drag=true;time.textContent=mmss(+seek.value)+" / "+mmss(len());});
  seek.addEventListener("change",function(){
   drag=false;want=S[cur].s+Math.min(+seek.value,len()-.5);
   if(a.readyState)jump();else play();
  });
  a.addEventListener("loadedmetadata",jump);
  ["play","pause"].forEach(function(n){a.addEventListener(n,draw);});
  ["timeupdate","seeked"].forEach(function(n){a.addEventListener(n,tick);});
  a.addEventListener("ended",over);
  if("mediaSession" in navigator){
   navigator.mediaSession.setActionHandler("nexttrack",function(){if(cur+1<S.length)load(cur+1,true);});
   navigator.mediaSession.setActionHandler("previoustrack",function(){load(pos()>4||!cur?cur:cur-1,true);});
  }
  open(0);draw();
  return{audio:a};
 }
 return{mount:mount};
})();
