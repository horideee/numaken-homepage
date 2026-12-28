// 覗き穴。日本時間の日付で、その日に見える一節が決まる（人の手も、AIも使わない）。
// 1. 何年か前の同じ月日の日記があれば、それ。
// 2. なければ、別の日の日記か、歌詞の一節。
window.NumakenNozoki=(function(){
 function dayNo(d){return Math.floor(Date.parse(d+"T00:00:00Z")/864e5);}
 function today(){return new Date(Date.now()+9*36e5).toISOString().slice(0,10);}
 function choose(data,d){
  var y=+d.slice(0,4),n=dayNo(d);
  var same=data.nikki.filter(function(i){return i.d.slice(5)===d.slice(5)&&+i.d.slice(0,4)<y;});
  if(same.length){var s=same[y%same.length];return{i:s,ago:y-+s.d.slice(0,4)};}
  if(n%3===0)return{i:data.kashi[(n/3)%data.kashi.length],uta:true};
  // まだ来ていない日付のものは使わない
  var old=data.nikki.filter(function(i){return i.d<d;});
  return{i:old[(n*97)%old.length]};
 }
 function ymd(d){var a=d.split("-");return a[0]+"年"+ +a[1]+"月"+ +a[2]+"日";}
 function link(u,t){ // 日記のその文のところまで開く（対応していないブラウザではページの頭が開く）
  var p=t.split("\n")[0].split(/[。？！?!、\u3000 …]/)[0];
  return p.length<4?u:u+"#:~:text="+encodeURIComponent(p).replace(/-/g,"%2D");
 }
 function el(c,t){var e=document.createElement("div");e.className=c;if(t)e.textContent=t;return e;}
 function mount(box,data,d){
  if(box._stop)box._stop();
  var c=choose(data,d||today()),i=c.i;
  box.textContent="";box.className="nzk";
  var hole=el("nzkHole"),t=el("nzkT",i.t),f=el("nzkF","押すとひらく");
  hole.setAttribute("role","button");hole.tabIndex=0;hole.setAttribute("aria-label","覗き穴をひらく");t.setAttribute("aria-hidden","true");
  hole.appendChild(t);box.appendChild(el("nzkH","覗き穴"));box.appendChild(hole);box.appendChild(f);
  if(data.ima){
   var m=el("nzkIma"),s=document.createElement("small"),a=document.createElement("a");
   s.textContent="いまの日記　"+data.ima.title;a.href=data.ima.u;a.target="_blank";a.rel="noopener";a.textContent=data.ima.t||"読む";
   m.appendChild(s);m.appendChild(a);box.appendChild(m);
  }
  // 中の文字が、ゆっくり動く。指やマウスで見る場所を変えられる
  var still=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  var x=0,yy=0,tx=0,ty=0,hold=0,raf=0,t0=performance.now(),open=false,down=null,moved=false;
  function lim(){return[Math.max(0,(t.offsetWidth-150)/2),Math.max(0,(t.offsetHeight-130)/2)];}
  function put(){t.style.transform="translate(calc(-50% + "+x.toFixed(1)+"px),calc(-50% + "+yy.toFixed(1)+"px))";}
  function step(now){
   if(open||!box.isConnected)return;
   var l=lim();
   if(now>hold){var k=(now-t0)/1000;tx=l[0]*Math.cos(k*.55);ty=l[1]*Math.cos(k*.17);}
   x+=(tx-x)*.05;yy+=(ty-yy)*.05;put();raf=requestAnimationFrame(step);
  }
  function first(){var l=lim();x=tx=l[0];yy=ty=l[1];put();}
  first();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!open&&performance.now()-t0<600)first();});
  if(!still)raf=requestAnimationFrame(step);
  function clamp(v,m){return Math.max(-m,Math.min(m,v));}
  hole.addEventListener("pointerdown",function(e){down={px:e.clientX,py:e.clientY,x:x,y:yy};moved=false;});
  hole.addEventListener("pointermove",function(e){
   if(open)return;var l=lim();
   if(down&&(e.pointerType!=="mouse"||e.buttons)){
    var dx=e.clientX-down.px,dy=e.clientY-down.py;if(Math.abs(dx)+Math.abs(dy)>8)moved=true;
    tx=clamp(down.x+dx,l[0]);ty=clamp(down.y+dy,l[1]);
   }else if(e.pointerType==="mouse"){
    var r=hole.getBoundingClientRect();tx=-l[0]*((e.clientX-r.left)/r.width*2-1);ty=-l[1]*((e.clientY-r.top)/r.height*2-1);
   }else return;
   hold=performance.now()+1600;if(still){x=tx;yy=ty;put();}
  });
  function up(){down=null;}
  hole.addEventListener("pointerup",up);hole.addEventListener("pointercancel",up);
  function show(){
   if(open)return;open=true;cancelAnimationFrame(raf);
   box.classList.add("open");hole.removeAttribute("role");hole.removeAttribute("tabindex");hole.removeAttribute("aria-label");t.removeAttribute("aria-hidden");
   hole.style.height=Math.max(150,t.offsetHeight)+"px";
   fit();
   f.textContent="";
   var a=document.createElement("a");a.target="_blank";a.rel="noopener";a.href=link(i.u,i.t);
   if(c.uta)a.textContent="「"+i.title+"」の歌詞を読む";
   else{if(c.ago)f.appendChild(document.createTextNode(c.ago+"年前の今日"));if(c.ago)f.appendChild(document.createElement("br"));a.textContent=ymd(i.d)+"の日記を読む";}
   f.appendChild(a);
  }
  function fit(){ // ひらいたあとの幅に合わせて高さを決める
   var w=Math.min(560,box.clientWidth),p=t.cloneNode(true);p.style.cssText="position:absolute;visibility:hidden;left:0;top:0;transform:none!important;width:"+Math.min(480,w-56)+"px";box.appendChild(p);
   hole.style.height=Math.max(150,p.offsetHeight+60)+"px";p.remove();
  }
  hole.addEventListener("click",function(){if(!moved)show();});
  hole.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){if(!open){e.preventDefault();show();}}});
  function rs(){if(open)fit();}
  window.addEventListener("resize",rs);
  box._stop=function(){cancelAnimationFrame(raf);open=true;window.removeEventListener("resize",rs);};
 }
 return{mount:mount,choose:choose,today:today};
})();
