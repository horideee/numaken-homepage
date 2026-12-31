// 録音のページがひらかれた数と、曲が押された数をかぞえる（GoatCounter。クッキーは使わない）。
// NA に GoatCounter の名前（〇〇.goatcounter.com の〇〇）を入れると動きだす。空のあいだは何もしない。
// 曲は、人が押して鳴りはじめたときだけ送る（つづけて流れていった曲は送らない）。止めて、同じ曲をまた鳴らしても送らない。
// 自分の分をかぞえないようにするには、その端末でページのアドレスのうしろに #toggle-goatcounter を付けて一度ひらく。
{const NA='';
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
}}
