// 日記本のページ。文は本の「はじめに」「あとがき」の原文のまま。次のライブは schedule.json から出る
(function(){
 if(window.__numakenHon)return;window.__numakenHon=true;
 var here=document.currentScript.src.replace(/[^\/]*$/,""),base=here.replace(/hon\/$/,"");
 var el=document.getElementById("numaken-hon");
 var css=`.nk .top1{display:flex;gap:48px;align-items:center;margin:30px 0 44px}.nk .hy{width:270px;flex:none;height:auto;border:1px solid #e6e1d6;box-shadow:1px 3px 12px rgba(36,26,16,.2)}
.nk .top1 small{font-size:12px;color:var(--sub)}.nk .top1 .ttl{font-size:38px;margin:4px 0 0}.nk .sub{font:600 18px var(--m);letter-spacing:.12em}
.nk p{padding:0!important}.nk .au{font:16px var(--m)!important;letter-spacing:.1em;margin:12px 0 0}.nk .sp{font-size:13.5px;color:var(--sub)!important;margin:14px 0 0}.nk .yen{font:600 24px var(--m)!important;margin:12px 0 0}
.nk .buy{display:inline-block;margin-top:14px;padding:8px 38px;border:1px solid var(--ink);text-decoration:none!important}
.nk .bun p{font:16.5px/2.1 var(--m)!important;color:var(--ink);margin:0 0 .5em}.nk .nt{font-size:13px;color:var(--sub)!important;margin:18px 0 0}
.nk .tachi{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:14px}.nk .tachi a{text-decoration:none!important;font-size:12px}.nk .tachi img{display:block;width:100%;height:auto;border:1px solid var(--l);margin-bottom:6px}
.nk .ji{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 40px}.nk .ji img{display:block;width:100%;height:auto}
.nk .kr{display:flex;gap:16px;padding:12px 0;border-top:1px solid var(--l)}.nk .kr>b{flex:0 0 92px;font-weight:600}.nk .kr small{display:block;font-size:13px;color:var(--sub)}
@media(max-width:600px){.nk .top1{gap:20px;margin:14px 0 30px;align-items:flex-start}.nk .hy{width:42%}.nk .top1 .ttl{font-size:25px}.nk .sub{font-size:14px;letter-spacing:.06em}.nk .sp{font-size:12px}.nk .buy{padding:7px 26px}.nk .tachi{gap:8px}.nk .ji{gap:5px;margin-bottom:28px}.nk .tachi a{font-size:11px}}`;
 var html=`<div class="nk">
<div class="top1">
<img class="hy" src="{B}hyoshi.jpg" alt="『墓穴と石　避難日記二〇二六』の表紙">
<div>
<small>日記本</small>
<div class="ttl">墓穴と石</div>
<div class="sub">避難日記二〇二六</div>
<p class="au">沼田謙二朗</p>
<p class="sp">A5判　612ページ<br>2026年12月18日　初版第1刷発行<br>電子版（PDF・EPUB・テキスト）つき</p>
<p class="yen">3,000円</p>
<a class="buy" href="#kau">買う</a>
</div>
</div>
<div class="ji"><a href="{B}jitsu1.jpg" target="_blank" rel="noopener"><img src="{B}jitsu1_s.jpg" alt="本を手に持ったところ。表紙と背"></a><a href="{B}jitsu2.jpg" target="_blank" rel="noopener"><img src="{B}jitsu2_s.jpg" alt="本を開いたところ"></a><a href="{B}jitsu3.jpg" target="_blank" rel="noopener"><img src="{B}jitsu3_s.jpg" alt="千葉ANGAの物販の机に積んだ本"></a></div>
<div class="blk"><div class="h2">はじめに</div><div class="bun"><p>インターネットに日記を公開する。昔は多くの人がやっていたことだった。ネットは、リアルでは言えないことを書ける場所だった。いつからかそれは逆転して、ネットは自由にものが言えない空間になった。</p><p>時代はAIバブルで、文章もフライヤーも動画も音楽も、AIが使われるようになりつつあった。</p><p>反時代的なことをやりたくなった。私小説のような表現を、しなきゃいけないと感じた。自分を晒して、生身になる。</p><p>たかが日記だし、誰が読むかもわからないし、自分の愚かさも浅薄さも鬱陶しさも、ばれてしまうようでおっかない。</p><p>だからこそ、それをやろうと思った。いや、やらなきゃいけないと思った。</p><p>誰かがそれを、やらなきゃいけない。</p><p>ぼくの目には、誰もなにも書かなくなっているように見えた。</p><p>だから、ぼくが書こうと思った。書きはじめたら、なにかが書けると感じていた。</p><p>なぜだか、そう感じていた。</p><p>空白がそこにあった。</p></div><p class="nt">本書には、二〇二六年一月五日から十一月三十日まで、ホームページとはてなブログで公開した日記を、ほぼそのまま収めた。巻末の「日記の外」には、日記以外の場所に書いた文章と詩を収めた。</p></div>
<div class="blk"><div class="h2">立ち読み<small>押すと大きくなります</small></div>
<div class="tachi">
<a href="{B}p5.jpg" target="_blank" rel="noopener"><img src="{B}p5_s.jpg" alt="5ページ、1月5日の日記"><span>1月5日　p.5</span></a>
<a href="{B}p97.jpg" target="_blank" rel="noopener"><img src="{B}p97_s.jpg" alt="97ページ、3月28日の日記"><span>3月28日　p.97</span></a>
<a href="{B}p206.jpg" target="_blank" rel="noopener"><img src="{B}p206_s.jpg" alt="206ページ、5月8日の日記"><span>5月8日　p.206</span></a>
</div></div>
<div class="blk"><div class="h2">あとがきから</div><div class="bun"><p>2026年の、時代の記録です。千葉市の郊外に住む、40才になろうかという独身弾き語り中年男性の、その生態の。この時代に、なにがあったのか。人がどう生きたのかということの、ひとつのサンプル・ケースの提供です。</p></div></div>
<div class="blk" id="kau"><div class="h2">買う</div>
<div class="kr"><b>ライブ会場</b><div>3,000円<div id="nkHonLive"></div></div></div>
<div class="kr"><b>郵送</b><div><a href="https://x.com/numata_kenjirou" target="_blank" rel="noopener">X</a>か<a href="https://www.instagram.com/numata_kenjirou/" target="_blank" rel="noopener">Instagram</a>のDMで</div></div>
<div class="kr"><b>BOOTH</b><div>準備中</div></div>
</div>
<div class="foot"><a href="https://numaken.weebly.com/">トップへ</a><a href="https://numaken.hatenadiary.com/">いまの日記</a><a href="https://numaken.weebly.com/about.html">プロフィール</a></div>
</div>`;
 function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
 function get(f){return fetch(base+f+"?v="+Date.now()).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();});}
 get("words.css").then(function(w){
  var st=document.createElement("style");st.textContent=w+css;document.head.appendChild(st);
  el.innerHTML=html.split("{B}").join(here);
  return get("schedule.json");
 }).then(function(s){
  var today=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10);
  el.querySelector("#nkHonLive").innerHTML=JSON.parse(s).lives.filter(function(l){return l.date>=today;}).sort(function(a,b){return a.date<b.date?-1:1;}).slice(0,3).map(function(l){return "<small>"+esc(l.md+"　"+l.title+(l.venue?"　"+l.venue:""))+"</small>";}).join("")+'<small><a href="https://numaken.weebly.com/">ライブの予定</a></small>';
 }).catch(function(e){if(!el.innerHTML)el.textContent="読み込めませんでした。";console.error(e);});
})();
