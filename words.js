// The words: riddles, accepted Hebrew answers, and the drawing that each word's letters bend into.
// Every object lives in a 400 x 360 box. A part bends some of the letters: m(u,v) maps the unit square to the object.
window.GARDEN=(()=>{
const PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t;
const quad=(a,b,c,d)=>(u,v)=>[mix(mix(a[0],b[0],u),mix(d[0],c[0],u),v),mix(mix(a[1],b[1],u),mix(d[1],c[1],u),v)]; // tl,tr,br,bl
const disc=(cx,cy,rx,ry,b0=-1,b1=1)=>(u,v)=>{const a=2*u-1,b=mix(b0,b1,v);return[cx+rx*a*Math.sqrt(1-b*b/2),cy+ry*b*Math.sqrt(1-a*a/2)]};
const step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const puff=(x,cs)=>Math.max(...cs.map(([cx,r,h])=>Math.abs(x-cx)<r?h+Math.sqrt(r*r-(x-cx)**2):0));
const cloudTop=x=>268-Math.max(62,puff(x,[[95,58,50],[185,82,82],[285,68,56]]));
const leaf=(b0,b1)=>(u,v)=>{const a=mix(-.97,.97,u),w=118*Math.pow(1-a*a*.95,.7),x=a*175,y=mix(b0,b1,v)*w,c=Math.cos(-.35),s=Math.sin(-.35);return[200+x*c-y*s,175+x*s+y*c]};
const dot=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const line=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const lf=(x,y,r,c)=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M-20 0Q0 -17 20 0Q0 17 -20 0Z" fill="${c}"/>`;
const flake=(x,y,r)=>line([0,60,120].map(a=>{const c=Math.cos(a*PI/180)*r,s=Math.sin(a*PI/180)*r;return`M${x-c} ${y-s}L${x+c} ${y+s}`}).join(''),'#fff',5);
const bricks=()=>{let d='';for(let r=0;r<=5;r++){d+=`M32 ${112+r*36}H368`;if(r<5)for(let x=r%2?72:112;x<368;x+=80)d+=`M${x} ${112+r*36}v36`}return d};
const eye=x=>`<path d="M${x-95} 180Q${x} 62 ${x+95} 180Q${x} 298 ${x-95} 180Z" fill="#fff" stroke="#17324d" stroke-width="8" stroke-linejoin="round"/>`;
const lash=x=>line([-62,-24,24,62].map(d=>`M${x+d} ${d*d>2000?133:117}l${d*.3} -30`).join(''),'#17324d',9);

/* half: a person's shirt between x0 and x1; face: a simple head */
const shirt=(x0,x1,y0,y1,s=.16)=>(u,v)=>{const d=(x1-x0)*s*(1-v);return[mix(x0+d,x1-d,u),mix(y0+14*(2*u-1)**2,y1,v)]};
const face=(x,y,r,skin,hair)=>dot(x,y-r*.22,r*1.08,hair)+dot(x,y,r,skin);
const smile=(x,y,r)=>dot(x-r*.36,y-r*.05,r*.11,'#17324d')+dot(x+r*.36,y-r*.05,r*.11,'#17324d')+line(`M${x-r*.38} ${y+r*.36}Q${x} ${y+r*.76} ${x+r*.38} ${y+r*.36}`,'#17324d',r*.11);
const arc=(x0,x1,f)=>(u,v)=>{const a=2*u-1,[t,b]=f(a);return[mix(x0,x1,u),mix(t,b,v)]};

const ART=[
{w:'sunny',he:'שמשי',c:['#ffe25c','#fff09a','#f09a12'],
 parts:[['sunny',disc(200,180,112,112)]],
 back:`<g class="rays">${[...Array(12)].map((_,i)=>`<path transform="rotate(${i*30} 200 180)" d="M182 50L200 ${i%2?14:0}L218 50Z" fill="#ffb01f"/>`).join('')}</g>`},
{w:'cloud',he:'ענן',c:['#ffffff','#e6f5ff','#7fb4d6'],an:'drift',
 parts:[['cloud',(u,v)=>{const x=mix(45,355,u),a=2*u-1;return[x+a**3*22*Math.sin(PI*v),mix(cloudTop(x),268,v)]}]]},
{w:'tree',he:'עץ',c:['#79d04f','#a4e268','#2c7a35'],an:'sway',
 parts:[['tree',(u,v)=>{const p=disc(0,0,1,1)(u,v),r=Math.hypot(...p),t=Math.atan2(p[1],p[0]),k=1+.075*r*Math.cos(9*t);return[200+p[0]*150*k,140+p[1]*122*k]}]],
 back:fill('M172 230Q180 300 148 352H252Q220 300 228 230Z','#8a5230')+fill('M206 230Q206 310 214 352H252Q220 300 228 230Z','#6d3d22'),
 front:dot(92,190,13,'#f0503c')+dot(300,204,13,'#f0503c')+dot(202,40,13,'#f0503c')},
{w:'boots',he:'מגפיים',c:['#ff6a55','#ff8d74','#a92620'],an:'hop',
 parts:[['boots',(u,v)=>[mix(100,335,u)+(u>.8?(u-.8)*70*Math.sin(PI*v):0),mix(mix(62,186,step(.4,.62,u))+44*step(.8,1,u),294,v)]]],
 back:`<g transform="translate(42 -22)">${fill('M100 55H200V165Q230 190 290 190Q350 200 350 300H92Z','#7d1b1a')}</g>`,
 front:line('M94 312H352','#17324d',20)+line('M98 52H196','#ffd9a0',18)},
{w:'coat',he:'מעיל',c:['#4f8df0','#79acff','#1f4a9c'],an:'hang',
 parts:[['c',quad([112,62],[136,96],[98,236],[36,206])],['oa',(u,v)=>[mix(mix(138,112,v),mix(262,288,v),u),mix(58+10*Math.sin(PI*u),314,v)]],['t',quad([264,96],[288,62],[364,206],[302,236])]],
 front:fill('M146 48L200 92L254 48L236 28H164Z','#ffd25a')+line('M146 48L200 92L254 48','#c98b12',6)+[140,195,250].map(y=>dot(200,y,9,'#ffd25a')).join('')+line('M34 214L98 246M366 214L302 246','#ffd25a',15)},
{w:'dress',he:'שמלה',c:['#ff7fb5','#ffa9ce','#b02a6e'],an:'hang',
 parts:[['dr',(u,v)=>[mix(mix(126,144,v),mix(274,256,v),u),mix(58+26*Math.sin(PI*u),160,v)]],['ess',(u,v)=>[mix(mix(142,52,v**1.2),mix(258,348,v**1.2),u),mix(182,308+20*Math.sin(PI*u)+7*Math.cos(u*PI*8),v)]]],
 back:line('M140 60L150 22M260 60L250 22','#b02a6e',14),
 front:line('M142 171H258','#ffe25c',16)+fill('M200 171L168 152V190ZM200 171L232 152V190Z','#ffe25c')+dot(200,171,9,'#f0a512')},
{w:'eyes',he:'עיניים',c:['#3fc79a','#7fe3bd','#0f6a55'],
 parts:[['ey',disc(102,180,55,55)],['es',disc(298,180,55,55)]],
 back:eye(102)+eye(298)+lash(102)+lash(298),
 front:[102,298].map(x=>dot(x,180,13,'#17324d')+dot(x+5,175,5,'#fff')).join('')},
{w:'wall',he:'קיר',c:['#e8784e','#f39a6c','#8e3a22'],
 parts:[['wall',quad([38,118],[362,118],[362,286],[38,286])]],
 front:`<g opacity=".5">${line(bricks(),'#8e3a22',4)}</g>`+line('M26 104H374','#c9553a',20)+line('M38 304Q56 262 40 226M40 262q22-6 26-24M44 284q-18-4-22-20','#2c7a35',6)+lf(68,236,-50,'#79d04f')+lf(22,260,50,'#79d04f')+lf(42,216,-80,'#79d04f')},
{w:'basketball',he:'כדורסל',c:['#ff9438','#ffb060','#7a3413'],an:'bounce',
 parts:[['basket',disc(200,180,148,148,-1,-.04)],['ball',disc(200,180,148,148,.04,1)]],
 front:`<g opacity=".55">${line('M110 80Q156 180 110 280M290 80Q244 180 290 280','#7a3413',6)}</g>`},
{w:'kite',he:'עפיפון',c:['#a66bff','#ffd84a','#5a2bb0'],an:'sway',
 parts:[['ki',(u,v)=>[200+(2*u-1)*mix(26,122,v),mix(48,146,v)]],['te',(u,v)=>[200+(2*u-1)*mix(122,20,v),mix(156,290,v)]]],
 back:line('M200 300Q250 318 214 336T236 358','#17324d',5)+fill('M200 22L332 151L200 316L68 151Z','#5a2bb0')+[[226,317],[219,344]].map(([x,y])=>fill(`M${x} ${y}l-17-10v20zM${x} ${y}l17-10v20z`,'#f0503c')).join('')},
{w:'autumn',he:'סתיו',c:['#ff9a2e','#ffc04a','#a8431a'],an:'drift',
 parts:[['aut',leaf(-1,-.05)],['umn',leaf(.05,1)]],
 back:line('M60 226Q34 240 18 276','#7a3413',13)+lf(60,70,30,'#e2572f')+lf(338,290,-40,'#ffc04a')+lf(110,322,10,'#d98a1c')},
{w:'winter',he:'חורף',c:['#ffffff','#dff1fb','#7aa9cc'],
 parts:[['win',disc(200,120,74,68)],['ter',disc(200,266,106,88)]],
 back:line('M104 236L36 184M58 200L34 214M58 200L56 170M296 236L364 184M342 200L366 214M342 200L344 170','#7a4a2c',10)+flake(60,70,17)+flake(340,60,20)+flake(24,300,14)+flake(372,290,16),
 front:fill('M150 60V2H250V60Z','#17324d')+line('M124 60H276','#17324d',14)+fill('M150 40H250V54H150Z','#f0503c')+line('M142 186Q200 208 258 186','#f0503c',22)+line('M246 194L262 244','#f0503c',20)},
{w:'home',he:'בית',c:['#ffd27a','#ffe3a6','#a8582a'],
 parts:[['ho',(u,v)=>[200+(2*u-1)*mix(34,150,v),mix(44,150,v)]],['me',quad([74,172],[326,172],[326,318],[74,318])]],
 back:fill('M268 40H306V130H268Z','#8a4524')+line('M288 26Q306 10 292 -8','#fff',9)+fill('M200 6L382 160H18Z','#d9503a'),
 front:line('M26 160H374','#8a4524',14)},
{w:'park',he:'פארק',c:['#c98548','#e2a567','#6d3d22'],
 parts:[['park',quad([44,128],[356,128],[356,226],[44,226])]],
 back:dot(70,64,46,'#4f9e3f')+dot(112,50,40,'#79d04f')+dot(318,60,50,'#4f9e3f')+line('M88 90V140M318 100V140','#6d3d22',13),
 front:line('M34 258H366','#e2a567',22)+line('M70 272V336M330 272V336','#17324d',14)},
{w:'eat',he:'לאכול',c:['#ff8a3d','#ffc14d','#b5441c'],
 parts:[['eat',disc(200,186,88,82)]],
 back:dot(200,186,146,'#fff')+`<circle cx="200" cy="186" r="118" fill="none" stroke="#c9dfe8" stroke-width="7"/>`+line('M22 92V146M8 92V132Q22 156 36 132V92M22 150V290','#17324d',9)+fill('M368 86Q396 120 384 190H368Z','#17324d')+line('M374 180V290','#17324d',10)},
{w:'sky',he:'שמיים',c:['#ffffff','#fff0a8','#2f7fd0'],an:'drift',
 parts:[['sky',quad([54,84],[346,84],[346,280],[54,280])]],
 back:line('M20 300A180 190 0 0 1 380 300','#f0503c',16)+line('M36 300A164 174 0 0 1 364 300','#ffc928',16),
 front:dot(330,66,28,'#ffc928')+dot(60,290,24,'#fff')+dot(92,282,30,'#fff')+dot(122,292,22,'#fff')+line('M150 60q12-14 24 0q12-14 24 0','#17324d',6)},
{w:'rain',he:'גשם',c:['#4aa8ee','#8fd0ff','#1c5f9e'],an:'hop',
 parts:['r','a','i','n'].map((l,i)=>[l,(u,v)=>{const[a,b]=disc(0,0,1,1)(u,v),k=b<0?1+b*.62:1;return[74+i*84+a*36*k,246+(i%2)*34+b*62]}]),
 back:fill('M50 160A50 50 0 0 1 84 76A70 70 0 0 1 214 46A62 62 0 0 1 322 84A42 42 0 0 1 344 160Z','#7c93a8')+fill('M50 160Q200 128 344 160Z','#5f7689')},
{w:'hot',he:'חם',c:['#ffd23f','#ffe98a','#e8452c'],an:'sway',
 parts:[['hot',arc(92,308,a=>[74+118*Math.abs(a)**1.3+16*Math.cos(a*9),318-34*a*a])]],
 back:fill('M200 6Q216 70 290 120Q352 180 330 262Q306 344 200 348Q94 344 70 262Q48 170 112 112Q120 150 144 140Q138 60 200 6Z','#f0503c')},
{w:'warm',he:'חמים',c:['#f27c8f','#ffb0bb','#a02c4c'],
 parts:[['warm',quad([84,150],[296,150],[280,320],[100,320])]],
 back:`<path d="M292 184Q374 178 362 238Q350 286 282 282" fill="none" stroke="#a02c4c" stroke-width="22"/>`,
 front:`<ellipse cx="190" cy="142" rx="114" ry="17" fill="#6d3d22"/>`+fill('M150 126h26v20h-26zM196 130h24v20h-24z','#fff')+line('M140 104q-16-24 0-44t0-44M196 104q-16-24 0-44t0-44M252 104q-16-24 0-44t0-44','#fff',9)},
{w:'cold',he:'קר',c:['#e9fbff','#bfeaff','#3f97c9'],
 parts:[['cold',quad([70,132],[330,132],[330,304],[70,304])]],
 back:fill('M62 128L110 84H372L338 128Z','#d6f5ff')+fill('M338 128L372 84V262L338 310Z','#2f7dab')+flake(40,60,18)+flake(360,40,16),
 front:fill('M58 118H344V136Q330 176 316 140Q296 198 276 140Q250 160 230 140Q206 186 186 140Q160 164 140 140Q116 204 98 140Q76 164 58 136Z','#fff')},
{w:'old',he:'זקן, ישן',c:['#ffffff','#e3e8ee','#93a2b3'],
 parts:[['old',arc(108,292,a=>[196-26*a*a,344-104*a*a])]],
 back:dot(200,140,104,'#f2c39a')+dot(98,146,20,'#f2c39a')+dot(302,146,20,'#f2c39a')+line('M104 100Q96 60 124 48M296 100Q304 60 276 48','#e3e8ee',20),
 front:[156,244].map(x=>`<circle cx="${x}" cy="132" r="30" fill="#ffffff80" stroke="#17324d" stroke-width="8"/>`+dot(x,134,7,'#17324d')).join('')+line('M186 132H214','#17324d',8)+line('M134 88Q156 76 176 90M224 90Q246 76 266 88','#fff',12)+`<ellipse cx="200" cy="168" rx="17" ry="14" fill="#e2a077"/>`},
{w:'spring',he:'אביב',c:['#ff8fc0','#ffc0dc','#c23b80'],an:'sway',
 parts:[...'spring'].map((l,i)=>{const t=(-120+i*60)*PI/180;return[l,disc(200+Math.cos(t)*88,140+Math.sin(t)*84,43,43)]}),
 back:line('M200 170Q214 270 200 352','#2c7a35',15)+lf(158,306,24,'#4f9e3f').replace('M-20 0Q0 -17 20 0Q0 17 -20 0','M-44 0Q0 -34 44 0Q0 34 -44 0')+lf(246,320,-24,'#79d04f').replace('M-20 0Q0 -17 20 0Q0 17 -20 0','M-44 0Q0 -34 44 0Q0 34 -44 0'),
 front:dot(200,140,36,'#ffc928')+dot(200,140,20,'#f09a12')},
{w:'summer',he:'קיץ',c:['#ffdf5a','#ffffff','#f0503c'],an:'sway',
 parts:[['summer',arc(26,374,a=>[196-154*Math.sqrt(1-a*a*.93),204+12*Math.cos(a*PI*6)])]],
 back:line('M200 50V344','#8a5230',13)+`<ellipse cx="200" cy="346" rx="176" ry="20" fill="#f7dc9c"/>`+dot(312,316,30,'#4f8df0')+line('M284 308Q312 296 340 308','#fff',8)+dot(200,30,10,'#8a5230')},
{w:'weather',he:'מזג אוויר',c:['#ffffff','#dcefff','#6f9fc6'],an:'drift',
 parts:[['weather',(u,v)=>{const x=mix(34,366,u),a=2*u-1;return[x+a**3*16*Math.sin(PI*v),mix(250-Math.max(72,puff(x,[[90,64,54],[190,88,82],[300,74,56]])),250,v)]}]],
 back:dot(306,84,60,'#ffc928')+[0,1,2,3,4,5,6].map(i=>{const t=(-150+i*38)*PI/180;return line(`M${306+76*Math.cos(t)} ${84+76*Math.sin(t)}L${306+98*Math.cos(t)} ${84+98*Math.sin(t)}`,'#ffb01f',11)}).join(''),
 front:line('M96 284l-14 38M150 284l-14 38','#4aa8ee',12)+fill('M236 270H278L256 302H284L226 356L242 314H216Z','#ffc928')+flake(334,308,20)},
{w:'pool',he:'בריכה',c:['#8fe6ff','#d4f7ff','#1f8fc4'],
 parts:[['pool',disc(200,206,150,90)]],
 back:`<ellipse cx="200" cy="212" rx="192" ry="126" fill="#fff"/><ellipse cx="200" cy="222" rx="192" ry="120" fill="#e9dcc0"/><ellipse cx="200" cy="208" rx="190" ry="118" fill="#fff"/>`,
 front:line('M300 196V96Q300 70 322 70M344 206V96Q344 70 366 70M300 128H344M300 162H344','#8796a5',9)+`<circle cx="92" cy="122" r="27" fill="none" stroke="#f0503c" stroke-width="17"/><circle cx="92" cy="122" r="27" fill="none" stroke="#fff" stroke-width="17" stroke-dasharray="21 21"/>`},
{w:'football',he:'כדורגל',c:['#ffffff','#e4ecf2','#26364a'],an:'bounce',
 parts:[['foot',disc(200,180,148,148,-1,-.05)],['ball',disc(200,180,148,148,.05,1)]],
 front:[0,1,2,3,4].map(i=>`<path transform="rotate(${i*72+36} 200 180)" d="M176 30Q200 22 224 30L214 54H186Z" fill="#26364a"/>`).join('')},
{w:'game',he:'משחק',c:['#7ad7c4','#b5f0e3','#1d6a68'],
 parts:[['game',arc(44,356,a=>[128-14*Math.cos(a*PI),234+72*Math.abs(a)**1.6-24*Math.abs(a)**8])]],
 back:line('M200 112Q200 50 262 44T322 6','#17324d',9)+line('M92 112H146M254 112H308','#17324d',20),
 front:dot(178,262,10,'#f0503c')+dot(222,262,10,'#ffc928')},
{w:'play',he:'לשחק',c:['#ff7a59','#ffd23f','#7b3fb5'],an:'sway',
 parts:[['play',(u,v)=>[200+(2*u-1)*152*(1-.72*v**1.8),mix(112+18*(1-(2*u-1)**2)*-1,282,v)]]],
 back:line('M200 96V36','#8a5230',18)+dot(200,30,20,'#f0503c')+fill('M150 280H250L204 350H196Z','#17324d')+line('M20 312Q60 336 110 330M380 312Q340 336 290 330','#17324d',7),},
{w:'climb',he:'לטפס',c:['#9db4c8','#c9d8e4','#465d74'],
 parts:[['climb',arc(24,376,a=>[70+176*Math.abs(a)**1.15,322])]],
 back:line('M200 70V4','#17324d',8)+fill('M204 4L262 22L204 42Z','#f0503c'),
 front:line('M210 78Q286 118 300 172','#ffd25a',5)+dot(312,146,15,'#f2c39a')+line('M306 166L290 200M306 170L288 164M290 200L306 222M290 200L276 218','#f0503c',11)+fill('M296 142Q312 116 329 142Z','#ffc928')},
{w:'stand',he:'לעמוד',c:['#ff8aa8','#ffb8c9','#c23b62'],
 parts:[['stand',(u,v)=>{const[a,b]=disc(0,0,1,1)(u,v);return[196+a*118,196+b*62-a*22]}]],
 back:line('M190 250V344M190 344H216','#c23b62',9)+line('M216 250L256 288L212 296','#c23b62',9)+line('M298 172Q372 128 318 84Q280 52 324 28','#ff8aa8',24)+dot(326,34,23,'#ff8aa8')+fill('M344 26Q378 34 370 66Q356 54 340 50Z','#17324d')+`<ellipse cx="200" cy="350" rx="120" ry="10" fill="#4aa8ee"/>`,
 front:dot(328,30,5,'#17324d')},
{w:'we',he:'אנחנו',c:['#4f8df0','#ffb04a','#243f72'],an:'hop',
 parts:[['w',shirt(52,190,170,318)],['e',shirt(210,348,170,318)]],
 back:line('M66 200L20 130M334 200L380 130','#f2c39a',20)+face(122,104,56,'#f2c39a','#6d3d22')+face(278,104,56,'#c98a5c','#2b1c16')+line('M84 330V350M156 330V350M244 330V350M316 330V350','#17324d',24),
 front:smile(122,104,56)+smile(278,104,56)+line('M168 196Q200 214 232 196','#c98a5c',19)},
{w:'father',he:'אבא',c:['#58b87a','#93dba8','#1f6b45'],
 parts:[['father',shirt(66,334,196,340,.12)]],
 back:line('M80 236L26 316M320 236L374 316','#e8b48a',26)+face(200,104,74,'#e8b48a','#4a2c1c')+fill('M172 164H228V204H172Z','#e8b48a'),
 front:smile(200,96,74)+line('M168 116Q184 104 200 116Q216 104 232 116','#4a2c1c',13)+fill('M176 190L200 214L224 190V178H176Z','#fff')},
{w:'children',he:'ילדים',c:['#ff7a59','#ffd23f','#8a2f4f'],an:'hop',
 parts:[['chil',shirt(20,194,176,322)],['dren',shirt(206,380,176,322)]],
 back:face(107,110,56,'#c98a5c','#2b1c16')+dot(48,74,20,'#2b1c16')+dot(166,74,20,'#2b1c16')+face(293,110,56,'#f2c39a','#b5611f')+line('M70 332V350M144 332V350M256 332V350M330 332V350','#17324d',22),
 front:smile(107,110,56)+smile(293,110,56)+fill('M240 78Q293 26 346 78L372 88H240Z','#4f8df0')},
{w:'funny',he:'מצחיק',c:['#b48bff','#d9c4ff','#5a2bb0'],an:'hop',
 parts:[['funny',(u,v)=>{const[a,b]=disc(0,0,1,1)(u,v);return[200+a*(136+12*b),216+b*88]}]],
 back:line('M130 140L112 72M200 130V46M270 140L288 72','#5a2bb0',13)+line('M150 306V344M250 306V344M66 220L22 176M334 220L378 176','#5a2bb0',18),
 front:[[112,62],[200,38],[288,62]].map(([x,y],i)=>dot(x,y,29,'#fff')+dot(x+[8,0,-8][i],y+4,12,'#17324d')).join('')+line('M150 300Q200 322 250 300','#17324d',8)+fill('M196 312H236V336Q216 362 196 336Z','#f0503c')},
{w:'beautiful',he:'יפה',c:['#ff8fc0','#8fd0ff','#3a3f94'],an:'sway',
 parts:[['beau',(u,v)=>{const y=2*v-1;return[mix(22+26*y*y+22*Math.max(0,y),184,u),mix(mix(58,130,u),mix(306,236,u),v)]}],['tiful',(u,v)=>{const y=2*v-1;return[mix(216,378-26*y*y-22*Math.max(0,y),u),mix(mix(130,58,u),mix(236,306,u),v)]}]],
 front:line('M200 112V262','#17324d',24)+dot(200,98,20,'#17324d')+line('M194 82Q176 46 150 48M206 82Q224 46 250 48','#17324d',6)+dot(150,48,8,'#ffc928')+dot(250,48,8,'#ffc928')},
{w:'come',he:'לבוא',c:['#ffd25a','#fff0b5','#8a5230'],
 parts:[['come',(u,v)=>{const h=u<.8?66:mix(66,20,(u-.8)/.2);return[mix(38,350,u),150+(2*v-1)*h]}]],
 back:line('M170 80V346','#6d3d22',24)+fill('M340 78L394 150L340 222Z','#8a5230')+`<ellipse cx="170" cy="348" rx="90" ry="12" fill="#4f9e3f"/>`,
 front:[0,1,2].map(i=>`<ellipse transform="translate(${242+i*52} ${312-(i%2)*24}) rotate(70)" rx="17" ry="10" fill="#17324d"/>`).join('')}
];
/* word: [riddle, accepted Hebrew answers, sentence for the challenge] */
const INFO={
tree:['אני גבוה וירוק. ציפורים גרות עליי, ולפעמים גדלים עליי תפוחים.','עץ,אילן','The bird is in the ___.'],
wall:['יש ארבעה כאלה בכל חדר. תולים עליי תמונות.','קיר,חומה,קיר לבנים','The picture is on the ___.'],
home:['כאן גרים עם המשפחה. לכאן חוזרים בסוף היום.','בית,הביתה,הבית','I go ___ after school.'],
park:['יש בי דשא, ספסלים ומגלשה. באים אליי לטייל ולרוץ.','פארק,גן ציבורי,גן,גן שעשועים','We run in the ___.'],
eyes:['יש לכם שתיים כאלה מתחת למצח. איתן רואים.','עיניים,עינים,העיניים','She has big blue ___.'],
eat:['עושים את זה עם פיצה. לועסים ובולעים. טעים!','לאכול,אוכל,אוכלת,אכל,אוכלים','I ___ an apple.'],
sunny:['כזה הוא יום בלי עננים ובלי גשם. כדאי לקחת כובע!','שמשי,שטוף שמש,בהיר,יום שמש','It is a ___ day. Take a hat.'],
cloud:['אני לבן ורך, ונמצא גבוה למעלה. ממני יורד הגשם.','ענן','I see a white ___ up there.'],
sky:['הרימו את הראש! ביום אנחנו כחולים, ובלילה יש בנו כוכבים.','שמיים,שמים,השמיים,רקיע','The ___ is blue.'],
rain:['אני טיפות של מים שיורדות מלמעלה. בגללי פותחים מטרייה.','גשם,לרדת גשם,הגשם','I am wet from the ___.'],
kite:['אני צעצוע שעף ברוח. מחזיקים אותי בחוט.','עפיפון,עפיפונים','I fly a ___ on a windy day.'],
hot:['ההפך מקר. כזאת היא האש!','חם,לוהט,חמה','Do not touch! It is ___.'],
boots:['אנחנו נעליים גבוהות ליום גשום. איתנו קופצים בשלוליות!','מגפיים,מגפים,מגף','I have red ___ on my feet.'],
coat:['לובשים אותי בחורף מעל החולצה. יש לי כפתורים ושרוולים.','מעיל','Wear a ___. It is cold.'],
dress:['נסיכות לובשות אותי. אני כמו חולצה וחצאית ביחד.','שמלה,להתלבש','She has a pink ___.'],
warm:['לא קר ולא לוהט. נעים בדיוק, כמו מתחת לשמיכה.','חמים,חם,חמימה,חמימות','I am ___ in my coat.'],
cold:['ההפך מחם. כזאת היא הגלידה!','קר,קרה,צינון','The snow is ___.'],
old:['ההפך מחדש, וגם ההפך מצעיר.','זקן,ישן,זקנה,ישנה,מבוגר,עתיק','My grandpa is ___.'],
spring:['אני העונה שבאה אחרי החורף. הפרחים נפתחים והכול פורח.','אביב,האביב','We see flowers in ___.'],
summer:['אני העונה הכי חמה. יש חופש גדול והולכים לים.','קיץ,הקיץ','We go to the beach in ___.'],
autumn:['אני העונה שבאה אחרי הקיץ. העלים כתומים ונושרים מהעצים.','סתיו,סתו,הסתיו','Leaves fall in ___.'],
winter:['אני העונה הכי קרה. יורד גשם, ולפעמים גם שלג.','חורף,החורף','I wear a hat in ___.'],
weather:['שמש? גשם? שלג? בודקים אותי לפני שיוצאים מהבית.','מזג אוויר,מזג אויר,מזג האוויר,מזג האויר','What is the ___ today?'],
pool:['יש בי הרבה מים. שוחים בי וקופצים לתוכי.','בריכה,בריכת שחייה,בריכת שחיה','I swim in the ___.'],
basketball:['הכדור כתום. מקפיצים אותו ביד וזורקים אותו גבוה.','כדורסל,כדור סל','She throws the ball up. She plays ___.'],
football:['בועטים בכדור ברגל. כשהוא נכנס לשער צועקים גול!','כדורגל,כדור רגל','He kicks the ball. He plays ___.'],
game:['מחבואים ותופסת הם כאלה. אפשר לנצח או להפסיד.','משחק','This is a fun ___!'],
play:['עושים את זה עם צעצועים ועם חברים בהפסקה.','לשחק,משחק,לנגן,משחקים,שחק','I ___ with my friends.'],
climb:['מה הקוף עושה כשהוא עולה על עץ?','לטפס,מטפס,מטפסת,טיפוס','I can ___ a tree.'],
stand:['ההפך מלשבת. עושים את זה על הרגליים.','לעמוד,עומד,עומדת,עמידה','Do not sit. ___ up!'],
we:['אני ואתה ביחד. איך אומרים את זה במילה אחת?','אנחנו,אנו','You and I are friends. ___ are happy.'],
father:['הוא גבר, ויש לו בן או בת.','אבא,אב','My mother and my ___ are at home.'],
children:['הרבה בנים ובנות ביחד. הם לא מבוגרים!','ילדים,הילדים','The ___ are at school.'],
funny:['כזה הוא הליצן. הוא גורם לכולם לצחוק!','מצחיק,מצחיקה,משעשע','Ha ha! The clown is ___.'],
beautiful:['ההפך ממכוער. כזה הוא הפרפר וכזאת היא הנסיכה.','יפה,יפהפה,יפיפה,יפה מאוד,יפיפיה,יפהפייה,נהדר','What a ___ butterfly!'],
come:['ההפך מללכת. מה מבקשים מחבר שנמצא רחוק?','לבוא,בוא,בואי,בואו,בא,באה,מגיע','Please ___ here.']
};
const WORLDS=[
{name:'הגן',words:['tree','eat','wall','home','eyes','park'],bg:['#7fd3ea','#d9f5ec','#8ecb62','#57a03c'],prize:'כובע קש'},
{name:'השמיים',words:['hot','sky','rain','kite','cloud','sunny'],bg:['#3d8fe0','#bfe6ff','#ffffff','#e4f3ff'],prize:'משקפי טיס'},
{name:'ארון הבגדים',words:['old','coat','cold','warm','boots','dress'],bg:['#f6b7a2','#ffe2c9','#c9764e','#9c4f33'],prize:'צעיף'},
{name:'ארבע העונות',words:['pool','spring','summer','autumn','winter','weather'],bg:['#59c2c9','#e5f7d8','#f2d27a','#e0a94a'],prize:'זר פרחים'},
{name:'המגרש',words:['game','play','climb','stand','football','basketball'],bg:['#6bb9f0','#e2f3ff','#e58a4e','#c4632f'],prize:'סרט ספורט'},
{name:'החברים',words:['we','come','funny','father','children','beautiful'],bg:['#8d7be8','#ffd3e4','#6fc48e','#3f9468'],prize:'כתר'}
];
const WORDS=Object.fromEntries(ART.map(o=>{const[q,ok,s]=INFO[o.w];return[o.w,{...o,q,s,ok:ok.split(',')}]}));

/* A word the owner adds: an emoji on top, and the letters bent into one of these shapes below it */
const SHAPE={
ball:{m:disc(200,250,150,88)},
sign:{m:quad([50,186],[350,186],[350,316],[50,316]),back:c=>line('M110 316V356M290 316V356',c[2],18)},
flag:{m:(u,v)=>[mix(44,372,u),mix(188,312,v)+13*Math.sin(u*PI*2)],back:c=>line('M34 170V356',c[2],16)},
arch:{m:arc(36,364,a=>[180+74*a*a,296+44*a*a])},
cloud:{m:(u,v)=>{const x=mix(45,355,u),a=2*u-1;return[x+a**3*22*Math.sin(PI*v),mix(cloudTop(x)*.72+142,338,v)]}},
boat:{m:quad([28,196],[372,196],[312,316],[88,316]),back:()=>line('M20 338q30-18 60 0t60 0t60 0t60 0t60 0t60 0','#4aa8ee',12)}};
const make=(w,x)=>{const{m,back}=SHAPE[x.shape]||SHAPE.ball,h=Math.ceil(w.length/2);
  return{w,c:x.c,an:x.an||'',he:x.he,q:x.q,s:x.s,ok:[x.he],own:true,shape:x.shape,emoji:x.emoji||'',
    parts:w.length>6?[[w.slice(0,h),(u,v)=>m(u,v*.48)],[w.slice(h),(u,v)=>m(u,.52+v*.48)]]:[[w,m]],
    back:(back?back(x.c):'')+(x.emoji?`<text x="200" y="152" text-anchor="middle" style="font-size:138px">${String(x.emoji).replace(/[<>&]/g,'')}</text>`:'')}};

return{WORLDS,WORDS,make,step,mix};
})();
