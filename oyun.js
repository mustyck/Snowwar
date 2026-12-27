'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');

// Dünya yerleşimi: kare avlular kuzeye doğru büyür, güneyde av sahası
const W=3000,H=3800;
const FIRE={x:1500,y:3050};
const YARD1={x:1500,y:2250,a:600,b:350}, YARD2={x:1500,y:1500,a:600,b:400}, YARD3={x:1500,y:650,a:600,b:450}; // a,b: yarı en, yarı boy
const GATE1={x:1500,y:2600}, GATE2={x:1500,y:1900}, GATE3={x:1500,y:1100};
const STALL={x:1150,y:2150}, STALL2={x:1850,y:1480}, DEPOT={x:1150,y:1360}, HIRE={x:1850,y:2150};
const BELT={x:1500,y:1650}, CASHIER={x:1850,y:2420}, BEAR={x:1500,y:1290};
const PRICE={stall:15,hunter:300,cashier:400,depot:500,belt:600,stall2:700,bear:900};
// köşe kuleleri: hangi aşamadan sonra alınabilir
const TOWERS=[{x:900,y:2600,px:1030,py:2500,need:'cashier'},{x:2100,y:2600,px:1970,py:2500,need:'cashier'},
  {x:900,y:1100,px:1030,py:1220,need:'depot'},{x:2100,y:1100,px:1970,py:1220,need:'depot'},
  {x:900,y:200,px:1030,py:330,need:'bear'},{x:2100,y:200,px:1970,py:330,need:'bear'}];
const MAXHUNTER=20;

const KEY='snowwar.kayit3';
// satışta durulacak yer; tezgâhtar tutulunca orada o durur
const sellSpot=s=>({x:s.x+(s===STALL?175:-175),y:s.y+10});
const manned=s=>has('cashier')||dist(hero,sellSpot(s))<130;
const fresh=()=>({phase:0,pile:0,money:0,carry:0,paid:{stall:0,hunter:0,depot:0,stall2:0,belt:0,cashier:0,bear:0},extra:0,extraPaid:0,towers:[0,0,0,0,0,0],towerPaid:[0,0,0,0,0,0],up:{weapon:1,cap:1,speed:1,belt:1},stock:0,stock2:0,store:0,cash:0,cash2:0,time:Date.now()});
let S=fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.paid){S=Object.assign(fresh(),d);S.paid=Object.assign(fresh().paid,d.paid);S.up=Object.assign(fresh().up,d.up)}}catch(e){}
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const has=k=>S.paid[k]>=PRICE[k];
const hero={x:FIRE.x,y:FIRE.y+170,hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0};
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunters=[],T=0,reveal=S.phase>0?1:0,northY=fogEdge(),paused=true,tick=0;
const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p)=>Math.abs(p.x-Y.x)<Y.a&&Math.abs(p.y-Y.y)<Y.b;
function fogEdge(){return !has('cashier')?GATE2.y-30:!has('bear')?GATE3.y-30:-500}
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});

// Çitlerden yalnızca kapılardan geçilir
function blocked(o,n){
  const g1=[GATE1].concat(has('cashier')?[GATE2]:[]), g2=(has('cashier')?[GATE2]:[]).concat(has('bear')?[GATE3]:[]), g3=has('bear')?[GATE3]:[];
  for(const [Y,gates] of [[YARD1,g1],[YARD2,g2],[YARD3,g3]])
    if(inside(Y,o)!==inside(Y,n)&&!gates.some(g=>dist(g,n)<150))return true;
  return false;
}
function canStand(p){
  if(p.x<60||p.x>W-60||p.y<120||p.y>H-40)return false;
  if(S.phase===0&&dist(p,FIRE)>430)return false;
  if(!has('cashier')&&p.y<GATE2.y)return false;
  if(!has('bear')&&p.y<GATE3.y)return false;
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
  const reg=p=>inside(YARD3,p)?3:inside(YARD2,p)?2:inside(YARD1,p)?1:0;   // 0: kamp tarafı
  const a=reg(from),b=reg(to);
  if(a===b)return to;
  const up=b>a, G=[GATE1,GATE2,GATE3][up?a:a-1], s=up?1:-1;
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

function spawnBear(){
  let p,n=0;do{p={x:rand(1000,2000),y:rand(330,950)};n++}while(n<40&&dist(p,hero)<300);
  wolves.push({x:p.x,y:p.y,type:'ayi',hp:14,max:14,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function spawnWolf(){
  const r=Math.random(), type=S.phase>=2&&r<.1?'siyah':r<.22?'beyaz':'gri';
  let p,n=0;
  do{p={x:rand(650,2350),y:rand(2700,3600)};n++}while(n<40&&(dist(p,FIRE)<230||(!S.phase&&dist(p,FIRE)>400)||dist(p,hero)<260));
  wolves.push({x:p.x,y:p.y,type,hp:type==='siyah'?7:3,max:type==='siyah'?7:3,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function killWolf(w){
  wolves.splice(wolves.indexOf(w),1);
  const n=w.type==='ayi'?8:w.type==='siyah'?5:w.type==='beyaz'?4:2;ses('kill');burst(w.x,w.y-50,'#b91c1c',10);
  for(let i=0;i<n;i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0});
}
const cap=()=>10+5*(S.up.cap-1);
const damage=()=>1+.5*(S.up.weapon-1), coolDown=()=>Math.max(.22,.45-.03*(S.up.weapon-1)), pace=()=>300+28*(S.up.speed-1);
let shake=0,parts=[];
function burst(x,y,color,n){for(let i=0;i<n;i++){const a=rand(0,7),v=rand(80,260);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,color,life:rand(.3,.55)})}}
function fly(a,b,img){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,img:img||'et'})}

// Girdi: ekranda sürükle
const stick={id:null,x:0,y:0,dx:0,dy:0},keys={};
cv.addEventListener('pointerdown',e=>{if(stick.id!==null)return;stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY;stick.dx=stick.dy=stick.sx=stick.sy=0;sesAc();try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d}stick.sx=dx/m;stick.sy=dy/m;stick.dx=stick.sx;stick.dy=stick.sy});
const up=e=>{if(e.pointerId===stick.id){stick.id=null;stick.dx=stick.dy=stick.sx=stick.sy=0}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('keydown',e=>keys[e.key]=1);addEventListener('keyup',e=>keys[e.key]=0);

const prints=[];let stepT=0,foot=1;
function update(dt){
  for(const p of prints)p.life-=dt;while(prints[0]&&prints[0].life<=0)prints.shift();
  T+=dt;
  // ana karakter
  let dx=stick.dx+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),dy=stick.dy+(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  const m=Math.hypot(dx,dy);
  if(m>.15){const k=Math.max(1,m);if(move(hero,dx/k*pace()*dt,dy/k*pace()*dt)){hero.walk+=dt*11;stepT-=dt;if(stepT<=0){stepT=.28;foot*=-1;prints.push({x:hero.x+foot*16,y:hero.y-2,life:3})}}face(hero,dx,dy)}
  hero.cool-=dt;hero.atk=Math.max(0,hero.atk-dt);hero.hurt=Math.max(0,hero.hurt-dt);
  const target=wolves.find(w=>dist(w,hero)<125);
  if(target&&hero.cool<=0){
    hero.cool=coolDown();hero.atk=.22;target.hp-=damage();target.hit=.15;shake=7;ses('hit');burst(target.x,target.y-60,'#fff',5);say(target.x,target.y-150,'-'+Math.round(damage()*20));face(hero,target.x-hero.x,target.y-hero.y);
    if(target.hp<=0)killWolf(target);
  }
  if(!wolves.some(w=>dist(w,hero)<260))hero.hp=Math.min(100,hero.hp+14*dt);
  // kurtlar
  const bears=wolves.filter(w=>w.type==='ayi').length;
  if(has('bear')&&bears<4&&Math.random()<dt*.4)spawnBear();
  const want=(S.phase===0?5:7)+bears+Math.min(34,2*Math.max(0,hunterCount()-1));
  tick-=dt;if(wolves.length<want&&tick<=0){spawnWolf();tick=Math.max(.25,1.1-.08*hunterCount())}
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    const d=dist(w,hero),bear=w.type==='ayi',chase=d<240&&(bear?inside(YARD3,hero):hero.y>GATE1.y)&&dist(hero,FIRE)>150;
    let to=null,speed=55;
    if(chase){to=hero;speed=125}
    else{if(!w.to||dist(w,w.to)<20||Math.random()<dt*.2)w.to={x:w.x+rand(-150,150),y:w.y+rand(-110,110)};to=w.to}
    const l=dist(w,to);
    if(l>(chase?80:8)){
      const n={x:w.x+(to.x-w.x)/l*speed*dt,y:w.y+(to.y-w.y)/l*speed*dt};
      if(bear?inside(YARD3,n):(n.y>2650&&n.y<H-60&&n.x>500&&n.x<W-500&&dist(n,FIRE)>150)){face(w,n.x-w.x,n.y-w.y);w.x=n.x;w.y=n.y;w.walk+=dt*(chase?12:6)}else w.to=null;
    }
    if(chase&&d<100&&w.bite<=0){
      w.bite=1.4;hero.hp-=w.type==='ayi'?22:w.type==='siyah'?16:8;shake=10;hero.hurt=.3;
      if(hero.hp<=0){hero.hp=100;hero.x=FIRE.x;hero.y=FIRE.y+170;if(S.carry)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.carry=0;w.to=null}
    }
  }
  // etleri topla
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S.carry<cap()&&dist(d,hero)<110){fly(d,hero);ses('pick');S.carry++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  deliver(dt);
  towers(dt);
  workers(dt);
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);shake=Math.max(0,shake-dt*40);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>0)reveal=Math.min(1,reveal+dt/2.5);
  northY+=(fogEdge()-northY)*Math.min(1,dt*1.5);
}

let act=0,payT=0;
function pay(key,at,dt){
  if(has(key)||dist(hero,at)>110)return;
  payT-=dt;if(payT>0)return;payT=.05;
  if(key==='stall'){
    if(!S.carry)return;S.carry--;S.paid.stall++;fly(hero,at);ses('sell');
    if(has('stall')){ses('up');S.stock+=S.pile;S.pile=0;say(at.x,at.y-200,'Tezgâh açıldı!');save()}
  }else{
    const v=Math.min(Math.ceil(PRICE[key]/40),S.money,PRICE[key]-S.paid[key]);if(!v)return;S.money-=v;S.paid[key]+=v;ses('money');
    if(has(key))bought(at,{hunter:'Avcı işe başladı! Sen tezgâhta dur',cashier:'Tezgâhtar işe başladı! Yeni alan açıldı',depot:'Depo açıldı!',belt:'Bant çalışıyor!',stall2:'İkinci tezgâh açıldı!',bear:'Ayı bölgesi açıldı! Sis dağılıyor'}[key]);
  }
}
function bought(at,text){say(at.x,at.y-200,text);ses('up');burst(at.x,at.y-60,'#fbbf24',26);save()}
// tekrar tekrar alınanlar: ek avcı ve köşe kuleleri
const extraPrice=()=>Math.round(350*Math.pow(1.35,S.extra)/10)*10;
const towerPrice=()=>Math.round(500*Math.pow(1.35,S.towers.filter(Boolean).length)/10)*10;
function extraPads(){
  const list=[];if(!has('hunter'))return list;
  if(hunterCount()<MAXHUNTER)list.push({x:HIRE.x,y:HIRE.y,label:(hunterCount()+1)+'. Avcı',price:extraPrice(),paid:S.extraPaid,add(v){S.extraPaid+=v;if(S.extraPaid>=this.price){S.extra++;S.extraPaid=0;bought(this,hunterCount()+'. avcı işe başladı!')}}});
  TOWERS.forEach((t,i)=>{if(!S.towers[i]&&has(t.need))list.push({x:t.px,y:t.py,label:'Avcı kulesi',price:towerPrice(),paid:S.towerPaid[i],add(v){S.towerPaid[i]+=v;if(S.towerPaid[i]>=this.price){S.towers[i]=1;bought(this,'Avcı kulesi kuruldu!')}}})});
  return list;
}
function payExtra(p,dt){
  if(dist(hero,p)>100)return;
  payT-=dt;if(payT>0)return;payT=.05;
  const v=Math.min(Math.ceil(p.price/40),S.money,p.price-p.paid);if(v>0){S.money-=v;ses('money');p.add(v)}
}
// kuledeki okçu menzildeki hayvanı vurur, eti doğrudan işletmeye gider
const towerCool=[0,0,0,0,0,0];
function towers(dt){
  TOWERS.forEach((t,i)=>{
    if(!S.towers[i])return;towerCool[i]-=dt;if(towerCool[i]>0)return;
    const w=wolves.filter(w=>dist(w,t)<800).sort((a,b)=>dist(a,t)-dist(b,t))[0];if(!w)return;
    towerCool[i]=1;w.hp--;w.hit=.15;flies.push({a:{x:t.x,y:t.y},b:{x:w.x,y:w.y},t:0,arrow:true,h:3.4});
    if(w.hp<=0){wolves.splice(wolves.indexOf(w),1);const n=w.type==='ayi'?8:w.type==='siyah'?5:w.type==='beyaz'?4:2,key=has('belt')?'store':'stock';S[key]+=n;burst(w.x,w.y-50,'#b91c1c',8);say(w.x,w.y-120,'+'+n+' 🥩')}
  });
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
    if(open&&S.carry&&dist(hero,at)<200&&act<=0){act=.07;S.carry--;S[key]++;fly(hero,at);ses('sell')}
  }
  const nx=nextPad();if(nx)pay(nx[0],nx[1],dt);
  for(const p of extraPads())payExtra(p,dt);
  for(const [at,key] of [[STALL,'cash'],[STALL2,'cash2']]){
    if(S[key]>0&&dist(hero,cashAt(at))<120){S.money+=S[key];ses('money');say(hero.x,hero.y-190,'+'+S[key]);S[key]=0;save()}
  }
}
// sıradaki satın alınacak şey
const PADS=[['hunter',HIRE,'Avcı tut'],['cashier',CASHIER,'Tezgâhtar'],['depot',DEPOT,'Depo'],['belt',BELT,'Kayan bant'],['stall2',STALL2,'Tezgâh 2'],['bear',BEAR,'Ayı avı']];
const hunterCount=()=>has('hunter')?1+S.extra:0;
// ilerledikçe et daha pahalıya satılır
const meatPrice=()=>10+2*['cashier','depot','belt','stall2','bear'].filter(has).length;
const nextPad=()=>has('stall')?PADS.find(p=>!has(p[0])):null;
const PATH=[[DEPOT,GATE2,STALL],[DEPOT,BELT,STALL2]];
let belt=[],beltT=0,cashT=0;
function along(path,t){const L=path.slice(1).map((p,i)=>dist(p,path[i]));let d=t*L.reduce((a,b)=>a+b,0),i=0;
  while(i<L.length-1&&d>L[i])d-=L[i++];const a=path[i],b=path[i+1],k=Math.min(1,d/L[i]);return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}}
const cashAt=s=>({x:s.x+(s===STALL?225:-225),y:s.y+90});

const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
let custT=0;
function workers(dt){
  // müşteriler
  custT-=dt;
  if(has('stall')&&custT<=0){
    custT=rand(1.2,2.2)/(1+hunterCount()*.12);
    const stalls=has('stall2')?[0,1]:[0],n=stalls[Math.random()*stalls.length|0];
    if(customers.filter(c=>c.n===n&&c.state!==2).length<4)customers.push({x:GATE1.x+rand(-30,30),y:GATE1.y+120,n,kind:KINDS[Math.random()*4|0],state:0,want:1+(Math.random()*3|0)+(Math.random()*hunterCount()*.8|0),wait:0,face:1,back:true,walk:0});
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    const st=c.n?STALL2:STALL,key=c.n?'stock2':'stock';
    if(c.state===2){if(walkTo(c,{x:GATE1.x,y:GATE1.y+160},150,dt))c.gone=true;continue}
    const i=customers.filter(o=>o.n===c.n&&o.state!==2).indexOf(c);
    const there=walkTo(c,{x:st.x+(c.n?-30:30)+i*(c.n?-35:35),y:st.y+110+i*50},150,dt);
    if(there&&i===0){
      c.back=true;c.wait+=dt;
      if(c.wait>.6&&S[key]>0&&manned(st)){
        const q=Math.min(c.want,S[key]);S[key]-=q;S[c.n?'cash2':'cash']+=q*meatPrice();fly(st,c);c.state=2;ses('sell');say(st.x,st.y-190,'+'+q*meatPrice());
      }
    }
  }
  customers=customers.filter(c=>!c.gone);
  // depodaki eti tezgâhlara yalnız bant taşır
  beltT-=dt;
  if(has('belt')){
    if(beltT<=0){beltT=Math.max(.25,1-.15*(S.up.belt-1));
      for(const [n,key,open] of [[0,'stock',true],[1,'stock2',has('stall2')]])
        if(open&&S.store>0){S.store--;belt.push({n,t:0})}}
    for(const b of belt){const P=PATH[b.n],len=P.slice(1).reduce((a,p,i)=>a+dist(p,P[i]),0);b.t+=dt*(150+60*(S.up.belt-1))/len;
      if(b.t>=1)S[b.n?'stock2':'stock']++}
    belt=belt.filter(b=>b.t<1);
  }
  cashT-=dt;
  if(has('cashier')&&cashT<=0&&S.cash+S.cash2>0){cashT=1.5;S.money+=S.cash+S.cash2;S.cash=S.cash2=0;ses('money')}
  // yardımcı avcılar
  while(hunters.length<hunterCount())hunters.push({x:HIRE.x+hunters.length%5*40,y:HIRE.y,carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0});
  const taken=new Set(); // iki avcı aynı ete ya da kurda koşmasın
  for(const h of hunters){
    h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    if(h.carry>=15)h.state=1;
    if(h.state===0){
      const prey=wolves.filter(w=>w.type!=='ayi').sort((a,b)=>dist(a,h)-dist(b,h));
      const w=prey.find(w=>!taken.has(w))||prey[0];
      const d=drops.find(d=>!taken.has(d)&&dist(d,h)<200);
      if(d){taken.add(d);if(walkTo(h,d,190,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry=Math.min(15,h.carry+1)}}
      else if(w){taken.add(w);if(dist(h,w)>100)walkTo(h,w,190,dt);else if(h.cool<=0){h.cool=.8;h.atk=.22;w.hp--;w.hit=.15;if(w.hp<=0&&wolves.includes(w))killWolf(w)}}
    }else{
      // bant varsa depoya bırakır (bant taşır), yoksa eti az olan tezgâha
      const key=has('belt')?'store':has('stall2')&&S.stock2<S.stock?'stock2':'stock';
      const dest={store:DEPOT,stock:STALL,stock2:STALL2}[key];
      if(walkTo(h,{x:dest.x+60,y:dest.y+90},190,dt)){S[key]+=h.carry;fly(h,dest);h.carry=0;h.state=0}
    }
  }
}

function goalPoint(){
  if(S.phase===0)return S.carry>=Math.min(cap(),20-S.pile)?FIRE:null;
  if(S.phase===1)return {x:GATE1.x,y:GATE1.y-150};
  if(!has('stall'))return S.carry?STALL:FIRE;
  const nx=nextPad();if(!nx)return null;
  if(S.money>=PRICE[nx[0]]-S.paid[nx[0]])return nx[1];
  if(!has('cashier')){if(S.cash>0)return cashAt(STALL);if(S.stock>0&&!manned(STALL))return sellSpot(STALL)}
  return null;
}
function taskText(){
  if(S.phase===0)return 'Görev: 20 et topla ('+S.pile+'/20)'+(S.carry?' · ateşe bırak':'');
  if(S.phase===1)return 'Sis açıldı! Çitli alana gir';
  if(!has('stall'))return 'Kurt avla, eti tezgâh yerine götür';
  if(!has('hunter'))return 'Tezgâhta durup sat, avcı tut ('+PRICE.hunter+')';
  if(!has('cashier'))return 'Avcı et toplarken tezgâhta bekle, tezgâhtar tut ('+PRICE.cashier+')';
  if(!has('depot'))return 'Yeni alanda depoyu aç ('+PRICE.depot+')';
  if(!has('belt'))return 'Kayan bant kur ('+PRICE.belt+')';
  if(!has('stall2'))return 'İkinci tezgâhı aç ('+PRICE.stall2+')';
  if(!has('bear'))return 'Ayı bölgesini aç ('+PRICE.bear+')';
  return 'Avcı ve kule alarak büyü';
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
  if(!has('hunter')||!has('cashier'))return;
  const sec=Math.min(7200,(Date.now()-S.time)/1000);if(!(sec>60))return;
  const earn=Math.floor(sec/20)*hunterCount()*meatPrice();S.cash+=earn;say(hero.x,hero.y-220,'Sen yokken '+earn+' para birikti');save();
}
const UPS=[['weapon','🪓 Silah gücü',60],['cap','🎒 Taşıma',50],['speed','🥾 Hız',50],['belt','⚙️ Bant hızı',120]];
const upCost=(k,base)=>Math.round(base*Math.pow(1.6,S.up[k]-1));
function upgrades(){
  $('upList').innerHTML='';
  for(const [k,name,base] of UPS){const locked=k==='belt'&&!has('belt'),max=S.up[k]>=8,c=upCost(k,base),b=document.createElement('button');
    b.textContent=name+' · Sv. '+S.up[k]+' — '+(locked?'önce bant kur':max?'en üst':'💰 '+c);b.disabled=locked||max||S.money<c;
    b.onclick=()=>{S.money-=c;S.up[k]++;sesAc();ses('up');save();upgrades()};$('upList').appendChild(b)}
}
$('upBtn').onclick=()=>{paused=true;upgrades();$('up').classList.add('on')};
$('upClose').onclick=()=>{paused=false;$('up').classList.remove('on')};
const soundText=()=>$('sound').textContent=muted?'🔇 Ses kapalı':'🔊 Ses açık';
$('sound').onclick=()=>{muted=!muted;sesAc();try{localStorage.setItem('snowwar.ses',muted?'0':'1')}catch(e){}soundText()};soundText();
const NEWSKEY='snowwar.yenilik11';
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

// çizim dosyası (uc.js) sonradan yüklenir; oyun ancak hepsi gelince başlar
addEventListener('load',()=>{offline();if(seen)paused=false;else showNews();requestAnimationFrame(loop)});
