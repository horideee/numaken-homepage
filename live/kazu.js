// 録音のページがひらかれた数と、曲が押された数をかぞえる（GoatCounter。クッキーは使わない）。
// NA は GoatCounter の名前（numaken.goatcounter.com）。空にすると何もしない。
// 曲は、人が押して鳴りはじめたときだけ送る（つづけて流れていった曲は送らない）。止めて、同じ曲をまた鳴らしても送らない。
// 自分の分をかぞえないようにするには、その端末でページのアドレスのうしろに #toggle-goatcounter を付けて一度ひらく。
{const NA='numaken';
const s=document.currentScript,dai=s.dataset.dai;
if(NA){
window.goatcounter={path:location.pathname};
const g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';g.dataset.goatcounter=`https://${NA}.goatcounter.com/count`;
const yomi=new Promise(r=>{g.onload=r});document.head.append(g);
let mae='';
document.addEventListener('click',e=>{if(!e.target.closest?.('#kiku,#play,#next,#prev,#list li,#ue'))return;
 setTimeout(()=>{const l=document.querySelector('#list li.on');if(!l||l.id===mae||document.getElementById('play').textContent!=='とめる')return;mae=l.id;
  const t=l.querySelector('b').textContent,n=dai+'：'+(t==='話'?'話 '+l.id.slice(1):t);
  yomi.then(()=>window.goatcounter.count({path:n,title:n,event:true}))},400)},true);
// 曲（朗読も）は、8割ぶん聴かれたら「（8割）」を送る。実際に鳴った秒だけ足すので、早送りで飛ばしたところは数えない。流れでつぎに進んだ曲も入る。
const kiita={};let li='',ato=0;
new MutationObserver(()=>{const l=document.querySelector('#list li.on'),m=/^(\d+):(\d+) \/ (\d+):(\d+)$/.exec(document.getElementById('tm').textContent);if(!l||!m)return;
 const t=m[1]*60+ +m[2],zen=m[3]*60+ +m[4],d=t-ato,onaji=li===l.id;li=l.id;ato=t;
 if(!onaji||l.classList.contains('h')||d<=0||d>3||document.getElementById('play').textContent!=='とめる')return;
 const k=kiita[li]||=({s:0});k.s+=d;
 if(!k.okutta&&zen&&k.s>=zen*.8){k.okutta=true;const n=dai+'：'+l.querySelector('b').textContent+'（8割）';yomi.then(()=>window.goatcounter.count({path:n,title:n,event:true}))}
}).observe(document.getElementById('tm'),{childList:true,characterData:true,subtree:true});
}}
