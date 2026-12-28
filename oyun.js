'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');

// Dünya: büyük bir kare. Ortada köy, güneyde kurt sahası, batıda balık gölü (a,b: yarı en, yarı boy)
const W=4200,H=4200;
const VILLAGE={x:2100,y:2100,a:600,b:600}, WOLFZ={x:2100,y:3300,a:600,b:600}, LAKE={x:900,y:2100,a:600,b:600};
const FIRE={x:2100,y:3300};
const GATES={s:{x:2100,y:2700},w:{x:1500,y:2100},n:{x:2100,y:1500},e:{x:2700,y:2100}};
const R=['et','balik'];
const STALL={et:{x:1900,y:2380},balik:{x:1900,y:1800}};
const LODGE={x:2450,y:2400}, DOOR={x:2450,y:2500};
const LAKEPAD={x:1680,y:2100};
const CLERKPAD={et:{x:2330,y:2180},balik:{x:2330,y:1920}};
const TOWERS=[{x:1580,y:2780,px:1690,py:2860},{x:2620,y:2780,px:2510,py:2860},{x:1580,y:3820,px:1690,py:3740},{x:2620,y:3820,px:2510,py:3740}];
const HOLES=[{x:620,y:1800},{x:950,y:1880},{x:700,y:2150},{x:1080,y:2250},{x:620,y:2430},{x:950,y:2480}];
const HOUSES=[{x:1660,y:1610},{x:2380,y:1610},{x:1880,y:1610},{x:2600,y:1610},{x:2600,y:1860},{x:2600,y:2100},{x:2600,y:2640}];
const PRICE={stall:15,lake:500,fishStall:10};
const MAXCREW=5, MAXCLERK=4, MAXLEVEL=5;

const KEY='snowwar.kayit4';
const fresh=()=>({phase:0,pile:0,money:0,meat:0,fish:0,paid:{stall:0,lake:0,fishStall:0},clerks:{et:0,balik:0},clerkPaid:{et:0,balik:0},
  crew:{et:[],balik:[]},towers:[0,0,0,0],towerPaid:[0,0,0,0],up:{weapon:1,cap:1,speed:1},stock:{et:0,balik:0},cash:{et:0,balik:0},
  sold:{et:0,balik:0},kills:0,caught:0,task:0,from:0,time:Date.now()});
let S=fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.paid&&d.crew)S=Object.assign(fresh(),d)}catch(e){}
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const has=k=>S.paid[k]>=PRICE[k];
const stallOpen=r=>has(r==='et'?'stall':'fishStall');
const hero={x:FIRE.x,y:FIRE.y+170,hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0,fishing:0};
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunters=[],folk=[],T=0,reveal=S.phase>0?1:0,paused=true,tick=0;
const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p,m=0)=>Math.abs(p.x-Y.x)<Y.a-m&&Math.abs(p.y-Y.y)<Y.b-m;
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});
// köy geliştikçe ev sayısı ve satış fiyatı artar
const townLevel=()=>Math.min(HOUSES.length,Math.floor(S.task/2));
const price=r=>(r==='et'?10:16)+townLevel();
const stallHalf=r=>135+35*S.clerks[r];
const sellSpot=r=>({x:STALL[r].x+stallHalf(r)+55,y:STALL[r].y});
const cashAt=r=>({x:STALL[r].x-stallHalf(r)-55,y:STALL[r].y+40});
const manning=r=>dist(hero,sellSpot(r))<130;

// Çitlerden yalnızca kapılardan geçilir; hayvanlar köye giremez
const openGates=()=>[GATES.s].concat(has('lake')?[GATES.w]:[]);
function blocked(o,n){
  return inside(VILLAGE,o)!==inside(VILLAGE,n)&&!openGates().some(g=>dist(g,n)<130);
}
function canStand(p){
  if(S.phase===0)return dist(p,FIRE)<430&&dist(p,FIRE)>85;
  if(!(inside(VILLAGE,p,-1)||inside(WOLFZ,p,-1)||(has('lake')&&inside(LAKE,p,-1))))return false;
  if(p.x<340||p.y>WOLFZ.y+WOLFZ.b-40)return false;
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
  const reg=p=>inside(VILLAGE,p)?'v':p.y>VILLAGE.y+VILLAGE.b-1?'s':'w';
  const a=reg(from),b=reg(to);
  if(a===b)return to;
  const k=a==='v'?b:a, G=GATES[k], out=k==='s'?{x:0,y:1}:{x:-1,y:0}, s=a==='v'?1:-1;
  const near={x:G.x-out.x*s*70,y:G.y-out.y*s*70},far={x:G.x+out.x*s*70,y:G.y+out.y*s*70};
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
  do{p={x:rand(1600,2600),y:rand(2850,3800)};n++}while(n<40&&(dist(p,FIRE)<230||(!S.phase&&dist(p,FIRE)>400)||dist(p,hero)<260));
  wolves.push({x:p.x,y:p.y,type,hp:type==='siyah'?7:3,max:type==='siyah'?7:3,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
const loot=w=>w.type==='siyah'?5:w.type==='beyaz'?4:2;
function killWolf(w){
  wolves.splice(wolves.indexOf(w),1);S.kills++;ses('kill');burst(w.x,w.y-50,'#b91c1c',10);
  for(let i=0;i<loot(w);i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0});
}
const cap=()=>10+5*(S.up.cap-1);
const damage=()=>1+.5*(S.up.weapon-1), coolDown=()=>Math.max(.22,.45-.03*(S.up.weapon-1)), pace=()=>300+28*(S.up.speed-1);
let shake=0,parts=[];
function burst(x,y,color,n){for(let i=0;i<n;i++){const a=rand(0,7),v=rand(80,260);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,color,life:rand(.3,.55)})}}
function fly(a,b,fish){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,fish})}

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
  // deliğin başında durunca balık tutulur
  if(has('lake')&&m<=.15&&S.fish<cap()&&HOLES.some(h=>dist(h,hero)<100)){
    hero.fishing+=dt;if(hero.fishing>1.2){hero.fishing=0;S.fish++;S.caught++;ses('pick');say(hero.x,hero.y-190,'+1 🐟')}
  }else hero.fishing=0;
  // kurtlar
  const want=(S.phase===0?5:7)+2*S.crew.et.length;
  tick-=dt;if(wolves.length<want&&tick<=0){spawnWolf();tick=Math.max(.3,1.1-.12*S.crew.et.length)}
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    const d=dist(w,hero),chase=d<240&&hero.y>GATES.s.y&&dist(hero,FIRE)>150;
    let to=null,speed=55;
    if(chase){to=hero;speed=125}
    else{if(!w.to||dist(w,w.to)<20||Math.random()<dt*.2)w.to={x:w.x+rand(-150,150),y:w.y+rand(-110,110)};to=w.to}
    const l=dist(w,to);
    if(l>(chase?80:8)){
      const n={x:w.x+(to.x-w.x)/l*speed*dt,y:w.y+(to.y-w.y)/l*speed*dt};
      if(inside(WOLFZ,n,60)&&dist(n,FIRE)>150){face(w,n.x-w.x,n.y-w.y);w.x=n.x;w.y=n.y;w.walk+=dt*(chase?12:6)}else w.to=null;
    }
    if(chase&&d<100&&w.bite<=0){
      w.bite=1.4;hero.hp-=w.type==='siyah'?16:8;shake=10;hero.hurt=.3;
      if(hero.hp<=0){hero.hp=100;hero.x=FIRE.x;hero.y=FIRE.y+170;if(S.meat)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.meat=0;w.to=null}
    }
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S.meat<cap()&&dist(d,hero)<110){fly(d,hero);ses('pick');S.meat++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  deliver(dt);towers(dt);market(dt);workers(dt);villagers(dt);tasks();lodgeDoor();
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);shake=Math.max(0,shake-dt*40);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>0)reveal=Math.min(1,reveal+dt/2.5);
}

// Yere çizili alışveriş kareleri
const round10=v=>Math.round(v/10)*10;
const clerkPrice=r=>round10(250*Math.pow(1.7,S.clerks[r]+(r==='balik'?1:0)));
const towerPrice=()=>round10(400*Math.pow(1.35,S.towers.filter(Boolean).length));
function pads(){
  const list=[];if(S.phase<2)return list;
  const goods=(at,key,unit,store,label,done)=>list.push({x:at.x,y:at.y,label,unit,need:PRICE[key]-S.paid[key],frac:S.paid[key]/PRICE[key],
    give(){if(!S[store])return;S[store]--;S.paid[key]++;fly(hero,at,store==='fish');ses('sell');if(has(key))done(this)}});
  const gold=(at,label,price,get,set,done)=>list.push({x:at.x,y:at.y,label,unit:'🪙',need:price-get(),frac:get()/price,
    give(){const v=Math.min(Math.ceil(price/40),S.money,price-get());if(v<=0)return;S.money-=v;set(get()+v);ses('money');if(get()>=price)done(this)}});
  if(!has('stall')){goods(STALL.et,'stall','🥩','meat','Et tezgâhı',p=>{S.stock.et+=S.pile;S.pile=0;bought(p,'Tezgâh açıldı! Avcı kulübesi de hazır')});return list}
  for(const r of R)if(stallOpen(r)&&S.clerks[r]<MAXCLERK)gold(CLERKPAD[r],(S.clerks[r]+1)+'. '+(r==='et'?'Et':'Balık')+' tezgâhtarı',clerkPrice(r),()=>S.clerkPaid[r],v=>S.clerkPaid[r]=v,p=>{S.clerks[r]++;S.clerkPaid[r]=0;bought(p,'Tezgâhtar geldi, tezgâh büyüdü!')});
  if(S.clerks.et&&!has('lake'))gold(LAKEPAD,'Balık gölü',PRICE.lake,()=>S.paid.lake,v=>S.paid.lake=v,p=>bought(p,'Göl açıldı! Batı kapısından git'));
  if(has('lake')&&!has('fishStall'))goods(STALL.balik,'fishStall','🐟','fish','Balık tezgâhı',p=>bought(p,'Balık tezgâhı açıldı!'));
  if(has('fishStall'))TOWERS.forEach((t,i)=>{if(!S.towers[i])gold({x:t.px,y:t.py},'Avcı kulesi',towerPrice(),()=>S.towerPaid[i],v=>S.towerPaid[i]=v,p=>{S.towers[i]=1;bought(p,'Avcı kulesi kuruldu!')})});
  return list;
}
function bought(at,text){say(at.x,at.y-200,text);ses('up');burst(at.x,at.y-60,'#fbbf24',26);save()}
// kuledeki okçu menzildeki kurdu vurur, eti doğrudan et tezgâhına gider
const towerCool=[0,0,0,0];
function towers(dt){
  TOWERS.forEach((t,i)=>{
    if(!S.towers[i])return;towerCool[i]-=dt;if(towerCool[i]>0)return;
    const w=wolves.filter(w=>dist(w,t)<700).sort((a,b)=>dist(a,t)-dist(b,t))[0];if(!w)return;
    towerCool[i]=1.2;w.hp--;w.hit=.15;flies.push({a:{x:t.x,y:t.y},b:{x:w.x,y:w.y},t:0,arrow:true,h:3.4});
    if(w.hp<=0){wolves.splice(wolves.indexOf(w),1);S.kills++;S.stock.et+=loot(w);burst(w.x,w.y-50,'#b91c1c',8);say(w.x,w.y-120,'+'+loot(w)+' 🥩')}
  });
}
let act=0,payT=0;
function deliver(dt){
  act-=dt;payT-=dt;
  if(S.phase===0){
    if(S.meat&&dist(hero,FIRE)<200&&act<=0){act=.07;S.meat--;S.pile++;fly(hero,{x:FIRE.x-150,y:FIRE.y+40});
      if(S.pile>=20){S.phase=1;say(hero.x,hero.y-200,'Sis dağılıyor!');save()}}
    return;
  }
  if(S.phase===1){if(inside(VILLAGE,hero,60)){S.phase=2;save()}return}
  const p=pads().find(p=>dist(hero,p)<105);
  if(p&&payT<=0){payT=.05;p.give()}
  for(const r of R){
    if(!stallOpen(r))continue;
    const store=r==='et'?'meat':'fish';
    if(S[store]&&dist(hero,STALL[r])<stallHalf(r)+90&&act<=0){act=.07;S[store]--;S.stock[r]++;fly(hero,STALL[r],r==='balik');ses('sell')}
    if(S.cash[r]>0&&dist(hero,cashAt(r))<120){S.money+=S.cash[r];ses('money');say(hero.x,hero.y-190,'+'+S.cash[r]+' 🪙');S.cash[r]=0;save()}
  }
}
const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
const custT={et:0,balik:1};let cashT=0;
const queuePos=(r,i)=>{const n=Math.max(1,S.clerks[r]);return {x:STALL[r].x+(i%n-(n-1)/2)*75,y:STALL[r].y+105+Math.floor(i/n)*55}};
function market(dt){
  for(const r of R){
    custT[r]-=dt;
    if(stallOpen(r)&&custT[r]<=0){
      custT[r]=rand(2,3.4)/(1+S.clerks[r]*.6+townLevel()*.08);
      if(customers.filter(c=>c.r===r&&c.state!==2).length<Math.max(1,S.clerks[r])*2+1)
        customers.push({x:GATES.n.x+rand(-40,40),y:GATES.n.y+40,r,kind:KINDS[Math.random()*4|0],state:0,want:2+(Math.random()*(3+townLevel())|0),wait:0,face:1,back:false,walk:0});
    }
    const line=customers.filter(c=>c.r===r&&c.state!==2),servers=S.clerks[r]||(manning(r)?1:0);
    line.forEach((c,i)=>{
      const there=walkTo(c,queuePos(r,i),160,dt);
      c.front=there&&i<servers;
      if(c.front){c.back=true;c.wait+=dt;
        if(c.wait>.7&&S.stock[r]>0){const q=Math.min(c.want,S.stock[r]),g=q*price(r);S.stock[r]-=q;S.sold[r]+=q;S.cash[r]+=g;fly(STALL[r],c,r==='balik');c.state=2;ses('sell');say(c.x,c.y-190,'+'+g)}}
    });
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    if(c.state===2&&walkTo(c,{x:GATES.n.x,y:GATES.n.y+30},170,dt))c.gone=true;
  }
  customers=customers.filter(c=>!c.gone);
  cashT-=dt;
  if(cashT<=0){cashT=1.5;for(const r of R)if(S.clerks[r]&&S.cash[r]){S.money+=S.cash[r];S.cash[r]=0;ses('money')}}
}
// Ekipler: kurt avcıları yalnız kurt sahasında, balıkçılar yalnız gölde çalışır
const carryOf=l=>15+5*(l-1);
function syncCrew(){
  for(const r of R)S.crew[r].forEach((lv,i)=>{
    if(!hunters.some(h=>h.r===r&&h.i===i))hunters.push({r,i,x:DOOR.x+rand(-50,50),y:DOOR.y+rand(0,40),carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0,t:0});
  });
  hunters=hunters.filter(h=>h.i<S.crew[h.r].length);
}
function workers(dt){
  syncCrew();
  const taken=new Set(); // iki avcı aynı ete ya da kurda koşmasın
  for(const h of hunters){
    const lv=S.crew[h.r][h.i],speed=170+22*lv;
    h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    if(h.carry>=carryOf(lv))h.state=1;
    if(h.state===1){
      const s=STALL[h.r],dest={x:s.x+(h.i-2)*45,y:s.y-110};
      if(walkTo(h,dest,speed,dt)){S.stock[h.r]+=h.carry;fly(h,s,h.r==='balik');h.carry=0;h.state=0}
    }else if(h.r==='et'){
      const prey=[...wolves].sort((a,b)=>dist(a,h)-dist(b,h));
      const w=prey.find(w=>!taken.has(w))||prey[0];
      const d=drops.find(d=>!taken.has(d)&&dist(d,h)<220);
      if(d){taken.add(d);if(walkTo(h,d,speed,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry++}}
      else if(w){taken.add(w);if(dist(h,w)>100)walkTo(h,w,speed,dt);else if(h.cool<=0){h.cool=.9-.08*lv;h.atk=.22;w.hp-=.8+.35*lv;w.hit=.15;if(w.hp<=0&&wolves.includes(w))killWolf(w)}}
      else walkTo(h,{x:GATES.s.x+(h.i-2)*60,y:GATES.s.y+150},speed,dt);
    }else{
      const hole=HOLES[h.i];
      if(walkTo(h,{x:hole.x+55,y:hole.y+20},speed,dt)){h.face=1;h.t+=dt*(1+.25*(lv-1));h.atk=.11+Math.sin(T*3+h.i)*.05;if(h.t>1.4){h.t=0;h.carry++;S.caught++}}
    }
  }
}
// köylüler
function villagers(dt){
  while(folk.length<townLevel()){const h=HOUSES[folk.length];folk.push({x:h.x,y:h.y+80,kind:KINDS[folk.length%4],face:1,back:false,walk:0,to:null,rest:rand(0,3)})}
  for(const f of folk){
    if(f.rest>0){f.rest-=dt;continue}
    if(!f.to)f.to={x:rand(2150,2520),y:rand(1750,2250)};
    if(walkTo(f,f.to,70,dt)){f.to=null;f.rest=rand(1,5)}
  }
}

// ---------- Görevler ----------
const count=r=>S.crew[r].length;
const TASKS=[
  {t:'Et tezgâhını kur',n:PRICE.stall,v:()=>S.paid.stall,gift:40,go:()=>S.meat?STALL.et:FIRE},
  {t:'Tezgâhın yanında durup 10 et sat',n:10,v:()=>S.sold.et,gift:80,go:()=>S.cash.et?cashAt('et'):S.stock.et?sellSpot('et'):GATES.s},
  {t:'Avcı kulübesinden kurt avcısı al',n:1,v:()=>count('et'),gift:80,go:()=>DOOR},
  {t:'Et tezgâhtarı tut',n:1,v:()=>S.clerks.et,gift:100,go:()=>S.money>=clerkPrice('et')-S.clerkPaid.et?CLERKPAD.et:S.cash.et?cashAt('et'):sellSpot('et')},
  {t:'Bir avcıyı 2. seviye yap',n:2,v:()=>Math.max(0,...S.crew.et,...S.crew.balik),gift:100,go:()=>DOOR},
  {t:'Balık gölünü aç',n:PRICE.lake,v:()=>S.paid.lake,gift:100,go:()=>LAKEPAD},
  {t:'Balık tezgâhını kur',n:PRICE.fishStall,v:()=>S.paid.fishStall,gift:120,go:()=>S.fish>=Math.min(cap(),PRICE.fishStall-S.paid.fishStall)?STALL.balik:HOLES[1]},
  {t:'Kulübeden balıkçı al',n:1,v:()=>count('balik'),gift:150,go:()=>DOOR},
  {t:'20 balık sat',n:20,v:()=>S.sold.balik,gift:150,go:()=>S.clerks.balik?null:S.stock.balik?sellSpot('balik'):HOLES[1]},
  {t:'Balık tezgâhtarı tut',n:1,v:()=>S.clerks.balik,gift:200,go:()=>CLERKPAD.balik},
  {t:'Bir avcı kulesi kur',n:1,v:()=>S.towers.filter(Boolean).length,gift:250,go:()=>({x:TOWERS[0].px,y:TOWERS[0].py})}
];
// listedekiler bitince hiç tükenmeyen görevler
function endless(k){
  const c=Math.floor(k/3)+1;
  return [{t:(40*c)+' et sat',n:40*c,raw:()=>S.sold.et,gift:150*c},{t:(20*c)+' balık sat',n:20*c,raw:()=>S.sold.balik,gift:180*c},{t:(15*c)+' kurt avlansın',n:15*c,raw:()=>S.kills,gift:160*c}][k%3];
}
function task(){
  if(S.task<TASKS.length)return TASKS[S.task];
  const e=endless(S.task-TASKS.length);return {...e,v:()=>e.raw()-S.from,go:()=>null};
}
function tasks(){
  if(S.phase<2)return;
  const q=task();if(q.v()<q.n)return;
  S.money+=q.gift;say(hero.x,hero.y-230,'Görev tamam! +'+q.gift+' 🪙');ses('up');burst(hero.x,hero.y-80,'#fbbf24',24);
  const before=townLevel();S.task++;
  if(S.task>=TASKS.length)S.from=endless(S.task-TASKS.length).raw();
  if(townLevel()>before)say(VILLAGE.x,VILLAGE.y-200,'Köye yeni ev yapıldı!');
  save();
}
function goalPoint(){
  if(S.phase===0)return S.meat>=Math.min(cap(),20-S.pile)?FIRE:null;
  if(S.phase===1)return {x:GATES.s.x,y:GATES.s.y-150};
  return task().go();
}
function taskText(){
  if(S.phase===0)return 'Görev: 20 et topla ('+S.pile+'/20)'+(S.meat?' · ateşe bırak':'');
  if(S.phase===1)return 'Sis açıldı! Köye gir';
  const q=task();return q.t+' ('+Math.max(0,Math.min(q.n,q.v()))+'/'+q.n+') · 🎁 '+q.gift;
}

// ---------- Avcı kulübesi ----------
const hirePrice=r=>round10((r==='et'?200:250)*Math.pow(1.5,count(r)));
const levelPrice=l=>round10(150*Math.pow(1.8,l-1));
let atDoor=false,fireAsk=null;
function lodgeDoor(){
  const d=has('stall')&&S.phase>=2?dist(hero,DOOR):1e9;
  if(d<90&&!atDoor){atDoor=true;openLodge()}else if(d>170)atDoor=false;
}
function openLodge(){paused=true;fireAsk=null;stick.id=null;stick.dx=stick.dy=stick.sx=stick.sy=0;for(const k in keys)keys[k]=0;lodge();$('lodge').classList.add('on')}
function lodge(){
  const box=$('lodgeList');box.innerHTML='';$('lodgeGold').textContent='Altının: 🪙 '+S.money;
  const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e};
  const btn=(text,parent,off,fn,cls)=>{const b=el('button',text,parent,cls);b.disabled=off;b.onclick=fn;return b};
  for(const r of R){
    if(r==='balik'&&!has('fishStall'))continue;
    const name=r==='et'?'Kurt avcısı':'Balıkçı';
    el('h3',(r==='et'?'🐺 Kurt ekibi ':'🐟 Balık ekibi ')+count(r)+'/'+MAXCREW,box);
    S.crew[r].forEach((lv,i)=>{
      const row=el('div','',box,'row');
      el('span',name+' '+(i+1)+' · Sv.'+lv+' · taşır '+carryOf(lv),row);
      const c=levelPrice(lv);
      btn(lv>=MAXLEVEL?'En üst':'⬆ 🪙'+c,row,lv>=MAXLEVEL||S.money<c,()=>{S.money-=c;S.crew[r][i]++;ses('up');save();lodge()});
      const key=r+i;
      btn(fireAsk===key?'Emin misin?':'Çıkar',row,false,()=>{if(fireAsk!==key){fireAsk=key;lodge();return}fireAsk=null;S.crew[r].splice(i,1);hunters=hunters.filter(h=>h.r!==r);save();lodge()},'alt');
    });
    if(count(r)<MAXCREW){const c=hirePrice(r);btn('+ '+name+' al — 🪙 '+c,box,S.money<c,()=>{S.money-=c;S.crew[r].push(1);sesAc();ses('up');syncCrew();save();lodge()})}
  }
}
$('lodgeClose').onclick=()=>{paused=false;$('lodge').classList.remove('on')};
const hud={};
function setText(id,v){if(hud[id]!==v){hud[id]=v;$(id).textContent=v}}

let last=0,saveT=0;
function loop(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!paused&&!document.hidden){update(dt);saveT+=dt;if(saveT>3){saveT=0;save()}}
  draw();
  setText('money',String(S.money));setText('carry',S.meat+'/'+cap());setText('fish',S.fish+'/'+cap());setText('hp',String(Math.ceil(hero.hp)));setText('task',taskText());
  $('fishPill').hidden=!has('lake');
  requestAnimationFrame(loop);
}

// Oyun kapalıyken tezgâhtarlı ekipler çalışır (en çok 2 saat)
function offline(){
  const sec=Math.min(7200,(Date.now()-S.time)/1000);if(!(sec>60))return;
  let earn=0;for(const r of R)if(S.clerks[r])earn+=Math.floor(sec/20)*count(r)*price(r);
  if(!earn)return;S.money+=earn;say(hero.x,hero.y-220,'Sen yokken '+earn+' altın kazandın');save();
}
const UPS=[['weapon','🪓 Silah gücü',60],['cap','🎒 Taşıma',50],['speed','🥾 Hız',50]];
const upCost=(k,base)=>Math.round(base*Math.pow(1.6,S.up[k]-1));
function upgrades(){
  $('upList').innerHTML='';
  for(const [k,name,base] of UPS){const max=S.up[k]>=8,c=upCost(k,base),b=document.createElement('button');
    b.textContent=name+' · Sv. '+S.up[k]+' — '+(max?'en üst':'🪙 '+c);b.disabled=max||S.money<c;
    b.onclick=()=>{S.money-=c;S.up[k]++;sesAc();ses('up');save();upgrades()};$('upList').appendChild(b)}
}
$('upBtn').onclick=()=>{paused=true;upgrades();$('up').classList.add('on')};
$('upClose').onclick=()=>{paused=false;$('up').classList.remove('on')};
const soundText=()=>$('sound').textContent=muted?'🔇 Ses kapalı':'🔊 Ses açık';
$('sound').onclick=()=>{muted=!muted;sesAc();try{localStorage.setItem('snowwar.ses',muted?'0':'1')}catch(e){}soundText()};soundText();
const NEWSKEY='snowwar.yenilik12';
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
