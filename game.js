{
const $=i=>document.getElementById(i),G=window.GLYPHS,{WORLDS,WORDS,make,step,mix}=window.GARDEN,PI=Math.PI;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let LIST=WORLDS.flatMap(w=>w.words);

/* ---------- The owner's changes on top of the built-in game ---------- */
const WORDS0={...WORDS},WORLDS0=WORLDS.map(w=>({...w}));
const NUM0={word:40,slip:2,floor:32,gift:3,chal:30,need:8,win:75,rename:7,extra:-1},ON0={board:true,hear:true,hint:true,key:true,memory:true};
const TEXT0={title:'גן האותיות',hello:'ברוכים הבאים לגן האותיות',build:'איך אומרים את זה באנגלית? גררו את האותיות. יש גם אותיות מיותרות!',look:'הביטו במילה וזכרו איך כותבים אותה. מיד היא תיעלם!',write:'עכשיו מהזיכרון: כתבו את המילה באנגלית.',news:''};
let NUM={...NUM0},ON={...ON0},TEXT={...TEXT0},live={rev:0,game:{}},next1=null;
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),isWord=k=>/^[a-z]{2,12}$/.test(k)&&k!=='constructor';
const apply=x=>{const g=x.game||{},ws=g.words||{};
  for(const k in WORDS)delete WORDS[k];for(const k in WORDS0)WORDS[k]={...WORDS0[k],...(has(ws,k)?ws[k]:{})};
  for(const k in ws)if(!has(WORDS0,k)&&isWord(k))WORDS[k]=make(k,ws[k]);
  WORLDS.forEach((w,i)=>{Object.assign(w,WORLDS0[i],(g.worlds||[])[i]||{});w.words=w.words.filter(k=>has(WORDS,k))});
  NUM={...NUM0,...g.num};ON={...ON0,...g.on};TEXT={...TEXT0,...g.text};LIST=WORLDS.flatMap(w=>w.words);for(const k in cache)delete cache[k];
  live={rev:x.rev|0,game:g};document.title=$('name').textContent=TEXT.title};

/* ---------- Drawing: letters bent into the object ---------- */
const trace=(c,f)=>G[c][3].map(p=>{let d='';for(let i=0;i<p.length;i+=2){const q=f(p[i]/250,p[i+1]/250);d+=(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}return d+'Z'}).join('');
const edge=m=>{let d='';for(const f of[t=>m(t,0),t=>m(1,t),t=>m(1-t,1),t=>m(0,1-t)])for(let i=0;i<30;i++){const q=f(i/30);d+=(d?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}return d+'Z'};
const cells=o=>o.parts.flatMap(([t,m])=>{const w=[...t].map(c=>Math.pow(G[c][0],.7)),sum=w.reduce((a,b)=>a+b);let x=0;
  return w.map(k=>{const a=x/sum,b=(x+=k)/sum,g=Math.min(.012,(b-a)*.06);return(u,v)=>m(mix(a+g,b-g,u),mix(.03,.97,v))})});
const base=(o,c)=>`<path d="${o.parts.map(p=>edge(p[1])).join('')}" fill="${c||o.c[2]}" stroke="${o.c[2]}" stroke-width="13" stroke-linejoin="round"/>`;
const tone=(o,i)=>o.c[i%2];
const cache={};
const drawn=o=>cache[o.w]||(cache[o.w]=(o.back||'')+base(o)+cells(o).map((f,i)=>`<path d="${trace(o.w[i],f)}" fill="${tone(o,i)}"/>`).join('')+(o.front||''));
const blank=o=>(o.back||'')+base(o,o.c[0])+(o.front||''); // the object without its letters, so it never gives the spelling away
const star=(x,y,r,on)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1L.29 -.4L.95 -.31L.48 .15L.59 .81L0 .5L-.59 .81L-.48 .15L-.95 -.31L-.29 -.4Z" fill="${on?'#ffc928':'#17324d40'}" stroke="#17324d" stroke-width=".12"/>`;

/* Nevet, the little seed who comes along. hat: 0 none, 1-6 the world prizes */
const HATS=['',
 '<path d="M22 66Q80 40 138 66Q80 82 22 66Z" fill="#f3cf7a" stroke="#a8792b" stroke-width="4"/><path d="M50 58Q54 26 80 26T110 58Q80 68 50 58Z" fill="#f3cf7a" stroke="#a8792b" stroke-width="4"/><path d="M51 54Q80 64 109 54" fill="none" stroke="#d93c2a" stroke-width="8"/>',
 '<path d="M28 92H132" stroke="#6d3d22" stroke-width="9"/><circle cx="60" cy="94" r="20" fill="#bfe6ff90" stroke="#6d3d22" stroke-width="7"/><circle cx="100" cy="94" r="20" fill="#bfe6ff90" stroke="#6d3d22" stroke-width="7"/>',
 '<path d="M32 134Q80 158 128 134L126 150Q80 172 34 150Z" fill="#d93c2a"/><path d="M104 148L118 178H98L92 152Z" fill="#b22c1d"/>',
 '<path d="M36 66Q80 48 124 66" fill="none" stroke="#2f8a3e" stroke-width="7"/>'+[[40,64,'#ff8fc0'],[60,55,'#fff'],[80,52,'#ffc928'],[100,55,'#fff'],[120,64,'#ff8fc0']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="10" fill="${c}" stroke="#17324d" stroke-width="2"/>`).join(''),
 '<path d="M30 76Q80 58 130 76L132 90Q80 72 28 90Z" fill="#4f8df0"/><path d="M30 80Q80 62 130 80" fill="none" stroke="#fff" stroke-width="4"/>',
 '<path d="M48 62L42 26L64 44L80 18L96 44L118 26L112 62Q80 72 48 62Z" fill="#ffc928" stroke="#a8792b" stroke-width="4"/><circle cx="80" cy="50" r="6" fill="#d93c2a"/>'];
const nevet=h=>`<path d="M80 52Q74 30 80 14" stroke="#2f8a3e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M80 22Q50 -2 30 18Q48 42 80 22ZM80 22Q110 -2 130 18Q112 42 80 22Z" fill="#6bbf4a"/>
<path d="M58 160v14M102 160v14" stroke="#17324d" stroke-width="10" stroke-linecap="round"/><path d="M80 48Q142 58 136 116Q130 164 80 164T24 116Q18 58 80 48Z" fill="#e79a4c"/><path d="M80 164Q130 164 136 116Q138 98 130 82Q126 146 50 158Q62 164 80 164Z" fill="#c97a30"/>
<circle cx="60" cy="98" r="9" fill="#17324d"/><circle cx="100" cy="98" r="9" fill="#17324d"/><circle cx="63" cy="95" r="3" fill="#fff"/><circle cx="103" cy="95" r="3" fill="#fff"/><path d="M64 122Q80 138 96 122" fill="none" stroke="#17324d" stroke-width="5" stroke-linecap="round"/>${HATS[h]||''}`;

/* ---------- Players and saving ---------- */
const KEY='letter-garden-2',C=window.CLOUD||{},online=!!C.api;
const fresh=()=>({w:{},ch:{},hat:0});
const boss=()=>online&&!!db.token&&db.role==='owner'; // only opens doors on this screen; the server checks every change by itself
let db={players:{},now:'',sound:true,music:false,token:'',role:'',adj:0,epoch:0,log:{},until:0,view:''},P=fresh();
const clean=s=>{const r=fresh();if(s&&typeof s==='object'){for(const w of Object.keys(s.w||{}))if(isWord(w)&&Array.isArray(s.w[w]))r.w[w]=[Math.min(3,Math.max(1,s.w[w][0]|0)),(s.w[w][1]|0)<10?40:Math.min(1000,s.w[w][1]|0)];for(let i=0;i<6;i++)if(s.ch&&s.ch[i])r.ch[i]=Math.min(1000,Math.max(1,s.ch[i]|0));if(Array.isArray(s.s)&&s.s.length)r.s=[...new Set(s.s.filter(w=>typeof w==='string'&&isWord(w)))].slice(0,500);if(s.d&&typeof s.d==='object')for(let i=0;i<6;i++)if(Array.isArray(s.d[i]))(r.d=r.d||{})[i]=s.d[i].filter(x=>Array.isArray(x)&&isWord(x[0])).slice(-10).map(x=>[x[0],+x[1]||0,+x[2]||0]);r.hat=r.ch[s.hat-1]||boss()&&s.hat>0&&s.hat<7?s.hat|0:0}return r};
const points=p=>Object.values(p.w).reduce((a,x)=>a+x[1],0)+Object.values(p.ch).reduce((a,x)=>a+(x===1?30:x),0); // 1: a challenge from before the amount was kept
const score=()=>Math.max(0,points(P)+(online&&db.token?db.adj:0));
const keep=()=>{if(db.now)Object.defineProperty(db.players,db.now,{value:P,enumerable:true,configurable:true,writable:true});try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}};
const rpc=async(f,a={})=>{const r=await fetch(C.api+'/'+f,{method:'POST',headers:{'content-type':'application/json',...(db.token?{authorization:'Bearer '+db.token}:{})},body:JSON.stringify(a)});if(!r.ok)throw Error(r.status);return r.json()};
const sync=r=>{ // the server's score is the one that counts; words finished meanwhile stay until they are saved
  if(!r||!r.ok)return;if('rev' in r&&r.rev!==(next1||live).rev)pull();db.adj=r.adj|0;if('until' in r)db.until=r.until||0;const old=db.now;
  if(r.state){const n=clean(r.state),fresh=Object.keys(n.w).filter(w=>!P.w[w]).length;for(const w in n.w){n.w[w][0]=Math.max(n.w[w][0],P.w[w]?P.w[w][0]:0);delete db.log[w]}
    for(const w in P.w)if(!n.w[w])n.w[w]=P.w[w];Object.assign(n.ch,P.ch);n.hat=P.hat||n.hat;if(P.s)n.s=[...new Set([...(n.s||[]),...P.s])];if(P.d)n.d=P.d;P=n;
    if(gift&&P.w[gift.k]){const g=P.w[gift.k][1]-gift.base;gift=null;if(g>0&&ow&&!$('map').hidden){fx(784,988,1175);ow.gift(g)}}
    if(cur&&cur.phase===4&&cur.first&&P.w[cur.o.w]){const g=P.w[cur.o.w][1]-cur.base;cur.first=false;say(earned(cur.base,g));if(g>0)fx(784,988,1175)}
    if(fresh&&!cur&&!Q)map()}
  if(r.name&&r.name!==old){delete db.players[old];db.now=r.name}keep();head()};
const GAME='letter-garden-game';
const take=x=>{try{apply(x)}catch(e){apply({rev:x.rev,game:{}})}};
const pull=async()=>{ // a new version waits until the current word is finished
  if(!online)return;try{const r=await rpc('game');if(!r.ok||r.rev===(next1||live).rev)return;try{localStorage.setItem(GAME,JSON.stringify({rev:r.rev,game:r.game}))}catch(e){}next1=r;if(!$('map').hidden)map();const h=$('box').querySelector('[data-hello]');if(h)h.textContent=TEXT.hello}catch(e){}};
const earned=(n,g)=>`קיבלתם ${n} נקודות${g>0?`, ועוד הפתעה של ${g===1?'נקודה אחת':g+' נקודות'}!`:'.'}`;
let pushing=false,dirty=false,gift=null,ow=null;
const openOn=()=>!!ow&&(boss()&&db.view?db.view==='open':live.game.mode==='open');
const push=async()=>{ // one save at a time; the newest state always goes last
  if(!online||!db.token)return;dirty=true;if(pushing)return;pushing=true;
  while(dirty&&db.token){dirty=false;try{const T=db.token,r=await rpc('save',{state:P,epoch:db.epoch,log:db.log});if(db.token!==T)continue;sync(r);if(r.error==='session'){db.token='';keep();people('כתבו שוב את השם כדי להמשיך לצבור נקודות.')}}catch(e){setTimeout(push,15000);break}}
  pushing=false};
const save=()=>{keep();push();head()};
const done=w=>!!P.w[w];
const stars=i=>WORLDS[i].words.reduce((a,w)=>a+(P.w[w]?P.w[w][0]:0),0);
const need=i=>Math.min(NUM.need,WORLDS[i].words.length*3),earnedIt=i=>i===0||earnedIt(i-1)&&stars(i-1)>=need(i-1),isOpen=i=>boss()||earnedIt(i);

/* ---------- Sound ---------- */
let ac;
const audio=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac};
const note=(f,t=0,l=.16,type='triangle',vol=.15)=>{try{const a=audio(),o=a.createOscillator(),g=a.createGain(),s=a.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,s);g.gain.exponentialRampToValueAtTime(.001,s+l);o.connect(g).connect(a.destination);o.start(s);o.stop(s+l)}catch(e){}};
const fx=(...n)=>{if(db.sound)n.forEach((f,i)=>note(f,i*.09,.25))};
let beat=0,tune=0;const SCALE=[262,294,330,392,440,523,587];let deg=2;
const playMusic=()=>{clearInterval(tune);if(!db.music)return;tune=setInterval(()=>{if(document.hidden)return;if(beat%4===0)note([131,98,110,147][(beat>>2)%4],0,1.1,'sine',.07);if(beat%4!==3){deg=Math.min(6,Math.max(0,deg+Math.floor(Math.random()*3)-1));note(SCALE[deg],0,.5,'sine',.045)}beat++},360)};
const speak=(t,force,he)=>{if(!db.sound&&!force)return;try{const u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices(),v=he?vs.find(v=>/^(he|iw)/.test(v.lang)):vs.find(v=>/^en[-_]US/.test(v.lang))||vs.find(v=>/^en/.test(v.lang));if(v)u.voice=v;u.lang=he?'he-IL':'en-US';u.rate=he?.9:.8;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};

/* ---------- Worlds ---------- */
let at=0,cur=null,editing=false,kit=null;
const show=id=>{for(const m of['map','play','quiz'])$(m).hidden=m!==id;if(id!=='map'&&ow)ow.hide()};
const head=()=>{$('score').textContent=score()+' נקודות';$('who').textContent=db.now||'כניסה';$('exit').hidden=online?!(db.token&&db.role&&db.role!=='player'):!db.now;$('staff').hidden=!(online&&db.token&&db.role&&db.role!=='player');if(!boss())editing=false;$('mode').hidden=!boss();$('mode').textContent=openOn()?'למשחק החידות':'לעולם הפתוח';$('edit').hidden=!boss();$('edit').setAttribute('aria-pressed',editing);$('board').hidden=!ON.board&&(!db.role||db.role==='player');$('sound').setAttribute('aria-pressed',db.sound);$('music').setAttribute('aria-pressed',db.music);document.querySelectorAll('.nev').forEach(s=>s.innerHTML=nevet(P.hat))};
const SCENES=[
 (W,H)=>hill(W,H,.42,'#a5dcc0')+hill(W,H,.6,2)+hill(W,H,.86,3),
 (W,H)=>[[.12,.3,1.1],[.55,.18,.8],[.85,.42,1.2],[.3,.62,1],[.72,.78,1.3],[.1,.95,1.5],[.5,1,1.6],[.92,1.02,1.4]].map(([x,y,s])=>`<g transform="translate(${W*x} ${H*y}) scale(${s})" fill="#ffffffa0"><circle r="60"/><circle cx="70" cy="16" r="46"/><circle cx="-68" cy="18" r="44"/><rect x="-112" y="10" width="226" height="52" rx="26"/></g>`).join(''),
 (W,H)=>[...Array(Math.ceil(W/80))].map((_,i)=>`<rect x="${i*80}" width="40" height="${H}" fill="#ffffff30"/>`).join('')+[.5,.98].map(y=>`<rect y="${H*y-18}" width="${W}" height="24" fill="#c9764e"/><rect y="${H*y+6}" width="${W}" height="8" fill="#9c4f33"/>`).join(''),
 (W,H)=>hill(W,H,.45,'#a8dca0')+hill(W,H,.66,2)+hill(W,H,.88,3)+[...Array(14)].map((_,i)=>`<circle cx="${W*((i*.37+.05)%1)}" cy="${H*((i*.23+.08)%.4)}" r="${5+i%4}" fill="${['#fff','#ff8fc0','#f0803c'][i%3]}"/>`).join(''),
 (W,H)=>`<rect y="${H*.45}" width="${W}" height="${H*.55}" fill="#e58a4e"/><path d="M0 ${H*.45}H${W}M${W/2} ${H*.45}V${H}M0 ${H*.72}H${W}" stroke="#fff" stroke-width="7" opacity=".7"/><ellipse cx="${W/2}" cy="${H*.72}" rx="130" ry="60" fill="none" stroke="#fff" stroke-width="7" opacity=".7"/>`,
 (W,H)=>hill(W,H,.5,'#a4dcb0')+hill(W,H,.7,2)+hill(W,H,.9,3)+`<path d="M0 60Q${W/2} 150 ${W} 60" fill="none" stroke="#fff" stroke-width="5"/>`+[...Array(13)].map((_,i)=>{const t=(i+.5)/13,x=W*t,y=60+180*t*(1-t);return`<path d="M${x-22} ${y}h44l-22 42z" fill="${['#ffc928','#d93c2a','#4f8df0','#ff8fc0'][i%4]}"/>`}).join('')];
let bg=[];
const hill=(W,H,y,c)=>`<path d="M0 ${H*y}Q${W*.25} ${H*(y-.1)} ${W*.5} ${H*y}T${W} ${H*(y-.02)}V${H}H0Z" fill="${typeof c==='number'?bg[c]:c}"/>`;
const tabs=()=>{$('tabs').innerHTML=WORLDS.map((x,i)=>`<button data-w="${i}" aria-current="${i===at}" ${isOpen(i)?'':'disabled'}>${esc(x.name)}<small>${isOpen(i)?`${stars(i)} מתוך ${x.words.length*3} כוכבים${P.ch[i]?', אתגר הושלם':''}`:'נעול'}</small></button>`).join('');$('tabs').querySelector('[aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest'})};
const openMap=()=>{ // the same worlds as open landscapes
  $('map').classList.toggle('editing',editing);$('tools').hidden=!editing;$('chal').hidden=true;$('news').hidden=!TEXT.news;$('news').textContent=TEXT.news;$('tip').textContent='מצב עריכה בעולם הפתוח';places();tabs();ow.show(at)};
const map=again=>{
  show('map');cur=null;if(next1){take(next1);next1=null}head();const O=openOn();$('map').classList.toggle('ow',O);document.body.classList.toggle('isow',O);if(O)return openMap();if(ow)ow.hide();$('map').classList.remove('editing');places();const S=$('world'),w=WORLDS[at],items=editing&&w.words.length<8?[...w.words,'']:w.words,n=items.length,r=S.getBoundingClientRect(),tall=r.width<r.height*1.05,cols=tall?2:n>6?4:3,bw=tall?760:cols*400,bh=tall?1130+356*Math.max(0,Math.ceil(n/2)-3):760,ar=r.width/r.height||1.5,W=Math.max(bw,bh*ar),H=Math.max(bh,bw/ar),ox=(W-bw)/2,oy=(H-bh)/2;bg=w.bg;
  tabs();
  S.setAttribute('viewBox',`0 0 ${W} ${H}`);S.setAttribute('preserveAspectRatio','xMidYMid meet');S.setAttribute('aria-label',w.name);S.style.background=`linear-gradient(${bg[0]},${bg[1]} 45%,${bg[3]} 90%)`;
  S.innerHTML=SCENES[at](W,H)+items.map((k,i)=>{const o=WORDS[k],c=cols,s=.64,cw=bw/c,x=ox+cw*(i%c+.5)-200*s,y=oy+(tall?76:78)+Math.floor(i/c)*(tall?356:350),p=P.w[k],on=p||editing,tw=k.length*18+40;
    if(!k)return`<g class="spot" tabindex="0" role="button" data-k="" aria-label="הוספת מילה"><rect class="halo" x="${x-24}" y="${y-54}" width="${400*s+48}" height="332" rx="34"/><g transform="translate(${x} ${y}) scale(${s})"><circle cx="200" cy="180" r="128" fill="#fffdf4" opacity=".9"/><path d="M200 110V250M130 180H270" stroke="#17324d" stroke-width="22" stroke-linecap="round"/></g></g>`;
    return`<g class="spot" tabindex="0" role="button" data-k="${k}" aria-label="${editing?`עריכת ${k}`:p?`${k}, ${esc(o.he)}, ${p[0]} כוכבים`:`חידה ${i+1}, עדיין לא נפתרה`}"><rect class="halo" x="${x-24}" y="${y-54}" width="${400*s+48}" height="332" rx="34"/>
    <g transform="translate(${x} ${y}) scale(${s})">${on?drawn(o):`<circle cx="200" cy="180" r="128" fill="#17324d" opacity=".82"/><circle cx="200" cy="180" r="128" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="22 16"/><text class="qm" x="200" y="232">?</text>`}</g>
    ${on?`<g class="tag" transform="translate(${x+200*s} ${y-24})"><rect x="${-tw/2}" y="-24" width="${tw}" height="42" rx="15"/><text y="7">${k}</text></g>`:''}
    ${[0,1,2].map(n=>star(x+200*s+(n-1)*38,y+252,16,p&&n<p[0])).join('')}</g>`}).join('');
  const all=w.words.every(done);$('chal').hidden=editing||!all&&!boss();$('tools').hidden=!editing;$('news').hidden=!TEXT.news;$('news').textContent=TEXT.news;$('chal').textContent=P.ch[at]?'אתגר שוב':'אתגר העולם';
  $('tip').textContent=editing?'מצב עריכה: לחצו על מילה כדי לשנות אותה.':P.ch[at]?`זכיתם ב${w.prize}! אפשר להלביש אותי בכפתור השחקן.`:all?`פתרתם הכול! עכשיו האתגר, והפרס הוא ${w.prize}.`:stars(at)>=need(at)&&at<5?'העולם הבא נפתח! אפשר להמשיך גם כאן.':`בחרו סימן שאלה ופתרו את החידה. ${at<5&&need(at)?`${need(at)} כוכבים פותחים את העולם הבא.`:''}`;
  if(again!==true&&Math.abs(S.getBoundingClientRect().height-r.height)>2)return map(true); // the rows around the picture changed its size
};
const open=k=>{const o=WORDS[k];if(!o)return map();
  cur={o,phase:1,hints:0,bad:0,miss:0,t0:Date.now(),tries:0,shown:false,pts:0,slots:[...o.w].map(()=>null)};
  const pool=shuffle([...'abcdefghiklmnoprstuwy'].filter(c=>!o.w.includes(c))).slice(0,NUM.extra<0?Math.min(4,2+(at>>1)):NUM.extra);
  cur.tiles=shuffle([...o.w,...pool]).map((c,i)=>({c,i,slot:-1,lock:false}));
  show('play');phase();lay();speak(o.q,false,true);
};

/* ---------- Step 1: riddle and letters ---------- */
const S=$('stage');let raf=0;
const HINT=['רמז: הציור','רמז: אות'];
const phase=()=>{const c=cur,o=c.o;
  $('steps').innerHTML=(ON.memory?['בונים','כותבים מהזיכרון']:['בונים']).map((t,i)=>`<span class="${i*2+2<c.phase?'ok':''}" aria-current="${i===(c.phase<3?0:c.phase<4?1:2)}">${t}</span>`).join('');
  const r=$('riddle');r.className=c.phase===3?'heb':'';r.dir='rtl';
  r.textContent=c.phase===1?o.q:c.phase===2?'הצלחתם!':c.phase===3?o.he:'כל הכבוד!';
  $('read').hidden=c.phase!==1;$('hear').hidden=c.phase!==1||!ON.hear;$('hint').hidden=c.phase!==1||!ON.hint;$('edit1').hidden=!boss();$('skip').hidden=!boss()||c.phase===4;$('ask').hidden=c.phase!==3;$('next').hidden=c.phase!==2&&c.phase!==4;
  $('key').style.display=c.phase===1&&(ON.key||c.hints)?'':'none';
  if(c.phase===1){say(TEXT.build);peek()}
  if(c.phase===2){say(ON.memory?TEXT.look:'כל הכבוד! בניתם את המילה.');$('next').textContent=ON.memory?'זכרתי, ממשיכים':'המשך';$('next').focus({preventScroll:true})}
  if(c.phase===3){const i=$('ans');i.value='';i.dir='ltr';i.lang='en';i.placeholder='Write in English';say(TEXT.write);i.focus({preventScroll:true})}
  hintLabel()};
const hintLabel=()=>{$('hint').textContent=HINT[Math.min(cur.hints,1)]};
const say=t=>{$('say1').textContent=t};
const peek=()=>{const full=cur.hints>0;$('key').innerHTML=`<defs><clipPath id="kh"><circle cx="200" cy="200" r="190"/></clipPath></defs><circle cx="200" cy="200" r="196" fill="#17324d"/><g clip-path="url(#kh)"><rect width="400" height="400" fill="#dff3f7"/><g transform="${full?'translate(40 50) scale(.8)':'translate(-60 -190) scale(1.8)'}">${blank(cur.o)}</g></g><circle cx="200" cy="200" r="190" fill="none" stroke="#ffc928" stroke-width="14"/>`};
const lay=()=>{const c=cur,o=c.o,W=c.W=S.clientWidth,H=c.H=S.clientHeight,n=o.w.length,box=c.box=Math.min(92,(W-24)/n-6,H*.34),gap=6;
  S.setAttribute('viewBox',`0 0 ${W} ${H}`);
  if(c.phase>1)return c.phase===1.5?0:still();
  const sy=Math.max(box/2+8,H*.24);c.pos=c.slots.map((_,i)=>[(W-(n*box+(n-1)*gap))/2+i*(box+gap)+box/2,sy]);
  const m=c.tiles.length,top=sy+box/2+12,fit=Math.min(m,Math.floor((W-16)/(box*.98+8))),rows=Math.ceil(m/fit),cols=Math.ceil(m/rows),rh=(H-top)/rows,cw=Math.min((W-16)/cols,120);
  c.tiles.forEach((t,i)=>{const r=Math.floor(i/cols),k=Math.min(cols,m-r*cols);t.hx=W/2+(i%cols-(k-1)/2)*cw;t.hy=top+rh*(r+.5);t.rot=((i*47)%21)-10});
  const fs=box*.95/.95;c.fs=Math.min(fs,rh*.98);
  S.innerHTML=c.pos.map(([x,y],i)=>`<rect class="slot" data-s="${i}" x="${x-box/2}" y="${y-box/2}" width="${box}" height="${box}" rx="${box*.18}"/>`).join('')+c.tiles.map((t,i)=>{const g=G[t.c],q=(u,v)=>[(u-.5)*g[0]*c.fs,mix(g[1],g[2],v)*c.fs+c.fs*.26],d=trace(t.c,q),b=Math.max(44,box*.94);
    return`<g class="tile" data-t="${i}" tabindex="0" role="button" aria-label="האות ${t.c}"><rect class="hit" x="${-b/2}" y="${-b/2}" width="${b}" height="${b}" rx="12"/><path d="${d}" transform="translate(0 5)" fill="${o.c[2]}" stroke="${o.c[2]}" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="${['#ffd23f','#ff9d8d','#8fd0ff','#b5f0a0'][i%4]}"/></g>`}).join('');
  c.tiles.forEach((t,i)=>{t.el=S.querySelector(`[data-t="${i}"]`);home(t)})};
const put=(t,x,y,r,s=1)=>{t.x=x;t.y=y;t.el.style.transform=`translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`};
const home=t=>t.slot<0?put(t,t.hx,t.hy,t.rot):put(t,...cur.pos[t.slot],0,Math.min(1,cur.box/cur.fs));
const seat=(t,i)=>{ // put a letter in a square; a loose letter already there goes back to the pile
  const c=cur,old=i>=0?c.slots[i]:null;if(old&&old.lock)i=t.slot;else if(old&&old!==t){old.slot=-1;c.slots[i]=null;home(old)}
  if(t.slot>=0)c.slots[t.slot]=null;t.slot=i;if(i>=0){c.slots[i]=t;if(db.sound)note(330+i*40,0,.12)}home(t);
  if(c.slots.every(Boolean))check()};
const check=()=>{const c=cur,wrong=c.slots.filter((t,i)=>t.c!==c.o.w[i]);
  c.slots.forEach((t,i)=>{if(t.c===c.o.w[i]){t.lock=true;S.querySelector(`[data-s="${i}"]`).style.fill='#a8eaa0'}});
  if(!wrong.length){c.phase=1.5;setTimeout(()=>cur===c&&morph(),calm?0:350);return}
  c.bad++;c.miss++;fx(220,196);say(`${c.o.w.length-wrong.length} אותיות במקום. השאר חוזרות, נסו שוב!`);
  setTimeout(()=>{if(cur!==c||c.phase!==1)return;wrong.forEach(t=>{if(t.slot>=0)c.slots[t.slot]=null;t.slot=-1;home(t)});const b=S;b.classList.remove('bad');void b.getBoundingClientRect();b.classList.add('bad')},calm?0:380)};
const big=()=>{const{W,H}=cur,k=Math.min((H-64)/360,(W-24)/400,1.6);return[W/2-200*k,56+Math.max(0,(H-64-360*k)/2),k]};
const morph=()=>{const c=cur,o=c.o,[bx,by,K]=big(),cs=cells(o),t0=performance.now(),D=calm?1:1000;
  const from=c.slots.map(t=>{const g=G[t.c],[x,y]=c.pos[t.slot];return(u,v)=>[x+(u-.5)*g[0]*c.fs,y+mix(g[1],g[2],v)*c.fs+c.fs*.26]});
  S.innerHTML=`<g id="under" transform="translate(${bx} ${by}) scale(${K})" opacity="0">${o.back||''}${base(o)}</g><g id="ls">${cs.map((_,i)=>`<path fill="${tone(o,i)}" stroke="${o.c[2]}" stroke-width="4" paint-order="stroke"/>`).join('')}</g>`;
  const ps=[...$('ls').children];fx(523,659,784,1047);speak(o.w);
  const tick=now=>{if(cur!==c)return;const t=(now-t0)/D;
    ps.forEach((p,i)=>{let e=Math.min(1,Math.max(0,t*1.5-i*.5/ps.length));e=e<.5?4*e**3:1-(2-2*e)**3/2;p.setAttribute('d',trace(o.w[i],(u,v)=>{const a=from[i](u,v),b=cs[i](u,v);return[mix(a[0],bx+b[0]*K,e),mix(a[1],by+b[1]*K,e)-Math.sin(PI*e)*30]}))});
    $('under').setAttribute('opacity',step(.6,1,t));
    if(t<1)raf=requestAnimationFrame(tick);else{c.pts++;c.phase=2;phase();still(true)}};
  raf=requestAnimationFrame(tick)};
const confetti=(x,y,r)=>calm?'':[...Array(20)].map((_,i)=>{const a=i/10*PI,d=r+Math.random()*110;return`<rect class="bit" style="--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d}px" x="${x}" y="${y}" width="13" height="13" rx="3" fill="${['#ffc928','#d93c2a','#fff','#a66bff','#4f8df0'][i%5]}"/>`}).join('');
/* phase 2: built object, the English word above it. phase 3: the picture only, no letters. phase 4: like 2, with stars */
const still=party=>{const c=cur,o=c.o;c.W=S.clientWidth;c.H=S.clientHeight;S.setAttribute('viewBox',`0 0 ${c.W} ${c.H}`);const[bx,by,K]=big(),tw=o.w.length*20+48;
  S.innerHTML=`<g transform="translate(${bx} ${by}) scale(${K})"><g class="${o.an?'a-'+o.an:''}">${c.phase===3?blank(o):drawn(o)}</g></g>`+(party?confetti(c.W/2,by+170*K,130*K):'')+
   (c.phase!==3?`<g transform="translate(${c.W/2} 28)"><g class="lab"><rect x="${-tw/2}" y="-25" width="${tw}" height="50" rx="16"/><text y="12">${o.w}</text></g></g>`+(c.phase===4?[0,1,2].map(n=>star(c.W/2+tw/2+30+n*34,28,15,n<c.stars)).join(''):''):'');
  S.setAttribute('aria-label',c.phase===3?o.he:o.w)};

/* ---------- Writing from memory ---------- */
const KEYS={q:'/',w:"'",e:'ק',r:'ר',t:'א',y:'ט',u:'ו',i:'ן',o:'ם',p:'פ',a:'ש',s:'ד',d:'ג',f:'כ',g:'ע',h:'י',j:'ח',k:'ל',l:'ך',';':'ף',z:'ז',x:'ס',c:'ב',v:'ה',b:'נ',n:'מ',m:'צ',',':'ת','.':'ץ'},BACK=Object.fromEntries(Object.entries(KEYS).map(([a,b])=>[b,a]));
$('ans').addEventListener('input',e=>{if(e.isComposing||!cur)return;const i=e.target,p=i.selectionStart; // the keyboard may still be on Hebrew
  const typed=e.data&&e.data.length===1?e.data.toLowerCase():'';if(!typed)return;
  const swap=/[א-ת/']/.test(typed)?BACK[typed]:'';
  if(swap){i.value=i.value.slice(0,p-1)+swap+i.value.slice(p);i.setSelectionRange(p,p)}});
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\u0591-\u05C7]/g,'').replace(/[.,!?"'׳״`]/g,'').replace(/[-־\s]+/g,' ').trim();
const far=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
$('ask').addEventListener('submit',e=>{e.preventDefault();const c=cur;if(!c||c.phase!==3)return;const v=norm($('ans').value);if(!v)return say('כתבו תשובה ואז לחצו על בדיקה.');
  const ok=[c.o.w];
  if(ok.includes(v)){if(!c.shown)c.pts++;c.tries=0;c.shown=false;fx(523,784);finish();return}
  c.tries++;c.bad++;if(!ok.some(w=>w.length>2&&far(w,v)===1))c.miss++;fx(220,196);$('ans').classList.remove('bad');void $('ans').offsetWidth;$('ans').classList.add('bad');$('ans').select();
  if(c.tries>=3){c.shown=true;say(`התשובה היא: ${c.o.w}. כתבו אותה כדי לזכור.`)}
  else if(ok.some(w=>w.length>2&&far(w,v)===1))say('כמעט! בדקו שוב את האיות.');
  else say(c.tries===2?`עוד ניסיון. האות הראשונה היא ${c.o.w[0]}`:'עוד לא. נסו שוב!')});
const finish=()=>{const c=cur,o=c.o,old=P.w[o.w];c.stars=Math.max(1,3-(c.hints>0)-(c.bad>1));const ms=Date.now()-c.t0;c.base=Math.max(NUM.floor,NUM.word-NUM.slip*(c.miss>>1));c.pts=c.base+(!online&&NUM.gift&&ms<=(10+4*o.w.length)*1e3&&Math.random()<.5?1+Math.floor(Math.random()*NUM.gift):0);c.first=!old&&online;if(!old&&online)db.log[o.w]={miss:c.miss,ms};
  P.w[o.w]=old?[Math.max(old[0],c.stars),old[1]]:[c.stars,c.pts];c.phase=4;phase();still(true);speak(o.w);
  say(old?'פתרתם שוב! על מילה שכבר נפתרה מקבלים כוכבים, לא נקודות.':earned(c.base,c.pts-c.base));
  $('next').textContent=WORLDS[at].words.some(w=>!done(w))?'למילה הבאה':'לעולם';$('next').focus({preventScroll:true});save()};
const seal=(k,s,miss,ms)=>{const old=P.w[k],b=Math.max(NUM.floor,NUM.word-NUM.slip*(miss>>1));if(!old&&online){db.log[k]={miss,ms};gift={k,base:b}}
  P.w[k]=old?[Math.max(old[0],s),old[1]]:[s,b];save();return`${k}, ${WORDS[k].he}! `+(old?'':earned(b,0))};
const solve=()=>{const c=cur;c.slots.forEach(t=>{if(t&&!t.lock)seat(t,-1)});for(let i=0;i<c.o.w.length;i++)if(!c.slots[i]){const t=c.tiles.find(t=>t.slot<0&&t.c===c.o.w[i]);if(t)seat(t,i)}};
$('skip').onclick=()=>{if(!boss()||!cur)return;if(cur.phase===1)solve();else if(cur.phase===2)$('next').click();else if(cur.phase===3)finish()};
$('next').onclick=()=>{if(cur.phase===2){if(!ON.memory)return finish();cur.phase=3;phase();return still()}const w=WORLDS[at].words,i=w.indexOf(cur.o.w),n=[...w.slice(i+1),...w.slice(0,i)].find(k=>!done(k));n?open(n):map()};
$('back').onclick=()=>{cancelAnimationFrame(raf);try{speechSynthesis.cancel()}catch(e){}map()};
$('read').onclick=()=>speak(cur.o.q,true,true);
$('hear').onclick=()=>speak(cur.o.w,true); // free: hearing the word costs no star
$('hint').onclick=()=>{const c=cur;if(c.phase!==1)return;c.hints++;
  if(c.hints===1){$('key').style.display='';peek();say('הנה הציור המלא. אפשר ללחוץ שוב כדי לקבל אות.')}
  else{speak(c.o.w,true);const i=c.slots.findIndex((t,j)=>!t||t.c!==c.o.w[j]);if(i>=0){const x=c.slots[i];if(x){x.slot=-1;c.slots[i]=null;home(x)}
    let t=c.tiles.find(t=>t.c===c.o.w[i]&&t.slot<0)||c.tiles.find(t=>t.c===c.o.w[i]&&!t.lock&&c.o.w[t.slot]!==t.c);if(t){t.lock=true;S.querySelector(`[data-s="${i}"]`).style.fill='#a8eaa0';seat(t,i)}}}
  hintLabel()};

/* ---------- Dragging, tapping, typing ---------- */
let drag=null;const pt=e=>{const r=S.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const tap=t=>{if(t.lock)return;if(t.slot>=0)return seat(t,-1);const i=cur.slots.indexOf(null);if(i>=0)seat(t,i)};
S.addEventListener('pointerdown',e=>{const el=e.target.closest('.tile');if(!el||!cur||cur.phase!==1||drag||e.button)return;const t=cur.tiles[el.dataset.t];if(t.lock)return;const[x,y]=pt(e);drag={t,id:e.pointerId,dx:t.x-x,dy:t.y-y,x,y,go:false};S.setPointerCapture(e.pointerId)});
S.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const[x,y]=pt(e);if(!drag.go&&Math.hypot(x-drag.x,y-drag.y)<6)return;if(!drag.go){drag.go=true;S.append(drag.t.el);drag.t.el.classList.add('held')}
  put(drag.t,Math.min(cur.W-8,Math.max(8,x+drag.dx)),Math.min(cur.H-8,Math.max(8,y+drag.dy)),0,1.08)});
const drop=e=>{if(!drag||e.pointerId!==drag.id)return;const{t,go}=drag;drag=null;t.el.classList.remove('held');if(!cur||cur.phase!==1)return;if(!go)return e.type==='pointerup'?tap(t):0;
  let b=-1,bd=cur.box*.8;cur.pos.forEach(([x,y],i)=>{const d=Math.hypot(x-t.x,y-t.y);if(d<bd&&!(cur.slots[i]&&cur.slots[i].lock)){bd=d;b=i}});seat(t,b)};
S.addEventListener('pointerup',drop);S.addEventListener('pointercancel',drop);
S.addEventListener('keydown',e=>{const el=e.target.closest('.tile');if(el&&cur.phase===1&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(cur.tiles[el.dataset.t])}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pane').hidden&&!locked())return close();if(!cur||cur.phase!==1||!$('pane').hidden||drag||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Backspace'){const t=cur.slots.filter(t=>t&&!t.lock).pop();if(t)seat(t,-1);return}
  const k=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():'';const t=k&&cur.tiles.find(t=>t.slot<0&&t.c===k);if(t)tap(t)});
const pick=e=>{const g=e.target.closest('.spot');if(g){e.preventDefault();editing?editor(k=>k.word(g.dataset.k)):open(g.dataset.k)}};
$('world').addEventListener('click',pick);$('world').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')pick(e)});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){at=+b.dataset.w;map()}});

/* ---------- World challenge ---------- */
let Q=null;
const quiz=()=>{cur=null;const ws=WORLDS[at].words,all=shuffle([...ws]);Q={i:0,ok:0,qs:[...all.map((w,i)=>({w,k:i%2})),...shuffle([...ws]).slice(0,2).map((w,i)=>({w,k:1-i})),...(openOn()&&ON.memory?shuffle([...ws]).slice(0,3).map(w=>({w,k:2})):[])]};show('quiz');ask()};
const ask=()=>{const q=Q.qs[Q.i],ws=WORLDS[at].words;Q.wait=false;$('qn').textContent=`אתגר ${WORLDS[at].name}: שאלה ${Q.i+1} מתוך ${Q.qs.length}`;
  if(q.k===2){$('qt').textContent=`איך כותבים באנגלית: ${WORDS[q.w].he}?`;$('qt').dir='rtl';$('qsay').hidden=true;$('opts').innerHTML=`<div id="qw"><svg viewBox="-10 -20 420 400">${blank(WORDS[q.w])}</svg><form><input dir="ltr" lang="en" aria-label="התשובה באנגלית" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="14" placeholder="Write in English"><button class="go">בדיקה</button></form></div>`;return $('opts').querySelector('input').focus()}
  $('qt').textContent=q.k?WORDS[q.w].s:'הקשיבו למילה ובחרו את הציור';$('qt').dir=q.k?'ltr':'rtl';$('qsay').hidden=!!q.k;$('qback').textContent='יציאה מהאתגר';
  const op=shuffle([q.w,...shuffle(ws.filter(w=>w!==q.w)).slice(0,3)]);
  $('opts').innerHTML=op.map((w,i)=>`<button data-o="${w}" ${q.k?'':`aria-label="ציור ${i+1}"`}>${q.k?w:`<svg viewBox="-10 -20 420 400">${blank(WORDS[w])}</svg>`}</button>`).join('');if(!q.k)speak(q.w,true)};
$('opts').onclick=e=>{const b=e.target.closest('[data-o]');if(!b||!Q||Q.wait)return;Q.wait=true;const q=Q.qs[Q.i],me=Q,ok=b.dataset.o===q.w;b.className=ok?'ok':'no';if(ok){Q.ok++;fx(523,784)}else{fx(220,196);$('opts').querySelector(`[data-o="${q.w}"]`).className='ok'}
  setTimeout(()=>{if(Q!==me)return;Q.i++;Q.i<Q.qs.length?ask():over()},ok?700:1700)};
const over=()=>{const n=Q.ok,m=Q.qs.length,min=Math.ceil(m*NUM.win/100),win=n>=min,first=win&&!P.ch[at];Q=null;if(first){P.ch[at]=NUM.chal;P.hat=at+1;save()}if(win)fx(523,659,784,1047);
  map();modal(`<h2>${win?'עברתם את האתגר!':'כמעט!'}</h2><p>${n} תשובות נכונות מתוך ${m}. ${first?`קיבלתם ${NUM.chal} נקודות ו${esc(WORLDS[at].prize)} לנבט.`:win?'את הפרס כבר קיבלתם.':`צריך לפחות ${min} כדי לזכות בפרס.`}</p>${first?`<svg viewBox="0 0 160 180" style="height:150px;display:block;margin:8px auto">${nevet(P.hat)}</svg>`:''}<div class="row"><button class="go" data-a="close">המשך</button></div>`)};
$('opts').addEventListener('input',e=>{const i=e.target,t=e.data&&e.data.length===1?e.data:'',p=i.selectionStart;if(e.isComposing||!/[א-ת/']/.test(t)||!BACK[t])return;i.value=i.value.slice(0,p-1)+BACK[t]+i.value.slice(p);i.setSelectionRange(p,p)});
$('opts').addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),v=norm(i.value);if(!Q||Q.wait||!v)return;const q=Q.qs[Q.i],me=Q,ok=v===q.w;Q.wait=true;i.readOnly=true;if(ok){Q.ok++;fx(523,784);i.style.background='#7bdc86'}else{fx(220,196);i.style.background='#ff9d8d';$('qt').textContent=`כותבים: ${q.w}`;speak(q.w)}
  setTimeout(()=>{if(Q!==me)return;Q.i++;Q.i<Q.qs.length?ask():over()},ok?800:2200)});
$('chal').onclick=quiz;$('qsay').onclick=()=>Q&&Q.i<Q.qs.length&&speak(Q.qs[Q.i].w,true);$('qback').onclick=()=>{Q=null;map()};

/* ---------- Player and leaderboard windows ---------- */
const locked=()=>online?!db.token:!db.now;
let last=null;
const modal=h=>{if($('pane').hidden)last=document.activeElement;$('box').innerHTML=h;$('box').querySelector('h2').id='boxh';$('pane').hidden=false;aside(true);const f=$('box').querySelector('input,button');if(f)f.focus()};
const aside=on=>{for(const e of document.querySelectorAll('header,main'))e.inert=on};
const close=()=>{$('pane').hidden=true;aside(false);$('box').innerHTML='';if(last&&last.isConnected)last.focus();if(cur&&cur.phase===3)$('ans').focus()};
const ERR={code:'הקוד לא נכון. בדקו אותו עם המורה.',closed:'ההרשמה לקבוצה הזאת סגורה. פנו למורה.',busy:'יותר מדי נרשמים כרגע. נסו שוב מאוחר יותר.',name:'השם צריך להיות באורך 2 עד 20 תווים: אותיות, מספרים, רווח, נקודה או מקף.',pass:'הסיסמה צריכה להיות באורך 6 תווים לפחות.',taken:'השם הזה כבר תפוס. הוסיפו אות או בחרו שם אחר.',login:'השם או הסיסמה לא נכונים.',nostaff:'אין הרשאת ניהול לשם הזה. תלמידים פשוט כותבים את השם במסך הראשון.',suspended:'הגישה שלך לניהול מושהית כרגע. פנו למנהל הראשי.',pass8:'סיסמה של מנהל צריכה להיות באורך 8 תווים לפחות.',offercode:'קוד האישור לא נכון. בקשו אותו שוב מהמנהל הראשי.',offer:'ההזמנה כבר לא בתוקף. בקשו מהמנהל הראשי הזמנה חדשה.',rude:'השם הזה לא מתאים. בחרו שם אחר.',reserved:'השם הזה שמור לצוות. הוסיפו אות או בחרו שם אחר.',which:'יש כמה תלמידים בשם הזה. כתבו גם את קוד הקבוצה.',locked:'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',net:'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.'};
const err=k=>{const e=$('err');if(e)e.textContent=ERR[k]||'משהו השתבש. נסו שוב.'};
const goodName=n=>/^(?=.*[A-Za-zא-ת])[A-Za-z0-9א-ת .'׳_-]{2,20}$/.test(n);
const hats=()=>`<p style="margin-top:14px;font-weight:600">מה נבט לובש</p><div class="hats">${[0,1,2,3,4,5,6].map(i=>`<button data-hat="${i}" aria-pressed="${P.hat===i}" ${i&&!P.ch[i-1]&&!boss()?'disabled':''}><svg viewBox="0 0 160 180">${nevet(i)}</svg>${i?esc(WORLDS[i-1].prize):'בלי'}</button>`).join('')}</div>`;
let gcode='',gname='',ask1=null;
const people=(msg,reg)=>{const m=msg?`<p>${esc(msg)}</p>`:'';
  const day=t=>new Date(t).toLocaleString('he-IL',{weekday:'long',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),kid=db.role==='player'||!db.role;
  if(online){
    const pw=t=>`<label>שם<input name="n" maxlength="20" required autocomplete="username"></label><label>סיסמה<input name="p" type="password" maxlength="72" required autocomplete="current-password"></label><p id="err" role="alert"></p><div class="row"><button class="go">${t}</button><button type="button" data-a="people">חזרה</button></div>`;
    if(reg==='staff')return modal(`<h2>כניסת צוות</h2><p>למנהלים ולמורים בלבד.</p>${m}<form data-f="staff">${pw('כניסה לניהול')}</form>`);
    if(db.token){
      if(reg==='release')return modal(`<h2>שחרור המכשיר</h2><p>לצוות בלבד. אחרי השחרור תלמיד אחר יוכל לכתוב כאן את שמו. הנקודות של ${esc(db.now)} נשמרות.</p><form data-f="release">${pw('שחרור')}</form>`);
      if(reg==='name')return modal(`<h2>עריכת השם</h2>${db.until>Date.now()?`<p>השם כבר שונה לא מזמן. אפשר לשנות שוב ב${day(db.until)}.</p><div class="row"><button class="go" data-a="people">הבנתי</button></div>`:`<p>הנקודות עוברות עם השם החדש. ${NUM.rename?`אחרי השינוי אפשר לשנות שוב רק בעוד ${NUM.rename===1?'יום':NUM.rename===7?'שבוע':NUM.rename+' ימים'}.`:''}</p><form data-f="name"><label>השם החדש<input name="n" maxlength="20" required autocomplete="off" value="${esc(db.now)}"></label><p id="err" role="alert"></p><div class="row"><button class="go">שמירת השם</button><button type="button" data-a="people">ביטול</button></div></form>`}`);
      return modal(`<h2>${esc(db.now)}</h2>${m}<p>${score()} נקודות, ${LIST.filter(done).length} מתוך ${LIST.length} מילים.</p>${hats()}<div class="row"><button class="go" data-a="close">המשך לשחק</button>${kid?'<button data-a="name">עריכת השם</button>':'<button data-a="out">התנתקות</button>'}</div>${kid?'<p style="margin-top:14px"><button class="small" data-a="release">לצוות: שחרור המכשיר</button></p>':''}`)}
    return modal(`<svg viewBox="0 0 160 180" style="height:120px;display:block;margin:0 auto" aria-hidden="true">${nevet(0)}</svg><h2 style="text-align:center" data-hello>${esc(TEXT.hello)}</h2>${m}${gname?`<p style="text-align:center;font-weight:600">מצטרפים לקבוצה ${esc(gname)}</p>`:''}<form data-f="join"><label>איך קוראים לכם?<input name="n" maxlength="20" required autocomplete="off" placeholder="למשל: דנה כ."></label><small>שם פרטי ואות ראשונה של שם המשפחה. השם יופיע בטבלת השיאים.</small>${gname?'':`<details><summary>יש לי קוד קבוצה</summary><input name="c" maxlength="16" autocomplete="off" aria-label="קוד הקבוצה" value="${esc(gcode)}"></details>`}<p id="err" role="alert"></p><button class="go big">מתחילים</button></form><div class="row" style="justify-content:space-between">${ON.board?'<button data-a="board">טבלת שיאים</button>':'<span></span>'}<button data-a="staff">כניסת צוות</button></div>`)}
  const names=Object.keys(db.players);
  modal(`<h2>${db.now?esc(db.now):'מי משחק?'}</h2>${m}${db.now?`<p>${score()} נקודות, ${LIST.filter(done).length} מתוך ${LIST.length} מילים.</p>${hats()}`:''}
  ${names.filter(n=>n!==db.now).length?`<div class="row">${names.filter(n=>n!==db.now).map(n=>`<button data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}
  <form data-f="local"><label>שחקן חדש, בכינוי ולא בשם מלא<input name="n" maxlength="16" required autocomplete="off"></label><p id="err" role="alert"></p><div class="row"><button class="go">הוספה והתחלה</button>${db.now?'<button type="button" data-a="close">המשך לשחק</button><button type="button" data-a="del">מחיקת השחקן</button>':''}</div></form><p style="font-size:15px">השחקנים נשמרים רק במכשיר הזה.</p>`)};
const enter=(n,state)=>{db.now=n;P=clean(state);at=0;while(at<5&&earnedIt(at+1))at++;keep();close();Q=null;map()};
$('box').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,k=f.dataset.f,n=(f.n?f.n.value:'').trim().replace(/\s+/g,' ');
  if(k==='local'){if(!goodName(n))return err('name');if(Object.keys(db.players).some(x=>x.toLowerCase()===n.toLowerCase()))return err('taken');return enter(n,null)}
  if(k==='ed')return; // the owner's editor handles its own forms
  const act=k,b=[...f.querySelectorAll('button')];b.forEach(x=>x.disabled=true);
  const went=r=>{db.players={};db.token=r.token;db.role=r.role;db.adj=r.adj|0;db.epoch=r.epoch|0;db.log={};db.until=0;enter(r.name,r.state)};
  try{
    if(act==='join'){const q={name:n,code:gname?gcode:f.c.value,state:db.now&&!db.token?P:null},r=await rpc('join',q);
      if(r.error)err(r.error);else if(r.exists){ask1=q;modal(`<h2>${esc(n)}, זה אתם?</h2><p>מישהו כבר משחק בשם הזה. אם זה אתם, ממשיכים מאותן נקודות. אם לא, חזרו והוסיפו אות לשם.</p><div class="row"><button class="go" data-a="itsme">כן, זה אני</button><button data-a="people">לא, אבחר שם אחר</button></div>`)}else{went(r);greet()}}
    else if(act==='name'){const r=await rpc('myname',{name:n});if(r.error==='wait'){db.until=r.until;keep();people('','name')}else if(r.error==='session'){db.token='';keep();people('כתבו שוב את השם כדי להמשיך.')}else if(r.error)err(r.error);else{sync({ok:true,adj:db.adj,name:r.name,until:r.until||db.until});people('השם נשמר.')}}
    else if(act==='accept'){const r=await rpc('accept',{code:f.c.value,pass:f.p.value});if(r.error==='session'){db.token='';keep();people('כתבו שוב את השם כדי להמשיך.')}else if(r.error)err(r.error);else{db.role=r.role;keep();head();modal(`<h2>הצטרפת להנהלה!</h2><p>מעכשיו נכנסים דרך "כניסת צוות", עם השם ${esc(r.name)} והסיסמה שבחרת.</p><div class="row"><button class="go" data-a="admin">לדף הניהול</button></div>`)}}
    else if(act==='release'){const r=await rpc('release',{name:n,pass:f.p.value});r.error?err(r.error):bye()}
    else{const r=await rpc('login',{name:n,pass:f.p.value,staff:true});if(r.error)err(r.error);else{went(r);if(stored())location.href='admin';else modal(`<h2>הדפדפן חוסם שמירה</h2><p>כדי להיכנס לניהול צריך לאפשר לאתר לשמור נתונים, או לצאת ממצב גלישה פרטית.</p><div class="row"><button class="go" data-a="close">הבנתי</button></div>`)}}
  }catch(x){err('net')}
  b.forEach(x=>x.disabled=false)});
const welcome=()=>{modal(`<svg viewBox="0 0 160 180" style="height:130px;display:block;margin:0 auto 6px" aria-hidden="true">${nevet(6)}</svg><h2 style="text-align:center">ברוכים הבאים להנהלה, ${esc(db.now)}!</h2><p>המנהל הראשי בחר בך להצטרף לצוות של גן האותיות. אחרי האישור אפשר לפתוח קבוצות, לעקוב אחרי התלמידים ולשלוח משוב. כל הכבוד!</p><form data-f="accept"><label>קוד האישור, מהמנהל הראשי<input name="c" maxlength="9" required autocomplete="off" autocapitalize="characters" dir="ltr"></label><label>בחירת סיסמה, 8 תווים לפחות<input name="p" type="password" minlength="8" maxlength="72" required autocomplete="new-password"></label><p id="err" role="alert"></p><div class="row"><button class="go">הצטרפות להנהלה</button><button type="button" data-a="close">אחר כך</button></div></form>`);fx(523,659,784,1047)};
const greet=async()=>{ // the owner gets a personal welcome on every sign-in and every visit
  if(!online||!db.token)return;let r;try{r=await rpc('hello')}catch(e){return}
  if(r.error){db.token='';keep();head();return people('כתבו שוב את השם כדי להמשיך.')}
  db.role=r.role;sync(r);if(r.offer&&!cur&&$('pane').hidden)return welcome();if(r.role!=='owner'||cur||!$('pane').hidden)return;const h=new Date().getHours();
  modal(`<svg viewBox="0 0 160 180" style="height:140px;display:block;margin:0 auto 6px">${nevet(6)}</svg><h2 style="text-align:center">${h<5?'לילה טוב':h<12?'בוקר טוב':h<18?'צהריים טובים':'ערב טוב'}, ${esc(r.name)}!</h2><p style="text-align:center">הגן הזה פורח בזכותך. ${r.players===1?'תלמיד אחד לומד':r.players+' תלמידים לומדים'} כאן אנגלית${r.notes?`, ו${r.notes===1?'הודעה חדשה אחת מחכה':'־'+r.notes+' הודעות חדשות מחכות'} לך`:''}.</p><div class="row" style="justify-content:center"><button class="go" data-a="close">לגן</button>${ow&&!openOn()?'<button data-a="tryopen">לנסות את העולם הפתוח</button>':''}<button data-a="edit">עריכת המשחק</button><button data-a="admin">דף הניהול</button></div>`);fx(523,659,784,1047)};
const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY)).token===db.token}catch(e){return false}};
const bye=()=>{if(db.now)delete db.players[db.now];db.now='';db.token='';db.role='';db.adj=0;db.epoch=0;db.log={};db.until=0;P=fresh();at=0;keep();map();people()};
$('box').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(b.dataset.hat){P.hat=+b.dataset.hat;save();people()}else if('n' in b.dataset)enter(b.dataset.n,db.players[b.dataset.n]);
  else if(a==='close')locked()?people():close();else if(a==='out'){rpc('logout').catch(()=>{});bye()}else if(a==='board')$('board').onclick();else if(a==='yes')bye();else if(a==='people')people();else if(a==='staff'||a==='name'||a==='release')people('',a);else if(a==='itsme'&&ask1){b.disabled=true;rpc('join',{...ask1,confirm:true}).then(r=>{if(r.error)return people(ERR[r.error]);db.players={};db.token=r.token;db.role=r.role;db.adj=r.adj|0;db.epoch=r.epoch|0;db.log={};db.until=0;enter(r.name,r.state);greet()}).catch(()=>people(ERR.net))}else if(a==='admin')location.href='admin';else if(a==='edit'){close();edit(true)}else if(a==='tryopen'){close();view('open')}else if(a==='all'||a==='mine')board(a==='all');
  else if(a==='del')modal(`<h2>למחוק את ${esc(db.now)}?</h2><p>כל הנקודות, הכוכבים והפרסים יימחקו. אי אפשר לשחזר אותם.</p>${online?'<form data-f="del"><label>סיסמה<input name="p" type="password" required autocomplete="current-password"></label><p id="err" role="alert"></p><div class="row"><button>מחיקה לתמיד</button><button type="button" class="go" data-a="people">ביטול</button></div></form>':'<div class="row"><button class="go" data-a="people">ביטול</button><button data-a="yes">מחיקה לתמיד</button></div>'}`)});
$('who').onclick=()=>people();
$('staff').onclick=()=>{location.href='admin'};
/* The editor is a separate file that only the owner's screen loads */
const editor=async f=>{if(!boss())return;if(!kit){try{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='edit.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
    kit=window.GARDEN_EDITOR({$,esc,rpc,modal,close,WORDS,WORLDS,WORDS0,WORLDS0,NUM0,ON0,TEXT0,make,isWord,has,norm,
      draw:o=>{delete cache[o.w];const s=drawn(o);delete cache[o.w];return s},now:()=>({live,NUM,ON,TEXT,at}),
      put:r=>{const x={rev:r.rev,game:r.game};try{localStorage.setItem(GAME,JSON.stringify(x))}catch(e){}take(x);next1=null;cur=null;Q=null;map()},
      reload:async()=>{await pull();if(next1){take(next1);next1=null;cur=null;Q=null;map()}},play:k=>{close();if(openOn())edit(false);else open(k)},ow,out:()=>{db.token='';keep();people('','staff')}})}
  catch(e){return modal(`<h2>העורך לא נטען</h2><p>${ERR.net}</p><div class="row"><button class="go" data-a="close">סגירה</button></div>`)}}
  f(kit)};
const edit=on=>{if(!boss())return;editing=on;Q=null;cancelAnimationFrame(raf);map()};
$('edit').onclick=()=>edit(!editing);
$('edit1').onclick=()=>{const k=cur&&cur.o.w;if(k)editor(x=>x.word(k))};
const view=v=>{if(!boss())return;db.view=v;keep();Q=null;cancelAnimationFrame(raf);map()};
$('mode').onclick=()=>view(openOn()?'riddle':'open');
$('more').onclick=()=>{const h=document.querySelector('header'),on=h.classList.toggle('open');$('more').setAttribute('aria-expanded',on);if(!$('map').hidden)map()};
const places=()=>{const b=$('tools').querySelector('[data-t=places]');if(b)b.hidden=!(ow&&openOn()&&Object.keys(ow.moved()).length);const s=$('tools').querySelector('[data-t=surprises]');if(s)s.hidden=!openOn()};
if(online&&window.OPEN_WORLD&&window.SCENES)ow=window.OPEN_WORLD({$,WORDS,WORLDS,make,esc,speak,fx,note,trace,cells,base,tone,drawn,blank,G,mix,step,calm,shuffle,has,done,seal,save,tabs,modal,close,boss,confetti,P:()=>P,live:()=>live.game,on:k=>ON[k],editing:()=>editing,edit:k=>editor(x=>x.word(k)),moved:places,quiz:()=>quiz(),active:()=>!$('map').hidden&&openOn()&&!editing&&$('pane').hidden});
$('tools').innerHTML='<button data-t="places" class="go" hidden>שמירת המיקומים</button><button data-t="surprises" hidden>הפתעות</button><button data-t="world">עריכת העולם</button><button data-t="settings">הגדרות המשחק</button><button data-t="versions">גרסאות</button>';
$('tools').onclick=e=>{const b=e.target.closest('button');if(b)editor(k=>k[b.dataset.t]())};
$('exit').onclick=()=>{if(online){if(db.role&&db.role!=='player'){rpc('logout').catch(()=>{});bye()}return}people()};
$('board').onclick=()=>board(false);
const board=async all=>{let info={};if(!online&&locked())return people();let rows;
  if(online){modal('<h2>טבלת שיאים</h2><p>טוען…</p><div class="row"><button data-a="close">סגירה</button></div>');try{const r=await rpc('board',{all});if(r.error)throw 0;rows=r.rows;info=r}catch(e){if(!$('pane').hidden)modal(`<h2>טבלת שיאים</h2><p>${ERR.net}</p><div class="row"><button data-a="close">סגירה</button></div>`);return}if($('pane').hidden)return}
  else rows=Object.entries(db.players).map(([n,p])=>({name:n,points:points(clean(p)),me:n===db.now,state:p})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
  const full=!online;let rank=0;
  modal(`<h2>${!online?'טבלת השיאים במכשיר הזה':info.group?'טבלת השיאים: '+esc(info.group):'טבלת השיאים הכללית'}</h2><table><tr><th>מקום</th><th>כינוי</th><th>נקודות</th>${full?'<th>מילים</th>':''}</tr>${rows.map((r,i)=>{if(!i||r.points<rows[i-1].points)rank=i+1;return`<tr class="${r.me?'me':''}"><td>${rank}</td><td>${esc(r.name)}</td><td>${+r.points}</td>${full?`<td>${Object.keys(clean(r.state).w).length} מתוך ${LIST.length}</td>`:''}</tr>`}).join('')}</table>${rows.length?'':'<p style="margin-top:10px">עוד אין כאן תלמידים.</p>'}<div class="row"><button class="go" data-a="close">סגירה</button>${info.mine?`<button data-a="${all?'mine':'all'}">${all?'הקבוצה שלי':'הטבלה הכללית'}</button>`:''}</div>`)};
$('sound').onclick=()=>{db.sound=!db.sound;if(!db.sound)try{speechSynthesis.cancel()}catch(e){}keep();head()};
$('music').onclick=()=>{db.music=!db.music;keep();head();playMusic()};
addEventListener('pointerdown',()=>{if(db.music&&!tune)playMusic()},{once:true});
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(drag)return;if(cur){if(cur.phase===1){lay();cur.slots.forEach((t,i)=>{if(t&&t.lock)S.querySelector(`[data-s="${i}"]`).style.fill='#a8eaa0'})}else if(cur.phase>1.5)still()}else if(!$('map').hidden)map()},150)});

/* ---------- Start ---------- */
const start=s=>{if(online)try{const x=JSON.parse(localStorage.getItem(GAME));if(x&&x.game)take(x)}catch(e){}
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d==='object'){db.sound=d.sound!==false;db.music=!!d.music;db.token=typeof d.token==='string'?d.token:'';db.role=typeof d.role==='string'?d.role:'';db.adj=d.adj|0;db.epoch=d.epoch|0;db.until=+d.until||0;db.view=d.view==='open'||d.view==='riddle'?d.view:'';db.log=d.log&&typeof d.log==='object'?d.log:{};for(const n of Object.keys(d.players||{}))if(goodName(n))db.players[n]=clean(d.players[n]);if(db.players[d.now])db.now=d.now}}catch(e){}
  if(db.now){P=db.players[db.now];while(at<5&&earnedIt(at+1))at++}
  if(s&&s.at<6&&isOpen(s.at))at=s.at;if(location.hash==='#edit'){history.replaceState(null,'',location.pathname);editing=boss()}map();pull();const want=location.hash==='#staff';const gm=location.hash.match(/^#g=(.+)$/);if(want||gm)history.replaceState(null,'',location.pathname);
  if(gm&&online){try{gcode=decodeURIComponent(gm[1]).slice(0,16)}catch(e){}if(gcode)(db.token?rpc('attach',{code:gcode}).then(r=>{if(r.group)modal(`<h2>הצטרפתם לקבוצה ${esc(r.group)}</h2><p>הנקודות שלכם נשמרו.</p><div class="row"><button class="go" data-a="close">המשך</button></div>`);else if(r.error==='taken')modal(`<h2>השם תפוס בקבוצה</h2><p>כבר יש בקבוצה ${esc(db.now)}. שנו את השם ופתחו שוב את הקישור.</p><div class="row"><button class="go" data-a="name">עריכת השם</button></div>`)}):rpc('group',{code:gcode}).then(r=>{if(r.ok)gname=r.name;if(locked())people(r.ok?'':'קישור הקבוצה לא תקף. בקשו מהמורה קישור חדש.')})).catch(()=>{})}
  if(locked())people(want?'':undefined,want?'staff':undefined);else{if(s&&WORDS[s.k])open(s.k);push();if(!editing)greet()}};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({at,k:cur&&cur.phase<4?cur.o.w:''}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data);
}
