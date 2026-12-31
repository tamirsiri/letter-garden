// The open world: letters lie around in a landscape, words are missing from it as shadows.
// Collect letters in the tray, press "create", and drag what came out to its shadow. Any other real word becomes a surprise.
window.OPEN_WORLD=K=>{
const {$,WORDS,WORLDS,make,esc,speak,fx,note,trace,cells,base,tone,drawn,blank,G,mix,step}=K,SC=window.SCENES,calm=K.calm,HIGH=1000;
const field=$('field'),rack=$('rack'),fly=$('fly'),ART=.68;
let st=null,drag=null,raf=0,moved={};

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
const sizeUp=()=>{const h=field.clientHeight||400,w=field.clientWidth||800;st.k=h/HIGH;st.W=Math.max(2800,Math.ceil(w/st.k));st.L=Math.min(190,Math.max(104,47/st.k))};
const X=f=>Math.round(f*st.W);
const ok1=k=>K.done(k)&&!(st.redo&&st.redo.has(k)); // redo: playing a finished landscape again
const spot=(k,i)=>{const p=(moved[k]||(K.live().pos||{})[k]||SC[st.at].home[k]);if(p)return p; // a word the owner added gets a free place
  const taken=WORLDS[st.at].words.filter(x=>x!==k&&((K.live().pos||{})[x]||SC[st.at].home[x])).map(x=>(K.live().pos||{})[x]||SC[st.at].home[x]);let best=[500,500],bd=-1;
  for(let a=0;a<60;a++){const q=[70+((a*0.618+i*.29)%1)*860,330+((a*.381+i*.47)%1)*470],d=Math.min(...taken.map(t=>Math.hypot((q[0]-t[0])*2.8,q[1]-t[1])),900);if(d>bd){bd=d;best=q}}return best.map(Math.round)};
const seats=()=>Object.fromEntries(WORLDS[st.at].words.map((k,i)=>[k,spot(k,i)]));
const letters=ws=>{ // enough for every single word of this world, and some more for surprises
  const n={};for(const w of ws){const c={};for(const l of w)c[l]=(c[l]||0)+1;for(const l in c)n[l]=Math.max(n[l]||0,c[l])}
  for(const l of 'aeioutsrncdbhpgml')n[l]=n[l]||1;return K.shuffle(Object.entries(n).flatMap(([l,m])=>Array(m).fill(l)))};
const free=(L,others)=>{const S=seats(),sp=K.shuffle(SC[st.at].spots.map(([x,y])=>[X(x/1000),y])),R=st.L,ok=(x,y,d)=>x>R*.6&&x<st.W-R*.6&&y>210&&y<HIGH-R*.55&&!Object.values(S).some(([a,b])=>Math.abs(X(a/1000)-x)<150+R*.42&&y>b-190-R*.4&&y<b+126+R*.42)&&!others.some(o=>Math.hypot(o.x-x,o.y-y)<R*d);
  for(const d of[1.25,1.02,.85]){for(const[x,y]of sp)if(ok(x,y,d))return[x,y];for(let i=0;i<260;i++){const x=Math.random()*st.W,y=230+Math.random()*700;if(ok(x,y,d))return[x,y]}}
  return[X(Math.random()),HIGH-R*.6]};
const glyph=(l,s)=>{const g=G[l];return trace(l,(u,v)=>[(u-.5)*g[0]*s,mix(g[1],g[2],v)*s+s*.26])};
const TINT=['#ffd23f','#ff9d8d','#8fd0ff','#b5f0a0','#e3c8ff'];
const lsvg=(t,s)=>{const d=glyph(t.c,s);return`<path d="${d}" transform="translate(0 ${s*.055})" fill="#17324d" stroke="#17324d" stroke-width="${s*.1}" stroke-linejoin="round"/><path d="${d}" fill="${TINT[t.i%5]}"/>`};

/* ---------- Drawing the world ---------- */
const DEF='<filter id="shade" x="-10%" y="-10%" width="120%" height="120%"><feFlood flood-color="#17324d" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in" result="a"/><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="b"/><feFlood flood-color="#fff" flood-opacity=".95"/><feComposite in2="b" operator="in" result="c"/><feComposite in="c" in2="SourceAlpha" operator="out" result="d"/><feMerge><feMergeNode in="a"/><feMergeNode in="d"/></feMerge></filter>';
const horn='<circle r="38" fill="#fffdf4" stroke="#17324d" stroke-width="6"/><path d="M-18 -8H-8L6 -20V20L-8 8H-18Z" fill="#17324d"/><path d="M14 -11q9 11 0 22M21 -18q15 18 0 36" fill="none" stroke="#17324d" stroke-width="5" stroke-linecap="round"/>';
const place=(k,[x,y],i)=>{const o=WORDS[k],on=ok1(k)||K.editing(),tw=k.length*24+44,cx=X(x/1000);
  return`<g class="seat ${on?'full':''} ${st.sel===k?'sel':''}" data-seat="${k}" tabindex="0" role="button" aria-label="${K.editing()?`הזזה ועריכה: ${k}`:on?`${k}, ${esc(o.he)}`:`צללית ${i+1}: השמעת המילה`}" transform="translate(${cx} ${y})"><rect class="halo" x="-146" y="-134" width="292" height="268" rx="34"/><g transform="scale(${ART}) translate(-200 -180)">${on?`<g class="${o.an?'a-'+o.an:''}">${art(o)}</g>`:`<g filter="url(#shade)">${blank(o)}</g>`}</g>${on?`<g class="tag2" transform="translate(0 -148)"><rect x="${-tw/2}" y="-28" width="${tw}" height="50" rx="17"/><text y="9">${k}</text></g>`:`<g class="horn" transform="translate(0 -150)">${horn}</g>`}</g>`};
const paint=()=>{const S=seats(),sc=SC[st.at],w=WORLDS[st.at],all=w.words.every(ok1),keep=st.scroll;
  field.innerHTML=`<svg id="land" class="${all?'alive':''}" viewBox="0 0 ${st.W} ${HIGH}" width="${Math.round(st.W*st.k)}" height="${Math.round(HIGH*st.k)}" role="group" aria-label="${esc(w.name)}"><defs>${DEF}</defs><g style="pointer-events:none">${sc.draw(st.W,X)}</g>
  <g id="seats">${w.words.map((k,i)=>place(k,S[k],i)).join('')}</g><g id="deco"></g><g id="lets"></g></svg>`;
  deco();lets();tray();if(keep!==undefined)field.scrollLeft=keep;edges()};
const deco=()=>{if(K.editing())return;$('deco').innerHTML=(K.P().d&&K.P().d[st.at]||[]).map(([w,x,y],i)=>{const o=thing(w);return o?`<g class="dec" data-dec="${i}" tabindex="0" role="button" aria-label="${w}, ${esc(o.he)}" transform="translate(${X(x/1000)} ${y}) scale(.46) translate(-200 -180)"><rect width="400" height="360" fill="transparent"/><g class="a-${['bounce','sway','drift'][i%3]}">${art(o)}</g></g>`:''}).join('')};
const lets=()=>{if(K.editing())return;$('lets').innerHTML=st.pool.map(t=>t.in?'':`<g class="let" data-l="${t.i}" tabindex="0" role="button" aria-label="האות ${t.c}" transform="translate(${t.x} ${t.y})"><circle r="${st.L*.56}" fill="transparent"/><g class="bob" style="animation-delay:-${t.i*.37}s"><g transform="rotate(${(t.i*47)%25-12})">${lsvg(t,st.L)}</g></g></g>`).join('')};
const tray=()=>{const n=st.sel&&!ok1(st.sel)?st.sel.length:0;
  rack.innerHTML=st.held&&!st.held.busy?'':st.rack.map((i,p)=>`<button class="rt" data-r="${p}" aria-label="האות ${st.pool[i].c}, החזרה לנוף"><svg viewBox="-34 -34 68 68">${lsvg(st.pool[i],52)}</svg></button>`).join('')+'<i class="gap"></i>'.repeat(st.held?0:Math.max(0,n-st.rack.length))||(st.held?'':'<span>לחצו על אותיות בנוף כדי לאסוף אותן לכאן</span>');
  $('make').disabled=!st.rack.length||!!st.held;$('clear').disabled=!st.rack.length&&!st.held;$('clear').textContent=st.held?(st.held.target?'פירוק':'לאוסף'):'ניקוי';$('owhint').hidden=!K.on('hint');$('owhint').disabled=!!st.held;
  const full=WORLDS[st.at].words.every(ok1);$('again').hidden=!full||!!st.held;$('owchal').hidden=!full&&!K.boss()||!!st.held;$('owchal').textContent=K.P().ch[st.at]?'אתגר שוב':'לאתגר!';$('make').hidden=full&&!st.rack.length;
  $('bagn').textContent=(K.P().s||[]).filter(w=>thing(w)).length;hold()};
let bub=0;
const tell=(t,ms)=>{const e=$('bubble');$('btext').textContent=t;e.hidden=!t;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');clearTimeout(bub);if(ms)bub=setTimeout(guide,ms)};
const guide=()=>{if(!st||$('map').hidden)return;const w=WORLDS[st.at],left=w.words.filter(k=>!ok1(k)).length;
  tell(K.editing()?'מצב עריכה: גררו מילה למקום אחר, או לחצו עליה כדי לערוך.':st.held?(st.held.target?`יצרתם ${st.held.w}! גררו אותו לצללית שלו.`:`${st.held.w} זה ${st.held.o.he}. גררו אותו לאן שתרצו.`):!left?(K.P().ch[st.at]?'הנוף הושלם! אפשר להמשיך להמציא מילים.':'כל החפצים במקום! עכשיו האתגר מחכה לכם.'):st.sel&&!ok1(st.sel)?`${st.sel.length} אותיות. הקשיבו, אספו אותן לפי הסדר ולחצו "צרו!"`:left===w.words.length?'משהו נעלם מהנוף! לחצו על רמקול כדי לשמוע מה חסר.':`עוד ${left===1?'חפץ אחד חסר':left+' חפצים חסרים'}. לחצו על רמקול.`)};
const edges=()=>{const m=field.scrollWidth-field.clientWidth;$('goL').hidden=field.scrollLeft<8;$('goR').hidden=field.scrollLeft>m-8};

/* ---------- Tray ---------- */
const take=(i,pos=st.rack.length)=>{const t=st.pool[i];if(t.in||st.held)return;if(st.rack.length>=12)return tell('המגש מלא. אפשר עד 12 אותיות.',3000);t.in=true;st.t0=st.t0||Date.now();st.rack.splice(pos,0,i);note(330+st.rack.length*40,0,.12);lets();tray()};
const back=p=>{const[i]=st.rack.splice(p,1),t=st.pool[i];t.in=false;lets();tray()};
const empty=scatter=>{for(const i of st.rack){const t=st.pool[i];t.in=false;if(scatter)[t.x,t.y]=free(st.L,st.pool.filter(o=>o!==t&&!o.in))}st.rack=[];lets();tray()};
const shake=()=>{rack.classList.remove('bad');void rack.offsetWidth;rack.classList.add('bad')};
const create=()=>{if(!st.rack.length||st.held)return;const w=st.rack.map(i=>st.pool[i].c).join(''),here=WORLDS[st.at].words.includes(w);
  if(here&&ok1(w)){fx(392,440);speak(w);tell(`${w} כבר במקום שלו. נסו מילה אחרת!`,4000);return empty(true)}
  const o=thing(w);
  if(!o){if(plain.has(w)){fx(523,659);speak(w,true);return tell(`${w} היא מילה אמיתית באנגלית! אין לה ציור, נסו מילה אחרת.`,5000)}
    st.miss++;fx(220,196);shake();return tell('לא מצאתי חפץ למילה הזאת. שנו את הסדר, או החליפו אות.',5000)}
  morph(o,here)};
const morph=(o,target)=>{ // the letters fly up from the tray and bend into the object
  const w=o.w,cs=cells(o),r=field.getBoundingClientRect(),K1=Math.min(r.height*.72/360,r.width*.8/400,1.1),bx=r.left+r.width/2-200*K1,by=r.top+r.height/2-180*K1+10,t0=performance.now(),D=calm?1:1100;
  const from=[...rack.querySelectorAll('.rt')].map((b,i)=>{const q=b.getBoundingClientRect(),g=G[w[i]],s=q.width*.76;return(u,v)=>[q.left+q.width/2+(u-.5)*g[0]*s,q.top+q.height/2+mix(g[1],g[2],v)*s+s*.26]});
  st.held={w,o,target,busy:true};tray();rack.classList.add('gone');fly.removeAttribute('hidden');tell('רגע של קסם…');fly.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);
  fly.innerHTML=`<rect id="dim" width="100%" height="100%" fill="#17324d" opacity="0"/><g id="fu" transform="translate(${bx} ${by}) scale(${K1})" opacity="0">${o.back||''}${base(o)}</g><g>${cs.map((_,i)=>`<path class="fl" fill="${tone(o,i)}" stroke="${o.c[2]}" stroke-width="4" paint-order="stroke"/>`).join('')}</g><g id="ff" transform="translate(${bx} ${by}) scale(${K1})" opacity="0">${o.front||''}</g>`;
  const ps=[...fly.querySelectorAll('.fl')],me=st;if(target)fx(523,659,784,1047);else fx(659,523,784,988,1319);speak(w,true);
  const tick=now=>{if(st!==me||!st.held)return stop();const t=Math.min(1,(now-t0)/D);
    ps.forEach((p,i)=>{let e=Math.min(1,Math.max(0,t*1.5-i*.5/ps.length));e=e<.5?4*e**3:1-(2-2*e)**3/2;p.setAttribute('d',trace(w[i],(u,v)=>{const a=from[i](u,v),b=cs[i](u,v);return[mix(a[0],bx+b[0]*K1,e),mix(a[1],by+b[1]*K1,e)-Math.sin(Math.PI*e)*40]}))});
    $('dim').setAttribute('opacity',.45*step(0,.4,t));$('fu').setAttribute('opacity',step(.6,1,t));$('ff').setAttribute('opacity',step(.85,1,t));
    if(t<1)raf=requestAnimationFrame(tick);else{fly.insertAdjacentHTML('beforeend',K.confetti(bx+200*K1,by+180*K1,150*K1));setTimeout(()=>{if(st!==me||!st.held)return stop();stop();st.held.busy=false;if(!target)collect(w);empty(true);guide()},calm?0:900)}};
  raf=requestAnimationFrame(tick)};
const stop=()=>{cancelAnimationFrame(raf);fly.setAttribute('hidden','');fly.innerHTML='';rack.classList.remove('gone')};
const collect=w=>{const P=K.P();P.s=P.s||[];if(!P.s.includes(w)){P.s.push(w);K.save()}};
const hold=()=>{const e=$('held');if(!st.held||st.held.busy){e.hidden=true;return}const o=st.held.o,r=rack.getBoundingClientRect(),s=innerHeight<520?96:128;e.hidden=false;e.style.width=s+'px';e.style.height=s*.9+'px';e.style.left=r.left+r.width/2-s/2+'px';e.style.top=r.bottom-s*.9+'px'; // it waits on the tray, so it hides as little of the landscape as possible
  if(e.dataset.w!==o.w||!e.innerHTML){e.dataset.w=o.w;e.innerHTML=`<svg viewBox="-10 -10 420 380">${art(o)}</svg>`}e.setAttribute('aria-label',`${o.w}: גררו למקום המתאים`)};
const drop=()=>{st.held=null;$('held').innerHTML='';tray()};

/* ---------- Putting things in the landscape ---------- */
const land=(cx,cy)=>{const r=$('land').getBoundingClientRect(),f=field.getBoundingClientRect();return cx<f.left||cx>f.right||cy<f.top||cy>f.bottom?null:[(cx-r.left)/st.k,(cy-r.top)/st.k]};
const seatAt=([x,y])=>{let b=null,bd=185;for(const[k,[a,c]]of Object.entries(seats())){const d=Math.hypot(X(a/1000)-x,c-y);if(d<bd){bd=d;b=k}}return b};
const put=(k,pt)=>{const h=st.held;if(!h||h.busy)return; // k: the shadow it was dropped on
  if(h.target){if(k===h.w)return win(k);if(k&&!ok1(k)){st.miss++;fx(220,196);tell(`${h.w} לא שייך לכאן. חפשו את הצללית שלו.`,4000)}else tell(`גררו את ${h.w} אל הצללית שלו.`,3000);return hold()}
  if(k&&!ok1(k)){fx(330,294);tell(`זה ${h.w}, ${h.o.he}. לא זה מה שחסר כאן! אפשר להניח אותו במקום אחר.`,5000);return hold()}
  if(pt){const P=K.P();P.d=P.d||{};P.d[st.at]=[...(P.d[st.at]||[]),[h.w,Math.round(pt[0]/st.W*1000),Math.round(Math.min(930,Math.max(90,pt[1])))]].slice(-10);fx(587,784);drop();deco();K.save();tell(`${h.w} מצא מקום בנוף! הוא נשמר גם באוסף שלכם.`,4000)}};
const win=k=>{const h=st.hints[k]||0,[x,y]=seats()[k];if(st.redo)st.redo.delete(k);const s=Math.max(1,3-(h>0)-(st.miss>1)),msg=K.seal(k,s,st.miss,Date.now()-(st.t0||Date.now()));st.miss=0;st.t0=0;st.sel=null;drop();st.scroll=field.scrollLeft;paint();
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=K.confetti(X(x/1000),y,150);$('land').append(g);setTimeout(()=>g.remove(),1500);fx(523,659,784,1047);speak(k);
  const w=WORLDS[st.at];if(w.words.every(ok1)){fx(523,659,784,1047,1319,1568);tell(msg+' כל הנוף התעורר לחיים!',6000)}else tell(msg,4500);K.tabs()};
const listen=k=>{if(st.held&&!st.held.busy){const[x,y]=seats()[k];return put(k,[X(x/1000)+190,y+70])}speak(k,true);if(ok1(k))return tell(`${k}, ${WORDS[k].he}`,3000);st.sel=k;field.querySelectorAll('.seat').forEach(e=>e.classList.toggle('sel',e.dataset.seat===k));tray();guide()};
const hint=()=>{if(st.held)return;const todo=WORLDS[st.at].words.filter(k=>!ok1(k));if(!todo.length)return tell('הכול כבר במקום. נסו להמציא מילה!',3000);
  if(!st.sel||ok1(st.sel)){st.sel=todo[0];const[x]=seats()[st.sel];field.scrollTo({left:X(x/1000)*st.k-field.clientWidth/2,behavior:calm?'auto':'smooth'});listen(st.sel);return tell('זה מה שחסר כאן. לחצו שוב על רמז כדי לקבל אות.',5000)}
  const w=st.sel;st.hints[w]=(st.hints[w]||0)+1;let i=0;while(i<st.rack.length&&st.pool[st.rack[i]].c===w[i])i++;
  if(i>=w.length){if(st.rack.length>w.length){while(st.rack.length>w.length)back(st.rack.length-1)}return tell('כל האותיות במקום. לחצו "צרו!"',4000)}
  while(st.rack.length>i)back(st.rack.length-1);const t=st.pool.find(t=>!t.in&&t.c===w[i]);if(t)take(t.i);speak(w,true);tell(`הנה האות ${i+1} מתוך ${w.length}. רמז מוריד כוכב אחד.`,4000)};

/* ---------- The collection ---------- */
const bag=()=>{const P=K.P(),mine=(P.s||[]).filter(w=>thing(w)).reverse(),n=Object.keys(list()).length;
  K.modal(`<h2>האוסף שלי</h2><p>${mine.length?`המצאתם ${mine.length===1?'חפץ אחד':mine.length+' חפצים'}. מחכים לכם עוד הרבה, בסך הכול יש ${n}!`:'כל מילה אמיתית באנגלית יכולה להפוך לחפץ. נסו למשל שלוש אותיות של חיה!'}</p><div class="bag">${mine.map(w=>{const o=thing(w);return`<button data-b="${w}"><svg viewBox="0 0 400 360" aria-hidden="true">${art(o)}</svg><bdi>${w}</bdi><small>${esc(o.he)}</small></button>`}).join('')}</div>${mine.length?'<p style="margin-top:10px"><small>לחיצה על חפץ משמיעה אותו ומוציאה אותו לנוף.</small></p>':''}<div class="row"><button class="go" data-a="close">חזרה לנוף</button></div>`)};
$('box').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b||!st)return;const w=b.dataset.b;speak(w,true);if(st.held)return;K.close();if(st.rack.length)empty();st.held={w,o:thing(w),target:false};tray();guide()});

/* ---------- Touch, mouse, keyboard ---------- */
const lift=(e,o)=>{if(drag||e.button)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,go:false,...o}};
const ghost=(h,s)=>{const g=$('ghost');g.innerHTML=h;g.style.width=g.style.height=s+'px';g.hidden=false};
field.addEventListener('pointerdown',e=>{if(!st)return;const l=e.target.closest('.let'),d=e.target.closest('.dec'),s=e.target.closest('.seat');
  if(l){const t=st.pool[+l.dataset.l];e.preventDefault();return lift(e,{el:l,tap:()=>take(t.i),show:()=>ghost(`<svg viewBox="-60 -60 120 120">${lsvg(t,100)}</svg>`,Math.max(64,st.L*st.k*1.15)),drop:(x,y)=>{const r=$('tray').getBoundingClientRect();if(y>r.top-14){const q=[...rack.querySelectorAll('.rt')].findIndex(b=>{const z=b.getBoundingClientRect();return x<z.left+z.width/2});take(t.i,q<0?undefined:q)}else{const p=land(x,y);if(p){t.x=Math.min(st.W-st.L*.6,Math.max(st.L*.6,p[0]));t.y=Math.min(HIGH-st.L*.5,Math.max(200,p[1]));lets()}}}})}
  if(d){const i=+d.dataset.dec,x=K.P().d[st.at][i],o=thing(x[0]);e.preventDefault();return lift(e,{el:d,tap:()=>{speak(x[0],true);tell(`${x[0]}, ${o.he}`,3000)},show:()=>ghost(`<svg viewBox="0 0 400 360">${art(o)}</svg>`,400*.46*st.k),drop:(a,b)=>{const p=land(a,b);if(p){x[1]=Math.round(p[0]/st.W*1000);x[2]=Math.round(Math.min(930,Math.max(90,p[1])))}else K.P().d[st.at].splice(i,1);deco();K.save()}})}
  if(s&&K.editing()){const k=s.dataset.seat;e.preventDefault();return lift(e,{el:s,tap:()=>K.edit(k),show:()=>ghost(`<svg viewBox="0 0 400 360">${art(WORDS[k])}</svg>`,400*ART*st.k),drop:(a,b)=>{const p=land(a,b);if(p){moved[k]=[Math.min(945,Math.max(55,Math.round(p[0]/st.W*1000))),Math.min(860,Math.max(300,Math.round(p[1])))];st.scroll=field.scrollLeft;paint();K.moved()}}})}
  if(e.pointerType==='mouse')lift(e,{pan:field.scrollLeft,tap:()=>s&&listen(s.dataset.seat)});else if(s)lift(e,{touch:true,tap:()=>listen(s.dataset.seat)})});
$('held').addEventListener('pointerdown',e=>{if(!st||!st.held)return;e.preventDefault();lift(e,{el:$('held'),tap:()=>{speak(st.held.w,true);guide()},show:()=>ghost($('held').innerHTML,$('held').clientWidth),drop:(x,y)=>{const p=land(x,y);if(!p)return hold();const k=seatAt(p);put(k,p)}})});
rack.addEventListener('pointerdown',e=>{const b=e.target.closest('.rt');if(!b||!st||st.held)return;const p=+b.dataset.r,t=st.pool[st.rack[p]];e.preventDefault();lift(e,{el:b,tap:()=>back(p),show:()=>ghost(`<svg viewBox="-60 -60 120 120">${lsvg(t,100)}</svg>`,64),drop:(x,y)=>{const r=$('tray').getBoundingClientRect();if(y<r.top)return back(p);const q=[...rack.querySelectorAll('.rt')].filter(z=>z!==b).findIndex(z=>{const a=z.getBoundingClientRect();return x<a.left+a.width/2}),[i]=st.rack.splice(p,1);st.rack.splice(q<0?st.rack.length:q,0,i);tray()}})});
let auto=0;
const roll=()=>{if(!drag||!drag.go||!drag.show){auto=0;return}const r=field.getBoundingClientRect(),x=drag.cx,m=54,v=x<r.left+m?-1:x>r.right-m?1:0;if(v&&drag.cy<r.bottom)field.scrollLeft+=v*11;auto=requestAnimationFrame(roll)};
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.cx=e.clientX;drag.cy=e.clientY;
  if(!drag.go){if(Math.hypot(dx,dy)<7)return;drag.go=true;if(drag.show){drag.show();drag.el.classList.add('lifted');if(!auto)roll()}}
  if(drag.pan!==undefined)field.scrollLeft=drag.pan-dx;else if(drag.show){const g=$('ghost');g.style.transform=`translate(${e.clientX-g.clientWidth/2}px,${e.clientY-g.clientHeight/2}px)`}});
const end=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;$('ghost').hidden=true;if(d.el)d.el.classList.remove('lifted');if(!st||$('map').hidden||e.type==='pointercancel')return;if(!d.go)d.tap&&d.tap();else if(d.drop)d.drop(e.clientX,e.clientY)};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
field.addEventListener('scroll',()=>{if(st)st.scroll=field.scrollLeft;edges()},{passive:true});
field.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();field.scrollLeft+=e.deltaY}},{passive:false});
const go=d=>field.scrollBy({left:d*field.clientWidth*.7,behavior:calm?'auto':'smooth'});$('goL').onclick=()=>go(-1);$('goR').onclick=()=>go(1);
$('make').onclick=create;$('clear').onclick=()=>{if(!st.held)return empty();if(st.held.busy)return;drop();guide()};$('owhint').onclick=hint;$('bag').onclick=bag;$('owchal').onclick=K.quiz;$('again').onclick=()=>{st.redo=new Set(WORLDS[st.at].words);st.hints={};st.sel=null;st.miss=0;st.scroll=0;paint();guide()};
const act=e=>{if(e.key!=='Enter'&&e.key!==' ')return;const l=e.target.closest('.let'),s=e.target.closest('.seat'),d=e.target.closest('.dec'),b=e.target.closest('.rt');if(!l&&!s&&!d&&!b)return;e.preventDefault();e.stopPropagation();if(l)take(+l.dataset.l);else if(s)K.editing()?K.edit(s.dataset.seat):listen(s.dataset.seat);else if(d)speak(K.P().d[st.at][+d.dataset.dec][0],true);else back(+b.dataset.r)};
field.addEventListener('keydown',act);rack.addEventListener('keydown',act);
$('held').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tell('עברו לצללית המתאימה ולחצו Enter.',4000)}});
addEventListener('keydown',e=>{if(!st||!K.active()||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='Backspace'&&st.rack.length&&!st.held)return back(st.rack.length-1);if(e.key==='Enter'&&e.target.tagName!=='BUTTON'&&!e.target.closest('g'))return create();
  if(e.key==='ArrowLeft')return go(-1);if(e.key==='ArrowRight')return go(1);const c=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():'',t=c&&st.pool.find(t=>!t.in&&t.c===c);if(t)take(t.i)});

return{
  show(at){const ws=WORLDS[at].words,sig=at+':'+ws.join();if(!st||st.sig!==sig){stop();st={at,sig,rack:[],sel:null,hints:{},miss:0,t0:0,held:null,pool:[]};$('held').innerHTML='';sizeUp();letters(ws).forEach((c,i)=>{const t={c,i,in:false};[t.x,t.y]=free(st.L,st.pool);st.pool.push(t)});st.scroll=0}
    else{const W=st.W,L=st.L;sizeUp();if(st.W!==W||Math.abs(st.L-L)>1)for(const t of st.pool)t.x=t.x*st.W/W;if(Math.abs(st.L-L)>12){const all=st.pool;st.pool=[];for(const t of all){[t.x,t.y]=free(st.L,st.pool);st.pool.push(t)}}}
    if(st.held&&st.held.busy){const h=st.held;stop();h.busy=false;if(!h.target)collect(h.w);empty(true)}
    paint();guide()},
  hide(){if(st&&st.held&&st.held.busy){stop();st.held=null}else stop();clearTimeout(bub);$('ghost').hidden=true;drag=null},
  forget(){this.hide();st=null;moved={}},
  gift(g){if(g>0)tell(`הפתעה! עוד ${g===1?'נקודה אחת':g+' נקודות'} על המהירות.`,4000)},
  moved:()=>moved,settled(){moved={}},dict,list,thing,draw:o=>art(o)};
};
