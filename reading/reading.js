/* /reading/: timeline, shelf and list of the books in books.js. The plain list in the HTML is what
   shows without JavaScript. Spines are absolutely positioned and moved with transforms. */
(function(){
'use strict';
const DAY=864e5,$=s=>document.getElementById(s),D=s=>Date.parse(s+'T00:00:00Z');
const books=window.BOOKS.map(b=>({t:b.title,a:b.author,p:b.pages||0,d:b.finished?D(b.finished):0,h:!!b.loved,say:b.when,st:b.status,gen:b.genre,land:b.country,pub:b.year,q:b.quotes||[],pic0:b.pic,photo:b.photo,look:b.look,gap:b.gap,note:b.note}));
const hash=s=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
books.forEach(b=>{[b.b,b.i,b.c,b.d2,b.f]=b.look?b.look.split(' '):['#22272a','#9aa39c','#22272a','0',['a','s','b'][hash(b.t)%3]]});
const read=books.filter(b=>b.st==='read'),fav=read.filter(b=>b.h).length;
const fmt=(d,o={day:'numeric',month:'long',year:'numeric'})=>new Date(d).toLocaleDateString('en-GB',{...o,timeZone:'UTC'});
const sur=b=>b.a.includes('Le Guin')?'Le Guin':b.a.split(' and ')[0].split(' ').pop();
const WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
let view='time',filter='all',cur=null,order=books;const grp={shelf:'genre',list:'year'};
const bySize=(a,b)=>b[1].length-a[1].length,cut=(n,at,names)=>names[at.filter(x=>n>=x).length],inOrder=names=>(a,b)=>names.indexOf(a[0])-names.indexOf(b[0]);
const ERA=['Before 1800','1800s','1900 to 1949','1950 to 1999','2000 to 2019','2020 onwards'],LEN=['Over 600 pages','400 to 600','200 to 400','Under 200','No page count yet'];
const rankYear=k=>k==='Now'?9999:k==='Next'?0:+k;
const GRP={genre:['Genre',b=>b.gen,bySize],author:['Author',b=>b.a,bySize],land:['Country',b=>b.land,bySize],era:['When written',b=>cut(b.pub,[1800,1900,1950,2000,2020],ERA),inOrder(ERA)],
 year:['Year read',b=>b.st==='read'?''+new Date(b.d).getUTCFullYear():b.st==='now'?'Now':'Next',(a,b)=>rankYear(b[0])-rankYear(a[0])],len:['Length',b=>b.p?cut(-b.p,[-600,-399,-199],LEN):LEN[4],inOrder(LEN)],hue:['Colour',()=>'',bySize]};
$('sorts').innerHTML='<span class="by-l" aria-hidden="true">Group by</span>'+Object.entries(GRP).map(([k,[n]])=>`<button data-s="${k}">${n}</button>`).join('');
// Splits the shown books into labelled groups. Authors with a single book share one group at the end.
function groups(by){const rk={read:0,now:0,todo:1},m=new Map(),ONE='One book each';[...books].filter(FIL[filter][1]).forEach(b=>{const k=GRP[by][1](b);m.has(k)||m.set(k,[]);m.get(k).push(b)});let gs=[...m].sort(GRP[by][2]);
 if(by==='author'){const one=gs.filter(g=>g[1].length<2).flatMap(g=>g[1]);gs=gs.filter(g=>g[1].length>1);if(one.length)gs.push([ONE,one])}
 const c=(a,b)=>by==='len'?b.p-a.p:by==='year'?b.d-a.d:by==='hue'?hue(a)-hue(b):sur(a).localeCompare(sur(b))||a.d-b.d;gs.forEach(g=>g[1].sort((a,b)=>rk[a.st]-rk[b.st]||c(a,b)));return gs}
const hue=b=>{const[r,g,l]=[1,3,5].map(i=>parseInt(b.b.slice(i,i+2),16)/255),M=Math.max(r,g,l),m=Math.min(r,g,l),d=M-m;return d<.09?10+M:((M===r?(g-l)/d+6:M===g?(l-r)/d+2:(r-g)/d+4)%6)};
const FIL={all:['All',()=>true],loved:['Loved',b=>b.h],read:['Read',b=>b.st==='read'],now:['Reading',b=>b.st==='now'],todo:['To read',b=>b.st==='todo']};
$('filters').innerHTML=Object.entries(FIL).map(([k,[n,f]])=>`<button data-f="${k}" aria-pressed="${k==='all'}">${n}<span>${books.filter(f).length}</span></button>`).join('');
const inn=$('in'),cx=document.createElement('canvas').getContext('2d'),HEART='/reading/pics/heart.webp';
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!=null)e.textContent=x;return e};
// Unread books borrow the site's own colours, so they follow the light and dark themes.
const vars=(e,b)=>{const t=b.st==='todo';e.style.setProperty('--b',t?'var(--sunken)':b.b);e.style.setProperty('--i',t?'var(--muted)':b.i);e.style.setProperty('--a',t?'var(--sunken)':b.c)};
books.forEach(b=>{const e=b.el=el('button',`spine ${b.st} d${b.d2} f${b.f}`);vars(e,b);const f=el('span','f');f.append(el('span','t'),el('span','a'));e.append(f);
 if(b.h){const h=el('img','heart');h.src=HEART;h.alt='';e.append(h)}if(b.st==='now')e.append(el('span','rib'));if(b.photo){e.classList.add('photo');f.style.backgroundImage=`url(${b.photo})`}
 e.setAttribute('aria-label',`${b.t}${b.a?' by '+b.a:''}, ${b.st==='read'?'finished '+(b.say||fmt(b.d)):b.st==='now'?'reading now':'to read'}${b.h?', loved':''}`);e.onclick=()=>open(b,e);inn.append(e);
 const p=b.pic0;if(p){const g=b.pic=el('button','pic'),m=el('img');m.loading='lazy';m.decoding='async';m.width=p.w;m.height=p.h;m.src=p.src;m.alt=p.alt;g.append(m);g.setAttribute('aria-label',`${p.alt}. Open ${b.t}`);g.onclick=()=>open(b,g);inn.append(g)}});
const FF={a:['400','Anton',1],s:['400','"Young Serif"',0],b:['700','"Bricolage Grotesque"',0]};
function size(b,S){const small=S<1;b.T=Math.round(b.st==='todo'?(small?31:38):Math.max(small?30:34,(b.p||300)*.118*S));b.L=Math.round((262+hash(b.t)%64+(b.h?22:0))*S);
 const[w,ff,up]=FF[b.f],T=up?b.t.toUpperCase():b.t,m=(s)=>{cx.font=`${w} 100px ${ff}`;return cx.measureText(s).width/100*(up?1.02:1)},u=m(T),pad=small?(b.d2==='1'||b.d2==='3'?34:22):34,min=small?12:14;
 cx.font='500 11.5px "DM Sans"';const last=sur(b),aw=cx.measureText(last).width+12;let show=b.d2!=='2'&&!small,room=b.L-pad-(b.d2==='2'?b.L*.1:0);
 if(show&&u*min+aw>room)show=false;let fs=Math.max(min,Math.min(b.T*(b.f==='a'?.64:.6),58*S,(room-(show?aw:0))/u)),two=null;
 if(u*fs>room){b.L=Math.ceil(u*fs)+pad+(b.d2==='2'?b.L*.1:0)}
 const ws=T.split(' ');if(b.T>=52*S&&ws.length>2&&fs<b.T*.4){let best=[1e9];for(let i=1;i<ws.length;i++){const p=ws.slice(0,i).join(' '),q=ws.slice(i).join(' '),k=Math.max(m(p),m(q));if(k<best[0])best=[k,p,q]}
  const f2=Math.min(b.T*.37,(room-(show?aw:0))/best[0]);if(f2>fs*1.1){fs=f2;two=best}}
 const[t,a]=b.el.firstChild.children;t.textContent='';two?t.append(two[1],el('br'),two[2]):t.textContent=b.t;t.style.fontSize=fs+'px';a.textContent=show?last:'';b.el.style.setProperty('--p',pad/2+'px')}
const put=(e,x,y,w,h,r)=>{e.style.width=w+'px';e.style.height=h+'px';e.style.transform=`translate(${x}px,${y}px)${r?` rotate(${r}deg)`:''}`};
const add=(c,css,h)=>{const e=el('div','z '+c);e.style.cssText=css;e.innerHTML=h||'';inn.prepend(e);return e};
function layout(){
 inn.querySelectorAll('.z').forEach(e=>e.remove());
 const W=document.documentElement.clientWidth,gut=parseFloat(getComputedStyle(document.querySelector('.rd-hero')).paddingLeft),S=W<760?.7:1,R=W-gut,ok=FIL[filter][1],H=360*S,BELOW=S<1?48:70;let y=S<1?28:44;
 inn.classList.toggle('sh',view==='shelf');books.forEach(b=>{size(b,S);b.el.classList.toggle('dim',view==='time'&&!ok(b));b.el.classList.toggle('off',view==='shelf'&&!ok(b));b.el.tabIndex=ok(b)?0:-1;if(b.pic){b.pic.classList.toggle('dim',!ok(b));b.pic.classList.toggle('off',view!=='time');b.pic.tabIndex=ok(b)&&view==='time'?0:-1}});
 // A run of things standing on shelves. Each wrapped row is stretched so both ends meet the margins.
 const run=(items)=>{let row=[],x=gut;const flush=last=>{if(!row.length)return;const base=y+(row.some(i=>i.b||i.p)?H:row[0].h+12),sl=R-x+0,g=row.slice(1).reduce((n,i)=>n+i.g,0),fill=!last||sl<(R-gut)*.16;let px=gut,k=fill&&g?sl/g:0;
    row.forEach((it,i)=>{if(i)px+=it.g*(1+k);const top=base-it.h;
     if(it.b)put(it.b.el,px,top,it.w,it.h);else if(it.p)put(it.p.pic,px,top-3,it.w,it.h,it.r);else add('num '+(it.c||''),`left:${px}px;top:${base-it.up}px;font-size:${it.fs}px`,it.n);
     if(it.m)add('mo',`left:${px}px;top:${base+24}px`,it.m);px+=it.w});
    add('plank',`top:${base}px`);y=base+BELOW+(S<1?6:14);row=[];x=gut};
   items.forEach(it=>{const n=row.length?it.g:0;if(x+n+it.w>R+1&&row.length){flush();}x+=(row.length?it.g:0)+it.w;row.push(it)});flush(true)};
 const num=(n,c)=>{const fs=S<1?92:170;cx.font=`800 ${fs}px "Bricolage Grotesque"`;const m=cx.measureText(n);return{n,c,fs,w:m.width*.96,h:fs*.9,up:(fs+m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2,g:16}};
 if(view==='time'){let pm='',prev=null,items=[];const nw=books.filter(b=>b.st==='now'),td=books.filter(b=>b.st==='todo');let yr=0,fresh=0;
  const push=(b,g,m)=>{if(b.pic){const p={r:b.pic0.w/b.pic0.h},h=Math.min(250*S,(R-gut)*(S<1?.44:.4)/p.r),w=h*p.r;items.push({p:b,w,h,g:g+10*S,m,r:0});m='';g=14*S}items.push({b,w:b.T,h:b.L,g,m})};
  read.forEach(b=>{const Y=new Date(b.d).getUTCFullYear(),days=prev?(b.d-prev.d)/DAY:0;
   if(b.gap){run(items);items=[];const h=S<1?400:460;const e=add('ice',`top:${y}px;height:${h}px`,`<b>${days}</b><img alt="The ship Endurance frozen into the ice at night, 1915" width="600" height="811" loading="lazy" src="/reading/pics/ship.webp"><p>days without finishing a book. ${b.gap}</p>`);y+=h+(S<1?34:60);pm=''}
   if(Y!==yr){items.push({...num(String(Y)),g:items.length?46*S:0});yr=Y;pm='';fresh=1}
   const mo=fmt(b.d,{month:'short'}),k=mo+Y;push(b,fresh?22*S:4+Math.min(days,60)*.55*S,k!==pm?mo:'');pm=k;prev=b;fresh=0});
  run([...items,{...num('Now','n2'),g:46*S},...nw.map((b,i)=>({b,w:b.T,h:b.L,g:i?5:20})),{...num('Next','n2'),g:46*S},...td.map((b,i)=>({b,w:b.T,h:b.L,g:i?5:20}))]);
 }else if(view==='shelf'){
  // Groups stay whole where they can. One too long for its shelf carries on, relabelled, on the next.
  const GAP=52*S,IN=5,AIR=S<1?34:14,A=R-gut;let row=[],x=gut;const wide=bs=>bs.reduce((n,b)=>n+b.T+IN,-IN);cx.font='500 13px "Geist Mono"';
  const flush=()=>{const base=y+H,k=row.length>1?Math.min(80*S,(R-x)/(row.length-1)):0;let px=gut;row.forEach(g=>{let bx=px;g.bs.forEach(b=>{put(b.el,bx,base-b.L,b.T,b.L);bx+=b.T+IN});if(g.l){const e=add('gl'+(g.n?'':' more'),`left:${px}px;top:${base+24}px`);e.textContent=g.l;if(g.n)e.append(el('span','',g.n))}px+=g.w+GAP+k});add('plank',`top:${base}px`);y=base+BELOW+AIR;row=[];x=gut};
  const gs=groups(grp.shelf);gs.forEach(([l,all])=>{let bs=all,n=all.length;const lw=l?cx.measureText(l+' 00').width*1.14+14:0;
   while(bs.length){const at=row.length?x+GAP:gut,room=R-at,w=Math.max(wide(bs),lw);let take=bs.length;
    if(w>room){if(row.length&&(room<lw||room<A*.35||w<A*.5)){flush();continue}take=0;let u=-IN;while(take<bs.length&&u+IN+bs[take].T<=room){u+=IN+bs[take].T;take++}if(row.length&&take<3){flush();continue}take=Math.max(1,take)}
    const p=bs.slice(0,take),pw=Math.max(wide(p),lw);row.push({l,n,bs:p,w:pw});x=at+pw;n=0;bs=bs.slice(take);if(bs.length)flush()}});if(row.length)flush()}
 order=view==='time'?books.filter(ok):groups(grp[view]).flatMap(g=>g[1]);
 $('sorts').querySelectorAll('button').forEach(e=>{e.setAttribute('aria-pressed',e.dataset.s===grp[view]);e.hidden=view==='list'&&e.dataset.s==='hue'});
 inn.style.height=y+'px';const L=view==='list';inn.hidden=L;$('list').hidden=!L;$('sorts').hidden=view==='time';if(L)rows()}
function rows(){const by=grp.list;$('list').className='list';$('list').innerHTML='';groups(by).forEach(([k,bs])=>{$('list').append(el('h2',by==='year'?'':'w',k));bs.forEach(b=>{const r=el('button','row');vars(r,b);r.append(el('b','',b.t));if(b.h){const h=el('img');h.src=HEART;h.alt='Loved';r.append(h)}r.append(el('span','',b.a+(b.d?', '+(b.say&&grp.list==='year'?b.say.replace(/ \d{4}$/,''):b.say||fmt(b.d,grp.list==='year'?{day:'numeric',month:'short'}:undefined)):'')));r.onclick=()=>open(b,r);$('list').append(r)})})}
const dlg=$('dlg');let from=null;
function open(b,src){const r=src&&src.getBoundingClientRect();if(src)from=src;if(r)[['--ct',Math.max(0,r.top)],['--cl',Math.max(0,r.left)],['--cr',Math.max(0,innerWidth-r.right)],['--cb',Math.max(0,innerHeight-r.bottom)]].forEach(([k,v])=>dlg.style.setProperty(k,v+'px'));
 cur=b;vars(dlg,b);dlg.innerHTML='';const s=el('div','sp'),l=el('div'),p=b.pic0;if(b.h){const h=el('div','hrt');h.style.cssText=`aspect-ratio:127/160;background:currentColor;-webkit-mask:url(${HEART}) center/contain no-repeat;mask:url(${HEART}) center/contain no-repeat`;l.append(h)}
 const h=el('h2','',b.t);h.id='dt';const long=Math.max(...b.t.split(' ').map(w=>w.length)),tot=b.t.length;h.style.setProperty('--h',(p?Math.min(9,62/long,150/tot+3.4):Math.min(13,120/long,260/tot+4))+'vw');l.append(h);if(b.a)l.append(el('p','by',b.a));
 b.q.forEach(x=>l.append(el('blockquote',b.q.join('').length>170?'long':'',x[0]==='“'?x:`“${x}”`)));
 const i=read.indexOf(b),gap=i>0&&!b.say&&!read[i-1].say?Math.round((b.d-read[i-1].d)/DAY):0,f=el('p','facts');
 f.textContent=[b.st==='read'?`Finished ${b.say||fmt(b.d)}`:b.st==='now'?'Reading it now':b.note||'On the list',b.p?`about ${b.p} pages`:'',gap?`${gap} ${gap===1?'day':'days'} after ${read[i-1].t}`:''].filter(Boolean).join(', ')+'. ';l.append(f);
 const same=books.filter(x=>x!==b&&b.a&&x.a===b.a);if(same.length){const m=el('p','facts');m.style.marginTop='.6rem';m.append('Also by '+(sur(b))+': ');same.forEach((x,j)=>{if(j)m.append(', ');const k=el('button','lk',x.t);k.onclick=()=>open(x);m.append(k)});l.append(m)}
 s.append(l);if(p){const g=el('figure'),m=el('img');m.src=p.src;m.alt=p.alt;g.append(m);s.append(g)}else s.classList.add('solo');
 const x=el('div','ctl x'),c=el('button','','Close');c.onclick=()=>dlg.close();x.append(c);const pn=el('div','ctl pn'),set=order,at=set.indexOf(b);[['Previous',-1],['Next',1]].forEach(([n,d])=>{const k=el('button','',n);k.onclick=()=>open(set[(at+d+set.length)%set.length]);pn.append(k)});
 dlg.append(s,x,pn);dlg.scrollTop=0;if(!dlg.open){dlg.showModal();document.documentElement.style.overflow='hidden'}else if(document.activeElement===document.body)c.focus()}
dlg.addEventListener('close',()=>{document.documentElement.style.overflow='';from&&from.isConnected&&from.focus({preventScroll:true})});
dlg.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?0:-1;if(d>=0)dlg.querySelectorAll('.pn button')[d].click()});
const press=(id,b)=>$(id).querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e===b)),on=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');b&&(press(id,b),f(b.dataset),layout())});
on('views',d=>{view=d.v});on('filters',d=>{filter=d.f});on('sorts',d=>{grp[view]=d.s});
inn.addEventListener('keydown',e=>{const s=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!s)return;const v=order,i=v.findIndex(b=>b.el===document.activeElement);if(i<0||!v[i+s])return;e.preventDefault();v[i+s].el.focus()});
let rw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==rw){rw=innerWidth;layout()}});
Promise.all(['400 20px Anton','400 20px "Young Serif"','700 20px "Bricolage Grotesque"','500 12px "DM Sans"','800 20px "Bricolage Grotesque"','500 13px "Geist Mono"'].map(f=>document.fonts.load(f))).then(layout,layout);
})();
