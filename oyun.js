'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');
const NAMES=['avci-turuncu-on','avci-turuncu-on-balta','avci-turuncu-arka','avci-mavi-on','avci-mavi-arka','ayi-on','kamp-atesi','cadir','cam-agaci','kaya','cit','zincirli-kapi','et','et-tezgahi','depo'];
for(const c of ['gri','beyaz','siyah'])NAMES.push('kurt-'+c+'-on','kurt-'+c+'-arka');
for(const k of ['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'])NAMES.push('musteri-'+k+'-on','musteri-'+k+'-arka');
const IMG={};

// Dünya yerleşimi
const W=1800,H=2900;
const FIRE={x:900,y:2500};
const YARD1={x:900,y:1650,a:750,b:420}, YARD2={x:900,y:810,a:750,b:420};
const GATE1={x:900,y:2070}, GATE2={x:900,y:1230};
const STALL={x:560,y:1640}, STALL2={x:1240,y:860}, DEPOT={x:560,y:860}, HIRE={x:1200,y:1660};
const PRICE={stall:15,hunter:300,depot:400,stall2:500}, MEATPRICE=10, STALLMAX=40;

const KEY='snowwar.kayit';
const fresh=()=>({phase:0,pile:0,money:0,carry:0,paid:{stall:0,hunter:0,depot:0,stall2:0},stock:0,stock2:0,store:0,cash:0,cash2:0,time:Date.now()});
let S=fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.paid)S=Object.assign(fresh(),d)}catch(e){}
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const has=k=>S.paid[k]>=PRICE[k];
const hero={x:FIRE.x,y:FIRE.y+170,hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0};
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunter=null,T=0,reveal=S.phase>0?1:0,reveal2=has('hunter')?1:0,paused=true,tick=0;
const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p)=>Math.abs(p.x-Y.x)/Y.a+Math.abs(p.y-Y.y)/Y.b<1;
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});

// Çitlerden yalnızca kapılardan geçilir
function blocked(o,n){
  for(const [Y,gates] of [[YARD1,[GATE1].concat(has('hunter')?[GATE2]:[])],[YARD2,has('hunter')?[GATE2]:[]]]){
    if(inside(Y,o)!==inside(Y,n)&&!gates.some(g=>dist(g,n)<150))return true;
  }
  return false;
}
function canStand(p){
  if(p.x<60||p.x>W-60||p.y<120||p.y>H-40)return false;
  if(S.phase===0&&dist(p,FIRE)>430)return false;
  if(!has('hunter')&&p.y<GATE2.y)return false;
  return dist(p,FIRE)>85;
}
function move(o,dx,dy){
  const tries=[[dx,dy],[dx,0],[0,dy]];
  if(dist(o,FIRE)<130)tries.push([(o.x<FIRE.x?-1:1)*Math.hypot(dx,dy),0]); // ateşin etrafından kay
  for(const [mx,my] of tries){
    const n={x:o.x+mx,y:o.y+my};
    if(Math.hypot(mx,my)>Math.hypot(dx,dy)*.25&&canStand(n)&&!blocked(o,n)){o.x=n.x;o.y=n.y;return true}
  }
  return false;
}
// Hedef başka bir alandaysa önce kapıya yürü
function route(from,to){
  const reg=p=>inside(YARD2,p)?2:inside(YARD1,p)?1:0;   // 0: kamp tarafı
  const a=reg(from),b=reg(to);
  if(a===b)return to;
  const up=b>a, G=[GATE1,GATE2][up?a:a-1], s=up?1:-1;
  const near={x:G.x,y:G.y+70*s},far={x:G.x,y:G.y-70*s};
  return dist(from,near)>60&&dist(from,G)>100?near:far;
}
function walkTo(o,to,speed,dt){
  const w=route(o,to),d=dist(o,w);
  if(d<6)return dist(o,to)<12;
  const s=Math.min(d,speed*dt),dx=(w.x-o.x)/d*s,dy=(w.y-o.y)/d*s;
  o.x+=dx;o.y+=dy;face(o,dx,dy);o.walk+=dt*11;return false;
}
function face(o,dx,dy){if(Math.abs(dx)>.2)o.face=dx>0?-1:1;if(Math.abs(dy)>.2)o.back=dy<0}

function spawnWolf(){
  const r=Math.random(), type=S.phase>=2&&r<.1?'siyah':r<.22?'beyaz':'gri';
  let p,n=0;
  do{p={x:rand(330,1470),y:rand(2180,2820)};n++}while(n<40&&(dist(p,FIRE)<230||dist(p,FIRE)>(S.phase?900:400)||dist(p,hero)<260));
  wolves.push({x:p.x,y:p.y,type,hp:type==='siyah'?7:3,max:type==='siyah'?7:3,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function killWolf(w){
  wolves.splice(wolves.indexOf(w),1);
  const n=w.type==='siyah'?5:w.type==='beyaz'?4:2;
  for(let i=0;i<n;i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0});
}
const cap=()=>10;
function fly(a,b,img){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,img:img||'et'})}

// Girdi: ekranda sürükle
const stick={id:null,x:0,y:0,dx:0,dy:0},keys={};
cv.addEventListener('pointerdown',e=>{if(stick.id!==null)return;stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY;stick.dx=stick.dy=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d}stick.dx=dx/m;stick.dy=dy/m});
const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.dx=stick.dy=0}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('keydown',e=>keys[e.key]=1);addEventListener('keyup',e=>keys[e.key]=0);

const prints=[];let stepT=0,foot=1;
function update(dt){
  for(const p of prints)p.life-=dt;while(prints[0]&&prints[0].life<=0)prints.shift();
  T+=dt;
  // ana karakter
  let dx=stick.dx+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),dy=stick.dy+(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  const m=Math.hypot(dx,dy);
  if(m>.15){const k=Math.max(1,m);if(move(hero,dx/k*300*dt,dy/k*300*dt)){hero.walk+=dt*11;stepT-=dt;if(stepT<=0){stepT=.28;foot*=-1;prints.push({x:hero.x+foot*16,y:hero.y-2,life:3})}}face(hero,dx,dy)}
  hero.cool-=dt;hero.atk=Math.max(0,hero.atk-dt);hero.hurt=Math.max(0,hero.hurt-dt);
  const target=wolves.find(w=>dist(w,hero)<125);
  if(target&&hero.cool<=0){
    hero.cool=.45;hero.atk=.22;target.hp--;target.hit=.15;face(hero,target.x-hero.x,target.y-hero.y);
    if(target.hp<=0)killWolf(target);
  }
  if(!wolves.some(w=>dist(w,hero)<260))hero.hp=Math.min(100,hero.hp+14*dt);
  // kurtlar
  const want=S.phase===0?5:7;
  tick-=dt;if(wolves.length<want&&tick<=0){spawnWolf();tick=1.1}
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    const d=dist(w,hero),chase=d<240&&!inside(YARD1,hero)&&dist(hero,FIRE)>150;
    let to=null,speed=55;
    if(chase){to=hero;speed=125}
    else{if(!w.to||dist(w,w.to)<20||Math.random()<dt*.2)w.to={x:w.x+rand(-150,150),y:w.y+rand(-110,110)};to=w.to}
    const l=dist(w,to);
    if(l>(chase?80:8)){
      const n={x:w.x+(to.x-w.x)/l*speed*dt,y:w.y+(to.y-w.y)/l*speed*dt};
      if(!inside(YARD1,n)&&n.y>2000&&n.y<H-60&&n.x>200&&n.x<W-200&&dist(n,FIRE)>150){face(w,n.x-w.x,n.y-w.y);w.x=n.x;w.y=n.y;w.walk+=dt*(chase?12:6)}else w.to=null;
    }
    if(chase&&d<100&&w.bite<=0){
      w.bite=1.4;hero.hp-=w.type==='siyah'?16:8;hero.hurt=.3;
      if(hero.hp<=0){hero.hp=100;hero.x=FIRE.x;hero.y=FIRE.y+170;if(S.carry)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.carry=0;w.to=null}
    }
  }
  // etleri topla
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S.carry<cap()&&dist(d,hero)<110){fly(d,hero);S.carry++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  deliver(dt);
  workers(dt);
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>0)reveal=Math.min(1,reveal+dt/2.5);
  if(has('hunter'))reveal2=Math.min(1,reveal2+dt/2.5);
}

let act=0,payT=0;
function pay(key,at,dt){
  if(has(key)||dist(hero,at)>110)return;
  payT-=dt;if(payT>0)return;payT=.05;
  if(key==='stall'){
    if(!S.carry)return;S.carry--;S.paid.stall++;fly(hero,at);
    if(has('stall')){S.stock=Math.min(STALLMAX,S.pile);S.pile=0;say(at.x,at.y-200,'Tezgâh açıldı!');save()}
  }else{
    const v=Math.min(10,S.money,PRICE[key]-S.paid[key]);if(!v)return;S.money-=v;S.paid[key]+=v;
    if(has(key)){say(at.x,at.y-200,key==='hunter'?'Avcı işe başladı! Yeni alan açıldı':key==='depot'?'Depo açıldı!':'İkinci tezgâh açıldı!');save()}
  }
}
function deliver(dt){
  act-=dt;
  if(S.phase===0){
    if(S.carry&&dist(hero,FIRE)<200&&act<=0){act=.07;S.carry--;S.pile++;fly(hero,{x:FIRE.x-150,y:FIRE.y+40});
      if(S.pile>=20){S.phase=1;say(hero.x,hero.y-200,'Sis dağılıyor!');save()}}
    return;
  }
  if(S.phase===1){if(inside(YARD1,hero)&&hero.y<GATE1.y-60){S.phase=2;save()}return}
  if(!has('stall')){pay('stall',STALL,dt);return}
  for(const [at,key,open] of [[STALL,'stock',true],[STALL2,'stock2',has('stall2')],[DEPOT,'store',has('depot')]]){
    if(open&&S.carry&&dist(hero,at)<170&&act<=0&&(key==='store'||S[key]<STALLMAX)){act=.07;S.carry--;S[key]++;fly(hero,at)}
  }
  if(!has('hunter'))pay('hunter',HIRE,dt);
  else{pay('depot',DEPOT,dt);if(has('depot'))pay('stall2',STALL2,dt)}
  for(const [at,key] of [[STALL,'cash'],[STALL2,'cash2']]){
    if(S[key]>0&&dist(hero,cashAt(at))<120){S.money+=S[key];say(hero.x,hero.y-190,'+'+S[key]);S[key]=0;save()}
  }
}
const cashAt=s=>({x:s.x+(s===STALL?225:-225),y:s.y+90});

const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
let custT=0,restockT=0;
function workers(dt){
  // müşteriler
  custT-=dt;
  if(has('stall')&&custT<=0){
    custT=rand(1.2,2.2);
    const stalls=has('stall2')?[0,1]:[0],n=stalls[Math.random()*stalls.length|0];
    if(customers.filter(c=>c.n===n&&c.state!==2).length<4)customers.push({x:GATE1.x+rand(-30,30),y:GATE1.y+120,n,kind:KINDS[Math.random()*4|0],state:0,want:1+(Math.random()*3|0),wait:0,face:1,back:true,walk:0});
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    const st=c.n?STALL2:STALL,key=c.n?'stock2':'stock';
    if(c.state===2){if(walkTo(c,{x:GATE1.x,y:GATE1.y+160},150,dt))c.gone=true;continue}
    const i=customers.filter(o=>o.n===c.n&&o.state!==2).indexOf(c);
    const there=walkTo(c,{x:st.x+(c.n?-30:30)+i*(c.n?-35:35),y:st.y+150+i*75},150,dt);
    if(there&&i===0){
      c.back=true;c.wait+=dt;
      if(c.wait>.6&&S[key]>0){
        const q=Math.min(c.want,S[key]);S[key]-=q;S[c.n?'cash2':'cash']+=q*MEATPRICE;fly(st,c);c.state=2;
      }
    }
  }
  customers=customers.filter(c=>!c.gone);
  // depo boşalan tezgâhı doldurur
  restockT-=dt;
  if(has('depot')&&restockT<=0){
    restockT=.4;
    for(const [s,key,open] of [[STALL,'stock',true],[STALL2,'stock2',has('stall2')]])
      if(open&&S.store>0&&S[key]<10){S.store--;S[key]++;fly(DEPOT,s)}
  }
  // yardımcı avcı
  if(has('hunter')){
    if(!hunter)hunter={x:HIRE.x,y:HIRE.y,carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0};
    const h=hunter;h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    if(h.carry>=6)h.state=1;
    if(h.state===0){
      const w=wolves.filter(w=>w.type!=='siyah').sort((a,b)=>dist(a,h)-dist(b,h))[0];
      const d=drops.filter(d=>dist(d,h)<200)[0];
      if(d){if(walkTo(h,d,190,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry++}}
      else if(w){if(dist(h,w)>100)walkTo(h,w,190,dt);else if(h.cool<=0){h.cool=.8;h.atk=.22;w.hp--;w.hit=.15;if(w.hp<=0)killWolf(w)}}
    }else{
      const dest=has('depot')&&S.stock>=10?DEPOT:STALL;
      if(walkTo(h,{x:dest.x+60,y:dest.y+90},190,dt)){
        if(dest===DEPOT)S.store+=h.carry;else S.stock=Math.min(STALLMAX,S.stock+h.carry);
        fly(h,dest);h.carry=0;h.state=0;
      }
    }
  }
}

// ---------- Çizim ----------
let VW=0,VH=0,scale=1,dpr=1;const cam={x:FIRE.x,y:FIRE.y};
function resize(){dpr=Math.min(2,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;cv.width=VW*dpr;cv.height=VH*dpr;scale=Math.min(VW/800,VH/1050)}
addEventListener('resize',resize);resize();
function shadow(x,y,r){ctx.fillStyle='rgba(40,70,110,.22)';ctx.beginPath();ctx.ellipse(x,y,r,r*.36,0,0,7);ctx.fill()}
// phase verilirse bacaklar ayrı çizilip sırayla kaldırılır (adım atma)
function sprite(name,x,y,h,flip,tilt,squash,phase,lift){
  const im=IMG[name];if(!im||!im.width)return;const w=h*im.width/im.height;
  ctx.save();ctx.translate(x,y);if(tilt)ctx.rotate(tilt);ctx.scale(flip?-1:1,squash||1);
  if(phase===undefined)ctx.drawImage(im,-w/2,-h,w,h);
  else{
    const cut=.64,iw=im.width,ih=im.height,leg=h*(1-cut),bob=-Math.abs(Math.cos(phase))*h*.045;
    for(const side of [0,1]){
      const p=phase+side*Math.PI,up=Math.max(0,Math.sin(p))*h*lift;
      // her bacak kalçadan öne arkaya sallanır ve ileri giderken yerden kalkar
      ctx.save();ctx.translate(side?w*.16:-w*.16,-leg-up);ctx.rotate(Math.cos(p)*.34);
      ctx.drawImage(im,side*iw/2,ih*cut,iw/2,ih*(1-cut),side?-w*.16:-w*.34,0,w/2,leg);
      ctx.restore();
    }
    // gövde bacakların üstüne biner, ek yeri görünmez
    ctx.drawImage(im,0,0,iw,ih*(cut+.05),-w/2,-h+bob,w,h*(cut+.05));
  }
  ctx.restore();
}
function prop(name,x,y,w,flip){const im=IMG[name];if(!im||!im.width)return;const h=w*im.height/im.width;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore()}
function person(o,front,back,h,moving){
  const swing=o.atk>0?Math.sin(o.atk/.22*Math.PI):0,dir=o.face>0?-1:1;
  shadow(o.x,o.y,h*.25);
  const lean=swing?dir*swing*.2:moving?dir*.07+Math.sin(o.walk)*.07:0;
  sprite(o.back?back:front,o.x+dir*swing*22,o.y,h,o.face<0,lean,moving?1:1+Math.sin(T*2.4+o.x)*.012,moving?o.walk:undefined,.13);
  if(o.atk>0){const k=1-o.atk/.22,s=o.face>0?-1:1;ctx.strokeStyle='rgba(255,255,255,'+(1-k)+')';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();const a=s>0?-1.4+k*2:4.54-k*2;ctx.arc(o.x+s*40,o.y-70,75,a-s*.8,a,s<0);ctx.stroke()}
}
function stack(x,y,n){for(let i=0;i<Math.min(n,10);i++)prop('et',x+(i%2?3:-3),y-i*8,38,i%2)}
function pad(at,label,have,need,unit){
  ctx.save();ctx.translate(at.x,at.y);
  ctx.fillStyle='rgba(255,255,255,.65)';ctx.strokeStyle='#e8702a';ctx.lineWidth=7;ctx.setLineDash([18,12]);
  ctx.beginPath();ctx.roundRect(-105,-70,210,140,22);ctx.fill();ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='rgba(232,112,42,.3)';ctx.beginPath();ctx.roundRect(-105,70-140*have/need,210,140*have/need,8);ctx.fill();
  ctx.fillStyle='#1b2a44';ctx.textAlign='center';ctx.font='800 32px system-ui';ctx.fillText(label,0,-12);ctx.fillText(unit+' '+(need-have),0,36);ctx.restore();
}
function badge(x,y,t){ctx.font='800 30px system-ui';ctx.textAlign='center';const w=ctx.measureText(t).width+28;ctx.fillStyle='rgba(20,32,56,.85)';ctx.beginPath();ctx.roundRect(x-w/2,y-30,w,42,21);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,x,y)}

const deco=[];
(function(){let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let y=200;y<H;y+=165){deco.push(['cam-agaci',20+r()*120,y+r()*60,170+r()*50]);deco.push(['cam-agaci',W-20-r()*120,y+80+r()*60,170+r()*50])}
  for(const [x,y] of [[260,2130],[1540,2150],[300,2860],[1500,2850],[230,1260],[1570,1250],[250,2420],[1580,2480]])deco.push(['kaya',x,y,150]);
})();
const dots=[];for(let i=0;i<500;i++)dots.push([Math.random()*W,Math.random()*H,2+Math.random()*5]);
function fence(list,Y,gates){
  const v=[{x:Y.x,y:Y.y-Y.b},{x:Y.x+Y.a,y:Y.y},{x:Y.x,y:Y.y+Y.b},{x:Y.x-Y.a,y:Y.y}];
  for(let e=0;e<4;e++){const a=v[e],b=v[(e+1)%4],n=6;
    for(let i=0;i<n;i++){const p={x:a.x+(b.x-a.x)*(i+.5)/n,y:a.y+(b.y-a.y)*(i+.5)/n};
      if(gates.some(g=>dist(g,p)<120))continue;
      // resim sağa doğru alçalır; diğer kenarlarda aynalanır
      const flip=(b.x-a.x)*(b.y-a.y)<0;
      list.push({y:p.y+28,f:()=>prop('cit',p.x,p.y+62,150,flip)});}
  }
}

function draw(){
  cam.x+=(hero.x-cam.x)*.12;cam.y+=(hero.y-60-cam.y)*.12;
  const hw=VW/scale/2,hh=VH/scale/2;
  const cx=hw*2>=W?W/2:Math.max(hw,Math.min(W-hw,cam.x)),cy=Math.max(hh,Math.min(H-hh+60,cam.y));
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#dfeaf7';ctx.fillRect(0,0,VW,VH);
  ctx.translate(VW/2,VH/2);ctx.scale(scale,scale);ctx.translate(-cx,-cy);
  ctx.fillStyle='#fff';for(const [x,y,r] of dots){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
  // yol ve alan zemini
  if(S.phase>0){ctx.fillStyle='rgba(170,140,110,.22)';
    for(const Y of [YARD1].concat(has('hunter')?[YARD2]:[])){ctx.beginPath();ctx.moveTo(Y.x,Y.y-Y.b);ctx.lineTo(Y.x+Y.a,Y.y);ctx.lineTo(Y.x,Y.y+Y.b);ctx.lineTo(Y.x-Y.a,Y.y);ctx.fill()}
    ctx.fillRect(GATE1.x-55,GATE1.y-200,110,FIRE.y-GATE1.y+60);
  }
  if(S.phase>=2){
    if(!has('stall'))pad(STALL,'Tezgâh',S.paid.stall,PRICE.stall,'🥩');
    else if(!has('hunter'))pad(HIRE,'Avcı tut',S.paid.hunter,PRICE.hunter,'💰');
    if(has('hunter')){
      if(!has('depot'))pad(DEPOT,'Depo',S.paid.depot,PRICE.depot,'💰');
      else if(!has('stall2'))pad(STALL2,'Tezgâh 2',S.paid.stall2,PRICE.stall2,'💰');
    }
  }
  for(const p of prints){ctx.fillStyle='rgba(90,120,165,'+(.22*Math.min(1,p.life))+')';ctx.beginPath();ctx.ellipse(p.x,p.y,10,6,0,0,7);ctx.fill()}
  const list=[];
  for(const [n,x,y,w] of deco)list.push({y,f:()=>{shadow(x,y-6,w*.3);prop(n,x,y,n==='kaya'?w:w*.65)}});
  list.push({y:FIRE.y+40,f:()=>{prop('kamp-atesi',FIRE.x,FIRE.y+80+Math.sin(T*9)*1.5,230)}});
  list.push({y:FIRE.y-60,f:()=>prop('cadir',FIRE.x-260,FIRE.y+10,270)});
  if(S.phase===0||(S.phase>=1&&!has('stall')&&S.pile))list.push({y:FIRE.y+60,f:()=>{stack(FIRE.x-150,FIRE.y+75,Math.ceil(S.pile/2));stack(FIRE.x-100,FIRE.y+95,Math.floor(S.pile/2));if(S.pile)badge(FIRE.x-125,FIRE.y+135,S.pile+'/20')}});
  if(S.phase>0){
    fence(list,YARD1,[GATE1,GATE2]);
    if(!has('hunter'))list.push({y:GATE2.y+10,f:()=>prop('zincirli-kapi',GATE2.x,GATE2.y+60,250)});
    else fence(list,YARD2,[GATE2]);
  }
  for(const [s,key,cash,open] of [[STALL,'stock','cash',has('stall')],[STALL2,'stock2','cash2',has('stall2')]]){
    if(!open)continue;
    list.push({y:s.y+30,f:()=>{shadow(s.x,s.y+30,170);prop('et-tezgahi',s.x,s.y+80,340,s===STALL2);badge(s.x,s.y-230,'🥩 '+S[key])}});
    if(S[cash]>0){const c=cashAt(s);list.push({y:c.y,f:()=>{for(let i=0;i<Math.min(8,Math.ceil(S[cash]/30));i++){ctx.fillStyle='#4caf6a';ctx.strokeStyle='#1f6b3a';ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(c.x-32,c.y-18-i*11,64,30,6);ctx.fill();ctx.stroke()}badge(c.x,c.y+52,'💰 '+S[cash])}})}
  }
  if(has('depot'))list.push({y:DEPOT.y+30,f:()=>{shadow(DEPOT.x,DEPOT.y+30,180);prop('depo',DEPOT.x,DEPOT.y+85,370);badge(DEPOT.x,DEPOT.y-260,'🥩 '+S.store)}});
  for(const d of drops)list.push({y:d.y,f:()=>{const j=d.t<.35?Math.sin(d.t/.35*Math.PI)*40:0;shadow(d.x,d.y,28);prop('et',d.x,d.y+10-j,62)}});
  for(const w of wolves)list.push({y:w.y,f:()=>{const h=w.type==='siyah'?185:150,st=Math.sin(w.walk);shadow(w.x,w.y,h*.32);const go=Math.abs(w.x-(w.px??w.x))+Math.abs(w.y-(w.py??w.y))>.05;w.px=w.x;w.py=w.y;
    ctx.save();if(w.hit>0)ctx.globalAlpha=.55;sprite('kurt-'+w.type+(w.back?'-arka':'-on'),w.x,w.y,h,w.face<0,go?st*.025:0,go?1:1+Math.sin(T*2+w.max+w.y*.01)*.012,go?w.walk:undefined,.1);ctx.restore();
    if(w.hp<w.max){ctx.fillStyle='#1b2a44';ctx.fillRect(w.x-45,w.y-h-18,90,12);ctx.fillStyle='#e5484d';ctx.fillRect(w.x-43,w.y-h-16,86*w.hp/w.max,8)}}});
  for(const c of customers)list.push({y:c.y,f:()=>person(c,'musteri-'+c.kind+'-on','musteri-'+c.kind+'-arka',165,c.moving)});
  if(hunter)list.push({y:hunter.y,f:()=>{const go=Math.abs(hunter.x-(hunter.px??hunter.x))+Math.abs(hunter.y-(hunter.py??hunter.y))>.05;hunter.px=hunter.x;hunter.py=hunter.y;person(hunter,'avci-mavi-on','avci-mavi-arka',165,go);stack(hunter.x-hunter.face*-45,hunter.y-80,hunter.carry)}});
  list.push({y:hero.y,f:()=>{ctx.save();if(hero.hurt>0)ctx.globalAlpha=.6;
    const moving=Math.hypot(stick.dx,stick.dy)>.15||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
    if(!hero.back)stack(hero.x+(hero.face>0?55:-55),hero.y-70,S.carry);
    person(hero,'avci-turuncu-on-balta','avci-turuncu-arka',185,moving);
    if(hero.back)stack(hero.x,hero.y-55,S.carry);ctx.restore()}});
  list.sort((a,b)=>a.y-b.y);for(const o of list)o.f();
  for(const f of flies){const t=f.t,x=f.a.x+(f.b.x-f.a.x)*t,y=f.a.y+(f.b.y-f.a.y)*t-Math.sin(t*Math.PI)*90;prop(f.img,x,y+25,52)}
  // sis
  const FOG='205,218,236';
  if(reveal<1){const r=470+reveal*reveal*3000;
    const g=ctx.createRadialGradient(FIRE.x,FIRE.y,r*.78,FIRE.x,FIRE.y,r+60);g.addColorStop(0,'rgba('+FOG+',0)');g.addColorStop(1,'rgba('+FOG+',1)');
    ctx.fillStyle=g;ctx.fillRect(cx-hw-20,cy-hh-20,hw*2+40,hh*2+40)}
  if(reveal2<1){const e=GATE2.y-60;const g=ctx.createLinearGradient(0,e-260,0,e);g.addColorStop(0,'rgba('+FOG+','+(1-reveal2)+')');g.addColorStop(1,'rgba('+FOG+',0)');
    ctx.fillStyle=g;ctx.fillRect(0,-100,W,e+100)}
  for(const t of texts)badge(t.x,t.y-(1.6-t.life)*40,t.t);
  // görev oku
  const goal=goalPoint();
  if(goal&&dist(hero,goal)>220){const a=Math.atan2(goal.y-hero.y,goal.x-hero.x);ctx.save();ctx.translate(hero.x+Math.cos(a)*150,hero.y-70+Math.sin(a)*150);ctx.rotate(a);
    ctx.fillStyle='#e8702a';ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(30,0);ctx.lineTo(-18,-24);ctx.lineTo(-6,0);ctx.lineTo(-18,24);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()}
  // kumanda
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(stick.id!==null){ctx.lineWidth=3;ctx.strokeStyle='rgba(27,42,68,.35)';ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(stick.x,stick.y,55,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(232,112,42,.85)';ctx.beginPath();ctx.arc(stick.x+stick.dx*55,stick.y+stick.dy*55,24,0,7);ctx.fill()}
}
function goalPoint(){
  if(S.phase===0)return S.carry>=Math.min(cap(),20-S.pile)?FIRE:null;
  if(S.phase===1)return {x:GATE1.x,y:GATE1.y-150};
  if(!has('stall'))return S.carry?STALL:FIRE;
  if(!has('hunter'))return S.cash>0?cashAt(STALL):S.money>=PRICE.hunter-S.paid.hunter?HIRE:null;
  if(!has('depot'))return S.money>=PRICE.depot-S.paid.depot?DEPOT:null;
  if(!has('stall2'))return S.money>=PRICE.stall2-S.paid.stall2?STALL2:null;
  return null;
}
function taskText(){
  if(S.phase===0)return 'Görev: 20 et topla ('+S.pile+'/20)'+(S.carry?' · ateşe bırak':'');
  if(S.phase===1)return 'Sis açıldı! Çitli alana gir';
  if(!has('stall'))return 'Kurt avla, eti tezgâh yerine götür';
  if(!has('hunter'))return 'Para kazan, yardımcı avcı tut ('+PRICE.hunter+')';
  if(!has('depot'))return 'Yeni alanda depoyu aç';
  if(!has('stall2'))return 'İkinci tezgâhı aç';
  return 'Bölüm 1 tamam! Devamı yakında';
}
const hud={};
function setText(id,v){if(hud[id]!==v){hud[id]=v;$(id).textContent=v}}

let last=0,saveT=0;
function loop(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!paused&&!document.hidden){update(dt);saveT+=dt;if(saveT>3){saveT=0;save()}}
  draw();
  setText('money',String(S.money));setText('carry',S.carry+'/'+cap());setText('hp',String(Math.ceil(hero.hp)));setText('task',taskText());
  requestAnimationFrame(loop);
}

// Oyun kapalıyken avcı çalışır (en çok 2 saat)
function offline(){
  if(!has('hunter'))return;
  const sec=Math.min(7200,(Date.now()-S.time)/1000);if(!(sec>60))return;
  const earn=Math.floor(sec/20)*MEATPRICE;S.cash+=earn;say(hero.x,hero.y-220,'Sen yokken '+earn+' para birikti');save();
}
const NEWSKEY='snowwar.yenilik3';
let seen=null;try{seen=localStorage.getItem(NEWSKEY)}catch(e){}
function showNews(){paused=true;$('menu').classList.remove('on');$('news').classList.add('on')}
$('newsOk').onclick=()=>{$('news').classList.remove('on');paused=false;try{localStorage.setItem(NEWSKEY,'1')}catch(e){}};
$('menuBtn').onclick=()=>{paused=true;$('menu').classList.add('on')};
$('resume').onclick=()=>{paused=false;$('menu').classList.remove('on')};
$('showNews').onclick=showNews;
let sure=false;
$('reset').onclick=()=>{if(!sure){sure=true;$('reset').textContent='Emin misin? Bir daha dokun';return}resetting=true;try{localStorage.removeItem(KEY)}catch(e){}location.reload()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
addEventListener('pagehide',save);

Promise.all(NAMES.map(n=>new Promise(r=>{const i=new Image();i.onload=i.onerror=r;i.src='img/'+n+'.webp';IMG[n]=i}))).then(()=>{
  offline();if(seen)paused=false;else showNews();requestAnimationFrame(loop);
});
