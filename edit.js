// The owner's editor. Only the owner's screen loads this file, and the server accepts changes from the owner alone.
window.GARDEN_EDITOR=K=>{
const {$,esc,WORDS,WORLDS,WORDS0,WORLDS0,NUM0,ON0,TEXT0,has}=K,box=$('box'),copy=x=>JSON.parse(JSON.stringify(x));
document.head.insertAdjacentHTML('beforeend',`<style>
#box textarea,#box select{font:500 18px/1.35 Fredoka,Arial,sans-serif;color:var(--ink);background:#fff;border:3px solid #17324d;border-radius:14px;padding:8px 12px;width:100%;min-height:44px}
#box label{font-weight:600}#box .ed{display:grid;gap:12px;margin-top:10px}#box .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#box input[type=color]{padding:3px;height:48px}#box .cols{display:flex;gap:8px;margin-top:4px}#box .pv{height:190px;display:block;margin:0 auto;direction:ltr}
#box .ck{display:flex;align-items:center;gap:10px;min-height:44px}#box .ck input{width:24px;height:24px;min-height:0;flex:none}
#box .list{display:grid;gap:8px;margin-top:8px}#box .list>div{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #17324d25;padding-bottom:8px}
#box .hintx{font-size:15px;color:#8a4b00;font-weight:600}#box .hintx:empty,#ederr:empty{display:none}#ederr{color:#b3261e;font-weight:600}#box h3{margin:16px 0 0;font-size:19px}</style>`);

let on={};// what the open window does: {click(name,button), save(), input()}
const show=(html,does)=>{on=does||{};K.modal(html);const h=$('boxh');h.tabIndex=-1;h.style.outline='none';h.focus();box.scrollTop=0}; // no field is focused, so a phone does not open its keyboard
box.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b&&on.click)on.click(b.dataset.e,b)});
box.addEventListener('input',e=>{if(e.target.closest('[data-f=ed]')&&on.input)on.input(e)});
box.addEventListener('submit',e=>{if(e.target.dataset.f==='ed'&&on.save)on.save(e.target)});
const fail=t=>{const e=$('ederr');if(e){e.textContent=t;e.scrollIntoView({block:'nearest'})}};
const WHERE={he:'המילה בעברית',s:'המשפט לאתגר',c:'הצבעים',emoji:'האימוג׳י',shape:'הצורה',floor:'מינימום הנקודות למילה לא יכול להיות גבוה מהניקוד המלא'};
let busy=false;
const send=async(f,a,done)=>{if(busy)return;busy=true;const bs=[...box.querySelectorAll('button')].filter(b=>!b.disabled);bs.forEach(b=>b.disabled=true);
  try{const r=await K.rpc('admin/'+f,{rev:K.now().live.rev,...a});
    if(r.ok){K.put(r);done?done():K.close()}
    else if(r.error==='session')K.out();
    else if(r.error==='stale'){await K.reload();fail('המשחק עודכן בינתיים ממכשיר אחר. הגרסה החדשה נטענה, לחצו שוב על שמירה.')}
    else if(r.error==='forbidden')fail('רק המנהל הראשי יכול לערוך את המשחק.');
    else{const at=String(r.at||'');fail('לא נשמר. בדקו את: '+(WHERE[at.split('.').pop()]||at||'הפרטים')+(at.includes('.')?` (${at.split('.')[0]})`:'')+'.')}
  }catch(x){fail('אין חיבור כרגע. השינוי לא נשמר, נסו שוב.')}
  busy=false;bs.forEach(b=>b.disabled=false)};
const game=()=>copy(K.now().live.game);
const worlds=()=>WORLDS.map(({name,prize,bg,words})=>copy({name,prize,bg,words}));
const publish=(g,label,done)=>{const a=JSON.stringify((g.worlds||[]).map(w=>[w.name,w.prize,w.bg,w.words])),b=JSON.stringify(WORLDS0.map(w=>[w.name,w.prize,w.bg,w.words]));if(a===b)delete g.worlds;return send('game',{game:g,label},done)};
const col=(n,v,t)=>`<input type="color" name="${n}" value="${esc(v)}" aria-label="${t}">`;
const opts=(m,v)=>Object.entries(m).map(([k,t])=>`<option value="${k}" ${k===String(v)?'selected':''}>${esc(t)}</option>`).join('');
const MOVE={'':'בלי תנועה',bounce:'קופץ',sway:'מתנדנד',hang:'תלוי ומתנדנד',drift:'מרחף'},SHAPES={ball:'כדור',sign:'שלט',flag:'דגל',arch:'קשת',cloud:'ענן',boat:'סירה'};
const spare=()=>Object.keys(WORDS).filter(k=>!WORLDS.some(w=>w.words.includes(k)));

/* One word: a new one, a built-in one or one the owner added */
const word=k=>{
  const at=K.now().at,isNew=!k,o=k?WORDS[k]:{w:'',he:'',s:'',c:['#ffd23f','#ffe98a','#c2461f'],an:'',own:true,shape:'ball',emoji:''};if(!o)return;
  const wi=isNew?at:WORLDS.findIndex(w=>w.words.includes(k)),pos=wi<0?0:isNew?WORLDS[wi].words.length:WORLDS[wi].words.indexOf(k),mv=o.an==='hop'?'bounce':o.an||'',changed=!isNew&&!o.own&&has(K.now().live.game.words||{},k);
  const read=f=>({he:f.he.value.trim(),s:f.s.value.trim().replace(/_{2,}/g,'___'),c:[f.c0.value,f.c1.value,f.c2.value],an:f.an.value,...(o.own?{shape:f.shape.value,emoji:f.emoji.value.trim()}:{})});
  const eng=f=>isNew?f.w.value.trim().toLowerCase():k;
  const input=()=>{const f=box.querySelector('form'),x=read(f),w=eng(f),t=[];
    if(K.isWord(w))$('edpv').innerHTML=K.draw(o.own?K.make(w,x):{...o,c:x.c});
    if(x.s&&x.s.split('___').length!==2)t.push('במשפט לאתגר צריך קו אחד ___ במקום המילה.');
    $('edwarn').textContent=t.join(' ')};
  show(`<h2>${isNew?'מילה חדשה':`עריכת המילה <bdi>${esc(k)}</bdi>`}</h2><svg id="edpv" class="pv" viewBox="-10 -20 420 400" role="img" aria-label="תצוגה מקדימה"></svg>
  <form data-f="ed" class="ed">${isNew?'<label>המילה באנגלית<input name="w" maxlength="12" required dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="dog"></label>':''}
  <label>המילה בעברית<input name="he" maxlength="40" required value="${esc(o.he)}"></label>
  <label>המשפט לאתגר, עם ___ במקום המילה<input name="s" maxlength="100" required dir="ltr" value="${esc(o.s)}" placeholder="The ___ is big."></label><p id="edwarn" class="hintx" role="status"></p>
  ${o.own?`<div class="two"><label>צורת האותיות<select name="shape">${opts(SHAPES,o.shape)}</select></label><label>אימוג׳י לציור<input name="emoji" maxlength="16" autocomplete="off" value="${esc(o.emoji||'')}" placeholder="🐶"></label></div>`:''}
  <div class="two"><div><strong>צבעי הציור</strong><div class="cols">${col('c0',o.c[0],'צבע אות ראשון')}${col('c1',o.c[1],'צבע אות שני')}${col('c2',o.c[2],'צבע הרקע והקו')}</div></div><label>תנועה<select name="an">${opts(MOVE,mv)}</select></label></div>
  <div class="two"><label>עולם<select name="wi">${opts(Object.fromEntries([...WORLDS.map((w,i)=>[i,w.name]),['-1','מחסן: לא מופיע במשחק']]),wi)}</select></label><label>מקום בעולם<select name="pos">${opts(Object.fromEntries([...Array(8)].map((_,i)=>[i,i+1])),pos)}</select></label></div>
  <p id="ederr" role="alert"></p><div class="row"><button class="go">שמירה לכולם</button>${isNew?'':'<button type="button" data-e="play">לנסות במשחק</button>'}<button type="button" data-a="close">ביטול</button>${changed?'<button type="button" data-e="orig">חזרה למקור</button>':''}${o.own&&!isNew?'<button type="button" data-e="del">מחיקת המילה</button>':''}</div></form>`,
  {input,save(f){
    const w=eng(f),x=read(f),g=game(),ws=worlds(),to=+f.wi.value;
    if(isNew){if(!K.isWord(w))return fail('המילה צריכה להיות באנגלית, 2 עד 12 אותיות, בלי רווחים.');if(has(WORDS,w))return fail('המילה הזאת כבר קיימת. אם היא לא מופיעה בשום עולם, היא מחכה במחסן, בעריכת העולם.')}
    if(x.s.split('___').length!==2)return fail('במשפט לאתגר צריך קו אחד ___ במקום המילה.');
    if(x.an===mv&&!isNew)x.an=o.an||'';
    g.words=g.words||{};
    if(o.own)g.words[w]=x;else{const b=WORDS0[k],d={};for(const p of['he','s'])if(x[p]!==b[p])d[p]=x[p];if(x.c.join()!==b.c.join())d.c=x.c;if(x.an!==(b.an||''))d.an=x.an;if(Object.keys(d).length)g.words[k]=d;else delete g.words[k]}
    ws.forEach(q=>q.words=q.words.filter(y=>y!==w));
    if(to>=0){if(ws[to].words.length>=8)return fail(`בעולם ${ws[to].name} כבר יש 8 מילים. העבירו קודם מילה אחת.`);ws[to].words.splice(+f.pos.value,0,w)}
    if(wi>=0&&ws[wi].words.length<2)return fail('בכל עולם צריכות להישאר לפחות 2 מילים.');
    g.worlds=ws;publish(g,(isNew?'מילה חדשה: ':'עריכת המילה ')+w)},
  click(e){if(e==='play')K.play();
    if(e==='orig')sure(`להחזיר את ${k} למקור?`,'התרגום, המשפט והצבעים יחזרו למה שהיו בהתחלה.','חזרה למקור',()=>{const g=game();delete g.words[k];publish(g,`${k}: חזרה למקור`)},()=>word(k));
    if(e==='del')sure(`למחוק את ${k}?`,'המילה תרד מהמשחק. תלמידים שכבר פתרו אותה שומרים את הנקודות. אפשר לשחזר דרך "גרסאות".','מחיקה',()=>{const g=game(),ws=worlds();if(wi>=0&&WORLDS[wi].words.length<3)return fail('בכל עולם צריכות להישאר לפחות 2 מילים.');delete g.words[k];ws.forEach(q=>q.words=q.words.filter(y=>y!==k));g.worlds=ws;publish(g,`מחיקת המילה ${k}`)},()=>word(k))}});
  if(!isNew)input();else $('edpv').innerHTML=K.draw(K.make('abc',{...o,c:o.c}))};
const sure=(h,t,yes,go,back)=>show(`<h2>${esc(h)}</h2><p>${esc(t)}</p><p id="ederr" role="alert"></p><div class="row"><button data-e="back">ביטול</button><button class="go" data-e="yes">${esc(yes)}</button></div>`,{click(e){e==='yes'?go():back()}});

/* The world that is open now */
const world=()=>{const i=K.now().at,w=WORLDS[i],s=spare();
  show(`<h2>עריכת העולם</h2><form data-f="ed" class="ed"><div class="two"><label>שם העולם<input name="name" maxlength="20" required value="${esc(w.name)}"></label><label>שם הפרס<input name="prize" maxlength="20" required value="${esc(w.prize)}"></label></div>
  <div><strong>צבעי הנוף</strong><div class="cols">${w.bg.map((c,n)=>col('b'+n,c,['שמיים למעלה','שמיים למטה','נוף ראשון','נוף שני'][n])).join('')}</div></div><p id="ederr" role="alert"></p>
  <div class="row"><button class="go">שמירה לכולם</button><button type="button" data-a="close">ביטול</button></div></form>
  <h3>המילים בעולם</h3><div class="list">${w.words.map(k=>`<div><span><bdi>${esc(k)}</bdi>, ${esc(WORDS[k].he)}</span><button data-e="word" data-k="${k}">עריכה</button></div>`).join('')}</div>${w.words.length<8?'<div class="row"><button data-e="word" data-k="">מילה חדשה</button></div>':''}
  ${s.length?`<h3>במחסן</h3><div class="list">${s.map(k=>`<div><span><bdi>${esc(k)}</bdi>, ${esc(WORDS[k].he)}</span><span><button data-e="word" data-k="${k}">עריכה</button> <button data-e="add" data-k="${k}" ${w.words.length>7?'disabled':''}>הוספה לכאן</button></span></div>`).join('')}</div>`:''}`,
  {save(f){const g=game();g.worlds=worlds();Object.assign(g.worlds[i],{name:f.name.value.trim(),prize:f.prize.value.trim(),bg:[0,1,2,3].map(n=>f['b'+n].value)});publish(g,'עריכת העולם '+f.name.value.trim())},
   click(e,b){const k=b.dataset.k;if(e==='word')word(k);if(e==='add'){const g=game();g.worlds=worlds();g.worlds[i].words.push(k);publish(g,`${k} עברה לעולם ${w.name}`,world)}}})};

const NUMS=[['word','נקודות למילה',10,500],['slip','כמה יורד על כל שתי טעויות',0,100],['floor','מינימום נקודות למילה',10,500],['gift','בונוס מהירות מרבי',0,50],['chal','נקודות לאתגר עולם',5,1000],['win','אחוז הצלחה לעבור אתגר',10,100],['need','כוכבים לפתיחת עולם, 0 = הכול פתוח',0,24],['rename','ימים בין שינויי שם, 0 = תמיד',0,365],['pace','מהירות הקראת המילים באנגלית, 100 = רגיל',60,120]];
const ONS={hint:'כפתור הרמז',memory:'שאלות כתיבה מהזיכרון באתגר',board:'טבלת השיאים לתלמידים',slow:'לחיצה שנייה על מילה משמיעה אותה לאט'};
const TEXTS=[['title','שם המשחק',30],['news','הודעה לכל התלמידים, מעל המפה',200],['hello','כותרת מסך הכניסה',60],['pick','מסך הכניסה: בחירת החיה',60],['ask1','מסך הכניסה: השאלה על השם',60],['note','מסך הכניסה: ההסבר מתחת לשם',160],['start','מסך הכניסה: הכפתור',20]];
const collect=f=>{const g=game();for(const p of['num','on','text'])g[p]={...(g[p]||{})}; // each window changes only its own fields; everything else stays as it was
  for(const e of f.elements){const k=e.name.slice(2);if(/^n_/.test(e.name)){const v=Number(e.value);if(v===NUM0[k])delete g.num[k];else g.num[k]=v}else if(/^o_/.test(e.name)){if(e.checked)delete g.on[k];else g.on[k]=false}else if(/^t_/.test(e.name)){const v=e.value.trim();if(!v||v===TEXT0[k])delete g.text[k];else g.text[k]=v}}return g};
const settings=()=>{const {NUM,ON,TEXT}=K.now();
  show(`<h2>הגדרות המשחק</h2><form data-f="ed" class="ed"><h3>טקסטים</h3>${TEXTS.map(([k,t,m])=>`<label>${t}<input name="t_${k}" maxlength="${m}" value="${esc(TEXT[k])}" ${TEXT0[k]?`placeholder="${esc(TEXT0[k])}"`:''}></label>`).join('')}
  <h3>ניקוד וכללים</h3><div class="two">${NUMS.map(([k,t,a,b])=>`<label>${t}<input type="number" inputmode="numeric" name="n_${k}" min="${a}" max="${b}" step="1" required value="${NUM[k]}"></label>`).join('')}</div><small>הניקוד החדש חל על מילים שייפתרו מעכשיו. נקודות שכבר נצברו לא משתנות.</small>
  <h3>מה פעיל במשחק</h3>${Object.entries(ONS).map(([k,t])=>`<label class="ck"><input type="checkbox" name="o_${k}" ${ON[k]?'checked':''}>${t}</label>`).join('')}
  <p id="ederr" role="alert"></p><div class="row"><button class="go">שמירה לכולם</button><button type="button" data-a="close">ביטול</button></div></form>`,
  {save(f){const g=collect(f);
    if(+f.n_floor.value>+f.n_word.value)return fail(WHERE.floor+'.');publish(g,'הגדרות המשחק')}})};

/* Every save keeps the version before it */
const versions=async()=>{show('<h2>גרסאות</h2><p>טוען…</p><div class="row"><button data-a="close">סגירה</button></div>');let r;try{r=await K.rpc('admin/game_log')}catch(x){}
  if($('pane').hidden)return;if(r&&r.error==='session')return K.out();if(!r||!r.ok)return show('<h2>גרסאות</h2><p>אין חיבור כרגע. נסו שוב.</p><div class="row"><button data-a="close">סגירה</button></div>');
  const day=t=>t?new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  show(`<h2>גרסאות</h2><p>כל שמירה נשמרת כאן, ואפשר לחזור לכל אחת. הנקודות של התלמידים לא משתנות.</p><p id="ederr" role="alert"></p><div class="list">${r.rows.map((x,i)=>`<div><span>${x.rev?`${esc(x.label)}<br><small>גרסה ${x.rev}, ${day(x.at)}</small>`:'המשחק המקורי'}</span>${i?`<button data-e="to" data-v="${x.rev}">חזרה לגרסה</button>`:'<strong>עכשיו</strong>'}</div>`).join('')}</div><div class="row"><button class="go" data-a="close">סגירה</button></div>`,
  {click(e,b){const v=+b.dataset.v;sure(v?`לחזור לגרסה ${v}?`:'לחזור למשחק המקורי?','המשחק ישתנה אצל כולם. גם הגרסה הנוכחית נשמרת, כך שאפשר לחזור אליה.','חזרה',()=>send('game_back',{to:v},versions),versions)}})};
/* The open world: where words stand, and the surprise words */
const places=()=>{const m=K.ow.moved(),g=game();g.pos={...(g.pos||{}),...m};K.modal('<h2>שומר את המיקומים</h2><p id="ederr" role="alert"></p><div class="row"><button data-a="close">סגירה</button></div>');return publish(g,'מיקומים בנוף: '+Object.keys(m).join(', ').slice(0,50),()=>{K.ow.settled();K.close();$('edit').click();$('edit').click()})};
const surprises=()=>{const s=game().sur||{},add={...(s.add||{})},off=new Set(s.off||[]),all=()=>({...K.ow.dict,...add});let q='';
  const rows=()=>{const l=Object.entries(all()).filter(([w,[,h]])=>!q||w.includes(q)||h.includes(q)).sort((a,b)=>(b[0]in add)-(a[0]in add)||a[0].localeCompare(b[0]));$('sl').innerHTML=l.slice(0,60).map(([w,[e,h]])=>`<div><span>${esc(e)} <bdi>${esc(w)}</bdi>, ${esc(h)}</span><button type="button" data-e="flip" data-k="${esc(w)}">${has(add,w)&&!has(K.ow.dict,w)?'מחיקה':off.has(w)?'החזרה':'הסרה'}</button></div>`).join('')+(l.length>60?`<p><small>מוצגות 60 מתוך ${l.length}. חפשו כדי לראות עוד.</small></p>`:'')};
  show(`<h2>מילות ההפתעה</h2><p>מילים שהופכות לחפץ גם אם הן לא חסרות בנוף.</p><form data-f="ed" class="ed"><div class="two"><label>מילה באנגלית<input name="w" maxlength="12" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>אימוג׳י<input name="em" maxlength="16" autocomplete="off"></label></div><label>בעברית<input name="h" maxlength="30"></label><div class="row" style="margin:0"><button type="button" data-e="plus">הוספה לרשימה</button></div>
  <label>חיפוש<input name="q" autocomplete="off"></label><div id="sl" class="list"></div><p id="ederr" role="alert"></p><div class="row"><button class="go">שמירה לכולם</button><button type="button" data-a="close">ביטול</button></div></form>`,
  {input(e){if(e.target.name==='q'){q=e.target.value.trim().toLowerCase();rows()}},
   click(e,b){const f=box.querySelector('form');if(e==='flip'){const w=b.dataset.k;if(has(add,w)&&!has(K.ow.dict,w))delete add[w];else if(off.has(w))off.delete(w);else off.add(w);rows()}
    if(e==='plus'){const w=f.w.value.trim().toLowerCase(),m=f.em.value.trim(),h=f.h.value.trim();if(!K.isWord(w))return fail('המילה צריכה להיות באנגלית, 2 עד 12 אותיות.');if(has(WORDS,w))return fail('המילה הזאת כבר חלק מהמשחק.');if(!m||!h)return fail('צריך גם אימוג׳י וגם תרגום לעברית.');add[w]=[m,h];off.delete(w);f.w.value=f.em.value=f.h.value='';fail('');rows()}},
   save(){const g=game();g.sur={add,off:[...off]};publish(g,'מילות ההפתעה')}});rows()};
/* The guide and the animals */
const A=K.A,PETS=[['max','הכלב'],['bella','הפרה'],['riki','התרנגול'],['luna','החתולה']];
const SAY=[['g_hello','פתיחה, ליד הרמקול'],['g_first','האות הראשונה'],['g_next','האותיות הבאות'],['g_wrong','אות לא נכונה'],['g_make','לפני "צרו!"'],['g_drag','גרירה למקום'],['g_turn','סיום המדריך'],['h_listen','עזרה: להקשיב'],['h_make','עזרה: ליצור'],['h_stuck','עזרה: נתקעו'],['h_drag','עזרה: לגרור'],['h_done','עזרה: לאתגר']];
const guide=()=>{const {NUM,ON,TEXT}=K.now();let who='max',t=0;
  const face=()=>{$('gface').innerHTML=A.svg(who,0,'height:170px;margin:0 auto')};
  show(`<h2>המדריך והחיות</h2><div id="gface"></div><p style="text-align:center"><small>לחצו "נסו" כדי לשמוע את המשפט. רק אתם רואים את השינויים, עד השמירה.</small></p>
  <form data-f="ed" class="ed"><h3>החיות</h3>${PETS.map(([k,d])=>`<div class="two"><label>השם של ${d}<input name="t_n_${k}" maxlength="12" value="${esc(TEXT['n_'+k])}"></label><div style="align-self:end"><button type="button" data-e="see" data-k="${k}">הצגה</button>${k==='max'?'':`<label class="ck" style="display:inline-flex;margin-inline-start:12px"><input type="checkbox" name="o_p_${k}" ${ON['p_'+k]?'checked':''}>אפשר לבחור</label>`}</div></div>`).join('')}
  <h3>מה המדריך אומר</h3><small>{שם} הוא השם של החיה, ו־{אות} היא האות שצריך ללחוץ עליה.</small>${SAY.map(([k,d])=>`<label>${d}<textarea name="t_${k}" rows="2" maxlength="${k[0]==='g'?160:120}">${esc(TEXT[k])}</textarea><button type="button" data-e="try" data-k="${k}">נסו</button></label>`).join('')}
  <label>מה החיה אומרת כשלוחצים עליה, משפטים מופרדים ב־|<textarea name="t_cheer" rows="3" maxlength="400">${esc(TEXT.cheer)}</textarea></label>
  <h3>איך הוא עובד</h3><div class="two"><label>בכמה עולמות המדריך עוזר, 0 = כבוי<input type="number" name="n_guide" min="0" max="6" step="1" required value="${NUM.guide}"></label><label>אחרי כמה שניות הוא עוזר<input type="number" name="n_idle" min="5" max="120" step="1" required value="${NUM.idle}"></label></div>
  <label class="ck"><input type="checkbox" name="o_ask" ${ON.ask?'checked':''}>החיה שואלת שאלות עם כפתורי תשובה</label><label class="ck"><input type="checkbox" name="o_voice" ${ON.voice?'checked':''}>החיה מדברת בקול</label>
  <p id="ederr" role="alert"></p><div class="row"><button class="go">שמירה לכולם</button><button type="button" data-a="close">ביטול</button></div></form>`,
  {click(e,b){const f=box.querySelector('form');if(e==='see'){who=b.dataset.k;face();const c=$('gface').querySelector('.pet').classList;c.add('joy');clearTimeout(t);t=setTimeout(()=>c.remove('joy'),1500);box.scrollTo({top:0,behavior:'smooth'})}
    if(e==='try'){const x=(f['t_'+b.dataset.k].value.trim()||TEXT0[b.dataset.k]).replace('{שם}',f['t_n_'+who].value).replace('{אות}','t'),c=$('gface').querySelector('.pet').classList;c.add('talk');clearTimeout(t);t=setTimeout(()=>c.remove('talk'),700+x.length*75);K.speak(x,true,true,A.VOICE[who]);box.scrollTo({top:0,behavior:'smooth'})}},
   save(f){publish(collect(f),'המדריך והחיות')}});face()};
const answers=()=>{let l=copy(game().qa||[]);
  const rows=()=>{$('ql').innerHTML=l.map((x,i)=>`<div><span><strong>${esc(x.q)}</strong><br>${esc(x.a)}</span><span style="flex:none"><button type="button" data-e="fix" data-i="${i}">עריכה</button> <button type="button" data-e="cut" data-i="${i}">מחיקה</button></span></div>`).join('')||'<p>עוד לא הוספתם תשובות. התשובות המובנות ממשיכות לעבוד.</p>'};
  show(`<h2>התשובות של החיות</h2><p>כשתלמיד שואל משהו עם אחת ממילות המפתח, הוא מקבל את התשובה שלכם. היא קודמת לתשובות המובנות, אז אפשר גם להחליף אותן.</p><form data-f="ed" class="ed"><label>מילות מפתח, עם פסיק ביניהן<input name="q" maxlength="100" autocomplete="off" placeholder="מבחן, מתי המבחן"></label><label>התשובה<textarea name="a" rows="2" maxlength="300"></textarea></label><div class="row" style="margin:0"><button type="button" data-e="plus">הוספה לרשימה</button></div><div id="ql" class="list"></div><p id="ederr" role="alert"></p><div class="row"><button class="go">שמירה לכולם</button><button type="button" data-a="close">ביטול</button></div></form>`,
  {click(e,b){const f=box.querySelector('form');if(e==='plus'){const q=f.q.value.trim(),a=f.a.value.trim();if(!q||!a)return fail('צריך גם מילות מפתח וגם תשובה.');if(/[<>]/.test(q+a))return fail('אי אפשר להשתמש בסימנים < או >.');l.push({q,a});f.q.value=f.a.value='';fail('');rows()}
    if(e==='cut'){l.splice(+b.dataset.i,1);rows()}if(e==='fix'){const x=l.splice(+b.dataset.i,1)[0];f.q.value=x.q;f.a.value=x.a;rows();f.a.focus()}},
   save(f){if(f.q.value.trim()&&f.a.value.trim())return fail('יש תשובה שעוד לא הוספתם. לחצו קודם "הוספה לרשימה".');const g=game();if(l.length)g.qa=l;else delete g.qa;publish(g,'תשובות החיות')}});rows()};
return{word,world,settings,versions,places,surprises,guide,answers};
};
