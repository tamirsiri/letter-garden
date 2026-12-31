{
const $=i=>document.getElementById(i),G=window.GLYPHS,{WORLDS,WORDS,make,step,mix}=window.GARDEN,PI=Math.PI;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let LIST=WORLDS.flatMap(w=>w.words);

/* ---------- The owner's changes on top of the built-in game ---------- */
const WORDS0={...WORDS},WORLDS0=WORLDS.map(w=>({...w}));
const NUM0={word:40,slip:2,floor:32,gift:3,chal:30,need:8,win:75,rename:7,guide:1,idle:11,pace:100},ON0={board:true,hint:true,memory:true,ask:true,voice:true,slow:true,p_bella:true,p_riki:true,p_luna:true};
const TEXT0={title:'גן האותיות',hello:'ברוכים הבאים לגן האותיות',news:'',ask1:'איך קוראים לכם?',note:'שם פרטי ואות ראשונה של שם המשפחה. השם יופיע בטבלת השיאים.',start:'מתחילים',pick:'מי ילווה אתכם?',
 n_max:'מקס',n_bella:'בלה',n_riki:'ריקי',n_luna:'לונה',
 g_hello:'שלום! אני {שם}, ואני אדריך אתכם. משהו חסר כאן. לחצו על הרמקול ותשמעו מה.',g_first:'שמעתם? המילה מתחילה באות {אות}. לחצו עליה!',g_next:'יופי! עכשיו לחצו על האות {אות}',g_wrong:'האות הזאת לא מתאימה כאן. לחצו עליה כדי להחזיר אותה.',g_make:'המילה מוכנה! לחצו "צרו!" וראו מה קורה.',g_drag:'קסם! המילה הפכה לחפץ. עכשיו גררו אותו אל העיגול הזוהר.',g_turn:'כל הכבוד, ככה יוצרים! עכשיו תורכם. הקשיבו ובנו לבד. יש שאלה? לחצו על הכפתור שלי למטה.',
 h_listen:'לחצו על הרמקול ושמעו מה חסר כאן.',h_make:'מוכנים? לחצו "צרו!"',h_stuck:'נתקעתם? לחצו על רמז.',h_drag:'גררו את החפץ אל המקום הריק שלו.',h_done:'הכול במקום! לחצו כאן לאתגר.',
 cheer:'אתם אלופים!|איזה כיף לשחק איתכם!|הקשיבו טוב לרמקול, ותצליחו.|יש לכם שאלה? לחצו על הכפתור שלי למטה.|אני אוהב מילים חדשות!'};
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
const drawn=o=>cache[o.w]||(cache[o.w]=(o.back||'')+base(o)+`<path d="${o.parts.map(p=>edge(p[1])).join('')}" fill="url(#sheen)" opacity=".55"/>`+cells(o).map((f,i)=>{const d=trace(o.w[i],f);return`<path d="${d}" transform="translate(0 6)" fill="#17324d" opacity=".38"/><path d="${d}" fill="${tone(o,i)}" stroke="${tone(o,i)}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="url(#sheen)"/>`}).join('')+(o.front||''));
const blank=o=>(o.back||'')+base(o,o.c[0])+(o.front||''); // the object without its letters, so it never gives the spelling away

/* The animal that goes along with the child. hat: 0 none, 1-6 the world prizes */
const A=window.ANIMALS,petKey=()=>{const k=A.LIST[P.pet||0];return k!=='max'&&!ON['p_'+k]?'max':k};
const pets=()=>A.LIST.filter(k=>k==='max'||ON['p_'+k]);

/* ---------- Players and saving ---------- */
const KEY='letter-garden-2',C=window.CLOUD||{},online=!!C.api;
const fresh=()=>({w:{},ch:{},hat:0});
const boss=()=>online&&!!db.token&&db.role==='owner'; // only opens doors on this screen; the server checks every change by itself
let db={players:{},now:'',sound:true,music:false,token:'',role:'',adj:0,epoch:0,log:{},until:0},P=fresh();
const clean=s=>{const r=fresh();if(s&&typeof s==='object'){for(const w of Object.keys(s.w||{}))if(isWord(w)&&Array.isArray(s.w[w]))r.w[w]=[Math.min(3,Math.max(1,s.w[w][0]|0)),(s.w[w][1]|0)<10?40:Math.min(1000,s.w[w][1]|0)];for(let i=0;i<6;i++)if(s.ch&&s.ch[i])r.ch[i]=Math.min(1000,Math.max(1,s.ch[i]|0));if([0,1,2,3].includes(s.pet))r.pet=s.pet;if(Array.isArray(s.s)&&s.s.length)r.s=[...new Set(s.s.filter(w=>typeof w==='string'&&isWord(w)))].slice(0,500);if(s.d&&typeof s.d==='object')for(let i=0;i<6;i++)if(Array.isArray(s.d[i]))(r.d=r.d||{})[i]=s.d[i].filter(x=>Array.isArray(x)&&isWord(x[0])).slice(-20).map(x=>[x[0],+x[1]||0,+x[2]||0]);r.hat=r.ch[s.hat-1]||boss()&&s.hat>0&&s.hat<7?s.hat|0:0}return r};
const points=p=>Object.values(p.w).reduce((a,x)=>a+x[1],0)+Object.values(p.ch).reduce((a,x)=>a+(x===1?30:x),0); // 1: a challenge from before the amount was kept
const score=()=>Math.max(0,points(P)+(online&&db.token?db.adj:0));
const keep=()=>{if(db.now)Object.defineProperty(db.players,db.now,{value:P,enumerable:true,configurable:true,writable:true});try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}};
const rpc=async(f,a={})=>{const r=await fetch(C.api+'/'+f,{method:'POST',headers:{'content-type':'application/json',...(db.token?{authorization:'Bearer '+db.token}:{})},body:JSON.stringify(a)});if(!r.ok)throw Error(r.status);return r.json()};
const sync=r=>{ // the server's score is the one that counts; words finished meanwhile stay until they are saved
  if(!r||!r.ok)return;if('rev' in r&&r.rev!==(next1||live).rev)pull();db.adj=r.adj|0;if('until' in r)db.until=r.until||0;const old=db.now;
  if(r.state){const n=clean(r.state),fresh=Object.keys(n.w).filter(w=>!P.w[w]).length;for(const w in n.w){n.w[w][0]=Math.max(n.w[w][0],P.w[w]?P.w[w][0]:0);delete db.log[w]}
    for(const w in P.w)if(!n.w[w])n.w[w]=P.w[w];Object.assign(n.ch,P.ch);n.hat=P.hat||n.hat;if(P.pet!==undefined)n.pet=P.pet;if(P.s)n.s=[...new Set([...(n.s||[]),...P.s])];if(P.d)n.d=P.d;P=n;
    if(gift&&P.w[gift.k]){const g=P.w[gift.k][1]-gift.base;gift=null;if(g>0&&!$('map').hidden){fx(784,988,1175);ow.gift(g)}}
    if(fresh&&!Q&&!$('map').hidden)map()}
  if(r.name&&r.name!==old){delete db.players[old];db.now=r.name}keep();head()};
const GAME='letter-garden-game';
const take=x=>{try{apply(x)}catch(e){apply({rev:x.rev,game:{}})}};
const pull=async()=>{ // a new version waits until a challenge is finished
  if(!online)return;try{const r=await rpc('game');if(!r.ok||r.rev===(next1||live).rev)return;try{localStorage.setItem(GAME,JSON.stringify({rev:r.rev,game:r.game}))}catch(e){}next1=r;if(!$('map').hidden)map();const f=$('box').querySelector('[data-f=join]');if(f&&!f.n.value&&document.activeElement.tagName!=='INPUT')people(joinMsg);else if(f)$('box').querySelector('[data-hello]').textContent=TEXT.hello}catch(e){}};
const earned=(n,g)=>`קיבלתם ${n} נקודות${g>0?`, ועוד הפתעה של ${g===1?'נקודה אחת':g+' נקודות'}!`:'.'}`;
let pushing=false,dirty=false,gift=null,ow=null;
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
let fxEnd=0;const fx=(...n)=>{if(db.sound)fxEnd=performance.now()+n.length*90+120;if(db.sound)n.forEach((f,i)=>note(f,i*.09,.25))};
let beat=0,tune=0;const SCALE=[262,294,330,392,440,523,587];let deg=2;
const playMusic=()=>{clearInterval(tune);if(!db.music)return;tune=setInterval(()=>{if(document.hidden||VOICE.busy())return;if(beat%4===0)note([131,98,110,147][(beat>>2)%4],0,1.1,'sine',.07);if(beat%4!==3){deg=Math.min(6,Math.max(0,deg+Math.floor(Math.random()*3)-1));note(SCALE[deg],0,.5,'sine',.045)}beat++},360)};
const device=(t,he,pitch,done)=>{try{const u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices(),v=he?vs.find(v=>/^(he|iw)/.test(v.lang)):vs.find(v=>/^en[-_]US/.test(v.lang)&&/google|samantha|natural|aria|jenny/i.test(v.name))||vs.find(v=>/^en[-_]US/.test(v.lang))||vs.find(v=>/^en/.test(v.lang));if(v)u.voice=v;u.lang=he?'he-IL':'en-US';u.rate=he?.95:.8*NUM.pace/100*(done==='slow'?.65:1);if(pitch)u.pitch=pitch;if(typeof done==='function')u.onend=u.onerror=done;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
// an English word plays its recording; anything else is read by the device
const speak=(t,force,he,pitch,done,slow)=>{if(!db.sound&&!force)return;VOICE.stop();if(he||!VOICE.has(t))return device(t,he,pitch,slow?'slow':done);
  try{speechSynthesis.cancel()}catch(e){}VOICE.play(t,NUM.pace/100*(slow?.65:1),Math.min(600,fxEnd-performance.now()),done,()=>device(t,false,0,slow?'slow':done))};
let tapped='',tappedAt=0;const tap=w=>{const now=performance.now(),slow=ON.slow&&w===tapped&&now-tappedAt<6000;tapped=slow?'':w;tappedAt=now;speak(w,true,false,0,null,slow)}; // a second press on the same word says it slowly

/* ---------- Worlds ---------- */
let at=0,editing=false,kit=null;
const show=id=>{for(const m of['map','quiz'])$(m).hidden=m!==id;if(id!=='map')ow.hide()};
const head=()=>{$('score').textContent=score()+' נקודות';$('who').textContent=db.now||'כניסה';$('exit').hidden=online?!(db.token&&db.role&&db.role!=='player'):!db.now;$('staff').hidden=!(online&&db.token&&db.role&&db.role!=='player');if(!boss())editing=false;$('edit').hidden=!boss();$('edit').setAttribute('aria-pressed',editing);$('board').hidden=!ON.board&&(!db.role||db.role==='player');$('sound').setAttribute('aria-pressed',db.sound);$('music').setAttribute('aria-pressed',db.music);ow.dress()};
const tabs=()=>{$('tabs').innerHTML=WORLDS.map((x,i)=>`<button data-w="${i}" aria-current="${i===at}" ${isOpen(i)?'':'disabled'}>${esc(x.name)}<small>${isOpen(i)?`${stars(i)} מתוך ${x.words.length*3} כוכבים${P.ch[i]?', אתגר הושלם':''}`:'נעול'}</small></button>`).join('');$('tabs').querySelector('[aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest'})};
const map=()=>{ // the open world: one wide landscape for each world
  show('map');if(next1){take(next1);next1=null}head();$('map').classList.toggle('editing',editing);$('tools').hidden=!editing;$('news').hidden=!TEXT.news;$('news').textContent=TEXT.news;places();tabs();ow.show(at)};

/* ---------- A word that found its place ---------- */
const confetti=(x,y,r)=>calm?'':[...Array(20)].map((_,i)=>{const a=i/10*PI,d=r+Math.random()*110;return`<rect class="bit" style="--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d}px" x="${x}" y="${y}" width="13" height="13" rx="3" fill="${['#ffc928','#d93c2a','#fff','#a66bff','#4f8df0'][i%5]}"/>`}).join('');
const seal=(k,s,miss,ms)=>{const old=P.w[k],b=Math.max(NUM.floor,NUM.word-NUM.slip*(miss>>1));if(!old&&online){db.log[k]={miss,ms};gift={k,base:b}}
  P.w[k]=old?[Math.max(old[0],s),old[1]]:[s,b];save();return`${k}, ${WORDS[k].he}! `+(old?'':earned(b,0))};
const KEYS={q:'/',w:"'",e:'ק',r:'ר',t:'א',y:'ט',u:'ו',i:'ן',o:'ם',p:'פ',a:'ש',s:'ד',d:'ג',f:'כ',g:'ע',h:'י',j:'ח',k:'ל',l:'ך',';':'ף',z:'ז',x:'ס',c:'ב',v:'ה',b:'נ',n:'מ',m:'צ',',':'ת','.':'ץ'},BACK=Object.fromEntries(Object.entries(KEYS).map(([a,b])=>[b,a]));
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\u0591-\u05C7]/g,'').replace(/[.,!?"'׳״`]/g,'').replace(/[-־\s]+/g,' ').trim();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('pane').hidden&&!locked())close()});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){at=+b.dataset.w;map()}});

/* ---------- World challenge ---------- */
let Q=null;
const quiz=()=>{const ws=WORLDS[at].words,all=shuffle([...ws]);Q={i:0,ok:0,qs:[...all.map((w,i)=>({w,k:i%2})),...shuffle([...ws]).slice(0,2).map((w,i)=>({w,k:1-i})),...(ON.memory?shuffle([...ws]).slice(0,3).map(w=>({w,k:2})):[])]};show('quiz');ask()};
const ask=()=>{const q=Q.qs[Q.i],ws=WORLDS[at].words;Q.wait=false;$('qn').textContent=`אתגר ${WORLDS[at].name}: שאלה ${Q.i+1} מתוך ${Q.qs.length}`;
  if(q.k===2){$('qt').textContent=`איך כותבים באנגלית: ${WORDS[q.w].he}?`;$('qt').dir='rtl';$('qsay').hidden=true;$('opts').innerHTML=`<div id="qw"><svg viewBox="-10 -20 420 400">${blank(WORDS[q.w])}</svg><form><input dir="ltr" lang="en" aria-label="התשובה באנגלית" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="14" placeholder="Write in English"><button class="go">בדיקה</button></form></div>`;return $('opts').querySelector('input').focus()}
  $('qt').textContent=q.k?WORDS[q.w].s:'הקשיבו למילה ובחרו את הציור';$('qt').dir=q.k?'ltr':'rtl';$('qsay').hidden=!!q.k;$('qback').textContent='יציאה מהאתגר';
  const op=shuffle([q.w,...shuffle(ws.filter(w=>w!==q.w)).slice(0,3)]);
  $('opts').innerHTML=op.map((w,i)=>`<button data-o="${w}" ${q.k?'':`aria-label="ציור ${i+1}"`}>${q.k?w:`<svg viewBox="-10 -20 420 400">${blank(WORDS[w])}</svg>`}</button>`).join('');if(!q.k)speak(q.w,true)};
$('opts').onclick=e=>{const b=e.target.closest('[data-o]');if(!b||!Q||Q.wait)return;Q.wait=true;const q=Q.qs[Q.i],me=Q,ok=b.dataset.o===q.w;b.className=ok?'ok':'no';if(ok){Q.ok++;fx(523,784)}else{fx(220,196);$('opts').querySelector(`[data-o="${q.w}"]`).className='ok'}
  setTimeout(()=>{if(Q!==me)return;Q.i++;Q.i<Q.qs.length?ask():over()},ok?700:1700)};
const over=()=>{const n=Q.ok,m=Q.qs.length,min=Math.ceil(m*NUM.win/100),win=n>=min,first=win&&!P.ch[at];Q=null;if(first){P.ch[at]=NUM.chal;P.hat=at+1;save()}if(win)fx(523,659,784,1047);
  map();modal(`<h2>${win?'עברתם את האתגר!':'כמעט!'}</h2><p>${n} תשובות נכונות מתוך ${m}. ${first?`קיבלתם ${NUM.chal} נקודות ו${esc(WORLDS[at].prize)} ל${esc(TEXT['n_'+petKey()])}.`:win?'את הפרס כבר קיבלתם.':`צריך לפחות ${min} כדי לזכות בפרס.`}</p>${first?`${A.svg(petKey(),P.hat,'height:190px;margin:14px auto 4px','joy')}`:''}<div class="row"><button class="go" data-a="close">המשך</button></div>`)};
$('opts').addEventListener('input',e=>{const i=e.target,t=e.data&&e.data.length===1?e.data:'',p=i.selectionStart;if(e.isComposing||!/[א-ת/']/.test(t)||!BACK[t])return;i.value=i.value.slice(0,p-1)+BACK[t]+i.value.slice(p);i.setSelectionRange(p,p)});
$('opts').addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),v=norm(i.value);if(!Q||Q.wait||!v)return;const q=Q.qs[Q.i],me=Q,ok=v===q.w;Q.wait=true;i.readOnly=true;if(ok){Q.ok++;fx(523,784);i.style.background='#7bdc86'}else{fx(220,196);i.style.background='#ff9d8d';$('qt').textContent=`כותבים: ${q.w}`;speak(q.w)}
  setTimeout(()=>{if(Q!==me)return;Q.i++;Q.i<Q.qs.length?ask():over()},ok?800:2200)});
$('qsay').onclick=()=>Q&&Q.i<Q.qs.length&&tap(Q.qs[Q.i].w);$('qback').onclick=()=>{Q=null;map()};

/* ---------- Player and leaderboard windows ---------- */
const locked=()=>online?!db.token:!db.now;
let last=null;
const modal=h=>{if($('pane').hidden)last=document.activeElement;$('box').innerHTML=h;$('box').querySelector('h2').id='boxh';$('pane').hidden=false;aside(true);const f=$('box').querySelector('input,button');if(f)f.focus()};
const aside=on=>{for(const e of document.querySelectorAll('header,main'))e.inert=on};
const close=()=>{$('pane').hidden=true;aside(false);$('box').innerHTML='';if(last&&last.isConnected)last.focus();ow.wake()};
const ERR={code:'הקוד לא נכון. בדקו אותו עם המורה.',closed:'ההרשמה לקבוצה הזאת סגורה. פנו למורה.',busy:'יותר מדי נרשמים כרגע. נסו שוב מאוחר יותר.',name:'השם צריך להיות באורך 2 עד 20 תווים: אותיות, מספרים, רווח, נקודה או מקף.',pass:'הסיסמה צריכה להיות באורך 6 תווים לפחות.',taken:'השם הזה כבר תפוס. הוסיפו אות או בחרו שם אחר.',login:'השם או הסיסמה לא נכונים.',nostaff:'אין הרשאת ניהול לשם הזה. תלמידים פשוט כותבים את השם במסך הראשון.',suspended:'הגישה שלך לניהול מושהית כרגע. פנו למנהל הראשי.',pass8:'סיסמה של מנהל צריכה להיות באורך 8 תווים לפחות.',offercode:'קוד האישור לא נכון. בקשו אותו שוב מהמנהל הראשי.',offer:'ההזמנה כבר לא בתוקף. בקשו מהמנהל הראשי הזמנה חדשה.',rude:'השם הזה לא מתאים. בחרו שם אחר.',reserved:'השם הזה שמור לצוות. הוסיפו אות או בחרו שם אחר.',which:'יש כמה תלמידים בשם הזה. כתבו גם את קוד הקבוצה.',locked:'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',net:'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.'};
const err=k=>{const e=$('err');if(e)e.textContent=ERR[k]||'משהו השתבש. נסו שוב.'};
const goodName=n=>/^(?=.*[A-Za-zא-ת])[A-Za-z0-9א-ת .'׳_-]{2,20}$/.test(n);
const hats=()=>`<p style="margin-top:14px;font-weight:600">${esc(TEXT.pick)}</p>${zoo(petKey())}<p style="margin-top:14px;font-weight:600">הפרסים</p><div class="hats">${[0,1,2,3,4,5,6].map(i=>`<button data-hat="${i}" aria-pressed="${P.hat===i}" ${i&&!P.ch[i-1]&&!boss()?'disabled':''}>${A.svg(petKey(),i,'','',true)}${i?esc(WORLDS[i-1].prize):'בלי'}</button>`).join('')}</div>`;
const zoo=now=>`<div class="zoo">${pets().map(k=>`<button type="button" data-pet="${A.LIST.indexOf(k)}" aria-pressed="${k===now}">${A.svg(k,0,'',k===now?'wave':'')}${esc(TEXT['n_'+k])}</button>`).join('')}</div>`;
let picked=null;
let gcode='',gname='',ask1=null,joinMsg='';
const people=(msg,reg)=>{joinMsg=msg||'';const m=msg?`<p>${esc(msg)}</p>`:'';
  const day=t=>new Date(t).toLocaleString('he-IL',{weekday:'long',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),kid=db.role==='player'||!db.role;
  if(online){
    const pw=t=>`<label>שם<input name="n" maxlength="20" required autocomplete="username"></label><label>סיסמה<input name="p" type="password" maxlength="72" required autocomplete="current-password"></label><p id="err" role="alert"></p><div class="row"><button class="go">${t}</button><button type="button" data-a="people">חזרה</button></div>`;
    if(reg==='staff')return modal(`<h2>כניסת צוות</h2><p>למנהלים ולמורים בלבד.</p>${m}<form data-f="staff">${pw('כניסה לניהול')}</form>`);
    if(db.token){
      if(reg==='release')return modal(`<h2>שחרור המכשיר</h2><p>לצוות בלבד. אחרי השחרור תלמיד אחר יוכל לכתוב כאן את שמו. הנקודות של ${esc(db.now)} נשמרות.</p><form data-f="release">${pw('שחרור')}</form>`);
      if(reg==='name')return modal(`<h2>עריכת השם</h2>${db.until>Date.now()?`<p>השם כבר שונה לא מזמן. אפשר לשנות שוב ב${day(db.until)}.</p><div class="row"><button class="go" data-a="people">הבנתי</button></div>`:`<p>הנקודות עוברות עם השם החדש. ${NUM.rename?`אחרי השינוי אפשר לשנות שוב רק בעוד ${NUM.rename===1?'יום':NUM.rename===7?'שבוע':NUM.rename+' ימים'}.`:''}</p><form data-f="name"><label>השם החדש<input name="n" maxlength="20" required autocomplete="off" value="${esc(db.now)}"></label><p id="err" role="alert"></p><div class="row"><button class="go">שמירת השם</button><button type="button" data-a="people">ביטול</button></div></form>`}`);
      return modal(`<h2>${esc(db.now)}</h2>${m}<p>${score()} נקודות, ${LIST.filter(done).length} מתוך ${LIST.length} מילים.</p>${hats()}<div class="row"><button class="go" data-a="close">המשך לשחק</button>${kid?'<button data-a="name">עריכת השם</button>':'<button data-a="out">התנתקות</button>'}</div>${kid?'<p style="margin-top:14px"><button class="small" data-a="release">לצוות: שחרור המכשיר</button></p>':''}`)}
    return modal(`<h2 style="text-align:center" data-hello>${esc(TEXT.hello)}</h2>${m}${gname?`<p style="text-align:center;font-weight:600">מצטרפים לקבוצה ${esc(gname)}</p>`:''}<form data-f="join"><div><strong>${esc(TEXT.pick)}</strong>${zoo(A.LIST[picked||0])}</div><label>${esc(TEXT.ask1)}<input name="n" maxlength="20" required autocomplete="off" placeholder="למשל: דנה כ."></label><small>${esc(TEXT.note)}</small>${gname?'':`<details><summary>יש לי קוד קבוצה</summary><input name="c" maxlength="16" autocomplete="off" aria-label="קוד הקבוצה" value="${esc(gcode)}"></details>`}<p id="err" role="alert"></p><button class="go big">${esc(TEXT.start)}</button></form><div class="row" style="justify-content:space-between">${ON.board?'<button data-a="board">טבלת שיאים</button>':'<span></span>'}<button data-a="staff">כניסת צוות</button></div>`)}
  const names=Object.keys(db.players);
  modal(`<h2>${db.now?esc(db.now):'מי משחק?'}</h2>${m}${db.now?`<p>${score()} נקודות, ${LIST.filter(done).length} מתוך ${LIST.length} מילים.</p>${hats()}`:''}
  ${names.filter(n=>n!==db.now).length?`<div class="row">${names.filter(n=>n!==db.now).map(n=>`<button data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}
  <form data-f="local"><label>שחקן חדש, בכינוי ולא בשם מלא<input name="n" maxlength="16" required autocomplete="off"></label><p id="err" role="alert"></p><div class="row"><button class="go">הוספה והתחלה</button>${db.now?'<button type="button" data-a="close">המשך לשחק</button><button type="button" data-a="del">מחיקת השחקן</button>':''}</div></form><p style="font-size:15px">השחקנים נשמרים רק במכשיר הזה.</p>`)};
const enter=(n,state)=>{db.now=n;P=clean(state);at=0;while(at<5&&earnedIt(at+1))at++;keep();close();Q=null;map()};
$('box').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,k=f.dataset.f,n=(f.n?f.n.value:'').trim().replace(/\s+/g,' ');
  if(k==='local'){if(!goodName(n))return err('name');if(Object.keys(db.players).some(x=>x.toLowerCase()===n.toLowerCase()))return err('taken');return enter(n,null)}
  if(k==='ed'||k==='ask')return; // the owner's editor handles its own forms
  const act=k,b=[...f.querySelectorAll('button')];b.forEach(x=>x.disabled=true);
  const went=r=>{db.players={};db.token=r.token;db.role=r.role;db.adj=r.adj|0;db.epoch=r.epoch|0;db.log={};db.until=0;enter(r.name,r.state);if(picked!==null&&r.role==='player'){P.pet=picked;picked=null;save()}};
  try{
    if(act==='join'){const q={name:n,code:gname?gcode:f.c.value,state:db.now&&!db.token?P:null},r=await rpc('join',q);
      if(r.error)err(r.error);else if(r.exists){ask1=q;modal(`<h2>${esc(n)}, זה אתם?</h2><p>מישהו כבר משחק בשם הזה. אם זה אתם, ממשיכים מאותן נקודות. אם לא, חזרו והוסיפו אות לשם.</p><div class="row"><button class="go" data-a="itsme">כן, זה אני</button><button data-a="people">לא, אבחר שם אחר</button></div>`)}else{went(r);greet()}}
    else if(act==='name'){const r=await rpc('myname',{name:n});if(r.error==='wait'){db.until=r.until;keep();people('','name')}else if(r.error==='session'){db.token='';keep();people('כתבו שוב את השם כדי להמשיך.')}else if(r.error)err(r.error);else{sync({ok:true,adj:db.adj,name:r.name,until:r.until||db.until});people('השם נשמר.')}}
    else if(act==='accept'){const r=await rpc('accept',{code:f.c.value,pass:f.p.value});if(r.error==='session'){db.token='';keep();people('כתבו שוב את השם כדי להמשיך.')}else if(r.error)err(r.error);else{db.role=r.role;keep();head();modal(`<h2>הצטרפת להנהלה!</h2><p>מעכשיו נכנסים דרך "כניסת צוות", עם השם ${esc(r.name)} והסיסמה שבחרת.</p><div class="row"><button class="go" data-a="admin">לדף הניהול</button></div>`)}}
    else if(act==='release'){const r=await rpc('release',{name:n,pass:f.p.value});r.error?err(r.error):bye()}
    else{const r=await rpc('login',{name:n,pass:f.p.value,staff:true});if(r.error)err(r.error);else{went(r);if(stored())location.href='admin';else modal(`<h2>הדפדפן חוסם שמירה</h2><p>כדי להיכנס לניהול צריך לאפשר לאתר לשמור נתונים, או לצאת ממצב גלישה פרטית.</p><div class="row"><button class="go" data-a="close">הבנתי</button></div>`)}}
  }catch(x){err('net')}
  b.forEach(x=>x.disabled=false)});
const welcome=()=>{modal(`${A.svg(petKey(),6,'height:170px;margin:0 auto 6px','wave')}<h2 style="text-align:center">ברוכים הבאים להנהלה, ${esc(db.now)}!</h2><p>המנהל הראשי בחר בך להצטרף לצוות של גן האותיות. אחרי האישור אפשר לפתוח קבוצות, לעקוב אחרי התלמידים ולשלוח משוב. כל הכבוד!</p><form data-f="accept"><label>קוד האישור, מהמנהל הראשי<input name="c" maxlength="9" required autocomplete="off" autocapitalize="characters" dir="ltr"></label><label>בחירת סיסמה, 8 תווים לפחות<input name="p" type="password" minlength="8" maxlength="72" required autocomplete="new-password"></label><p id="err" role="alert"></p><div class="row"><button class="go">הצטרפות להנהלה</button><button type="button" data-a="close">אחר כך</button></div></form>`);fx(523,659,784,1047)};
const greet=async()=>{ // the owner gets a personal welcome on every sign-in and every visit
  if(!online||!db.token)return;let r;try{r=await rpc('hello')}catch(e){return}
  if(r.error){db.token='';keep();head();return people('כתבו שוב את השם כדי להמשיך.')}
  db.role=r.role;sync(r);if(r.offer&&$('pane').hidden)return welcome();if(r.role!=='owner'||!$('pane').hidden)return;const h=new Date().getHours();
  modal(`${A.svg(petKey(),6,'height:180px;margin:0 auto 6px','wave')}<h2 style="text-align:center">${h<5?'לילה טוב':h<12?'בוקר טוב':h<18?'צהריים טובים':'ערב טוב'}, ${esc(r.name)}!</h2><p style="text-align:center">הגן הזה פורח בזכותך. ${r.players===1?'תלמיד אחד לומד':r.players+' תלמידים לומדים'} כאן אנגלית${r.notes?`, ו${r.notes===1?'הודעה חדשה אחת מחכה':'־'+r.notes+' הודעות חדשות מחכות'} לך`:''}.</p><div class="row" style="justify-content:center"><button class="go" data-a="close">לגן</button><button data-a="edit">עריכת המשחק</button><button data-a="admin">דף הניהול</button></div>`);fx(523,659,784,1047)};
const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY)).token===db.token}catch(e){return false}};
const bye=()=>{if(db.now)delete db.players[db.now];db.now='';db.token='';db.role='';db.adj=0;db.epoch=0;db.log={};db.until=0;P=fresh();at=0;keep();map();people()};
$('box').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(b.dataset.pet){picked=+b.dataset.pet;for(const x of $('box').querySelectorAll('[data-pet]')){const on=x===b;x.setAttribute('aria-pressed',on);x.querySelector('.pet').setAttribute('class','pet '+(on?'joy':''))}if(!locked()){P.pet=picked;save();setTimeout(()=>{if(b.isConnected)people()},700)}return}
  if(b.dataset.hat){P.hat=+b.dataset.hat;save();people()}else if('n' in b.dataset)enter(b.dataset.n,db.players[b.dataset.n]);
  else if(a==='close')locked()?people():close();else if(a==='out'){rpc('logout').catch(()=>{});bye()}else if(a==='board')$('board').onclick();else if(a==='yes')bye();else if(a==='people')people();else if(a==='staff'||a==='name'||a==='release')people('',a);else if(a==='itsme'&&ask1){b.disabled=true;rpc('join',{...ask1,confirm:true}).then(r=>{if(r.error)return people(ERR[r.error]);db.players={};db.token=r.token;db.role=r.role;db.adj=r.adj|0;db.epoch=r.epoch|0;db.log={};db.until=0;enter(r.name,r.state);if(picked!==null){P.pet=picked;picked=null;save()}greet()}).catch(()=>people(ERR.net))}else if(a==='admin')location.href='admin';else if(a==='edit'){close();edit(true)}else if(a==='all'||a==='mine')board(a==='all');
  else if(a==='del')modal(`<h2>למחוק את ${esc(db.now)}?</h2><p>כל הנקודות, הכוכבים והפרסים יימחקו. אי אפשר לשחזר אותם.</p>${online?'<form data-f="del"><label>סיסמה<input name="p" type="password" required autocomplete="current-password"></label><p id="err" role="alert"></p><div class="row"><button>מחיקה לתמיד</button><button type="button" class="go" data-a="people">ביטול</button></div></form>':'<div class="row"><button class="go" data-a="people">ביטול</button><button data-a="yes">מחיקה לתמיד</button></div>'}`)});
$('who').onclick=()=>people();
$('staff').onclick=()=>{location.href='admin'};
/* The editor is a separate file that only the owner's screen loads */
const editor=async f=>{if(!boss())return;if(!kit){try{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='edit.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
    kit=window.GARDEN_EDITOR({$,esc,rpc,modal,close,WORDS,WORLDS,WORDS0,WORLDS0,NUM0,ON0,TEXT0,make,isWord,has,norm,
      draw:o=>{delete cache[o.w];const s=drawn(o);delete cache[o.w];return s},now:()=>({live,NUM,ON,TEXT,at}),
      put:r=>{const x={rev:r.rev,game:r.game};try{localStorage.setItem(GAME,JSON.stringify(x))}catch(e){}take(x);next1=null;Q=null;map()},
      reload:async()=>{await pull();if(next1){take(next1);next1=null;Q=null;map()}},play:()=>{close();edit(false)},ow,A,speak,out:()=>{db.token='';keep();people('','staff')}})}
  catch(e){return modal(`<h2>העורך לא נטען</h2><p>${ERR.net}</p><div class="row"><button class="go" data-a="close">סגירה</button></div>`)}}
  f(kit)};
const edit=on=>{if(!boss())return;editing=on;Q=null;map()};
$('edit').onclick=()=>edit(!editing);
$('more').onclick=()=>{const h=document.querySelector('header'),on=h.classList.toggle('open');$('more').setAttribute('aria-expanded',on);if(!$('map').hidden)map()};
const places=()=>{const b=$('tools').querySelector('[data-t=places]');if(b)b.hidden=!Object.keys(ow.moved()).length};
ow=window.OPEN_WORLD({name:()=>db.now,num:()=>NUM,text:(k,o={})=>TEXT[k].replace('{שם}',TEXT['n_'+petKey()]).replace('{אות}',o.c||''),pet:petKey,hat:()=>P.hat,A,$,WORDS,WORLDS,make,esc,speak,tap,fx,note,trace,cells,base,tone,drawn,blank,G,mix,step,calm,shuffle,has,done,seal,save,tabs,modal,close,boss,confetti,P:()=>P,live:()=>live.game,on:k=>ON[k],editing:()=>editing,edit:k=>editor(x=>x.word(k)),moved:places,quiz:()=>quiz(),active:()=>!$('map').hidden&&!editing&&$('pane').hidden});
$('tools').innerHTML='<button data-t="places" class="go" hidden>שמירת המיקומים</button><button data-t="guide">המדריך</button><button data-t="answers">תשובות</button><button data-t="surprises">הפתעות</button><button data-t="world">עריכת העולם</button><button data-t="settings">הגדרות המשחק</button><button data-t="versions">גרסאות</button>';
$('tools').onclick=e=>{const b=e.target.closest('button');if(b)editor(k=>k[b.dataset.t]())};
$('exit').onclick=()=>{if(online){if(db.role&&db.role!=='player'){rpc('logout').catch(()=>{});bye()}return}people()};
$('board').onclick=()=>board(false);
const board=async all=>{let info={};if(!online&&locked())return people();let rows;
  if(online){modal('<h2>טבלת שיאים</h2><p>טוען…</p><div class="row"><button data-a="close">סגירה</button></div>');try{const r=await rpc('board',{all});if(r.error)throw 0;rows=r.rows;info=r}catch(e){if(!$('pane').hidden)modal(`<h2>טבלת שיאים</h2><p>${ERR.net}</p><div class="row"><button data-a="close">סגירה</button></div>`);return}if($('pane').hidden)return}
  else rows=Object.entries(db.players).map(([n,p])=>({name:n,points:points(clean(p)),me:n===db.now,state:p})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
  const full=!online;let rank=0;
  modal(`<h2>${!online?'טבלת השיאים במכשיר הזה':info.group?'טבלת השיאים: '+esc(info.group):'טבלת השיאים הכללית'}</h2><table><tr><th>מקום</th><th>כינוי</th><th>נקודות</th>${full?'<th>מילים</th>':''}</tr>${rows.map((r,i)=>{if(!i||r.points<rows[i-1].points)rank=i+1;return`<tr class="${r.me?'me':''}"><td>${rank}</td><td>${esc(r.name)}</td><td>${+r.points}</td>${full?`<td>${Object.keys(clean(r.state).w).length} מתוך ${LIST.length}</td>`:''}</tr>`}).join('')}</table>${rows.length?'':'<p style="margin-top:10px">עוד אין כאן תלמידים.</p>'}<div class="row"><button class="go" data-a="close">סגירה</button>${info.mine?`<button data-a="${all?'mine':'all'}">${all?'הקבוצה שלי':'הטבלה הכללית'}</button>`:''}</div>`)};
$('sound').onclick=()=>{db.sound=!db.sound;if(!db.sound){VOICE.stop();try{speechSynthesis.cancel()}catch(e){}}keep();head()};
$('music').onclick=()=>{db.music=!db.music;keep();head();playMusic()};
addEventListener('pointerdown',()=>{if(db.music&&!tune)playMusic()},{once:true});
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(!$('map').hidden)map()},150)});

/* ---------- Start ---------- */
const start=s=>{if(online)try{const x=JSON.parse(localStorage.getItem(GAME));if(x&&x.game)take(x)}catch(e){}
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d==='object'){db.sound=d.sound!==false;db.music=!!d.music;db.token=typeof d.token==='string'?d.token:'';db.role=typeof d.role==='string'?d.role:'';db.adj=d.adj|0;db.epoch=d.epoch|0;db.until=+d.until||0;db.log=d.log&&typeof d.log==='object'?d.log:{};for(const n of Object.keys(d.players||{}))if(goodName(n))db.players[n]=clean(d.players[n]);if(db.players[d.now])db.now=d.now}}catch(e){}
  if(db.now){P=db.players[db.now];while(at<5&&earnedIt(at+1))at++}
  if(s&&s.at<6&&isOpen(s.at))at=s.at;if(location.hash==='#edit'){history.replaceState(null,'',location.pathname);editing=boss()}map();pull();const want=location.hash==='#staff';const gm=location.hash.match(/^#g=(.+)$/);if(want||gm)history.replaceState(null,'',location.pathname);
  if(gm&&online){try{gcode=decodeURIComponent(gm[1]).slice(0,16)}catch(e){}if(gcode)(db.token?rpc('attach',{code:gcode}).then(r=>{if(r.group)modal(`<h2>הצטרפתם לקבוצה ${esc(r.group)}</h2><p>הנקודות שלכם נשמרו.</p><div class="row"><button class="go" data-a="close">המשך</button></div>`);else if(r.error==='taken')modal(`<h2>השם תפוס בקבוצה</h2><p>כבר יש בקבוצה ${esc(db.now)}. שנו את השם ופתחו שוב את הקישור.</p><div class="row"><button class="go" data-a="name">עריכת השם</button></div>`)}):rpc('group',{code:gcode}).then(r=>{if(r.ok)gname=r.name;if(locked())people(r.ok?'':'קישור הקבוצה לא תקף. בקשו מהמורה קישור חדש.')})).catch(()=>{})}
  if(locked())people(want?'':undefined,want?'staff':undefined);else{push();if(!editing)greet()}};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({at}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data);
}
