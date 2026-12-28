'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');

// Dünya: ortada ana köy, solda balıkçı köyü, sağda ayı köyü (a,b: yarı en, yarı boy)
const W=9600,H=7600;
const V={ana:{x:5000,y:4700,a:650,b:650},balik:{x:2300,y:4700,a:650,b:650},ayi:{x:5000,y:2000,a:650,b:650}};
const R=['ana','balik','ayi'];
const NEED={ana:1,balik:10,ayi:15}, TOWERLV={ana:5,balik:15,ayi:20};
const TRADE=20; // balıkçı köyüne götürülecek et
const INFO={ana:{ad:'Ana köy',good:'meat',icon:'🥩',crew:'Kurt avcısı',price:8,hire:300,setup:15,color:'#b3424a'},
  balik:{ad:'Balıkçı köyü',good:'fish',icon:'🐟',crew:'Balıkçı',price:13,hire:600,setup:10,color:'#3a78a8'},
  ayi:{ad:'Ayı köyü',good:'bear',icon:'🍖',crew:'Ayı avcısı',price:30,hire:1200,setup:10,color:'#7a5a3a'}};
const FIRE={x:5000,y:6800};
const FOREST={ana:{x:5000,y:4700,a:1350,b:1350},ayi:{x:5000,y:760,a:700,b:620}}; // ana: köyün dört yanı
const DOCK={x0:1230,x1:1660,y:4700,h:100};
const SPOTS=[[1270,-55],[1380,60],[1490,-55],[1290,60],[1400,-55],[1540,60]].map(([x,d])=>({x,y:DOCK.y+d}));
// her köyde aynı düzen: ortada kuyu ve muhtar, sağ üstte tezgâh; dört yönde kapı
const at_=(r,dx,dy)=>({x:V[r].x+dx,y:V[r].y+dy});
const WELL={},CHIEF={},STALL={},FIREPIT={},GATES={};
for(const r of R){const v=V[r];WELL[r]=at_(r,-40,-50);CHIEF[r]=at_(r,-190,20);STALL[r]=at_(r,330,-270);FIREPIT[r]=r==='balik'?at_(r,-80,100):at_(r,80,60);
  GATES[r]={n:at_(r,0,-v.b),s:at_(r,0,v.b),w:at_(r,-v.a,0),e:at_(r,v.a,0)}}
const KEEPER={x:V.ana.x+150,y:V.ana.y+V.ana.b+85}; // muhtar ilk başta köy girişinde bekler
const corners=r=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,j])=>({x:V[r].x+i*(V[r].a-40),y:V[r].y+j*(V[r].b-40)}));
const MAXCREW=5, MAXCLERK=4, MAXLEVEL=5;

const KEY='snowwar.kayit6';
const perVillage=f=>({ana:f(),balik:f(),ayi:f()});
const fresh=()=>({phase:0,given:0,trade:0,tgiven:0,wood:0,money:0,meat:0,fish:0,bear:0,xp:0,level:1,keeper:0,kfrom:0,setup:perVillage(()=>0),clerks:perVillage(()=>0),
  crew:perVillage(()=>[]),towers:perVillage(()=>0),stock:perVillage(()=>0),cash:perVillage(()=>0),sold:perVillage(()=>0),
  up:{weapon:1,cap:1,speed:1},wolves:0,bears:0,task:0,from:0,time:Date.now()});
let S=fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.setup&&d.crew)S=Object.assign(fresh(),d)}catch(e){}
for(const r in S.cash){S.money+=S.cash[r];S.cash[r]=0} // eski kayıtta tezgâh önünde kalan para
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p,m=0)=>Math.abs(p.x-Y.x)<Y.a-m&&Math.abs(p.y-Y.y)<Y.b-m;
const open=r=>S.phase>=2&&S.level>=NEED[r]&&(r!=='balik'||S.trade>=3);
const reach=r=>r==='balik'?S.phase>=2&&S.trade>=1:open(r); // yolu açık mı
const stallOpen=r=>open(r)&&S.setup[r]>=INFO[r].setup;
const price=r=>INFO[r].price+S.towers[r];
const stallHalf=r=>135+30*S.clerks[r];
const sellSpot=r=>({x:STALL[r].x-stallHalf(r)-60,y:STALL[r].y+20});
const cashAt=r=>({x:STALL[r].x-60,y:STALL[r].y+300});
const home=()=>S.phase>=2?{x:V.ana.x+40,y:V.ana.y+180}:{x:FIRE.x,y:FIRE.y+170};
const chiefPos={...(S.phase>=2?CHIEF.ana:KEEPER),face:1,back:false,walk:0};
const hero={...home(),hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0,fishing:0};
const manning=r=>dist(hero,sellSpot(r))<130;
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunters=[],woods=[],stumps=[],T=0,reveal=S.phase>1||S.keeper>0?1:0,paused=true,tick=0,btick=0;
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});

// ---------- Seviye ----------
const xpNeed=l=>60+30*(l-1);
function gain(n){
  S.xp+=n;
  while(S.xp>=xpNeed(S.level)){
    S.xp-=xpNeed(S.level);S.level++;hero.hp=100;ses('up');say(hero.x,hero.y-260,'Seviye '+S.level+'!');burst(hero.x,hero.y-80,'#fbbf24',30);
    if(S.level===NEED.balik)say(hero.x,hero.y-320,'Muhtar seni çağırıyor!');
    if(S.level===NEED.ayi)say(hero.x,hero.y-320,INFO.ayi.ad+' açıldı!');
    for(const r of R)if(S.level===TOWERLV[r])say(hero.x,hero.y-200,INFO[r].ad+' kuleleri muhtarda!');
    save();
  }
}

// ---------- Duvarlar ve yollar ----------
const usable=r=>(r==='ana'?S.phase>=2:reach(r))?['n','s','w','e']:[];
function blocked(o,n){
  for(const r of R)if(inside(V[r],o)!==inside(V[r],n)&&!usable(r).some(k=>dist(GATES[r][k],n)<120))return true;
  return false;
}
const onDock=p=>p.x>=DOCK.x0&&p.x<=DOCK.x1+20&&Math.abs(p.y-DOCK.y)<DOCK.h;
function canStand(p){
  if(S.phase===0)return dist(p,FIRE)<460&&dist(p,FIRE)>85;
  if(p.x<V.balik.x-V.balik.a&&!onDock(p))return false; // göl
  const F=FOREST.ana;
  if(p.x<(reach('balik')?DOCK.x0:F.x-F.a)||p.x>F.x+F.a)return false;
  if(p.y<(open('ayi')?FOREST.ayi.y-FOREST.ayi.b:F.y-F.b)||p.y>FIRE.y+450)return false;
  if(S.phase===1&&(p.y<V.ana.y+V.ana.b+10||(S.keeper===0&&dist(p,FIRE)>720)))return false;
  return dist(p,FIRE)>85;
}
function move(o,dx,dy){
  const tries=[[dx,dy],[dx,0],[0,dy]];
  if(dist(o,FIRE)<130)tries.push([(o.x<FIRE.x?-1:1)*Math.hypot(dx,dy),0]);
  for(const [mx,my] of tries){
    const n={x:o.x+mx,y:o.y+my};
    if(Math.hypot(mx,my)>Math.hypot(dx,dy)*.25&&canStand(n)&&!blocked(o,n)){o.x=n.x;o.y=n.y;return true}
  }
  return false;
}
function crosses(Y,a,b){const L=dist(a,b),n=Math.ceil(L/15);
  for(let i=1;i<n;i++){const t=i/n;if(t*L>30&&inside(Y,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},-12))return true}return false}
// dışarıdan dışarıya: köyün içinden geçmek yerine köşelerinden dolaş
function around(Y,from,to){
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:Y.x+i*(Y.a+90),y:Y.y+j*(Y.b+90)}));
  const cost=c.map(p=>crosses(Y,p,to)?1e9:dist(p,to));
  for(let n=0;n<3;n++)for(let i=0;i<4;i++)for(const j of [(i+1)%4,(i+3)%4])cost[i]=Math.min(cost[i],dist(c[i],c[j])+cost[j]);
  let best=to,min=1e9;
  c.forEach((p,i)=>{if(dist(from,p)<25||crosses(Y,from,p))return;const v=dist(from,p)+cost[i];if(v<min){min=v;best=p}});
  return best;
}
// arada duvar varsa önce uygun kapıya yürü
function route(from,to){
  const wx=V.balik.x-V.balik.a; // iskele yalnız balıkçı köyünün batı kapısına bağlı
  if(from.x<wx&&to.x>=wx)return Math.abs(from.y-DOCK.y)>40?{x:from.x,y:DOCK.y}:{x:wx+80,y:DOCK.y};
  if(to.x<wx&&from.x>=wx&&!inside(V.balik,from))to={x:wx+80,y:DOCK.y};
  let w=to;
  const r=R.find(r=>inside(V[r],from)!==inside(V[r],to)&&inside(V[r],from))||R.find(r=>inside(V[r],from)!==inside(V[r],to));
  // balıkçı köyünün batı kapısına dışarıdan yalnız iskeleden girilir
  const gs=r?usable(r).filter(k=>!(r==='balik'&&k==='w'&&!inside(V.balik,from)&&from.x>=wx)).map(k=>GATES[r][k]):[];
  if(gs.length){
    const out=inside(V[r],from); // çıkarken, hedefi köyün öbür yanında bırakan kapıyı seçme
    const cost=g=>dist(from,g)+dist(g,to)+(out&&crosses(V[r],{x:g.x+Math.sign(g.x-V[r].x)*75,y:g.y+Math.sign(g.y-V[r].y)*75},to)?5000:0);
    const G=gs.reduce((a,b)=>cost(a)<=cost(b)?a:b);
    const side=G.x===V[r].x?{x:0,y:Math.sign(G.y-V[r].y)}:{x:Math.sign(G.x-V[r].x),y:0}, s=inside(V[r],from)?1:-1;
    const near={x:G.x-side.x*s*75,y:G.y-side.y*s*75},far={x:G.x+side.x*s*75,y:G.y+side.y*s*75};
    w=dist(from,near)>60&&dist(from,G)>100?near:far;
  }
  const wall=R.find(k=>!inside(V[k],from)&&!inside(V[k],w)&&crosses(V[k],from,w));
  return wall?around(V[wall],from,w):w;
}
function walkTo(o,to,speed,dt){
  const w=route(o,to),d=dist(o,w);
  if(d<6)return dist(o,to)<12;
  const s=Math.min(d,speed*dt),dx=(w.x-o.x)/d*s,dy=(w.y-o.y)/d*s;
  o.x+=dx;o.y+=dy;face(o,dx,dy);o.walk+=dt*11;return false;
}
function face(o,dx,dy){if(Math.abs(dx)>.2)o.face=dx>0?-1:1;if(Math.abs(dy)>.2)o.back=dy<0}

// ---------- Hayvanlar ----------
const BEAST={gri:{hp:3,loot:2,bite:8,xp:4},beyaz:{hp:4,loot:3,bite:10,xp:6},siyah:{hp:7,loot:4,bite:14,xp:9},ayi:{hp:16,loot:4,bite:14,xp:18}};
const wolfOk=(f,p)=>f==='ayi'?inside(FOREST.ayi,p,30):
  !inside(V.ana,p,-60)&&(S.phase>=2?inside(FOREST.ana,p,30):dist(p,FIRE)<760&&dist(p,FIRE)>150&&p.y>V.ana.y+V.ana.b+150);
function spawn(f,type){
  const Y=FOREST[f];let p,n=0;
  do{
    if(f==='ana'&&S.phase===1){const a=rand(0,6.28),d=rand(280,700);p={x:FIRE.x+Math.cos(a)*d,y:FIRE.y+Math.sin(a)*d}}
    else p={x:rand(Y.x-Y.a+60,Y.x+Y.a-60),y:rand(Y.y-Y.b+60,Y.y+Y.b-60)};
    n++}while(n<60&&(!wolfOk(f,p)||dist(p,hero)<270));
  wolves.push({x:p.x,y:p.y,type,f,hp:BEAST[type].hp,max:BEAST[type].hp,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function kill(w){
  wolves.splice(wolves.indexOf(w),1);ses('kill');burst(w.x,w.y-50,'#b91c1c',10);gain(BEAST[w.type].xp);
  if(w.type==='ayi')S.bears++;else S.wolves++;
  for(let i=0;i<BEAST[w.type].loot;i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0,k:w.type==='ayi'?'bear':'meat'});
}
const cap=()=>10+5*(S.up.cap-1);
const damage=()=>1+.5*(S.up.weapon-1)+.08*(S.level-1), coolDown=()=>Math.max(.22,.45-.03*(S.up.weapon-1)), pace=()=>310+28*(S.up.speed-1);
let shake=0,parts=[];
function burst(x,y,color,n){for(let i=0;i<n;i++){const a=rand(0,7),v=rand(80,260);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,color,life:rand(.3,.55)})}}
function fly(a,b,k){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,k})}
function newWood(){let p,n=0;do{const a=rand(0,6.28),d=rand(220,420);p={x:FIRE.x+Math.cos(a)*d,y:FIRE.y+Math.sin(a)*d,hp:3,hit:0};n++}while(n<60&&(dist(p,hero)<150||woods.some(w=>dist(w,p)<170)));woods.push(p)}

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
  const target=wolves.find(w=>dist(w,hero)<130);
  if(target&&hero.cool<=0){
    hero.cool=coolDown();hero.atk=.22;target.hp-=damage();target.hit=.15;shake=7;ses('hit');burst(target.x,target.y-60,'#fff',5);say(target.x,target.y-150,'-'+Math.round(damage()*20));face(hero,target.x-hero.x,target.y-hero.y);
    if(target.hp<=0)kill(target);
  }
  if(!wolves.some(w=>dist(w,hero)<260))hero.hp=Math.min(100,hero.hp+14*dt);
  // iskelede durunca balık tutulur
  if(open('balik')&&m<=.15&&S.fish<cap()&&onDock(hero)&&hero.x<V.balik.x-V.balik.a){
    hero.fishing+=dt;if(hero.fishing>1.2){hero.fishing=0;S.fish++;gain(2);ses('pick');say(hero.x,hero.y-190,'+1 🐟')}
  }else hero.fishing=0;
  // odun
  if(S.phase===0){
    while(woods.length<6)newWood();
    for(const w of woods)w.hit=Math.max(0,w.hit-dt);
    const t=S.wood<10&&woods.find(w=>dist(w,hero)<125);
    if(t&&hero.cool<=0){ // baltayla ağaca vur
      hero.cool=.55;hero.atk=.22;t.hp--;t.hit=.2;shake=6;ses('hit');face(hero,t.x-hero.x,t.y-hero.y);burst(t.x,t.y-60,'#fff',7);
      if(t.hp<=0){woods.splice(woods.indexOf(t),1);stumps.push(t);S.wood=Math.min(10,S.wood+2);fly(t,hero,'wood');ses('pick');say(t.x,t.y-150,'+2 🪵')}
    }
    if(S.wood>=10&&dist(hero,FIRE)<200){S.phase=1;S.keeper=0;S.kfrom=S.wolves;S.wood=0;ses('up');say(hero.x,hero.y-200,'Ateş yandı! Kurtlar geliyor');save()}
  }
  if(S.phase===1&&S.keeper===0&&S.wolves-S.kfrom>=HUNT){S.keeper=1;ses('up');say(hero.x,hero.y-220,'Uzakta bir köy var!');save()}
  // kurtlar ve ayılar
  if(S.phase>=1){
    const wn=wolves.filter(w=>w.type!=='ayi').length,bn=wolves.length-wn;
    tick-=dt;if(wn<(S.phase>=2?16:7)+2*S.crew.ana.length&&tick<=0){const q=Math.random();spawn('ana',S.phase>=2&&q<.1?'siyah':q<.25?'beyaz':'gri');tick=Math.max(.3,1.1-.12*S.crew.ana.length)}
    btick-=dt;if(open('ayi')&&bn<3+S.crew.ayi.length&&btick<=0){spawn('ayi','ayi');btick=1.6}
  }
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    const d=dist(w,hero),chase=d<240&&wolfOk(w.f,hero);
    let to=null,speed=55;
    if(chase){to=hero;speed=125}
    else{if(!w.to||dist(w,w.to)<20||Math.random()<dt*.2)w.to={x:w.x+rand(-150,150),y:w.y+rand(-110,110)};to=w.to}
    const l=dist(w,to);
    if(l>(chase?80:8)){
      const n={x:w.x+(to.x-w.x)/l*speed*dt,y:w.y+(to.y-w.y)/l*speed*dt};
      if(wolfOk(w.f,n)){face(w,n.x-w.x,n.y-w.y);w.x=n.x;w.y=n.y;w.walk+=dt*(chase?12:6)}else w.to=null;
    }
    if(chase&&d<105&&w.bite<=0){
      w.bite=1.4;hero.hp-=BEAST[w.type].bite;shake=10;hero.hurt=.3;
      if(hero.hp<=0){hero.hp=100;Object.assign(hero,home());if(S.meat||S.bear)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.meat=S.bear=0;w.to=null}
    }
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S[d.k]<cap()&&dist(d,hero)<110){fly(d,hero,d.k);ses('pick');S[d.k]++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  if(S.phase>=2&&dist(chiefPos,CHIEF.ana)>12)walkTo(chiefPos,CHIEF.ana,190,dt);
  deliver(dt);towers(dt);market(dt);workers(dt);tasks();talk();
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);shake=Math.max(0,shake-dt*40);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>1||(S.phase===1&&S.keeper>0))reveal=Math.min(1,reveal+dt/3);
}

let act=0;
function deliver(dt){
  act-=dt;if(S.phase<2)return;
  for(const r of R){
    if(!open(r))continue;const g=INFO[r].good,s=STALL[r];
    if(S[g]&&dist(hero,s)<stallHalf(r)+90&&act<=0){
      act=.07;S[g]--;fly(hero,s,g);ses('sell');
      if(S.setup[r]<INFO[r].setup){S.setup[r]++;if(stallOpen(r)){S.stock[r]+=INFO[r].setup;gain(20);say(s.x,s.y-200,'Tezgâh açıldı!');save()}}
      else S.stock[r]++;
    }
    if(S.cash[r]>0&&dist(hero,cashAt(r))<120){S.money+=S.cash[r];ses('money');say(hero.x,hero.y-190,'+'+S.cash[r]+' 🪙');S.cash[r]=0;save()}
  }
}
// kuledeki okçular köyün yakınındaki hayvanı vurur, eti köyün tezgâhına gider
const towerCool={};
function towers(dt){
  for(const r of R){if(!open(r))continue;
    corners(r).slice(0,S.towers[r]).forEach((t,i)=>{
      const id=r+i;towerCool[id]=(towerCool[id]||0)-dt;if(towerCool[id]>0)return;
      const w=wolves.filter(w=>w.f===r&&dist(w,t)<1000).sort((a,b)=>dist(a,t)-dist(b,t))[0];if(!w)return;
      towerCool[id]=1.6;w.hp--;w.hit=.15;flies.push({a:{x:t.x,y:t.y},b:{x:w.x,y:w.y},t:0,arrow:true});
      if(w.hp<=0){wolves.splice(wolves.indexOf(w),1);const n=BEAST[w.type].loot;if(stallOpen(r))S.stock[r]+=n;gain(2);if(w.type==='ayi')S.bears++;else S.wolves++;burst(w.x,w.y-50,'#b91c1c',8);say(w.x,w.y-120,'+'+n+' '+INFO[r].icon)}
    });
  }
}
// ---------- Müşteriler ----------
const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
const custT=perVillage(()=>1);let cashT=0;
const queuePos=(r,i)=>{const n=Math.max(1,S.clerks[r]);return {x:STALL[r].x+(i%n-(n-1)/2)*80,y:STALL[r].y+110+Math.floor(i/n)*75}};
const gateIn=r=>r==='balik'?GATES.balik.e:r==='ayi'?GATES.ayi.w:GATES.ana.n;
const custHome=r=>({x:V[r].x+40,y:V[r].y-V[r].b+90});
function market(dt){
  for(const r of R){
    if(!stallOpen(r))continue;
    custT[r]-=dt;
    if(custT[r]<=0){
      custT[r]=rand(3,5)/(1+S.clerks[r]*.5+S.towers[r]*.15);
      if(customers.filter(c=>c.r===r&&c.state!==2).length<Math.max(1,S.clerks[r])+2)
        customers.push({...custHome(r),r,kind:KINDS[Math.random()*4|0],state:0,want:1+(Math.random()*4|0),wait:0,face:1,back:false,walk:0});
    }
    const line=customers.filter(c=>c.r===r&&c.state!==2),servers=S.clerks[r]||(manning(r)?1:0);
    line.forEach((c,i)=>{
      const there=walkTo(c,queuePos(r,i),150,dt);
      c.front=there&&i<servers;
      if(c.front){c.back=true;c.wait+=dt;
        if(c.wait>1&&S.stock[r]>0){const q=Math.min(c.want,S.stock[r]),g=q*price(r);S.stock[r]-=q;S.sold[r]+=q;S.money+=g;ses('money');gain(q);fly(STALL[r],c,INFO[r].good);c.state=2;ses('sell');say(c.x,c.y-190,'+'+g)}}
    });
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    if(c.state===2&&walkTo(c,custHome(c.r),160,dt))c.gone=true;
  }
  customers=customers.filter(c=>!c.gone);
  cashT-=dt;
  if(cashT<=0){cashT=2;for(const r of R)if(S.clerks[r]&&S.cash[r]){S.money+=S.cash[r];S.cash[r]=0;ses('money')}}
}
// ---------- Ekipler: herkes kendi köyünde çalışır ----------
const carryOf=l=>10+3*(l-1);
function syncCrew(){
  for(const r of R)S.crew[r].forEach((lv,i)=>{
    if(!hunters.some(h=>h.r===r&&h.i===i))hunters.push({r,i,x:CHIEF[r].x+rand(-60,60),y:CHIEF[r].y+rand(30,80),carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0,t:0});
  });
  hunters=hunters.filter(h=>h.i<S.crew[h.r].length);
}
function workers(dt){
  syncCrew();
  const taken=new Set();
  for(const h of hunters){
    const lv=S.crew[h.r][h.i],speed=165+20*lv;
    h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    if(h.carry>=carryOf(lv))h.state=1;
    if(h.state===1){
      const s=STALL[h.r],dest={x:s.x+(h.i-2)*50,y:s.y-120};
      if(walkTo(h,dest,speed,dt)){S.stock[h.r]+=h.carry;fly(h,s,INFO[h.r].good);h.carry=0;h.state=0}
    }else if(h.r!=='balik'){
      const prey=wolves.filter(w=>w.f===h.r).sort((a,b)=>dist(a,h)-dist(b,h));
      const w=prey.find(w=>!taken.has(w))||prey[0];
      const d=drops.find(d=>d.k===INFO[h.r].good&&!taken.has(d)&&dist(d,h)<220);
      if(d){taken.add(d);if(walkTo(h,d,speed,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry++}}
      else if(w){taken.add(w);if(dist(h,w)>100)walkTo(h,w,speed,dt);else if(h.cool<=0){h.cool=1-.08*lv;h.atk=.22;w.hp-=.7+.3*lv;w.hit=.15;if(w.hp<=0&&wolves.includes(w))kill(w)}}
      else{const k=h.r==='ayi'?'n':'s',g=GATES[h.r][k];walkTo(h,{x:g.x+(h.i-2)*60,y:g.y+(k==='n'?-160:160)},speed,dt)}
    }else{
      const spot=SPOTS[h.i+1];
      if(walkTo(h,spot,speed,dt)){h.t+=dt*(1+.25*(lv-1));h.atk=.11+Math.sin(T*3+h.i)*.05;if(h.t>2){h.t=0;h.carry++;gain(1)}}
    }
  }
}

// ---------- Görevler ----------
const count=r=>S.crew[r].length;
const HUNT=5, ASK=20;
const nearest_=list=>list.sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
const hunting=()=>nearest_(drops.filter(d=>d.k==='meat'))||nearest_(wolves.filter(w=>w.f==='ana'))||{x:GATES.ana.s.x,y:GATES.ana.s.y+400};
const TASKS=[
  {t:'Markete 15 et götür, tezgâhı aç',n:15,v:()=>S.setup.ana,gift:60,xp:20,go:()=>S.meat?STALL.ana:hunting()},
  {t:'Tezgâhın yanında durup 10 et sat',n:10,v:()=>S.sold.ana,gift:100,xp:25,go:()=>S.cash.ana?cashAt('ana'):S.stock.ana?sellSpot('ana'):hunting()},
  {t:'Muhtardan kurt avcısı al',n:1,v:()=>count('ana'),gift:120,xp:30,go:()=>CHIEF.ana},
  {t:'Muhtardan tezgâhtar tut',n:1,v:()=>S.clerks.ana,gift:150,xp:40,go:()=>CHIEF.ana},
  {t:'Seviye 5 ol, kuleler açılsın',n:5,v:()=>S.level,gift:250,xp:0,go:hunting},
  {t:'Ana köye bir kule dik',n:1,v:()=>S.towers.ana,gift:250,xp:60,go:()=>CHIEF.ana},
  {t:'Seviye 10 ol',n:10,v:()=>S.level,gift:400,xp:0,go:hunting},
  {t:'Muhtarla konuş',n:1,v:()=>Math.min(1,S.trade),gift:50,xp:20,go:()=>CHIEF.ana},
  {t:'Balıkçı köyü muhtarına et götür',n:TRADE,v:()=>S.trade>=2?TRADE:S.tgiven,gift:200,xp:60,go:()=>S.meat?CHIEF.balik:hunting()},
  {t:'Balığı ana köy muhtarına getir',n:1,v:()=>S.trade>=3?1:0,gift:400,xp:100,go:()=>CHIEF.ana},
  {t:'Balık tezgâhına 10 balık götür',n:10,v:()=>S.setup.balik,gift:250,xp:80,go:()=>S.fish>=Math.min(cap(),10-S.setup.balik)?STALL.balik:SPOTS[0]},
  {t:'Balıkçı köyü muhtarından balıkçı al',n:1,v:()=>count('balik'),gift:300,xp:80,go:()=>CHIEF.balik},
  {t:'50 balık sat',n:50,v:()=>S.sold.balik,gift:600,xp:120,go:()=>S.clerks.balik?null:sellSpot('balik')},
  {t:'Seviye 15 ol, ayı köyü açılsın',n:15,v:()=>S.level,gift:800,xp:0,go:()=>null},
  {t:'Ayı tezgâhına 10 ayı eti götür',n:10,v:()=>S.setup.ayi,gift:800,xp:150,go:()=>S.bear?STALL.ayi:FOREST.ayi},
  {t:'Ayı köyü muhtarından avcı al',n:1,v:()=>count('ayi'),gift:1000,xp:150,go:()=>CHIEF.ayi}
];
function endless(k){
  const c=Math.floor(k/3)+1;
  return [{t:(60*c)+' et sat',n:60*c,raw:()=>S.sold.ana,gift:300*c,xp:40*c},{t:(40*c)+' balık sat',n:40*c,raw:()=>S.sold.balik,gift:400*c,xp:50*c},{t:(20*c)+' ayı avlansın',n:20*c,raw:()=>S.bears,gift:600*c,xp:60*c}][k%3];
}
function task(){
  if(S.task<TASKS.length)return TASKS[S.task];
  const e=endless(S.task-TASKS.length);return {...e,v:()=>e.raw()-S.from,go:()=>null};
}
function tasks(){
  if(S.phase<2)return;
  const q=task();if(q.v()<q.n)return;
  S.money+=q.gift;say(hero.x,hero.y-230,'Görev tamam! +'+q.gift+' 🪙');ses('up');
  S.task++;if(S.task>=TASKS.length)S.from=endless(S.task-TASKS.length).raw();
  gain(q.xp);save();
}
function goalPoint(){
  if(S.phase===0)return S.wood>=10?FIRE:woods.slice().sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
  if(S.phase===1){
    if(S.keeper===0)return hunting();
    if(S.keeper===2&&S.meat<Math.min(ASK-S.given,cap()))return hunting();
    return KEEPER;
  }
  return task().go();
}
function taskText(){
  if(S.phase===0)return S.wood<10?'Ağaç kes, odun topla ('+S.wood+'/10)':'Ateşi yak';
  if(S.phase===1){
    if(S.keeper===0)return 'Kurtlar geldi! '+HUNT+' kurt avla ('+Math.min(HUNT,S.wolves-S.kfrom)+'/'+HUNT+')';
    if(S.keeper===1)return 'Köyü bul: oku takip et';
    return 'Muhtara '+ASK+' et götür ('+S.given+'/'+ASK+')'+(S.meat?' · elinde '+S.meat:'');
  }
  const q=task();return q.t+' ('+Math.max(0,Math.min(q.n,q.v()))+'/'+q.n+') · 🎁 '+q.gift;
}

// ---------- Konuşmalar: bekçi ve muhtar ----------
let near_=null,fireAsk=null,chiefOf='ana';
function halt(){paused=true;stick.id=null;stick.dx=stick.dy=stick.sx=stick.sy=0;for(const k in keys)keys[k]=0}
function dialog(name,text){halt();$('talkName').textContent=name;$('talkText').textContent=text;$('talk').classList.add('on')}
function keeperTalk(){
  if(S.keeper===0)return;
  if(S.keeper===1){S.keeper=2;dialog('Muhtar','Hoş geldin yolcu. Kış sert, köy aç. Bana '+ASK+' et getirirsen kapıları sana açarım. Elindekini parça parça da verebilirsin.')}
  else{
    const n=Math.min(S.meat,ASK-S.given);S.meat-=n;S.given+=n;if(n)ses('sell');
    if(S.given<ASK)dialog('Muhtar',(n?'Sağ ol, '+n+' et aldım. ':'')+(ASK-S.given)+' et daha lazım.');
    else{near_='ana';S.phase=2;wolves=[];drops=[];gain(30);ses('up');dialog('Muhtar','Köye hoş geldin! Markette tezgâhını kur. Ben kuyunun yanına gidiyorum; tezgâhtar ve avcıyı benden alırsın.')}
  }
  save();
}
// balıkçı köyü takas görevi: et götür, balık getir
function tradeTalk(r){
  if(r==='ana'){
    if(S.trade===0&&S.level>=NEED.balik){S.trade=1;dialog('Muhtar','Artık güvendiğim birisin. Batı kapısından balıkçı köyüne git, '+TRADE+' et götür, karşılığında balık al gel.');save();return true}
    if(S.trade===2){
      if(S.fish<1){dialog('Muhtar','Balık nerede? Balıkçı köyünün muhtarından al.');return true}
      S.fish=0;S.trade=3;ses('up');dialog('Muhtar','Mis gibi balık! Balıkçı köyü artık sana açık: tezgâh kur, balık tut, balıkçı al.');save();return true}
  }else if(r==='balik'&&S.trade<3){
    if(S.trade===1){
      const n=Math.min(S.meat,TRADE-S.tgiven);S.meat-=n;S.tgiven+=n;
      if(S.tgiven<TRADE)dialog('Balıkçı muhtarı',(n?'Aldım. ':'Et getirdin mi? ')+(TRADE-S.tgiven)+' et daha lazım.');
      else{S.trade=2;S.fish=10;ses('up');dialog('Balıkçı muhtarı','Anlaşma tamam! Al sana 10 balık, muhtarınıza selam söyle.')}
    }else{S.fish=10;dialog('Balıkçı muhtarı','Balığı muhtarınıza götür.')}
    save();return true
  }
  return false;
}
const chiefAt=r=>r==='ana'?chiefPos:CHIEF[r];
function talk(){
  let who=null;
  if(S.phase===1&&S.keeper>0&&dist(hero,KEEPER)<120)who='keeper';
  if(S.phase>=2)for(const r of R)if(reach(r)&&dist(hero,chiefAt(r))<95)who=r;
  if(who&&who!==near_){near_=who;if(who==='keeper')keeperTalk();else if(!tradeTalk(who))openChief(who)}
  else if(!who&&!(near_&&dist(hero,near_==='keeper'?KEEPER:chiefAt(near_))<170))near_=null;
}
const round10=v=>Math.round(v/10)*10;
const hirePrice=r=>round10(INFO[r].hire*Math.pow(1.7,count(r)));
const clerkPrice=r=>round10(INFO[r].hire*1.6*Math.pow(2,S.clerks[r]));
const towerPrice=r=>round10(INFO[r].hire*2.5*Math.pow(1.5,S.towers[r]));
const levelPrice=(r,l)=>round10(INFO[r].hire*Math.pow(2,l-1));
function openChief(r){halt();chiefOf=r;fireAsk=null;chief();$('lodge').classList.add('on')}
function chief(){
  const r=chiefOf,I=INFO[r],box=$('lodgeList');box.innerHTML='';$('lodgeTitle').textContent=I.ad+' muhtarı';$('lodgeGold').textContent='Altının: 🪙 '+S.money;
  const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e};
  const btn=(text,parent,off,fn,cls)=>{const b=el('button',text,parent,cls);b.disabled=off;b.onclick=fn;return b};
  const buy=c=>{S.money-=c;sesAc();ses('up')},done=()=>{syncCrew();save();chief()};
  if(!stallOpen(r)){el('p','Önce tezgâhı kur: '+I.setup+' '+I.icon+' götür ('+S.setup[r]+'/'+I.setup+').',box);return}
  el('h3','Tezgâhtar '+S.clerks[r]+'/'+MAXCLERK,box);
  if(S.clerks[r]<MAXCLERK){const c=clerkPrice(r);btn('+ Tezgâhtar — 🪙 '+c,box,S.money<c,()=>{buy(c);S.clerks[r]++;done()})}
  el('h3',I.crew+' '+count(r)+'/'+MAXCREW,box);
  S.crew[r].forEach((lv,i)=>{
    const row=el('div','',box,'row');el('span',(i+1)+'. · Sv.'+lv+' · taşır '+carryOf(lv),row);
    const c=levelPrice(r,lv);btn(lv>=MAXLEVEL?'En üst':'⬆ 🪙'+c,row,lv>=MAXLEVEL||S.money<c,()=>{buy(c);S.crew[r][i]++;done()});
    btn(fireAsk===i?'Emin misin?':'Çıkar',row,false,()=>{if(fireAsk!==i){fireAsk=i;chief();return}fireAsk=null;S.crew[r].splice(i,1);hunters=hunters.filter(h=>h.r!==r);done()},'alt');
  });
  if(count(r)<MAXCREW){const c=hirePrice(r);btn('+ '+I.crew+' al — 🪙 '+c,box,S.money<c,()=>{buy(c);S.crew[r].push(1);done()})}
  el('h3','Kule '+S.towers[r]+'/4',box);
  if(S.level<TOWERLV[r])el('p','Kuleler seviye '+TOWERLV[r]+"'de açılır.",box);
  else if(S.towers[r]<4){const c=towerPrice(r);btn('+ Kule dik — 🪙 '+c,box,S.money<c,()=>{buy(c);S.towers[r]++;gain(15);done()})}
}
$('lodgeClose').onclick=()=>{paused=false;$('lodge').classList.remove('on')};
$('talkOk').onclick=()=>{paused=false;$('talk').classList.remove('on')};
const hud={};
function setText(id,v){if(hud[id]!==v){hud[id]=v;$(id).textContent=v}}

let last=0,saveT=0;
function loop(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!paused&&!document.hidden){update(dt);saveT+=dt;if(saveT>3){saveT=0;save()}}
  draw();
  setText('money',String(S.money));setText('hp',String(Math.ceil(hero.hp)));setText('task',taskText());
  setText('level',String(S.level));$('xp').style.width=Math.round(100*S.xp/xpNeed(S.level))+'%';
  setText('carry',S.phase===0?'🪵 '+S.wood+'/10':'🥩 '+S.meat+'/'+cap());
  $('fishPill').hidden=!open('balik');$('bearPill').hidden=!open('ayi');
  setText('fish',S.fish+'/'+cap());setText('bear',S.bear+'/'+cap());
  requestAnimationFrame(loop);
}
// Oyun kapalıyken tezgâhtarlı köyler çalışır (en çok 2 saat)
function offline(){
  const sec=Math.min(7200,(Date.now()-S.time)/1000);if(!(sec>60))return;
  let earn=0;for(const r of R)if(S.clerks[r])earn+=Math.floor(sec/60)*count(r)*price(r);
  if(!earn)return;S.money+=earn;say(hero.x,hero.y-220,'Sen yokken '+earn+' altın kazandın');save();
}
const UPS=[['weapon','🪓 Silah gücü',150],['cap','🎒 Taşıma',120],['speed','🥾 Hız',120]];
const upCost=(k,base)=>round10(base*Math.pow(1.9,S.up[k]-1));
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
const NEWSKEY='snowwar.yenilik16';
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
