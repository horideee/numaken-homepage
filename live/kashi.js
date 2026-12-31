// 歌詞の行を押すとその時間に飛び、歌っている行に、段の幅いっぱいの帯がつく部品。録音のページで共通に使う。
// 帯の色はページの :root で決める：--uta（帯）、--utaji（字）、--utabo（左の太い線）。なければ、うすい灰色。
// 時刻は jikan.json：{"題":[[歌いはじめ,歌いおわり,"行"],…]}。秒は曲の始まりから。
// 紙の歌詞より多くくりかえして歌った行は、4つめに [[始,終],…] でその分の時刻を足す（印がもう一度その行にもどる）。
// 行の文字で結びつけるので、kashi.json の歌詞を少し直しても、直した行だけ前後から割りふる。
const Kashi=(()=>{
document.head.insertAdjacentHTML('beforeend','<style>.gy{display:block;width:fit-content;margin-left:-6px;padding:0 6px;border-radius:3px}.gy[data-t]{cursor:pointer}.gy.ren{margin-top:1.9em}.gy.ima{width:auto;margin-right:-12px;background:var(--uta,light-dark(#ececec,#2b2b2b));color:var(--utaji,inherit);box-shadow:inset 6px 0 var(--utabo,light-dark(#111,#f4f4f4));padding-left:12px;margin-left:-12px;border-radius:0}.gy:focus-visible{outline:3px solid #06f}.gy span{display:inline-block}@media(hover:hover){.gy[data-t]:not(.ima):hover{background:light-dark(#f5f5f5,#1f1f1f)}}</style>');
const E=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function awase(L,J){const R=L.map(()=>null);let j=0;
 L.forEach((l,i)=>{for(let k=j;k<Math.min(J.length,j+4);k++)if(J[k][2]===l){R[i]=[J[k][0],J[k][1],J[k][3]||[]];j=k+1;return}});
 const K=R.flatMap((r,i)=>r?[i]:[]);if(K.length<L.length/2)return null; // 半分も合わなければ、時刻なしで文だけ出す
 L.forEach((l,i)=>{if(R[i])return;const a=K.filter(k=>k<i).pop(),b=K.find(k=>k>i);
  if(a===undefined){R[i]=[R[b][0],R[b][0]]}else if(b===undefined)R[i]=[R[a][1],R[a][1]+4];
  else{const s=R[a][1],w=(R[b][0]-s)/(b-a);R[i]=[s+w*(i-a-1),s+w*(i-a)]}});
 return R}
return{
// 歌詞の文と、その曲の時刻（なければ省く）から、<p> の中身を作る
html(text,J){const A=text.split('\n'),L=A.filter(l=>l.trim()),R=J?awase(L,J):null;let n=0,ren=false;
 return A.map(l=>{if(!l.trim()){ren=n>0;return''}const r=R&&R[n++];if(!R)n++;
  const h=`<span class="gy${ren?' ren':''}"${r?` role="button" tabindex="0" data-t="${r[0].toFixed(2)}" data-m="${[[r[0],r[1]],...(r[2]||[])].map(m=>m.map(x=>x.toFixed(2)).join('-')).join()}"`:''}>${E(l).replace(/[^\s]+/g,'<span>$&</span>')}</span>`;ren=false;return h}).join('')},
// 押された行の秒（行でなければ null）。頭が切れないように少し手前にする
osu(ev){const g=ev.target.closest?.('.gy[data-t]');if(g&&ev.detail)g.blur();return g?Math.max(0,g.dataset.t-.3):null},
// p の中で、t 秒に歌っている行に印をつける。次の行まで長くあくときは、歌いおわりで消す
// 前の行が見えていて、次の行が画面の外なら、そこまで送る（下の再生の帯の高さが shita）
hikaru(p,t,shita=0){let g=null;const G=p?[...p.querySelectorAll('.gy[data-t]')].flatMap(e=>e.dataset.m.split(',').map(m=>[...m.split('-').map(Number),e])).sort((a,b)=>a[0]-b[0]):[];
 for(let i=0;i<G.length&&G[i][0]<=t+.1;i++){const e=G[i][1],b=G[i+1]?.[0]??1e9;g=b-e>3&&t>e+1?null:G[i][2]}
 const o=document.querySelector('.gy.ima');if(o===g)return;
 const v=e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight-shita},m=o||this.mae,ok=m&&p?.contains(m)&&v(m);
 o?.classList.remove('ima');o?.removeAttribute('aria-current');if(o)this.mae=o;
 if(!g)return;g.classList.add('ima');g.setAttribute('aria-current','true');
 const r=g.getBoundingClientRect();if(ok&&r.height&&r.bottom>innerHeight-shita-20)scrollBy({top:r.top-(innerHeight-shita)*.35,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
}})();
// 再生中の曲は、題が画面の上についてくる（#ue）。ページのいちばん下まで離れない。
// 題がまだ画面より下にあるときは、下の再生の帯のすぐ上についてくる（右は↓）。そのあいだは帯の曲名の行をたたみ、時間を題の右に出す。
// 再生中でない曲は、歌詞をひらいているときだけ、その下に題がついてきて、歌詞をこえたら離れる
// ついてきている題（右に↑が出る）を押すと、鳴らさずに題の場所までもどる
{document.head.insertAdjacentHTML('beforeend','<style>#ue{position:fixed;z-index:4;margin:0;padding:0;list-style:none}#ue[hidden]{display:none}#ue li{border:0}#ue button{background:var(--on)}#ue b,#ue i{color:inherit}li.kl:not(.on):has(>.ka[open])>button{position:sticky;top:var(--ue,0px);z-index:3;background:var(--bg)}li.tsuku>button{padding-block:10px;box-shadow:0 1px var(--line)}li.tsuku>button>i:last-child{font-size:0}li.tsuku>button>i:last-child::after{content:"↑";content:"↑"/"題の場所へもどる";font-size:20px;font-weight:900;line-height:1}#ue.shita button{box-shadow:0 -1px var(--line)}#ue.shita i:last-child::before{content:attr(data-t);font-size:14px;margin-right:12px}.ueshita #now{display:none}#ue.shita button>i:last-child::after{content:"↓";content:"↓"/"題の場所へ行く"}</style>');
const ue=document.createElement('ul');ue.id='ue';ue.hidden=true;document.body.append(ue);
let q=0,naru=false,mae=null,taka=0;const R=e=>e.getBoundingClientRect(),miru=()=>{q=0;naru||=document.getElementById('play')?.textContent.trim()==='とめる'; // 一度鳴らすまでは出さない
 const o=document.querySelector('#list li.on,#past li.on'),r=o&&R(o),bar=document.getElementById('bar'),_=document.body.classList.contains('ueshita')||(taka=bar.offsetHeight),y=R(bar).bottom-taka,shita=!!r&&R(o.querySelector('button')).bottom>y+1,de=!!(naru&&o&&r.height&&(r.top<-1||shita));
 if(de){if(mae!==o){mae=o;ue.innerHTML=`<li class="tsuku${o.classList.contains('h')?' h':''}">${o.querySelector('button').outerHTML}</li>`;ue.style.color=getComputedStyle(o.querySelector('b')).color}
  ue.classList.toggle('shita',shita);ue.querySelector('i:last-child').dataset.t=document.getElementById('tm').textContent;document.body.classList.toggle('ueshita',shita);ue.style.top=shita?'auto':0;ue.style.bottom=shita?bar.offsetHeight-1+'px':'auto';ue.style.left=r.left+'px';ue.style.width=r.width+'px'}
 else document.body.classList.remove('ueshita');
 ue.hidden=!de;const h=de&&!shita?ue.offsetHeight:0;document.documentElement.style.setProperty('--ue',h+'px');
 document.querySelectorAll('li.kl').forEach(l=>{const k=!l.classList.contains('on')&&l.querySelector('.ka')?.open,r=k&&R(l);l.classList.toggle('tsuku',!!k&&r.top<h-4&&r.bottom>h+60)})},yobu=()=>{q||=requestAnimationFrame(miru)};
addEventListener('scroll',yobu,{passive:true});addEventListener('resize',yobu);document.addEventListener('toggle',yobu,true);
new MutationObserver(yobu).observe(document.body,{subtree:true,childList:true,attributeFilter:['class']});
document.addEventListener('click',e=>{const b=e.target.closest?.('li.tsuku>button');if(!b)return;e.preventDefault();e.stopPropagation();const u=ue.contains(b),l=u?mae:b.parentNode;
 scrollBy({top:R(l).top-(u||ue.classList.contains('shita')?0:ue.offsetHeight),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},true)}
// スペースキーで再生と停止。Tabキーでボタンを選んでいるときと、字を打つ欄では、いつものスペースのまま
{let tab=false;addEventListener('pointerdown',()=>{tab=false},true);
const sp=e=>{if(e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;const f=document.activeElement;
 if(f?.matches('textarea,select,input:not([type=checkbox])')||tab&&f!==document.body)return;
 e.preventDefault();e.stopPropagation();if(e.type==='keydown'&&!e.repeat)document.getElementById('play')?.click()};
addEventListener('keydown',e=>{if(e.key==='Tab')tab=true;sp(e)},true);addEventListener('keyup',sp,true)}
