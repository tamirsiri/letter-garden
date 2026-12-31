// Open world: six wide landscapes, 1000 units high and W units wide. X(f) is a place along the width.
// Only the bare ground, water, walls and sky are drawn here. Every object in the game is made by the children out of letters.
// home: the empty place of each word, in thousandths.
window.SCENES=(()=>{
const {sin,PI}=Math,N=(n,f)=>[...Array(n)].map((_,i)=>f(i)).join('');
const p=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`,ln=(d,c,w,o='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const e=(x,y,a,b,f,o='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`,b=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const mv=(k,h,d=0)=>`<g class="${k}" style="animation-delay:-${d}s">${h}</g>`;
const grad=(id,...s)=>`<linearGradient id="${id}" x2="0" y2="1">${s.map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const glow=(id,c)=>`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const top=(W,y,a,n,ph)=>{let d='';for(let i=0;i<=72;i++){const t=i/72;d+=`${i?'L':'M'}${(W*t).toFixed(0)} ${(y-a*sin(t*PI*n+ph)**2).toFixed(1)}`}return d}; // a row of round, soft hills
const hills=(W,y,a,n,ph,f,rim='#ffffff66')=>{const d=top(W,y,a,n,ph);return p(d+`V1000H0Z`,f)+ln(d,rim,9)};
const dome=(x,y,r,h,f,rim='#ffffff66')=>{const c=((y-h)-250)/.75,d=`M${x-r*1.35} 1000C${x-r*.75} ${c} ${x+r*.75} ${c} ${x+r*1.35} 1000`;return p(d+'Z',f)+ln(d,rim,9)}; // one big soft hill
const waves=(x0,x1,y0,y1,n,c)=>N(n,i=>mv('wave',ln(`M${x0+((i*.618)%1)*(x1-x0-120)} ${y0+((i*.381+.1)%1)*(y1-y0)}q26-16 52 0t52 0`,c,8),i));

const garden={home:{tree:[125,520],eat:[300,800],wall:[455,640],home:[632,480],eyes:[805,590],park:[930,770]},
draw:(W,X)=>`<defs>${grad('g0',[0,'#5cc3f2'],[.62,'#e8f8ee'])}${grad('g0a',[0,'#bfe9a8'],[1,'#8fd07a'])}${grad('g0b',[0,'#97dd6d'],[1,'#5fb548'])}${grad('g0c',[0,'#7ccf55'],[1,'#3f9a3a'])}${glow('g0s','#fff6c4')}</defs>`+b(0,0,W,1000,'url(#g0)')+e(X(.78),130,760,420,'url(#g0s)')
 +hills(W,640,150,6,.4,'url(#g0a)')+hills(W,770,130,5,1.3,'url(#g0b)')+hills(W,930,120,4,.2,'url(#g0c)')};

const skyland={home:{hot:[95,560],sky:[285,380],rain:[455,400],kite:[610,360],cloud:[775,320],sunny:[930,300]},
draw:(W,X)=>`<defs>${grad('g1',[0,'#2f86e0'],[.5,'#8fd0fa'],[1,'#f2fbff'])}${grad('g1a',[0,'#c3e2f5'],[1,'#93c4e6'])}${grad('g1b',[0,'#a4e39a'],[1,'#58b36a'])}${glow('g1s','#fff')}</defs>`+b(0,0,W,1000,'url(#g1)')+e(X(.3),330,900,360,'url(#g1s)','opacity=".55"')+e(X(.8),260,900,340,'url(#g1s)','opacity=".6"')
 +hills(W,860,150,9,.7,'url(#g1a)','#ffffffa0')+hills(W,960,120,6,.1,'url(#g1b)')};

const room={home:{coat:[288,520],dress:[375,520],boots:[510,840],old:[600,360],warm:[745,560],cold:[90,540]},
draw:(W,X)=>`<defs>${grad('g2',[0,'#ffe9c9'],[1,'#ffc9ab'])}${grad('g2f',[0,'#dba06a'],[1,'#a8693a'])}${glow('g2s','#fffbe6')}</defs>`+b(0,0,W,1000,'url(#g2)')+N(Math.ceil(W/160),i=>b(i*160,0,76,770,'#ffffff3d'))+e(X(.5),220,1300,420,'url(#g2s)','opacity=".6"')
 +b(0,752,W,44,'#fffaf0')+b(0,790,W,8,'#c98a58')+b(0,798,W,202,'url(#g2f)')+N(3,i=>ln(`M0 ${850+i*50}H${W}`,'#8f552c50',5))+N(Math.ceil(W/260),i=>ln(`M${i*260+(i%2)*120} ${802+(i%4)*50}v44`,'#8f552c50',5))};

const seasons={home:{spring:[95,600],weather:[250,330],pool:[372,800],summer:[505,700],autumn:[680,600],winter:[890,640]},
draw:(W,X)=>`<defs><linearGradient id="g3"><stop offset="0" stop-color="#8fe0ee"/><stop offset=".3" stop-color="#58bdf4"/><stop offset=".53" stop-color="#8fd8f6"/><stop offset=".68" stop-color="#ffd49a"/><stop offset=".82" stop-color="#c3d6ea"/><stop offset="1" stop-color="#a3c0e2"/></linearGradient>${grad('g3w',[0,'#fff0'],[1,'#fffc'])}${grad('g3s',[0,'#56c4ea'],[1,'#1f8fc8'])}${grad('g3a',[0,'#ffeeb8'],[1,'#eec878'])}${grad('g3b',[0,'#a8e87c'],[1,'#58b04a'])}${grad('g3c',[0,'#ffc25a'],[1,'#d9822e'])}${grad('g3d',[0,'#fff'],[1,'#c9def2'])}</defs>`+b(0,0,W,1000,'url(#g3)')+b(0,180,W,420,'url(#g3w)')
 +b(X(.08),580,X(.74),260,'url(#g3s)')+waves(X(.24),X(.62),620,730,12,'#d9f5ff')+dome(X(.42),800,X(.24),90,'url(#g3a)','#fffbe0c0')+dome(X(.72),740,X(.13),110,'url(#g3c)','#ffe3a8a0')+dome(X(.62),900,X(.1),80,'url(#g3c)','#ffe3a8a0')
 +dome(X(.06),690,X(.17),150,'url(#g3b)')+dome(X(.17),880,X(.14),110,'url(#g3b)')+dome(X(.86),760,X(.12),190,'url(#g3d)','#fff')+dome(X(.98),700,X(.13),170,'url(#g3d)','#fff')+dome(X(.8),930,X(.13),90,'url(#g3d)','#fff')};

const field={home:{football:[120,790],basketball:[335,560],game:[480,740],play:[610,800],climb:[768,560],stand:[930,730]},
draw:(W,X)=>`<defs>${grad('g4',[0,'#4fb0f2'],[.6,'#e9f8ff'])}${grad('g4a',[0,'#bdeaa6'],[1,'#86cc78'])}${grad('g4b',[0,'#86d65e'],[1,'#3f9d3c'])}${grad('g4c',[0,'#ffae72'],[1,'#d9743a'])}${grad('g4w',[0,'#a3e6fa'],[1,'#37a3d6'])}${glow('g4s','#fff8d0')}</defs>`+b(0,0,W,1000,'url(#g4)')+e(X(.5),120,900,380,'url(#g4s)')
 +hills(W,640,130,7,.9,'url(#g4a)')+b(0,630,W,370,'url(#g4b)')+ln(`M0 630H${W}`,'#ffffff66',9)+N(Math.ceil(W/300),i=>b(i*300,634,150,366,'#fff','opacity=".1"'))
 +ln(`M0 690H${X(.25)}V1000`,'#ffffffd0',9)+e(X(.12),850,170,66,'none','stroke="#ffffffd0" stroke-width="9"')+p(`M${X(.275)} 1000L${X(.295)} 710H${X(.4)}L${X(.425)} 1000Z`,'url(#g4c)')+ln(`M${X(.295)} 714H${X(.4)}M${X(.348)} 714V1000`,'#fff',8)
 +dome(X(.768),690,X(.09),120,'url(#g4b)')+e(X(.93),860,330,82,'#2f8fc0')+e(X(.93),852,316,72,'url(#g4w)')+waves(X(.93)-240,X(.93)+240,830,880,4,'#fff')};

const friends={home:{we:[100,700],come:[250,680],funny:[425,620],father:[600,690],children:[765,730],beautiful:[930,430]},
draw:(W,X)=>`<defs>${grad('g5',[0,'#7d78e6'],[.45,'#f5b3da'],[.72,'#ffe8cc'])}${grad('g5a',[0,'#c6eab8'],[1,'#8fce96'])}${grad('g5b',[0,'#9adf7c'],[1,'#57b060'])}${grad('g5c',[0,'#7fcf62'],[1,'#3c9450'])}${glow('g5s','#fff0c8')}</defs>`+b(0,0,W,1000,'url(#g5)')+e(X(.45),470,1500,330,'url(#g5s)')
 +hills(W,700,150,6,1.1,'url(#g5a)')+hills(W,820,130,5,.2,'url(#g5b)')+hills(W,960,100,4,.9,'url(#g5c)')};
return[garden,skyland,room,seasons,field,friends];
})();
