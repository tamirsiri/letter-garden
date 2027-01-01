// The open world: letters lie around in a wide landscape, words are missing from it as shadows.
// A word can be built anywhere on the map, and it turns into its object right there. The missing ones are then dragged to
// their shadow; any other real word stays as a surprise. Every object can be taken apart into its letters again.
window.OPEN_WORLD=K=>{
const {$,WORDS,WORLDS,make,esc,speak,tap,fx,note,trace,cells,base,tone,drawn,blank,G,mix,step}=K,SC=window.SCENES,calm=K.calm,HIGH=1000;
const field=$('field'),art0=$('art'),bench=$('bench'),rack=$('rack'),fly=$('fly'),ART=.5,OBJ=.4,WIDE=4800;
let st=null,drag=null,raf=0,auto=0,moved={};

/* ---------- Surprise words ---------- */
const PAL=[['#ffd23f','#ffe98a','#c2461f'],['#8fd0ff','#d2ecff','#1f5fa8'],['#ff9ec4','#ffd0e2','#b02a6e'],['#a4e268','#d2f5ae','#2c7a35'],['#ffb060','#ffd9a8','#9a4a16'],['#c9b0ff','#e6dbff','#5a2bb0']],SH=['ball','sign','flag','cloud','boat','arch'];
const dict={},plain=new Set(window.SURPRISE.PLAIN);for(const x of window.SURPRISE.PICS.trim().split(/[|\n]/)){const[w,e,...he]=x.split(' ');dict[w]=[e,he.join(' ')]}
const list=()=>{const s=K.live().sur||{},r={...dict,...(s.add||{})};for(const k of s.off||[])delete r[k];return r};
const made={};
const thing=w=>{ // the drawing for any word that has one
  if(K.has(WORDS,w))return WORDS[w];const x=list();if(!K.has(x,w))return null;const id=w+x[w];if(made[id])return made[id];
  const h=[...w].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);return made[id]=make(w,{shape:SH[h%6],c:PAL[(h>>3)%6],emoji:x[w][0],he:x[w][1],q:'',s:''})};
const art=o=>drawn(o);

/* ---------- Where things stand ---------- */
const clampN=(x,a,b)=>Math.min(b,Math.max(a,x));
const sizeUp=()=>{const h=field.clientHeight||400,w=field.clientWidth||800;st.h=field.clientHeight;st.k=h/HIGH;st.W=Math.max(WIDE,Math.ceil(w/st.k));st.L=clampN(40/st.k,62,150);st.R=Math.max(st.L*.56,22/st.k)}; // R: how far a finger may miss
const X=f=>Math.round(f*st.W);
const ok1=k=>K.done(k)&&!(st.redo&&st.redo.has(k)); // redo: playing a finished landscape again
const spot=(k,i)=>{const p=(moved[k]||(K.live().pos||{})[k]||SC[st.at].home[k]);if(p)return p; // a word the owner added gets a free place
  const taken=WORLDS[st.at].words.filter(x=>x!==k&&((K.live().pos||{})[x]||SC[st.at].home[x])).map(x=>(K.live().pos||{})[x]||SC[st.at].home[x]);let best=[500,500],bd=-1;
  for(let a=0;a<60;a++){const q=[70+((a*0.618+i*.29)%1)*860,330+((a*.381+i*.47)%1)*470],d=Math.min(...taken.map(t=>Math.hypot((q[0]-t[0])*4.8,q[1]-t[1])),900);if(d>bd){bd=d;best=q}}return best.map(Math.round)};
const seats=()=>Object.fromEntries(WORLDS[st.at].words.map((k,i)=>[k,spot(k,i)]));
const decors=()=>{const P=K.P();P.d=P.d||{};return P.d[st.at]=P.d[st.at]||[]};
let ZONES=3; // every third of the map has all the letters that any single word needs, and some more for surprises
const letters=ws=>{const n={};for(const w of ws){const c={};for(const l of w)c[l]=(c[l]||0)+1;for(const l in c)n[l]=Math.max(n[l]||0,c[l])}
  for(const l of 'aeioutsrncdbhpgml')n[l]=n[l]||1;return K.shuffle(Object.entries(n).flatMap(([l,m])=>Array(m).fill(l)))};
const area=()=>{const w=(bench.offsetWidth||260)/st.k,h=(bench.offsetHeight||120)/st.k;return{x0:st.bx-w/2,x1:st.bx+w/2,y0:st.by-h/2,y1:st.by+h/2}}; // the building place, in map units
const inside=(x,y,a,m)=>x>a.x0-m&&x<a.x1+m&&y>a.y0-m&&y<a.y1+m;
const free=(z,others,span)=>{const S=Object.values(seats()),R=st.L,lo=span?span[0]:st.W/ZONES*z,hi=span?span[1]:st.W/ZONES*(z+1),a=st.open?area():null,D=decors();
  const pw=($('pal').offsetWidth+10)/st.k,ph=($('pal').offsetHeight-6)/st.k,ok=(x,y,d)=>!(span&&x<span[2]+pw&&y>HIGH-ph)&&x>R&&x<st.W-R&&y>200&&y<HIGH-R*.6&&!S.some(([a,b])=>Math.abs(X(a/1000)-x)<108+R*.45&&y>b-150-R*.4&&y<b+94+R*.45)&&!(a&&inside(x,y,a,R*.5))&&!D.some(o=>Math.hypot(X(o[1]/1000)-x,o[2]-y)<78+R*.4)&&!others.some(o=>Math.hypot(o.x-x,o.y-y)<R*d);
  for(const d of[1.9,1.4,1.05]){for(let i=0;i<160;i++){const x=lo+Math.random()*(hi-lo),y=210+Math.random()*750;if(ok(x,y,d))return[x,y]}}
  return[lo+Math.random()*(hi-lo),HIGH-R*.7]};
const glyph=(l,s)=>{const g=G[l];return trace(l,(u,v)=>[(u-.5)*g[0]*s,mix(g[1],g[2],v)*s+s*.26])};
const TINT=['#ffd23f','#ff9d8d','#8fd0ff','#b5f0a0','#e3c8ff'];
const SIDE=['#c98200','#c2453a','#2a74b8','#3f9440','#7a4fc0'];
const lsvg=(t,s)=>{const d=glyph(t.c,s),n=t.i%5,w=s*.055;return`<path d="${d}" transform="translate(0 ${s*.1})" fill="${SIDE[n]}" stroke="${SIDE[n]}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="${SIDE[n]}" stroke="${SIDE[n]}" stroke-width="${s*.035}" stroke-linejoin="round"/><path d="${d}" fill="${TINT[n]}"/><path d="${d}" fill="url(#sheen)"/>`}; // a soft toy letter: a side, a round face and a shine
const view=()=>({l:field.scrollLeft/st.k,r:(field.scrollLeft+field.clientWidth)/st.k});

/* ---------- Drawing the world ---------- */
const DEF='<filter id="shade" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="#17324d" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in" result="a"/><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="b"/><feFlood flood-color="#fff" flood-opacity=".95"/><feComposite in2="b" operator="in" result="c"/><feComposite in="c" in2="SourceAlpha" operator="out" result="d"/><feMerge><feMergeNode in="a"/><feMergeNode in="d"/></feMerge></filter>';
const horn='<circle r="38" fill="#fffdf4" stroke="#17324d" stroke-width="6"/><path d="M-18 -8H-8L6 -20V20L-8 8H-18Z" fill="#17324d"/><path d="M14 -11q9 11 0 22M21 -18q15 18 0 36" fill="none" stroke="#17324d" stroke-width="5" stroke-linecap="round"/>';
const place=(k,[x,y],i)=>{const o=WORDS[k],on=ok1(k)||K.editing(),tw=k.length*21+38,cx=X(x/1000);
  return`<g class="seat ${on?'full':''} ${st.sel===k?'sel':''}" data-seat="${k}" tabindex="0" role="button" aria-label="${K.editing()?`הזזה ועריכה: ${k}`:on?`${k}, ${esc(o.he)}`:`מקום ריק ${i+1}: השמעת המילה`}" transform="translate(${cx} ${y})"><rect class="halo" x="-112" y="-102" width="224" height="204" rx="28"/><g transform="scale(${ART}) translate(-200 -180)">${on?`${y>450?'<ellipse cx="200" cy="336" rx="150" ry="20" fill="#17324d" opacity=".16"/>':''}<g class="${o.an?'a-'+o.an:''}">${art(o)}</g>`:st.shown[k]?`<g filter="url(#shade)">${blank(o)}</g>`:`<circle class="empty0" cx="200" cy="180" r="178"/><circle class="ring0" cx="200" cy="180" r="128"/>`}</g>${on?`<g class="tag2" transform="translate(0 -114)"><rect x="${-tw/2}" y="-25" width="${tw}" height="44" rx="15"/><text y="8">${k}</text></g>`:`<g class="horn" transform="translate(0 ${st.shown[k]?-116:0}) scale(${clampN((st.shown[k]?15:19)/st.k/38,.8,1.35)})">${horn}</g>`}</g>`};
const fit=()=>{ // the bar under the map changed its height: draw again in the new size
  if(st.h===field.clientHeight||st.fitting)return;st.fitting=true;sizeUp();st.scroll=field.scrollLeft;paint();st.fitting=false};
const paint=()=>{const S=seats(),sc=SC[st.at],w=WORLDS[st.at],keep=st.scroll;$('ground').style.width=Math.round(st.W*st.k)+'px';
  art0.innerHTML=`<svg id="land" class="${w.words.every(ok1)?'alive':''}" viewBox="0 0 ${st.W} ${HIGH}" width="${Math.round(st.W*st.k)}" height="${Math.round(HIGH*st.k)}" role="group" aria-label="${esc(w.name)}"><defs>${DEF}</defs><g style="pointer-events:none">${sc.draw(st.W,X)}</g>
  <g id="seats">${w.words.map((k,i)=>place(k,S[k],i)).join('')}</g><g id="deco"></g><g id="lets"></g></svg>`;
  deco();lets();tray();if(keep!==undefined)field.scrollLeft=keep;if(performance.now()<st.goalT)goTo(st.goal);edges()};
const mine=w=>WORLDS[st.at].words.includes(w)&&!ok1(w); // a missing word that was made but is not in its place yet
const deco=()=>{const D=K.editing()?[]:decors();$('deco').innerHTML=D.map(([w,x,y],i)=>{const o=thing(w),z=mine(w)?ART:OBJ;return o?`<g class="dec ${st.pick===i?'pick':''} ${mine(w)?'want':''}" data-dec="${i}" tabindex="0" role="button" aria-label="${w}, ${esc(o.he)}" transform="translate(${X(x/1000)} ${y})"><ellipse class="glow" rx="${230*z}" ry="${205*z}"/><g transform="scale(${z}) translate(-200 -180)">${y>520?'<ellipse cx="200" cy="340" rx="140" ry="18" fill="#17324d" opacity=".16"/>':''}<rect width="400" height="360" fill="transparent"/><g class="${mine(w)?'':'a-'+['bounce','sway','drift'][i%3]}">${art(o)}</g></g></g>`:''}).join('');tool()};
const lets=()=>{if(K.editing()){$('lets').innerHTML='';return}$('lets').innerHTML=st.pool.map(t=>t.in?'':`<g class="let" data-l="${t.i}" tabindex="0" role="button" aria-label="האות ${t.c}" transform="translate(${t.x.toFixed(0)} ${t.y.toFixed(0)})"><circle r="${st.R}" fill="transparent"/><g class="bob" style="animation-delay:-${(t.i*.37)%3.4}s"><g transform="rotate(${(t.i*47)%25-12})">${lsvg(t,st.L)}</g></g></g>`).join('')};
/* The building place stands on the map, wherever the child wants it */
const tray=()=>{const on=st.open&&!K.editing()&&!st.busy,n=st.sel&&!ok1(st.sel)?st.sel.length:3;bench.hidden=!on;
  if(!st.busy)rack.innerHTML=st.rack.map((i,p)=>`<button class="rt" data-r="${p}" aria-label="האות ${st.pool[i].c}, החזרה לנוף"><svg viewBox="-34 -34 68 68">${lsvg(st.pool[i],52)}</svg></button>`).join('')+'<i class="gap"></i>'.repeat(Math.max(0,n-st.rack.length));
  $('make').disabled=!st.rack.length;$('clear').textContent=st.rack.length?'ניקוי':'סגירה';
  if(on){const w=bench.offsetWidth/2/st.k,h=bench.offsetHeight/2/st.k;st.bx=clampN(st.bx,w+6,st.W-w-6);st.by=clampN(st.by,h+(st.k?44/st.k:0),HIGH-h-6);bench.style.transform=`translate(${st.bx*st.k-bench.offsetWidth/2}px,${st.by*st.k-bench.offsetHeight/2}px)`}
  const full=WORLDS[st.at].words.every(ok1);$('again').hidden=!full;$('owchal').hidden=!full&&!K.boss();$('owchal').textContent=K.P().ch[st.at]?'אתגר שוב':'לאתגר!';$('owhint').hidden=!K.on('hint')||full;
  $('bagn').textContent=(K.P().s||[]).filter(w=>thing(w)).length;chart();fit()};
const clearUnder=span=>{const a=area(),m=st.L*.3;let n=0;for(const t of st.pool)if(!t.in&&inside(t.x,t.y,a,m)){[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in),Array.isArray(span)?span:0);n++}if(n)lets()}; // letters never hide behind the building place
const intoView=()=>{const v=view(),w=bench.offsetWidth/2/st.k+8/st.k;st.bx=clampN(st.bx,v.l+w,Math.max(v.l+w,v.r-w));tray()};
const openAt=(x,y)=>{st.open=true;st.pick=-1;st.bx=x;st.by=y;tray();intoView();clearUnder();deco()};
const nearby=()=>{ // a good place to build in what the child sees now
  const v=view();if(st.open&&st.bx>v.l+40&&st.bx<v.r-40)return;const m=(v.l+v.r)/2,S=Object.values(seats()),D=decors();let best=null,bs=1e9;
  for(const y of[760,640,520,850,400])for(const dx of[0,-.14,.14]){const x=m+dx*(v.r-v.l),q=S.filter(([a,b])=>Math.abs(X(a/1000)-x)<260&&Math.abs(b-y)<190).length*3+D.filter(o=>Math.abs(X(o[1]/1000)-x)<220&&Math.abs(o[2]-y)<150).length*2+Math.abs(dx)+(y===760?0:.3);if(q<bs){bs=q;best=[x,y]}}
  openAt(...best)};
let bub=0;
const tell=(t,ms)=>{const e=$('bubble');$('btext').textContent=t;e.hidden=!t;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');clearTimeout(bub);if(ms)bub=setTimeout(guide,ms)};
const guide=()=>{if(!st||$('map').hidden)return;const w=WORLDS[st.at],left=w.words.filter(k=>!ok1(k)).length,wait=decors().find(d=>mine(d[0]));
  tell(K.editing()?'מצב עריכה: גררו מילה למקום אחר, או לחצו עליה כדי לערוך.':wait?`יצרתם ${wait[0]}! עכשיו גררו אותו אל המקום הריק שלו בנוף.`:st.rack.length?'לחצו "צרו!" והמילה תהפוך לחפץ בדיוק כאן.':st.sel&&!ok1(st.sel)?`${st.sel.length} אותיות. הקשיבו, ואספו אותן לפי הסדר.`:!left?(K.P().ch[st.at]?'הנוף הושלם! אפשר להמשיך להמציא מילים.':'כל החפצים במקום! עכשיו האתגר מחכה לכם.'):left===w.words.length?'משהו נעלם מהנוף! לחצו על רמקול כדי לשמוע מה חסר.':`עוד ${left===1?'חפץ אחד חסר':left+' חפצים חסרים'}. לחצו על רמקול.`)};
const edges=()=>{const m=field.scrollWidth-field.clientWidth;$('goL').hidden=field.scrollLeft<8;$('goR').hidden=field.scrollLeft>m-8;const v=view(),e=$('win');if(e){e.style.left=v.l/st.W*100+'%';e.style.width=Math.min(100,(v.r-v.l)/st.W*100)+'%'}};
const chart=()=>{const S=seats();$('mini').innerHTML='<b id="win"></b>'+Object.entries(S).map(([k,[x]])=>`<i class="${ok1(k)?'got':''}" style="left:${x/10}%"></i>`).join('')+(K.editing()?'':decors().filter(d=>mine(d[0])).map(d=>`<i class="made" style="left:${d[1]/10}%"></i>`).join(''));edges()};

/* ---------- One empty place at a time: the game brings the child to it ---------- */
const nextUp=from=>{const S=seats(),todo=WORLDS[st.at].words.filter(k=>!ok1(k)).sort((a,b)=>S[a][0]-S[b][0]);return decors().map(d=>d[0]).find(mine)||todo.find(k=>S[k][0]>(from??-1))||todo[0]};
const focus=(k,say)=>{if(!k||st.busy)return;const[sx,y]=seats()[k],x=X(sx/1000),w=field.clientWidth/st.k,l=clampN(x-w/2,0,Math.max(0,st.W-w)),m=Math.max(st.R,54/st.k),span=[l+m,l+w-m,l];st.sel=k;
  field.querySelectorAll('.seat').forEach(e=>e.classList.toggle('sel',e.dataset.seat===k));
  if(!decors().some(d=>d[0]===k)){st.open=true;st.pick=-1;st.bx=x;st.by=y;tray();const h=bench.offsetHeight/st.k,D=decors(),low=y+110+h/2,high=y-150-h/2,busy=q=>D.filter(d=>Math.abs(X(d[1]/1000)-x)<240&&Math.abs(d[2]-q)<h/2+70).length+(q+h/2>HIGH-4||q-h/2<90?5:0);
    st.by=busy(high)<busy(low)?high:low;tray();clearUnder(span);gather(k,span);deco()}else tray();
  goTo(x);if(say)speak(k);guide()};
const gather=(k,span)=>{ // the letters this word needs are all in sight, so nobody has to search for them
  const n={};let moved=0;for(const c of k)n[c]=(n[c]||0)+1;for(const i of st.rack)n[st.pool[i].c]--;
  for(const c in n){const all=st.pool.filter(t=>!t.in&&t.c===c),seen=all.filter(t=>t.x>span[0]&&t.x<span[1]).length;for(const t of all.filter(t=>!(t.x>span[0]&&t.x<span[1])).slice(0,Math.max(0,n[c]-seen))){[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in),span);moved++}}
  if(moved)lets()};

/* ---------- Building ---------- */
const take=(i,pos=st.rack.length)=>{const t=st.pool[i];if(t.in||st.busy)return;if(st.rack.length>=12)return tell('אפשר עד 12 אותיות במילה.',3000);nearby();t.in=true;st.pick=-1;st.t0=st.t0||Date.now();st.rack.splice(pos,0,i);note(330+st.rack.length*40,0,.12);lets();tray();if(st.bx-bench.offsetWidth/2/st.k<view().l||st.bx+bench.offsetWidth/2/st.k>view().r)intoView();clearUnder();tool()};
const back=p=>{const[i]=st.rack.splice(p,1),t=st.pool[i];t.in=false;[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in));lets();tray()};
const empty=()=>{const r=st.rack;st.rack=[];for(const i of r){const t=st.pool[i];t.in=false;[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in))}lets();tray()};
const shake=()=>{rack.classList.remove('bad');void rack.offsetWidth;rack.classList.add('bad')};
const create=()=>{if(!st.rack.length||st.busy)return;const w=st.rack.map(i=>st.pool[i].c).join(''),here=WORLDS[st.at].words.includes(w);
  if(here&&ok1(w)){fx(392,440);speak(w);tell(`${w} כבר במקום שלו. נסו מילה אחרת!`,4000);return empty()}
  const twin=here?decors().findIndex(d=>d[0]===w):-1;if(twin>=0){speak(w);st.pick=twin;empty();st.open=false;tray();deco();goTo(X(decors()[twin][1]/1000));return tell(`כבר יצרתם ${w}. גררו אותו אל המקום הריק שלו.`,4500)}
  const o=thing(w);
  if(!o){if(plain.has(w)){fx(523,659);speak(w,true);return tell(`${w} היא מילה אמיתית באנגלית! אין לה ציור, נסו מילה אחרת.`,5000)}
    st.miss++;fx(220,196);shake();react('oops',1500);return tell('לא מצאתי חפץ למילה הזאת. שנו את הסדר, או החליפו אות.',5000)}
  morph(o,here)};
const morph=(o,target)=>{ // the letters bend into the object right where they stand, a little larger first
  const w=o.w,cs=cells(o),r=field.getBoundingClientRect(),z=(target?ART:OBJ)*st.k,K1=Math.min(z*1.75,r.height*.8/360),x=st.bx,y=clampN(st.by,190,880),cx=r.left+x*st.k-field.scrollLeft,cy=r.top+y*st.k,t0=performance.now(),D=calm?1:1000;
  const bx=clampN(cx-200*K1,r.left+4,r.right-400*K1-4),by=clampN(cy-180*K1,r.top+4,r.bottom-360*K1-4);
  const from=[...rack.querySelectorAll('.rt')].map((b,i)=>{const q=b.getBoundingClientRect(),g=G[w[i]],s=q.width*.76;return(u,v)=>[q.left+q.width/2+(u-.5)*g[0]*s,q.top+q.height/2+mix(g[1],g[2],v)*s+s*.26]});
  st.busy=true;st.open=false;tray();fly.removeAttribute('hidden');fly.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);tell('רגע של קסם…');
  fly.innerHTML=`<g id="fly1"><g id="fu" transform="translate(${bx} ${by}) scale(${K1})" opacity="0">${o.back||''}${base(o)}</g><g>${cs.map((_,i)=>`<path class="fl" fill="${tone(o,i)}" stroke="${o.c[2]}" stroke-width="3" paint-order="stroke"/>`).join('')}</g><g id="ff" transform="translate(${bx} ${by}) scale(${K1})" opacity="0">${o.front||''}</g></g>`;
  const ps=[...fly.querySelectorAll('.fl')],me=st;if(target)fx(523,659,784,1047);else fx(659,523,784,988,1319);speak(w,true);
  st.after=()=>{st.after=null;stop();st.busy=false;const D=decors();D.push([w,Math.round(x/st.W*1000),Math.round(y)]);while(D.length>20)D.shift();st.pick=D.length-1;if(!target){const P=K.P();P.s=P.s||[];if(!P.s.includes(w))P.s.push(w)}K.save();react('joy',1600);empty();for(const t of st.pool)if(!t.in&&Math.hypot(t.x-x,t.y-y)<110)[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in));lets();deco();
    if(target)guide();else tell(`${w} זה ${o.he}! הוא נשאר כאן. אפשר לגרור אותו, או לפרק אותו חזרה לאותיות.`,7000)};
  const tick=now=>{if(st!==me||!st.busy)return;const t=Math.min(1,(now-t0)/D);
    ps.forEach((p,i)=>{let e=Math.min(1,Math.max(0,t*1.5-i*.5/ps.length));e=e<.5?4*e**3:1-(2-2*e)**3/2;p.setAttribute('d',trace(w[i],(u,v)=>{const a=from[i](u,v),b=cs[i](u,v);return[mix(a[0],bx+b[0]*K1,e),mix(a[1],by+b[1]*K1,e)-Math.sin(Math.PI*e)*26]}))});
    $('fu').setAttribute('opacity',step(.6,1,t));$('ff').setAttribute('opacity',step(.85,1,t));
    if(t<1)raf=requestAnimationFrame(tick);else{fly.insertAdjacentHTML('beforeend',K.confetti(bx+200*K1,by+180*K1,120*K1));const g=$('fly1'),q=z/K1;g.style.transition=calm?'none':'transform .38s ease-in .45s';g.style.transform=`translate(${cx-(bx+200*K1)*q}px,${cy-(by+180*K1)*q}px) scale(${q})`;setTimeout(()=>{if(st===me&&st.after)st.after()},calm?0:860)}};
  raf=requestAnimationFrame(tick)};
const stop=()=>{cancelAnimationFrame(raf);fly.setAttribute('hidden','');fly.innerHTML=''};

/* ---------- Objects on the map ---------- */
const tool=()=>{const e=$('tool'),d=st.pick>=0&&!K.editing()&&!st.busy&&decors()[st.pick];e.hidden=!d;if(!d)return;const z=mine(d[0])?ART:OBJ;$('away').hidden=mine(d[0]);
  const x=X(d[1]/1000)*st.k,h=e.offsetHeight,w=e.offsetWidth,c=d[2]*st.k,r=190*z*st.k,s=210*z*st.k,H=HIGH*st.k,v=view(),m=c-h/2,free=[[x-w/2,c-r-h-4],[x-w/2,c+r+4],[x+s,m],[x-s-w,m],[x+s+46,m],[x-s-w-46,m]];
  const good=([l,t])=>t>46&&t+h<H-2&&l>v.l*st.k+2&&l+w<v.r*st.k-2&&!Object.entries(seats()).some(([k,[a,b]])=>!ok1(k)&&Math.hypot(clampN(X(a/1000)*st.k,l,l+w)-X(a/1000)*st.k,clampN(b*st.k,t,t+h)-b*st.k)<44); // never on an empty place: a press there must not take the object apart
  const [l,t]=free.find(good)||free.find(([,t])=>t>46&&t+h<H)||free[1];e.style.transform=`translate(${clampN(l,4,st.W*st.k-w-4)}px,${t}px)`};
const apart=()=>{const D=decors(),d=D[st.pick];if(!d||st.busy)return;D.splice(st.pick,1);st.pick=-1;if(st.rack.length)empty();const x=X(d[1]/1000); // its letters come back to the building place, in order, so one of them can be changed
  st.open=true;st.bx=x;st.by=d[2];for(const c of d[0]){const t=st.pool.filter(t=>!t.in&&t.c===c).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];if(t){t.in=true;st.rack.push(t.i)}else{const t={c,i:st.pool.length,in:true,z:Math.min(ZONES-1,Math.floor(x/st.W*ZONES)),x,y:d[2],extra:true};st.pool.push(t);st.rack.push(t.i)}}
  fx(659,523,392);K.save();lets();tray();intoView();clearUnder();deco();tell('פירקתם! שנו אות או סדר, ולחצו "צרו!"',5000)};
const away=()=>{const D=decors(),d=D[st.pick];if(!d)return;D.splice(st.pick,1);st.pick=-1;K.save();deco();tray();tell(`${d[0]} חזר לאוסף.`,3000)};
const land=(cx,cy)=>{const r=$('land').getBoundingClientRect(),f=field.getBoundingClientRect();return cx<f.left||cx>f.right||cy<f.top||cy>f.bottom?null:[(cx-r.left)/st.k,(cy-r.top)/st.k]};
const seatAt=([x,y])=>{let b=null,bd=Math.max(130,56/st.k);for(const[k,[a,c]]of Object.entries(seats())){const d=Math.hypot(X(a/1000)-x,c-y);if(d<bd){bd=d;b=k}}return b};
const setDown=(i,p)=>{const D=decors(),d=D[i],w=d[0],k=seatAt(p),o=thing(w);st.pick=i;
  if(mine(w)&&k===w){D.splice(i,1);return win(w)}
  if(k&&!ok1(k)){if(mine(w)){st.miss++;fx(220,196);react('oops',1500);tell(`${w} לא שייך לכאן. חפשו את המקום הריק שלו.`,4000)}else{fx(330,294);tell(`זה ${w}, ${o.he}. לא זה מה שחסר כאן!`,4500)}return deco()}
  d[1]=Math.round(p[0]/st.W*1000);d[2]=Math.round(clampN(p[1],110,930));fx(392);K.save();deco();chart();if(mine(w))guide()};
const win=k=>{const h=st.hints[k]||0,[x,y]=seats()[k];if(st.redo)st.redo.delete(k);const s=Math.max(1,3-(h>0)-(st.miss>1)),msg=K.seal(k,s,st.miss,Date.now()-(st.t0||Date.now()));st.miss=0;st.t0=0;st.sel=null;st.pick=-1;st.scroll=field.scrollLeft;paint();
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=K.confetti(X(x/1000),y,120);$('land').append(g);setTimeout(()=>g.remove(),1500);fx(523,659,784,1047);speak(k);react('joy',2600);st.wins=(st.wins||0)+1;
  const w=WORLDS[st.at];if(w.words.every(ok1)){fx(523,659,784,1047,1319,1568);tell(msg+' כל הנוף התעורר לחיים!',6000);if(tut)tutEnd()}else{tell(msg,4500);const me=st,from=seats()[k][0];if(tut)tut.done=true;setTimeout(()=>{if(st===me&&!st.busy&&!K.editing()&&!$('map').hidden&&!st.rack.length){const go=()=>{if(st===me&&!st.busy&&!st.rack.length)focus(nextUp(from),true)};if(!tut&&K.on('ask')&&st.wins%2===0)question(k,go);else go();if(tut)tutLast()}},calm?0:1900)}K.tabs()};
const goTo=x=>{st.goal=x;st.goalT=performance.now()+900;field.scrollTo({left:x*st.k-field.clientWidth/2,behavior:calm?'auto':'smooth'})};
const listen=k=>{if(st.busy)return;const i=st.pick,d=decors()[i];if(d&&d[0]===k&&!ok1(k)){const[x,y]=seats()[k];return setDown(i,[X(x/1000),y])} // the chosen object, and then a press on its place
  if(tut&&k===tut.k)tut.heard=true;tap(k);if(ok1(k))return tell(`${k}, ${WORDS[k].he}`,3000);focus(k)};
const hint=()=>{if(st.busy)return;const D=decors(),todo=WORLDS[st.at].words.filter(k=>!ok1(k)),w0=D.findIndex(d=>mine(d[0]));if(!todo.length)return;
  if(w0>=0){const k=D[w0][0];st.hints[k]=(st.hints[k]||0)+1;goTo(X(seats()[k][0]/1000));field.querySelectorAll('.seat').forEach(e=>e.classList.toggle('sel',e.dataset.seat===k));return tell(`כאן המקום של ${k}. גררו אותו לכאן.`,5000)}
  if(!st.sel||ok1(st.sel)){st.sel=todo[0];goTo(X(seats()[st.sel][0]/1000));listen(st.sel);return tell('משהו חסר כאן. לחצו שוב על רמז כדי לראות את הצורה.',5000)}
  const w=st.sel;st.hints[w]=(st.hints[w]||0)+1;if(!st.shown[w]){st.shown[w]=true;st.scroll=field.scrollLeft;paint();speak(w,true);return tell('זאת הצורה של מה שחסר. רמז נוסף ייתן אות. רמזים מורידים כוכב אחד.',6000)}
  let i=0;while(i<st.rack.length&&i<w.length&&st.pool[st.rack[i]].c===w[i])i++;while(st.rack.length>i)back(st.rack.length-1);
  if(i>=w.length)return tell('כל האותיות במקום. לחצו "צרו!"',4000);nearby();const t=nearest(w[i]);if(t)take(t.i);speak(w,true);tell(`הנה האות ${i+1} מתוך ${w.length}. רמז מוריד כוכב אחד.`,4000)};
const nearest=c=>{const v=view(),m=st.open?st.bx:(v.l+v.r)/2;return st.pool.filter(t=>!t.in&&t.c===c).sort((a,b)=>Math.abs(a.x-m)-Math.abs(b.x-m))[0]};

/* ---------- The collection ---------- */
const bag=()=>{const P=K.P(),mine=(P.s||[]).filter(w=>thing(w)).reverse(),n=Object.keys(list()).length;
  K.modal(`<h2>האוסף שלי</h2><p>${mine.length?`המצאתם ${mine.length===1?'חפץ אחד':mine.length+' חפצים'}. מחכים לכם עוד הרבה, בסך הכול יש ${n}!`:'כל מילה אמיתית באנגלית יכולה להפוך לחפץ. נסו למשל שלוש אותיות של חיה!'}</p><div class="bag">${mine.map(w=>{const o=thing(w);return`<button data-b="${w}"><svg viewBox="0 0 400 360" aria-hidden="true">${art(o)}</svg><bdi>${w}</bdi><small>${esc(o.he)}</small></button>`}).join('')}</div>${mine.length?'<p style="margin-top:10px"><small>לחיצה על חפץ משמיעה אותו ומוציאה אותו לנוף.</small></p>':''}<div class="row"><button class="go" data-a="close">חזרה לנוף</button></div>`)};
$('box').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b||!st||st.busy)return;const w=b.dataset.b,D=decors(),v=view();speak(w,true);K.close();D.push([w,Math.round((v.l+v.r)/2/st.W*1000),430+D.length%3*90]);while(D.length>20)D.shift();st.pick=D.length-1;K.save();deco();chart();tell(`${w} יצא לנוף. גררו אותו לאן שתרצו.`,4000)});

/* ---------- Touch, mouse, keyboard ---------- */
/* A finger that slides over a letter moves the map. Holding for a moment, or pulling up or down, picks the letter up */
const HOLD=200;let glide=0,moving=0;
const pickUp=()=>{drag.go=true;if(drag.show){drag.show();drag.el.classList.add('lifted');const g=$('ghost');g.style.transform=`translate(${drag.cx-g.clientWidth/2}px,${drag.cy-g.clientHeight/2}px)`;if(!auto)roll()}};
const lift=(e,o)=>{if(drag||e.button)return;cancelAnimationFrame(glide);drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,go:false,...o};if(drag.show&&drag.soft&&e.pointerType!=='mouse'){const d=drag;d.wait=setTimeout(()=>{if(drag===d&&!d.go)pickUp()},HOLD)}else drag.soft=false};
field.addEventListener('touchmove',e=>{if(drag&&drag.go&&drag.show&&e.cancelable)e.preventDefault()},{passive:false});
field.addEventListener('contextmenu',e=>e.preventDefault());
const ghost=(h,s)=>{const g=$('ghost');g.innerHTML=h;g.style.width=g.style.height=s+'px';g.hidden=false};
const slot=(x,skip)=>[...rack.querySelectorAll('.rt')].filter(b=>b!==skip).findIndex(b=>{const z=b.getBoundingClientRect();return x<z.left+z.width/2});
const onBench=(x,y)=>{if(bench.hidden)return false;const r=bench.getBoundingClientRect();return x>r.left-12&&x<r.right+12&&y>r.top-12&&y<r.bottom+12};
const dropLetter=(t,x,y)=>{if(onBench(x,y)){const q=slot(x);return take(t.i,q<0?undefined:q)}const p=land(x,y);if(!p)return;const px=clampN(p[0],st.L,st.W-st.L),py=clampN(p[1],150,HIGH-st.L*.6);
  if(!st.rack.length){const n=st.pool.filter(o=>o!==t&&!o.in&&Math.hypot(o.x-px,o.y-py)<st.L*1.7).sort((a,b)=>Math.hypot(a.x-px,a.y-py)-Math.hypot(b.x-px,b.y-py))[0];
    if(n){const l=n.x<px?[n,t]:[t,n];openAt((n.x+px)/2,(n.y+py)/2);take(l[0].i);return take(l[1].i)}} // two letters side by side start a word right there
  t.x=px;t.y=py;t.z=Math.min(ZONES-1,Math.floor(px/st.W*ZONES));lets()};
field.addEventListener('pointerdown',e=>{if(!st||st.busy||e.target.closest('#bench,#tool'))return;const l=e.target.closest('.let'),d=e.target.closest('.dec'),s=e.target.closest('.seat');
  if(l){const t=st.pool[+l.dataset.l];return lift(e,{el:l,soft:true,tap:()=>take(t.i),show:()=>ghost(`<svg viewBox="-60 -60 120 120">${lsvg(t,100)}</svg>`,Math.max(56,st.L*st.k*1.4)),drop:(x,y)=>dropLetter(t,x,y)})}
  if(d){const i=+d.dataset.dec,x=decors()[i],o=thing(x[0]);return lift(e,{el:d,soft:!mine(x[0])&&st.pick!==i,tap:()=>{st.pick=st.pick===i?-1:i;tap(x[0]);deco();if(mine(x[0]))guide();else tell(`${x[0]}, ${o.he}`,3000)},show:()=>{$('tool').hidden=true;ghost(`<svg viewBox="0 0 400 360">${art(o)}</svg>`,400*(mine(x[0])?ART:OBJ)*st.k*1.1)},drop:(a,b)=>{const p=land(a,b);if(p)setDown(i,p);else tool()}})}
  if(s&&K.editing()){const k=s.dataset.seat;e.preventDefault();return lift(e,{el:s,tap:()=>K.edit(k),show:()=>ghost(`<svg viewBox="0 0 400 360">${art(WORDS[k])}</svg>`,400*ART*st.k),drop:(a,b)=>{const p=land(a,b);if(p){moved[k]=[clampN(Math.round(p[0]/st.W*1000),35,965),clampN(Math.round(p[1]),260,890)];st.scroll=field.scrollLeft;paint();K.moved()}}})}
  const still=e.pointerType==='mouse'||performance.now()-moving>140,tap=()=>{if(!still)return;if(s)return listen(s.dataset.seat);if(K.editing())return;const p=land(e.clientX,e.clientY);if(!p)return;if(st.pick>=0){st.pick=-1;deco();return}openAt(...p);if(!st.rack.length)tell('כאן בונים! לחצו על אותיות כדי להביא אותן לכאן.',4500)};
  lift(e,e.pointerType==='mouse'?{pan:field.scrollLeft,tap}:{tap})});
bench.addEventListener('pointerdown',e=>{if(!st||st.busy||e.target.closest('#make,#clear'))return;e.preventDefault();const b=e.target.closest('.rt');
  if(b){const p=+b.dataset.r,t=st.pool[st.rack[p]];return lift(e,{el:b,stay:true,tap:()=>back(p),show:()=>ghost(`<svg viewBox="-60 -60 120 120">${lsvg(t,100)}</svg>`,60),drop:(x,y)=>{const q=slot(x,b),[i]=st.rack.splice(p,1);if(onBench(x,y)){st.rack.splice(q<0?st.rack.length:q,0,i);return tray()}t.in=false;const m=land(x,y);if(m){t.x=clampN(m[0],st.L,st.W-st.L);t.y=clampN(m[1],150,HIGH-st.L*.6)}lets();tray()}})}
  const x=st.bx,y=st.by;lift(e,{slide:(dx,dy)=>{st.bx=x+dx/st.k;st.by=y+dy/st.k;tray()},drop:clearUnder})});
const roll=()=>{if(!drag||!drag.go||!drag.show){auto=0;return}const r=field.getBoundingClientRect(),x=drag.cx,m=46,v=drag.stay?0:x<r.left+m&&x<drag.x-24?-1:x>r.right-m&&x>drag.x+24?1:0;if(v&&drag.cy<r.bottom)field.scrollLeft+=v*13;auto=requestAnimationFrame(roll)};
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.cx=e.clientX;drag.cy=e.clientY;
  if(!drag.go){if(Math.hypot(dx,dy)<7)return;if(drag.soft&&(Math.abs(dx)>=Math.abs(dy)||Math.abs(dy)<12))return;pickUp()}
  if(drag.pan!==undefined){const n=performance.now();drag.v=.7*(drag.v||0)+.3*(e.clientX-(drag.px??e.clientX))/Math.max(1,n-(drag.pt||n-16));drag.px=e.clientX;drag.pt=n;field.scrollLeft=drag.pan-dx}else if(drag.slide)drag.slide(dx,dy);else if(drag.show){const g=$('ghost');g.style.transform=`translate(${e.clientX-g.clientWidth/2}px,${e.clientY-g.clientHeight/2}px)`}});
const end=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;clearTimeout(d.wait);$('ghost').hidden=true;if(d.pan!==undefined&&d.go&&!calm&&performance.now()-d.pt<60)coast(d.v);if(d.el)d.el.classList.remove('lifted');if(!st||st.busy||$('map').hidden)return;if(e.type==='pointercancel'){tool();return}if(!d.go)d.tap&&d.tap();else if(d.drop)d.drop(e.clientX,e.clientY)};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
field.addEventListener('scroll',()=>{moving=performance.now();if(st){st.scroll=field.scrollLeft;edges()}},{passive:true});
field.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();cancelAnimationFrame(glide);field.scrollLeft+=e.deltaY*(e.deltaMode===1?32:1)}},{passive:false});
const coast=v=>{let t=performance.now(),x=field.scrollLeft;const f=n=>{const dt=Math.min(40,n-t);t=n;x-=v*dt;v*=Math.pow(.996,dt);field.scrollLeft=x;if(Math.abs(v)>.03)glide=requestAnimationFrame(f)};glide=requestAnimationFrame(f)}; // the map keeps moving a little after a fast pull
const go=d=>field.scrollBy({left:d*field.clientWidth*.7,behavior:calm?'auto':'smooth'});
for(const[id,d]of[['goL',-1],['goR',1]]){const b=$(id);let run=0,w=0,long=false;const halt=()=>{clearTimeout(w);cancelAnimationFrame(run)}; // a press moves most of a screen; holding keeps moving
  b.addEventListener('pointerdown',()=>{long=false;halt();w=setTimeout(()=>{long=true;let t=performance.now();const f=n=>{field.scrollLeft+=d*(n-t)*.9;t=n;run=requestAnimationFrame(f)};run=requestAnimationFrame(f)},280)});
  for(const k of['pointerup','pointerleave','pointercancel'])b.addEventListener(k,halt);b.onclick=()=>{if(!long)go(d);long=false}}
{const m=$('mini');let on=false;const to=e=>{const r=m.getBoundingClientRect();field.scrollLeft=(e.clientX-r.left)/r.width*st.W*st.k-field.clientWidth/2}; // the bar is dragged like a slider
  m.addEventListener('pointerdown',e=>{if(!st)return;cancelAnimationFrame(glide);on=true;m.setPointerCapture(e.pointerId);to(e)});m.addEventListener('pointermove',e=>{if(on)to(e)});for(const k of['pointerup','pointercancel'])m.addEventListener(k,()=>on=false)}
$('make').onclick=create;$('clear').onclick=()=>{if(st.rack.length)return empty();st.open=false;tray();guide()};$('apart').onclick=apart;$('away').onclick=away;$('owhint').onclick=hint;$('bag').onclick=bag;$('owchal').onclick=K.quiz;
$('again').onclick=()=>{st.redo=new Set(WORLDS[st.at].words);st.hints={};st.shown={};st.sel=null;st.miss=0;paint();focus(nextUp(),true)};
const act=e=>{if(e.key!=='Enter'&&e.key!==' ')return;const l=e.target.closest('.let'),s=e.target.closest('.seat'),d=e.target.closest('.dec'),b=e.target.closest('.rt');if(!l&&!s&&!d&&!b)return;e.preventDefault();e.stopPropagation();if(l)take(+l.dataset.l);else if(s)K.editing()?K.edit(s.dataset.seat):listen(s.dataset.seat);else if(d){st.pick=+d.dataset.dec;tap(decors()[st.pick][0]);deco();$('apart').focus()}else back(+b.dataset.r)};
field.addEventListener('keydown',act);
addEventListener('keydown',e=>{if(!st||st.busy||!K.active()||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='Backspace'&&st.rack.length)return back(st.rack.length-1);if(e.key==='Enter'&&e.target.tagName!=='BUTTON'&&!e.target.closest('g'))return create();
  if(e.key==='ArrowLeft')return go(-1);if(e.key==='ArrowRight')return go(1);const c=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():'',t=c&&nearest(c);if(t)take(t.i)});

/* ---------- The animal that goes along: it stands in the corner, reacts, talks and asks ---------- */
const A=K.A;let pose='',poseT=0;
const mark=(box,c,on)=>{const p=box.querySelector('.pet');if(p)p.classList.toggle(c,on)};
const talkFor=(box,text)=>{mark(box,'talk',true);clearTimeout(box.talkT);box.talkT=setTimeout(()=>mark(box,'talk',false),Math.min(9000,700+text.length*75))};
const react=(c,ms=0)=>{if(pose===c&&c==='nap')return;pose=c;clearTimeout(poseT);for(const x of['joy','oops','nap','wave'])mark($('pal'),x,x===c);if(ms)poseT=setTimeout(()=>react(''),ms)};
let worn='';
const dress=()=>{const k=K.pet(),h=K.hat(),id=k+h+K.text('n_'+k);if(id===worn)return;worn=id;$('pal').innerHTML=A.svg(k,h);$('foxa').innerHTML=A.svg(k,h);$('chata').innerHTML=A.svg(k,h);document.querySelectorAll('.nev').forEach(e=>{e.setAttribute('viewBox',A.FACE);e.innerHTML=A.draw(k,h)});$('helpn').textContent='שאלו את '+K.text('n_'+k);$('pal').setAttribute('aria-label',K.text('n_'+k));react('wave',2200)};
$('pal').onclick=()=>{if(!st)return;const l=K.text('cheer').split('|').map(s=>s.trim()).filter(Boolean),t=l[Math.floor(Math.random()*l.length)];if(!t)return react('joy',1200);react('joy',900);talkFor($('pal'),t);tell(t,4500);if(K.on('voice'))speak(t,false,true,A.VOICE[K.pet()])};
let after=null,askT=0;
const chatOff=()=>{$('chat').hidden=true;$('pal').style.visibility='';clearTimeout(askT);const f=after;after=null;if(f)f()};
const question=(k,next)=>{ // a small question about the word that was just made; it gives no points and can be skipped
  const he=w=>WORDS[w].he.split(',')[0].trim(),right=he(k),others=[...new Set(Object.keys(WORDS).map(he))].filter(h=>h!==right),t=`יצרתם ${k}! מה הפירוש של ${k}?`;after=next;
  $('chatt').textContent=t;$('chatb').innerHTML=K.shuffle([right,...K.shuffle(others).slice(0,2)]).map(h=>`<button data-h="${esc(h)}">${esc(h)}</button>`).join('')+'<button data-h="" class="skip">המשך</button>';$('chat').hidden=false;$('pal').style.visibility='hidden';talkFor($('chata'),t);speak(k,true);
  const me=st;clearTimeout(askT);askT=setTimeout(()=>{if(st===me)chatOff()},20000);
  $('chatb').onclick=e=>{const b=e.target.closest('button');if(!b||$('chatb').dataset.done)return;if(!b.dataset.h)return chatOff();const ok=b.dataset.h===right;$('chatb').dataset.done='1';b.classList.add(ok?'yes':'no');for(const x of $('chatb').children)if(x.dataset.h===right)x.classList.add('yes');
    mark($('chata'),ok?'joy':'oops',true);fx(...(ok?[523,659,784]:[330,294]));$('chatt').textContent=ok?`נכון! ${k} זה ${right}.`:`כמעט! ${k} זה ${right}.`;clearTimeout(askT);askT=setTimeout(()=>{delete $('chatb').dataset.done;mark($('chata'),'joy',false);mark($('chata'),'oops',false);chatOff()},1900)}};

/* ---------- The guide: a finger that goes to the next thing to do, and a dog called Max who explains it. Only the first world has it; later he answers questions ---------- */
const TUT='letter-garden-guide';let tut=null,help=null,idle=performance.now(),hx=0,hy=0,hrun=0,fx1=-999,fy1=0,fw=0;
const taughtList=()=>{try{return JSON.parse(localStorage.getItem(TUT))||[]}catch(e){return[]}};
const taught=()=>taughtList().includes(K.name());
const tutStart=k=>{tut={k,heard:false,said:'',done:false};help=null;handGo()};
const tutLast=()=>{tut.last=performance.now()};
const tutEnd=()=>{tut=null;try{localStorage.setItem(TUT,JSON.stringify([...new Set([...taughtList(),K.name()])].slice(-60)))}catch(e){}handOff();guide()};
const inView=x=>{const v=view();return x>v.l+st.R*.5&&x<v.r-st.R*.5};
const step1=()=>{ // {at: selector, to: selector for a drag, text}
  if(st.busy)return null;const k=tut?tut.k:st.sel,D=decors(),i=D.findIndex(d=>mine(d[0]));
  if(tut&&tut.last)return{at:`[data-seat="${st.sel}"] .horn`,text:K.text('g_turn')};
  if(tut&&tut.done)return null;
  if(i>=0)return{at:`[data-dec="${i}"] rect`,to:`[data-seat="${D[i][0]}"] .halo`,x:X(D[i][1]/1000),text:K.text(tut?'g_drag':'h_drag')};
  if(!k||ok1(k))return K.P().ch[st.at]||$('owchal').hidden?null:{at:'#owchal',text:K.text('h_done')};
  const horn1={at:`[data-seat="${k}"] .horn`,x:X(seats()[k][0]/1000)},w=st.rack.map(i=>st.pool[i].c).join('');
  if(!tut){if(!st.rack.length)return{...horn1,text:K.text('h_listen')};return w.length>=k.length?{at:'#make',text:K.text('h_make')}:{at:K.on('hint')?'#owhint':'#bench',text:K.on('hint')?K.text('h_stuck'):'המשיכו לאסוף אותיות.'}}
  if(!tut.heard)return{...horn1,text:K.text('g_hello')};
  let n=0;while(n<w.length&&w[n]===k[n])n++;
  if(n<w.length)return{at:`[data-r="${n}"]`,text:K.text('g_wrong')};
  if(n===k.length)return{at:'#make',text:K.text('g_make')};
  const t=nearest(k[n]);if(!t)return null;return{at:`[data-l="${t.i}"]`,x:t.x,text:K.text(n?'g_next':'g_first',{c:k[n]}),quiet:true}};
const handOff=()=>{cancelAnimationFrame(hrun);hrun=0;help=null;$('hand').hidden=true;$('fox').hidden=true;$('pal').style.visibility='';$('bubble').classList.remove('off')};
const handGo=()=>{if(hrun)return;const f0=field.getBoundingClientRect();hx=f0.left+f0.width/2;hy=f0.bottom-30;let t0=performance.now(),last='';
  const mid=s=>{const e=s&&document.querySelector(s);if(!e||e.closest('[hidden]'))return null;const r=e.getBoundingClientRect();return r.width?[r.left+r.width/2,r.top+r.height/2]:null};
  const run=now=>{hrun=requestAnimationFrame(run);const on=(tut||help)&&K.active()&&!(drag&&drag.go),s=on?step1():null,a=s&&mid(s.at),H=$('hand'),F=$('fox');
    if(tut&&tut.last&&now-tut.last>7000)return tutEnd();
    if(!a){H.hidden=F.hidden=true;$('pal').style.visibility='';$('bubble').classList.toggle('off',!!tut&&!st.busy&&!tut.done);last='';return}
    const key=s.at+s.text;if(key!==last){last=key;t0=now;$('foxt').textContent=s.text;talkFor($('foxa'),s.text);$('foxskip').hidden=!tut;if(tut&&tut.said!==s.text){tut.said=s.text;if(!s.quiet&&K.on('voice'))speak(s.text,false,true,A.VOICE[K.pet()])}if(s.x!==undefined&&!inView(s.x))goTo(s.x)}
    let[x,y]=a,press=0;const c=s.to&&mid(s.to),T=(now-t0)/1000;
    if(c){const q=(T%2.4)/2.4,m=step(.18,.72,q);x+=(c[0]-x)*m;y+=(c[1]-y)*m;press=q>.1&&q<.8?1:0;if(calm){[x,y]=c}}else press=calm?0:Math.max(0,Math.sin(T*4.2))**2;
    const g=calm?1:c&&T>.6?.5:.16;hx+=(x-hx)*g;hy+=(y-hy)*g;H.hidden=F.hidden=false;$('pal').style.visibility='hidden';H.style.transform=`translate(${hx-13}px,${hy-4+(1-press)*9}px) scale(${1-press*.1})`;
    const f=field.getBoundingClientRect(),w=F.offsetWidth,h=F.offsetHeight,X1=clampN(a[0]-w/2,6,innerWidth-w-6),boxes=[bench,document.querySelector('.seat.sel .halo'),...(c?[document.querySelector(s.at),document.querySelector(s.to)]:[])].filter(e=>e&&!e.closest('[hidden]')).map(e=>e.getBoundingClientRect()),
      over=y=>boxes.reduce((n,r)=>n+Math.max(0,Math.min(X1+w,r.right)-Math.max(X1,r.left))*Math.max(0,Math.min(y+h,r.bottom)-Math.max(y,r.top)),0)+(y<f.top-34||y+h>innerHeight-4?1e6:0)+(y<a[1]+10&&y+h>a[1]-24?5e5:0),
      top=[a[1]-h-34,f.top+4,Math.max(a[1],c?c[1]:0)+80,f.bottom-h-4].reduce((b,y)=>over(y)<over(b)-60?y:b);
    if(Math.hypot(X1-fx1,top-fy1)>16||w!==fw){const far=Math.hypot(X1-fx1,top-fy1)>60&&fx1>-900;fx1=X1;fy1=top;fw=w;if(far){mark($('foxa'),'walk',true);setTimeout(()=>mark($('foxa'),'walk',false),520)}F.style.transform=`translate(${X1}px,${top}px)`}$('bubble').classList.add('off')};
  hrun=requestAnimationFrame(run)};
const busyNow=()=>{idle=performance.now();if(pose==='nap')react('');if(help&&!tut)handOff()};
for(const k of['pointerdown','keydown','wheel'])addEventListener(k,busyNow,{capture:true,passive:true});
setInterval(()=>{if(!st)return;const quiet=performance.now()-idle;if(quiet>30000&&!tut&&!help)react('nap',0);if(st.at>=K.num().guide||tut||help||st.busy||drag||!K.active()||document.hidden||!$('chat').hidden||quiet<K.num().idle*1000)return;const s=step1();if(!s)return;if(s.x!==undefined&&!inView(s.x))goTo(s.x);help=true;handGo()},1000); // nobody stays stuck: after a while the finger shows what to do
$('foxskip').onclick=()=>{if(tut)tutEnd()};
const showMe=()=>{K.close();const k=nextUp();if(!k)return tell('הכול כבר במקום! אפשר לשחק שוב או לעבור עולם.',4000);if(st.rack.length)empty();focus(k);tutStart(k)};

/* ---------- Asking Max: ready answers about the game, and a small dictionary. Nothing that is typed leaves the device ---------- */
const plainHe=s=>String(s).replace(/[\u0591-\u05C7]/g,'').replace(/[^א-תa-zA-Z0-9 ]/g,' ').replace(/ +/g,' ').trim().toLowerCase();
const inHebrew=q=>{ // Hebrew -> an English word of the game
  const all=[...Object.keys(WORDS).map(k=>[k,[...(WORDS[k].ok||[]),...WORDS[k].he.split(',')]]),...Object.entries(list()).map(([w,[,h]])=>[w,h.split(',')])];
  for(const t of[q,q.replace(/^(ה|ל)/,''),'ל'+q])if(t)for(const[w,hs]of all)if(hs.some(h=>plainHe(h)===t))return w;return''};
const say1=w=>`<button type="button" data-say="${w}">${w} 🔊</button>`;
const missing=w=>WORLDS.some(x=>x.words.includes(w)&&!K.done(w));
const reply=raw=>{const q=plainHe(raw),k=st.sel&&!ok1(st.sel)?st.sel:nextUp(),N=K.num(),hintOn=K.on('hint'),has1=(...a)=>a.some(x=>q.includes(x)),pay=()=>{if(!decors().some(d=>d[0]===k))st.hints[k]=(st.hints[k]||0)+1};
  if(!q)return'כתבו לי שאלה, או בחרו אחת מהשאלות למטה.';
  if(has1('מתחילה','אות ראשונה'))return!k?'כל המילים כבר במקום!':!hintOn?'הרמזים סגורים עכשיו. הקשיבו שוב לרמקול!':(pay(),`המילה מתחילה באות <bdi>${k[0]}</bdi>. זה נחשב רמז.`);
  if(has1('כמה אותיות'))return k?`במילה הזאת יש ${k.length} אותיות. ראו את המשבצות במקום הבנייה.`:'כל המילים כבר במקום!';
  if(has1('פירוש','מה המילה','מה חסר','בעברית')&&!/[a-z]{2}/.test(q))return!k?'כל המילים כבר במקום!':!hintOn?'הרמזים סגורים עכשיו. הקשיבו שוב לרמקול!':(pay(),`המילה שחסרה פירושה בעברית: ${esc(WORDS[k].he)}. זה נחשב רמז.`);
  for(const x of K.live().qa||[])if(x.q.split(',').some(t=>{t=plainHe(t);return t&&q.includes(t)}))return esc(x.a); // the owner's own answers come first
  const m=q.match(/^(?:איך (?:אומרים|כותבים|מאייתים|קוראים ל)|מה זה|מה זאת|תרגם|תרגמי|תרגום של) ?(?:את )?(.+?)(?: באנגלית| בעברית)?$/),es=q.match(/[a-z]{2,12}/g)||[],e=es.filter(w=>thing(w)).pop()||es.pop();
  if(e){const o=thing(e);return o?`<bdi>${e}</bdi> זה ${esc(o.he)}. ${say1(e)}`:plain.has(e)?`<bdi>${e}</bdi> היא מילה אמיתית באנגלית, אבל אין לי ציור או תרגום שלה. ${say1(e)}`:`את <bdi>${e}</bdi> אני לא מכיר. בדקו את האיות, או שאלו את המורה.`}
  const word=h=>{const w=inHebrew(h);if(!w)return'';if(missing(w)){speak(w,true);return`זאת אחת המילים שצריך ליצור במשחק, אז לא אגלה איך כותבים אותה. הקשיבו! <button type="button" data-say="${w}">שמעו שוב 🔊</button>`}speak(w,true);return`${esc(h)} באנגלית: ${say1(w)}`};
  if(m){const a=word(m[1]);if(a)return a}
  if(has1('כוכב'))return`כל מילה נותנת עד 3 כוכבים. רמז מוריד כוכב אחד, וגם כמה טעויות. ${N.need?`${N.need} כוכבים פותחים את העולם הבא.`:'כל העולמות פתוחים.'}`;
  if(has1('נקוד','ניקוד'))return`כל מילה שמגיעה למקום שלה נותנת עד ${N.word} נקודות, ואתגר עולם נותן ${N.chal}. נקודות שצברתם לא יורדות.`;
  if(has1('פרק','פירוק','למחוק','להעיף'))return'לחצו על החפץ, ואז על "פירוק". האותיות יחזרו למקום הבנייה, ואפשר לשנות אותן.';
  if(has1('רמז'))return'הרמז הראשון מראה את הצורה של מה שחסר. הבאים נותנים אות. רמזים מורידים כוכב אחד, לא יותר.';
  if(has1('אוסף','הפתע'))return'כל מילה אמיתית שתמציאו הופכת לחפץ ונשמרת ב"האוסף". נסו שמות של חיות או מאכלים!';
  if(has1('נעול','עולם הבא','עולמות'))return N.need?`צוברים ${N.need} כוכבים בעולם אחד, והעולם הבא נפתח.`:'כל העולמות פתוחים. בחרו אחד למעלה!';
  if(has1('אתגר','פרס','כובע'))return'כשכל החפצים במקום נפתח האתגר. מי שמצליח מקבל פרס לחיה שלו ונקודות.';
  if(has1('לא שומע','אין קול','אין צליל','קול','צליל'))return'בדקו שהמכשיר לא על שקט ושהכפתור "צליל" דלוק. לחיצה על הרמקול משמיעה את המילה שוב.';
  if(has1('לגלול','לזוז','גלילה','להזיז'))return'מחליקים על הנוף ימינה ושמאלה, או גוררים את הפס למטה. כדי לגרור אות, מחזיקים אותה רגע.';
  if(has1('השם שלי','לשנות שם','שינוי שם'))return'לחצו על השם שלכם למעלה (בטלפון הוא בתוך "תפריט"), ואז על "עריכת השם".';
  if(has1('מי אתה','מי את','איך קוראים לך','שמך',plainHe(K.text('n_'+K.pet()))))return esc(K.text('n_'+K.pet()))+' כאן! אני עוזר במשחק ומכיר מאות מילים באנגלית.';
  if(has1('תודה'))return'בכיף!';
  if(has1('שלום','היי','מה נשמע'))return'שלום! במה לעזור?';
  if(has1('מה עושים','מה לעשות','איך משחקים','לא מבין','לא הבנתי','עזרה','עכשיו','נתקע'))return nextStep(k);
  const b=word(q);return b||'על זה אני עוד לא יודע לענות. נסו לשאול "איך אומרים כלב באנגלית?" או שאלה על המשחק. בשאלות אחרות המורה תעזור!'};
const nextStep=k=>{const w=decors().find(d=>mine(d[0]));return w?`יצרתם <bdi>${w[0]}</bdi>. עכשיו גררו אותו אל המקום הריק הזוהר.`:!k?'הכול במקום! לחצו על "לאתגר!"':st.rack.length>=k.length?'יש מספיק אותיות. לחצו "צרו!"':st.rack.length?`אספתם ${st.rack.length} אותיות מתוך ${k.length}. המשיכו לפי מה ששמעתם.`:'לחצו על הרמקול כדי לשמוע מה חסר, אספו את האותיות לפי הסדר, ולחצו "צרו!"'};
let talk=[];
const askWin=()=>{const h=K.on('hint'),chips=['מה לעשות עכשיו?','כמה אותיות יש?',...(h?['באיזו אות המילה מתחילה? (רמז)','מה הפירוש בעברית? (רמז)']:[]),'איך מפרקים חפץ?','איך מקבלים כוכבים?'];
  K.modal(`<div style="display:flex;gap:12px;align-items:center"><div id="aska" style="flex:none">${A.svg(K.pet(),K.hat(),'height:120px','wave')}</div><div><h2 style="margin:0">${esc(K.text('n_'+K.pet()))} כאן!</h2><p>שאלו אותי על המשחק, או איך אומרים מילה באנגלית.</p></div></div>
  <div class="talk" id="talk" aria-live="polite">${talk.map(([m,t])=>`<p class="${m}">${t}</p>`).join('')}</div>
  <div class="chips">${chips.map(c=>`<button type="button" data-ask="${esc(c)}">${c}</button>`).join('')}${st.at===0?'<button type="button" data-show="1">הראו לי עם האצבע</button>':''}</div>
  <form data-f="ask"><label>שאלה אחרת<input name="q" maxlength="80" autocomplete="off" placeholder="איך אומרים כלב באנגלית?"></label><div class="row" style="margin-top:0"><button class="go">שאלו</button><button type="button" data-a="close">חזרה למשחק</button></div></form>`);const t=$('talk');t.scrollTop=t.scrollHeight};
const asked=q=>{q=q.trim();if(!st||!q)return;talk.push(['me',esc(q)],['he',reply(q.replace('(רמז)',''))]);talk=talk.slice(-12);const t=$('talk');t.innerHTML=talk.map(([m,t])=>`<p class="${m}">${t}</p>`).join('');t.scrollTop=t.scrollHeight;const a=talk[talk.length-1][1],said=a.replace(/<[^>]*>/g,'');mark($('aska'),'wave',false);talkFor($('aska'),said);if(!a.includes('data-say')&&K.on('voice'))speak(said.replace(/&#\d+;/g,' '),false,true,A.VOICE[K.pet()])};
$('box').addEventListener('click',e=>{const b=e.target.closest('[data-ask],[data-say],[data-show]');if(!b||!st)return;if(b.dataset.say)tap(b.dataset.say);else if(b.dataset.show)showMe();else asked(b.dataset.ask)});
$('box').addEventListener('submit',e=>{if(e.target.dataset.f!=='ask')return;const i=e.target.q;asked(i.value);i.value=''});
$('help').onclick=()=>{if(!st||st.busy)return;if(tut)tutEnd();askWin()};

return{
  show(at){const ws=WORLDS[at].words,sig=at+':'+ws.join();if(st&&st.after)st.after();
    if(!st||st.sig!==sig){WORLDS[at].words.forEach(VOICE.load);stop();handOff();tut=null;talk=[];after=null;chatOff();st={at,sig,rack:[],sel:null,hints:{},shown:{},miss:0,t0:0,pool:[],pick:-1,open:false,bx:600,by:760,busy:false,scroll:0};sizeUp();ZONES=st.k<.3?2:3;for(let z=0;z<ZONES;z++)for(const c of letters(ws)){const t={c,i:st.pool.length,in:false,z};[t.x,t.y]=free(z,st.pool);st.pool.push(t)}}
    else{const W=st.W,L=st.L;sizeUp();if(st.W!==W){for(const t of st.pool)t.x*=st.W/W;st.bx*=st.W/W}if(Math.abs(st.L-L)>12)for(const t of st.pool)if(!t.in)[t.x,t.y]=free(t.z,st.pool.filter(o=>o!==t&&!o.in&&o.i<t.i))}
    st.pick=Math.min(st.pick,decors().length-1);paint();guide();this.wake()},
  wake(){if(!st||st.begun||!K.active())return;st.begun=true;const k=nextUp();if(!k)return;const first=st.at===0&&K.num().guide>0&&!taught();focus(k,!first);if(first)tutStart(k)},
  dress,hide(){if(st&&st.after)st.after();stop();handOff();after=null;chatOff();clearTimeout(bub);$('ghost').hidden=true;drag=null},
  gift(g){if(g>0)tell(`הפתעה! עוד ${g===1?'נקודה אחת':g+' נקודות'} על המהירות.`,4000)},
  moved:()=>moved,settled(){moved={}},dict,list,thing};
};
