'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');

// Dünya: tek köy; batıda göl ve iskele, kuzeyde ayı vadisi, güneyde ilk kamp ateşi
const W=9600,H=7600;
const V={ana:{x:5000,y:4700,a:650,b:650}};
const SHORE=3900; // gölün kıyısı
const INFO={meat:{ad:'et',icon:'🥩',price:8,setup:15},fish:{ad:'balık',icon:'🐟',price:13,setup:10},bear:{ad:'ayı eti',icon:'🍖',price:30,setup:10},wild:{ad:'yaban eti',icon:'🍗',price:55,setup:10}};
const GOODS=['meat','fish','bear','wild'];
const FIRE={x:5000,y:6800};
const FOREST={ana:{x:5000,y:4700,a:1350,b:1350},ayi:{x:5000,y:2750,a:750,b:600},east:{x:7450,y:4700,a:950,b:1100}};
const DOCK={x0:3440,x1:SHORE,y:4700,h:100};
const SPOTS=[[3480,-55],[3590,60],[3700,-55],[3500,60],[3610,-55],[3750,60],[3800,-55]].map(([x,d])=>({x,y:DOCK.y+d}));
const WELL={x:4960,y:4650},CHIEF={x:4810,y:4720},STALL={x:5330,y:4430},FIREPIT={x:5080,y:4760};
const QUARRY={x:6050,y:3650};
// geliştirmeler: arsaya/istife malzeme götürülür
const MATS={repair:{res:'wood',n:20,name:'Sur onarımı'},wall2:{res:'wood',n:40,name:'Sur Sv.2'},build2:{res:'wood',n:40,name:'Binalar Sv.2'},
  wall3:{res:'wood',n:60,name:'Sur Sv.3'},build3:{res:'wood',n:60,name:'Binalar Sv.3'},wall4:{res:'stone',n:60,name:'Taş sur'},build4:{res:'stone',n:60,name:'Taş binalar'}};
const WALLSITE={x:4600,y:5180},BUILDSITE={x:5230,y:5200},RAID=4;
// market, atölye, madenciler
const WORKSHOP={x:4640,y:4330},PILE={x:5620,y:5200},PILEMAX=300,MINERCARRY=50,MAXMINER=3,SHOPMAX=5,RAWMAX=99;
MATS.shop={res:'wood',n:60,name:'Atölye'};
const WARE={pelt:{ad:'Ayı postu',icon:'🐻',value:150},fur:{ad:'Kurt postu',icon:'🐺',value:60},oil:{ad:'Balık yağı',icon:'🛢️',value:50}};
const HUT={x:5390,y:5040},HOUSES=[{x:5900,y:4350},{x:5900,y:5060}];
const GROVE={x:5650,y:5800},LOST={x:4010,y:5650},HOUSEW=20,HUTW=40,WOODMAX=40;
const GATES={ana:{n:{x:5000,y:4050},s:{x:5000,y:5350},w:{x:4350,y:4700},e:{x:5650,y:4700}}};
const SIDE={n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]};
const KEEPER={x:5150,y:5435}; // muhtar ilk başta köy girişinde bekler
const corners=()=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,j])=>({x:V.ana.x+i*(V.ana.a-40),y:V.ana.y+j*(V.ana.b-40)}));
const MAXCLERK=4, MINLV=2, MAXLEVEL=6;

const KEY='snowwar.kayit7';
const goods=()=>({meat:0,fish:0,bear:0,wild:0});
const fresh=()=>({phase:0,given:0,wood:0,money:0,meat:0,fish:0,bear:0,xp:0,level:1,keeper:0,kfrom:0,setup:goods(),stock:goods(),sold:goods(),
  clerks:0,crew:[],towers:0,house:[0,0],hut:0,friend:0,fx:LOST.x,fy:LOST.y,brought:0,talked:{},bfrom:0,ups:0,
  wolves:0,bears:0,task:0,from:0,ver:4,wild:0,tigers:0,lions:0,tfrom:0,lfrom:0,stone:0,miners:0,pile:0,raw:{pelt:0,fur:0,oil:0},ware:{pelt:0,fur:0,oil:0},shopLv:1,orders:[],ordersDone:0,mat:{},raid:0,raidKills:0,time:Date.now()});
let S=fresh();
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.stock&&d.crew){S=Object.assign(fresh(),d);
  if(!d.ver&&S.task>16){S.task=17;S.from=0}
  if(d.ver===2&&S.task>26){S.task=27;S.from=0} // 27: atölye görevleri
  if((d.ver||0)<4&&S.task>22){S.task=23;S.from=0} // 23: yeni kule ve seviye görevleri (bitmişler kendiliğinden geçilir)
  for(const k of ['setup','stock','sold'])S[k]=Object.assign(goods(),S[k]);
  S.ver=4}}catch(e){} // 17: baskın görevi; bitmiş görevler kendiliğinden geçilir
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p,m=0)=>Math.abs(p.x-Y.x)<Y.a-m&&Math.abs(p.y-Y.y)<Y.b-m;
const ORDER=['meat','sell','hunter','clerk','lv5','talkFish','find','bring','fishStall','clerk2','talkHouse','house','hut','crew3','upg','tower','lv10','raid','talkRepair','repair','wall2','talkBear','bears',
  'lv12','tower2','build2','bearStall','wall3','clerk3','lv15','tower3','talkShop','shop','order','build3','lv18','tower4','talkEast','tigers','eastStall','lions','talkStone','miner','wall4','build4'];
const passed=id=>S.phase>=2&&S.task>ORDER.indexOf(id), reached=id=>S.phase>=2&&S.task>=ORDER.indexOf(id);
const fishStory=()=>passed('talkFish'), dockOpen=()=>passed('bring'), expanded=()=>passed('talkHouse'), bearOpen=()=>S.phase>=2&&!!S.talked.talkBear, quarryOpen=()=>S.phase>=2&&!!S.talked.talkStone, eastOpen=()=>S.phase>=2&&!!S.talked.talkEast;
const done=id=>(S.mat[id]||0)>=MATS[id].n;
const wallLv=()=>1+done('wall2')+done('wall3')+done('wall4'), buildLv=()=>1+done('build2')+done('build3')+done('build4');
const shopBuilt=()=>done('shop'), isMarket=()=>S.clerks>=3;
const wallBroken=()=>S.raid>0&&!done('repair');
const hutBuilt=()=>S.hut>=HUTW;
const openGoods=()=>GOODS.filter(g=>g==='meat'?S.phase>=2:g==='fish'?dockOpen():g==='bear'?bearOpen():eastOpen());
const ready=g=>openGoods().includes(g)&&S.setup[g]>=INFO[g].setup;
const stallOpen=()=>ready('meat');
const maxClerk=()=>passed('bearStall')?MAXCLERK:passed('fishStall')?2:1;
const maxCrew=()=>eastOpen()?15:bearOpen()?12:dockOpen()?8:5;
function applyGrowth(){ // evler için sur doğuya genişler
  const big=expanded();V.ana.x=big?5250:5000;V.ana.a=big?900:650;GATES.ana.e.x=V.ana.x+V.ana.a;
}
const price=g=>INFO[g].price+S.towers+2*(buildLv()-1);
const stallHalf=()=>135+30*S.clerks+(dockOpen()?20:0)+(bearOpen()?20:0)+(eastOpen()?20:0);
const sellSpot=()=>({x:STALL.x-stallHalf()-60,y:STALL.y+20});
const home=()=>S.phase>=2?{x:V.ana.x+40,y:V.ana.y+180}:{x:FIRE.x,y:FIRE.y+170};
const chiefPos={...(S.phase>=2?CHIEF:KEEPER),face:1,back:false,walk:0};
const friend={x:S.fx,y:S.fy,face:1,back:false,walk:0};
const hero={...home(),hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0,fishing:0};
const manning=()=>dist(hero,sellSpot())<130;
applyGrowth();
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunters=[],T=0,reveal=S.phase>1||S.keeper>0?1:0,paused=true,tick=0,btick=0;
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});

// ---------- Seviye: can, çanta, hız, silah hepsi seviyeyle artar ----------
const xpNeed=l=>40+20*(l-1);
const maxHp=()=>100+10*(S.level-1), cap=()=>10+2*(S.level-1);
const damage=()=>1+.18*(S.level-1), coolDown=()=>Math.max(.22,.45-.014*(S.level-1)), pace=()=>310+Math.min(150,7*(S.level-1));
hero.hp=maxHp();
function gain(n){
  S.xp+=n;
  while(S.xp>=xpNeed(S.level)){
    S.xp-=xpNeed(S.level);S.level++;hero.hp=maxHp();ses('up');say(hero.x,hero.y-260,'Seviye '+S.level+'! Güçlendin');burst(hero.x,hero.y-80,'#fbbf24',30);
    save();
  }
}

// ---------- Duvarlar ve yollar ----------
const usable=()=>S.phase>=2?['s',...(fishStory()?['w']:[]),...(bearOpen()?['n']:[]),...(eastOpen()?['e']:[])]:[];
// açık bölgeler: köy + güney; batı balıkçı göreviyle, kuzey ayı göreviyle açılır (doğu şimdilik kapalı)
const SOUTHX=4100;
function allowed(p){
  const Y=V.ana,F=FOREST.ana,L=Y.x-Y.a,T0=Y.y-Y.b,B=Y.y+Y.b,right=F.x+F.a;
  if(inside(Y,p,-1))return true;
  const E=FOREST.east;
  if(eastOpen()&&p.x>=Y.x+Y.a&&p.x<=E.x+E.a&&p.y>=E.y-E.b&&p.y<=E.y+E.b)return true;
  if(p.x>right||p.x<SHORE+20||p.y>FIRE.y+450)return false;
  if(p.y>=B&&p.x>=(fishStory()?SHORE+20:SOUTHX))return true;
  if(fishStory()&&p.x<=L&&p.y>=F.y-F.b)return true;
  return bearOpen()&&p.y<=T0&&p.y>=FOREST.ayi.y-FOREST.ayi.b;
}
function blocked(o,n){return inside(V.ana,o)!==inside(V.ana,n)&&!usable().some(k=>dist(GATES.ana[k],n)<120)}
const onDock=p=>p.x>=DOCK.x0&&p.x<=DOCK.x1+20&&Math.abs(p.y-DOCK.y)<DOCK.h;
function canStand(p){
  if(S.phase===0)return dist(p,FIRE)<460&&dist(p,FIRE)>85;
  if(!allowed(p)&&!(dockOpen()&&onDock(p)))return false;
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
  for(let i=1;i<n;i++){const t=i/n,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};if(t*L>30&&(inside(Y,q,-12)||(!eastOpen()&&q.x>Y.x+Y.a+8&&Math.abs(q.y-Y.y)<Y.b-30)))return true}return false}
// dışarıdan dışarıya: köyün içinden geçmek yerine köşelerinden dolaş
function around(Y,from,to){
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:Y.x+i*(Y.a+90),y:Y.y+j*(Y.b+90)}));
  const cost=c.map(p=>crosses(Y,p,to)?1e9:dist(p,to));
  for(let n=0;n<3;n++)for(let i=0;i<4;i++)for(const j of [(i+1)%4,(i+3)%4])if(eastOpen()||i+j!==3||i===0||j===0)cost[i]=Math.min(cost[i],dist(c[i],c[j])+cost[j]);
  let best=to,min=1e9;
  c.forEach((p,i)=>{if(dist(from,p)<25||crosses(Y,from,p))return;const v=dist(from,p)+cost[i];if(v<min){min=v;best=p}});
  return best;
}
// arada duvar varsa önce uygun kapıya yürü
function route(from,to){
  const wx=SHORE+20; // iskeleye yalnız kıyıdaki ucundan girilir
  if(from.x<wx&&to.x>=wx)return Math.abs(from.y-DOCK.y)>40?{x:from.x,y:DOCK.y}:{x:wx+80,y:DOCK.y};
  if(to.x<wx&&from.x>=wx){
    if(Math.abs(from.y-DOCK.y)<40&&from.x<wx+95)return {x:to.x,y:to.y}; // iskele ağzındayız
    to={x:wx+60,y:DOCK.y};
  }
  // kuzey/güney uçlarından doğuya giderken önce köyün köşesine yaklaş
  if(eastOpen()&&to.x>6350&&from.x<=6340&&(from.y<3650||from.y>5750))return around(V.ana,from,{x:6300,y:from.y<3650?3800:5600});
  const Y=V.ana,out=inside(Y,from);
  let w=to;
  if(out!==inside(Y,to)&&usable().length){
    const cost=k=>{const g=GATES.ana[k];return dist(from,g)+dist(g,to)+(out&&crosses(Y,{x:g.x+SIDE[k][0]*75,y:g.y+SIDE[k][1]*75},to)?5000:0)};
    const R0=Y.x+Y.a,sideOk=k=>out||(eastOpen()&&from.x>R0+60?k==='e':!((k==='s'&&from.y<Y.y-Y.b+20)||(k==='n'&&from.y>Y.y+Y.b-20)||(k==='e'&&from.x<Y.x-Y.a)));
    const ok=usable().filter(sideOk),k=(ok.length?ok:usable()).reduce((a,b)=>cost(a)<=cost(b)?a:b),G=GATES.ana[k],d=SIDE[k],s=out?1:-1;
    const near={x:G.x-d[0]*s*75,y:G.y-d[1]*s*75},far={x:G.x+d[0]*s*75,y:G.y+d[1]*s*75};
    w=dist(from,near)>60&&dist(from,G)>100?near:far;
  }
  return !inside(Y,from)&&!inside(Y,w)&&crosses(Y,from,w)?around(Y,from,w):w;
}
function walkTo(o,to,speed,dt){
  const w=route(o,to),d=dist(o,w);
  if(d<6)return dist(o,to)<12;
  const s=Math.min(d,speed*dt),dx=(w.x-o.x)/d*s,dy=(w.y-o.y)/d*s;
  o.x+=dx;o.y+=dy;face(o,dx,dy);o.walk+=dt*11;return false;
}
function face(o,dx,dy){if(Math.abs(dx)>.2)o.face=dx>0?-1:1;if(Math.abs(dy)>.2)o.back=dy<0}

// ---------- Hayvanlar ----------
const GOODOF={ayi:'bear',kaplan:'wild',aslan:'wild'};
const BEAST={gri:{hp:3,loot:2,bite:8,xp:4},beyaz:{hp:4,loot:3,bite:10,xp:6},siyah:{hp:7,loot:4,bite:14,xp:9},ayi:{hp:16,loot:4,bite:14,xp:18},kaplan:{hp:22,loot:4,bite:16,xp:24},aslan:{hp:30,loot:5,bite:20,xp:34}};
const wolfOk=(f,p)=>f!=='ana'?inside(FOREST[f],p,30):
  allowed(p)&&p.x>SHORE+60&&!inside(V.ana,p,-60)&&(S.phase>=2?inside(FOREST.ana,p,30):dist(p,FIRE)<760&&dist(p,FIRE)>150&&p.y>V.ana.y+V.ana.b+150);
function spawn(f,type){
  const Y=FOREST[f];let p,n=0;
  do{
    if(f==='ana'&&S.phase===1){const a=rand(0,6.28),d=rand(280,700);p={x:FIRE.x+Math.cos(a)*d,y:FIRE.y+Math.sin(a)*d}}
    else p={x:rand(Y.x-Y.a+60,Y.x+Y.a-60),y:rand(Y.y-Y.b+60,Y.y+Y.b-60)};
    n++}while(n<80&&(!wolfOk(f,p)||dist(p,hero)<270));
  if(!wolfOk(f,p))return;
  wolves.push({x:p.x,y:p.y,type,f,hp:BEAST[type].hp,max:BEAST[type].hp,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function kill(w){
  if(!wolves.includes(w))return;
  if(w.f==='raid'){wolves.splice(wolves.indexOf(w),1);ses('kill');burst(w.x,w.y-50,'#b91c1c',16);S.raidKills++;S.money+=80;say(w.x,w.y-140,'+80 🪙');gain(BEAST.ayi.xp);
    if(S.raidKills>=RAID){say(hero.x,hero.y-280,'Baskın püskürtüldü!');save()}return}
  wolves.splice(wolves.indexOf(w),1);ses('kill');burst(w.x,w.y-50,'#b91c1c',10);gain(BEAST[w.type].xp);
  const meat_=GOODOF[w.type]||'meat';
  if(w.type==='ayi')S.bears++;else if(w.type==='kaplan')S.tigers++;else if(w.type==='aslan')S.lions++;else S.wolves++;
  addRaw(meat_==='meat'?'fur':'pelt',w);
  for(let i=0;i<BEAST[w.type].loot;i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0,k:meat_});
}
let shake=0,parts=[],etick=0;
function burst(x,y,color,n){for(let i=0;i<n;i++){const a=rand(0,7),v=rand(80,260);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,color,life:rand(.3,.55)})}}
function fly(a,b,k){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,k})}
// ağaçların hepsi kesilebilir; bir süre sonra aynı yerde yeniden büyür
const trees=[];
{let k=7;const rnd=()=>(k=(k*16807)%2147483647)/2147483647;
  const add=(x,y,z)=>trees.push({x,y,s:z,hp:3,hit:0,dead:0});
  const nearFire=(x,y)=>Math.hypot(x-FIRE.x,y-FIRE.y)<620||(Math.abs(x-FIRE.x)<650&&y>FIRE.y-100&&y<FIRE.y+1000); // ateşin önü açık
  const clear=(x,y)=>x<SHORE+140||(x<6320&&Math.abs(y-4700)<780)||Math.abs(y-V.ana.y)<170||Math.hypot(x-GROVE.x,y-GROVE.y)<520||
    Object.values(FOREST).some(F=>Math.abs(x-F.x)<F.a&&Math.abs(y-F.y)<F.b)||(Math.abs(x-V.ana.x)<200&&y<FIRE.y)||nearFire(x,y)||Math.hypot(x-QUARRY.x,y-QUARRY.y)<420;
  for(let y=300;y<H+300;y+=240)for(let x=SHORE+90;x<W+300;x+=240){const px=x+rnd()*120,py=y+rnd()*100,z=.75+rnd()*.55;if(!clear(px,py)&&rnd()<.8)add(px,py,z)}
  // ateşin yanı ve arkası
  for(const [dx,dy] of [[-330,-60],[-250,-290],[0,-390],[260,-280],[350,-40],[-390,160]])add(FIRE.x+dx,FIRE.y+dy,.6);
  // köyün güneyindeki korular
  for(const [x,y] of [[5520,5680],[5760,5640],[5960,5760],[5620,5900],[5850,5980],[5400,5940],[6120,5600],[6180,5950],
    [4300,5600],[4480,5820],[4250,5950],[4620,6020],[4420,6200],[5650,6250],[5900,6350],[4200,6350]])add(x,y,.7);
}
const liveTree=()=>trees.filter(t=>!t.dead&&canStand(t)).sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
function chopping(dt,still){
  for(const t of trees){t.hit=Math.max(0,t.hit-dt);if(t.dead){t.dead-=dt;if(t.dead<=0){t.dead=0;t.hp=3}}}
  const max=S.phase===0?10:WOODMAX;
  if(S.phase===1||S.wood>=max||!still||hero.cool>0||wolves.some(w=>dist(w,hero)<130))return;
  const t=trees.find(t=>!t.dead&&dist(t,hero)<125);if(!t)return;
  const gain_=S.phase===0?2:4;
  hero.cool=.55;hero.atk=.22;t.hp--;t.hit=.2;shake=6;ses('hit');face(hero,t.x-hero.x,t.y-hero.y);burst(t.x,t.y-60,'#fff',7);
  if(t.hp<=0){t.dead=45;S.wood=Math.min(max,S.wood+gain_);fly(t,hero,'wood');ses('pick');say(t.x,t.y-150,'+'+gain_+' 🪵')}
}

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
  if(!wolves.some(w=>dist(w,hero)<260))hero.hp=Math.min(maxHp(),hero.hp+(10+2*S.level)*dt);
  // iskelede durunca balık tutulur
  if(dockOpen()&&m<=.15&&S.fish<cap()&&onDock(hero)&&hero.x<SHORE){
    hero.fishing+=dt;if(hero.fishing>1.2){hero.fishing=0;S.fish++;addRaw('oil');gain(2);ses('pick');say(hero.x,hero.y-190,'+1 🐟')}
  }else hero.fishing=0;
  chopping(dt,m<=.15);mining(dt,m<=.15);
  if(S.phase===0&&S.wood>=10&&dist(hero,FIRE)<200){S.phase=1;S.keeper=0;S.kfrom=S.wolves;S.wood=0;ses('up');say(hero.x,hero.y-200,'Ateş yandı! Kurtlar geliyor');save()}
  if(S.phase===1&&S.keeper===0&&S.wolves-S.kfrom>=HUNT){S.keeper=1;ses('up');say(hero.x,hero.y-220,'Uzakta bir köy var!');save()}
  // kurtlar ve ayılar
  if(S.phase>=1){
    const wn=wolves.filter(w=>w.f==='ana').length,bn=wolves.filter(w=>w.f==='ayi').length;
    const en=wolves.filter(w=>w.f==='east');etick-=dt;
    if(eastOpen()&&en.length<6&&etick<=0){spawn('east',en.filter(w=>w.type==='kaplan').length<=en.length/2?'kaplan':'aslan');etick=1.8}
    tick-=dt;if(wn<(S.phase>=2?(bearOpen()?16:fishStory()?13:10):7)+S.crew.length&&tick<=0){const q=Math.random();spawn('ana',S.phase>=2&&q<.1?'siyah':q<.25?'beyaz':'gri');tick=Math.max(.3,1.1-.08*S.crew.length)}
    btick-=dt;if(bearOpen()&&bn<4+S.crew.length/2&&btick<=0){spawn('ayi','ayi');btick=1.6}
  }
  raid(dt);
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    if(w.f==='raid'){raider(w,dt);continue}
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
      if(hero.hp<=0){hero.hp=maxHp();Object.assign(hero,home());if(S.meat||S.bear||S.wild)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.meat=S.bear=S.wild=0;w.to=null}
    }
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S[d.k]<cap()&&dist(d,hero)<110){fly(d,hero,d.k);ses('pick');S[d.k]++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  if(S.phase>=2&&dist(chiefPos,CHIEF)>12)walkTo(chiefPos,CHIEF,190,dt);
  lost(dt);
  deliver(dt);build(dt);craft(dt);orders();mine(dt);towers(dt);market(dt);workers(dt);tasks();talk();
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);shake=Math.max(0,shake-dt*40);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>1||(S.phase===1&&S.keeper>0))reveal=Math.min(1,reveal+dt/3);
}

let act=0,bact=0;
function deliver(dt){
  act-=dt;if(S.phase<2||act>0||dist(hero,STALL)>=stallHalf()+90)return;
  const g=openGoods().find(g=>S[g]>0);if(!g)return;
  act=.07;S[g]--;fly(hero,STALL,g);ses('sell');stockUp(g,1);
}
function stockUp(g,n){ // önce tezgâhın o bölümü kurulur, fazlası satışa
  if(S.setup[g]<INFO[g].setup){
    const k=Math.min(n,INFO[g].setup-S.setup[g]);S.setup[g]+=k;
    if(S.setup[g]>=INFO[g].setup){S.stock[g]+=INFO[g].setup;gain(20);say(STALL.x,STALL.y-200,g==='meat'?'Tezgâh açıldı!':'Tezgâh büyüdü!');save()}
    n-=k;
  }
  S.stock[g]+=n;
}
// ev ve işçi kulübesi: arsanın yanında durunca odun akar
const sites=()=>{const l=[];
  if(expanded())HOUSES.forEach((p,i)=>{if(S.house[i]<HOUSEW)l.push({p,res:'wood',need:HOUSEW-S.house[i],add:()=>S.house[i]++,done:'Ev hazır!',name:'Ev'})});
  if(reached('hut')&&!hutBuilt())l.push({p:HUT,res:'wood',need:HUTW-S.hut,add:()=>S.hut++,done:'İşçi kulübesi hazır!',name:'İşçi kulübesi'});
  const id=ORDER[S.task],M=MATS[id];
  if(M&&S.phase>=2&&!done(id))l.push({p:id==='shop'?WORKSHOP:id.startsWith('build')?BUILDSITE:WALLSITE,res:M.res,need:M.n-(S.mat[id]||0),add:()=>S.mat[id]=(S.mat[id]||0)+1,done:M.name+' tamam!',name:M.name,mat:true});
  return l};
function build(dt){
  bact-=dt;if(bact>0)return;
  const t=sites().find(t=>S[t.res]>0&&dist(hero,t.p)<170);if(!t)return;
  bact=.08;S[t.res]--;t.add();fly(hero,t.p,t.res);ses('pick');
  if(t.need===1){ses('up');burst(t.p.x,t.p.y-80,'#fbbf24',30);say(t.p.x,t.p.y-200,t.done);gain(25);save()}
}
// ---------- Ayı baskını: güney suruna saldırırlar ----------
let rtick=0;
function raid(dt){
  if(ORDER[S.task]!=='raid'||S.phase<2)return;
  if(!S.raid){S.raid=1;S.raidKills=0;save();dialog('Muhtar','Ayılar köye saldırıyor! Güney kapısından çık, surları parçalamadan '+RAID+' ayıyı durdur!')}
  const n=wolves.filter(w=>w.f==='raid').length;rtick-=dt;
  if(n<Math.min(2,RAID-S.raidKills)&&rtick<=0){rtick=2;
    const x=Math.random()<.5?rand(4450,4850):rand(5150,5550);
    wolves.push({x,y:rand(5900,6100),type:'ayi',f:'raid',tx:x,hp:BEAST.ayi.hp,max:BEAST.ayi.hp,face:1,back:false,walk:0,bite:1,hit:0,to:null})}
}
function raider(w,dt){
  const chase=dist(w,hero)<230&&!inside(V.ana,hero,-20),to=chase?hero:{x:w.tx,y:V.ana.y+V.ana.b+80},l=dist(w,to);
  if(l>(chase?90:12)){const v=chase?120:80;face(w,to.x-w.x,to.y-w.y);w.x+=(to.x-w.x)/l*v*dt;w.y+=(to.y-w.y)/l*v*dt;w.walk+=dt*10}
  else if(!chase&&w.bite<=0){w.bite=1.6;burst(w.x,w.y-90,'#8a5a36',8);shake=Math.max(shake,4)}
  if(chase&&dist(w,hero)<110&&w.bite<=0){w.bite=1.5;hero.hp-=BEAST.ayi.bite;shake=10;hero.hurt=.3;
    if(hero.hp<=0){hero.hp=maxHp();Object.assign(hero,home());say(hero.x,hero.y-190,'Toparlan, tekrar saldır!')}}
}
// ---------- Taş ocağı ----------
const stones=[[0,0],[140,-60],[-130,-90],[60,120],[-90,90]].map(([x,y])=>({x:QUARRY.x+x,y:QUARRY.y+y,hp:4,hit:0,dead:0}));
const liveStone=()=>stones.filter(t=>!t.dead).sort((a,b)=>dist(a,hero)-dist(b,hero))[0]||QUARRY;
function mining(dt,still){
  for(const t of stones){t.hit=Math.max(0,t.hit-dt);if(t.dead){t.dead-=dt;if(t.dead<=0){t.dead=0;t.hp=4}}}
  if(!quarryOpen()||!still||hero.cool>0||S.stone>=WOODMAX||wolves.some(w=>dist(w,hero)<130))return;
  const t=stones.find(t=>!t.dead&&dist(t,hero)<130);if(!t)return;
  hero.cool=.55;hero.atk=.22;t.hp--;t.hit=.2;shake=7;ses('hit');face(hero,t.x-hero.x,t.y-hero.y);burst(t.x,t.y-50,'#8fa3b4',7);
  if(t.hp<=0){t.dead=25;S.stone=Math.min(WOODMAX,S.stone+5);fly(t,hero,'stone');ses('pick');say(t.x,t.y-150,'+5 🪨')}
}
// ---------- Atölye ve siparişler ----------
function addRaw(k,at){if(!shopBuilt()||S.raw[k]>=RAWMAX)return;S.raw[k]++;if(at)say(at.x,at.y-190,'+1 '+WARE[k].icon)}
let craftT=0;
function craft(dt){
  if(!shopBuilt())return;
  craftT+=dt;if(craftT<9)return;craftT=0;
  let made=0;for(const k in WARE){const n=Math.min(S.shopLv,S.raw[k],RAWMAX-S.ware[k]);S.raw[k]-=n;S.ware[k]+=n;made+=n}
  if(made)say(WORKSHOP.x,WORKSHOP.y-220,'+'+made+' ürün');
}
const newOrder=()=>{const keys=Object.keys(WARE),k=keys[Math.random()*keys.length|0],n=(k==='pelt'?2:4)+(Math.random()*4|0);
  return {k,n,gold:Math.round(n*WARE[k].value*(1+.1*(S.shopLv-1))/10)*10}};
function orders(){if(shopBuilt()&&isMarket())while(S.orders.length<3)S.orders.push(newOrder())}
const fillable=()=>S.orders.findIndex(o=>S.ware[o.k]>=o.n);
const shopPrice=()=>round10(1500*Math.pow(2,S.shopLv-1)), shopStone=()=>30*S.shopLv;
const minerPrice=()=>round10(1200*Math.pow(1.8,S.miners));
let miners=[],pileT=0;
function mine(dt){
  while(miners.length<S.miners)miners.push({i:miners.length,x:HUT.x+rand(-60,60),y:HUT.y+rand(100,150),carry:0,t:0,atk:0,face:1,back:false,walk:0,state:0});
  for(const m of miners){
    m.atk=Math.max(0,m.atk-dt);
    if(m.carry>=MINERCARRY)m.state=1;
    if(m.state===1){
      if(walkTo(m,{x:PILE.x+(m.i-1)*60,y:PILE.y-60},230,dt)){const n=Math.min(m.carry,PILEMAX-S.pile);S.pile+=n;m.carry-=n;if(n)fly(m,PILE,'stone');if(!m.carry)m.state=0}
    }else{
      const spot={x:QUARRY.x+[-200,0,190][m.i%3],y:QUARRY.y+[30,160,20][m.i%3]};
      if(walkTo(m,spot,230,dt)||dist(m,spot)<20){m.t+=dt;m.atk=.11+Math.sin(T*5+m.i)*.1;if(m.t>.35){m.t=0;m.carry++}}
    }
  }
  // taş isteyen arsa istiften kendiliğinden beslenir
  pileT-=dt;if(pileT>0||!S.pile)return;
  const t=sites().find(t=>t.res==='stone');if(!t)return;
  pileT=.15;S.pile--;t.add();fly(PILE,t.p,'stone');
  if(t.need===1){ses('up');say(t.p.x,t.p.y-200,t.done);gain(25);save()}
}
// kayıp balıkçı: bulunca peşimizden gelir
function lost(dt){
  if(!fishStory()||S.brought)return;
  if(!S.friend)return;
  if(dist(friend,hero)>95)walkTo(friend,hero,pace()*.95,dt);
  S.fx=friend.x;S.fy=friend.y;
  if(inside(V.ana,friend)&&dist(friend,chiefPos)<260){S.brought=1;ses('up');S.fx=friend.x;save();
    dialog('Muhtar','Arkadaşımız sağ salim döndü! İskeleyi onardık, artık batıda balık tutabilirsin. Balık için tezgâhı büyütmelisin: '+INFO.fish.setup+' balık götür.')}
}
// kuledeki okçular köye yaklaşan hayvanı vurur, eti tezgâha gider
const towerCool={};
function towers(dt){
  if(S.phase<2)return;
  corners().slice(0,S.towers).forEach((t,i)=>{
    towerCool[i]=(towerCool[i]||0)-dt;if(towerCool[i]>0)return;
    const w=wolves.filter(w=>(w.f==='ana'||w.f==='raid')&&dist(w,t)<900).sort((a,b)=>dist(a,t)-dist(b,t))[0];if(!w)return;
    towerCool[i]=1.6;w.hp--;w.hit=.15;flies.push({a:{x:t.x,y:t.y},b:{x:w.x,y:w.y},t:0,arrow:true});
    if(w.hp<=0&&w.f==='raid'){kill(w);return}
    if(w.hp<=0){wolves.splice(wolves.indexOf(w),1);const n=BEAST[w.type].loot;stockUp('meat',n);gain(2);S.wolves++;addRaw('fur',w);burst(w.x,w.y-50,'#b91c1c',8);say(w.x,w.y-120,'+'+n+' 🥩')}
  });
}
// ---------- Müşteriler: tek tezgâh ----------
const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
let custT=1;
const queuePos=i=>{const n=Math.max(1,S.clerks);return {x:STALL.x+(i%n-(n-1)/2)*80,y:STALL.y+110+Math.floor(i/n)*75}};
const custHome=()=>({x:5040,y:4140});
const pick_=()=>{const l=openGoods().filter(g=>ready(g)&&S.stock[g]>0);return l.length?l[Math.random()*l.length|0]:'meat'};
function market(dt){
  if(stallOpen()){
    custT-=dt;
    if(custT<=0){
      custT=rand(3,5)/(1+S.clerks*.5+S.towers*.15+(expanded()?S.house.filter(h=>h>=HOUSEW).length*.25:0));
      if(customers.filter(c=>c.state!==2).length<Math.max(1,S.clerks)+2)
        customers.push({...custHome(),kind:KINDS[Math.random()*4|0],good:pick_(),state:0,want:1+(Math.random()*4|0),wait:0,face:1,back:false,walk:0});
    }
    const line=customers.filter(c=>c.state!==2),servers=S.clerks||(manning()?1:0);
    line.forEach((c,i)=>{
      const there=walkTo(c,queuePos(i),150,dt);
      c.front=there&&i<servers;
      if(c.front){c.back=true;c.wait+=dt;
        if(!(S.stock[c.good]>0&&ready(c.good)))c.good=pick_();
        const n=c.good;
        if(c.wait>1&&S.stock[n]>0){const q=Math.min(c.want,S.stock[n]),g=q*price(n);S.stock[n]-=q;S.sold[n]+=q;S.money+=g;ses('money');gain(q);fly(STALL,c,n);c.state=2;ses('sell');say(c.x,c.y-190,'+'+g)}}
    });
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    if(c.state===2&&walkTo(c,custHome(),160,dt))c.gone=true;
  }
  customers=customers.filter(c=>!c.gone);
}
// ---------- Avcılar: kulübeden yönlendirilir; seçilmezse rastgele gider ----------
const carryOf=l=>20+5*(l-MINLV);
const JOBNAME={auto:'🎲 Rastgele',wolf:'🐺 Kurt',fish:'🐟 Balık',bear:'🐻 Ayı',east:'🐯 Doğu'};
const JOBGOOD={wolf:'meat',fish:'fish',bear:'bear',east:'wild'};
const openJobs=()=>openGoods().map(g=>g==='meat'?'wolf':g==='wild'?'east':g);
function syncCrew(){
  S.crew.forEach((c,i)=>{if(!hunters.some(h=>h.i===i))hunters.push({i,x:CHIEF.x+rand(-60,60),y:CHIEF.y+rand(40,90),carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0,t:0,job:null})});
  hunters=hunters.filter(h=>h.i<S.crew.length);
}
function workers(dt){
  syncCrew();
  const taken=new Set(),jobs=openJobs();
  for(const h of hunters){
    const c=S.crew[h.i],lv=c.lv,speed=165+20*lv;
    h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    const want=c.job!=='auto'&&jobs.includes(c.job)?c.job:null;
    if(!h.carry&&(!h.job||(want&&h.job!==want)))h.job=want||jobs[Math.random()*jobs.length|0];
    if(!h.job)continue;
    const good=JOBGOOD[h.job];
    if(h.carry>=carryOf(lv))h.state=1;
    if(h.state===1){
      const dest={x:STALL.x+(h.i%6-2.5)*55,y:STALL.y-110-(h.i>5?60:0)};
      if(walkTo(h,dest,speed,dt)){stockUp(good,h.carry);fly(h,STALL,good);h.carry=0;h.state=0;h.job=null}
    }else if(h.job!=='fish'){
      const f=h.job==='bear'?'ayi':h.job==='east'?'east':'ana';
      const prey=wolves.filter(w=>w.f===f).sort((a,b)=>dist(a,h)-dist(b,h));
      const w=prey.find(w=>!taken.has(w))||prey[0];
      const d=drops.find(d=>d.k===good&&!taken.has(d)&&dist(d,h)<220);
      if(d){taken.add(d);if(walkTo(h,d,speed,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry++}}
      else if(w){taken.add(w);if(dist(h,w)>100)walkTo(h,w,speed,dt);else if(h.cool<=0){h.cool=Math.max(.4,1-.08*lv);h.atk=.22;w.hp-=.7+.3*lv;w.hit=.15;if(w.hp<=0&&wolves.includes(w))kill(w)}}
      else walkTo(h,f==='east'?{x:FOREST.east.x-600,y:FOREST.east.y+(h.i%6-2.5)*80}:f==='ayi'?{x:FOREST.ayi.x+(h.i%6-2.5)*70,y:FOREST.ayi.y+300}:{x:GATES.ana.s.x+(h.i%6-2.5)*60,y:GATES.ana.s.y+200},speed,dt);
    }else{
      const spot=SPOTS[h.i%SPOTS.length];
      if(walkTo(h,spot,speed,dt)||dist(h,spot)<20){h.t+=dt*(1+.25*(lv-1));h.atk=.11+Math.sin(T*3+h.i)*.05;if(h.t>1.4){h.t=0;h.carry++;addRaw('oil');gain(1)}}
    }
  }
}

// ---------- Görevler ----------
const HUNT=5, ASK=20;
const nearest_=list=>list.sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
const hunting=()=>nearest_(drops.filter(d=>d.k==='meat'))||nearest_(wolves.filter(w=>w.f==='ana'))||{x:GATES.ana.s.x,y:GATES.ana.s.y+400};
const boss=()=>hutBuilt()?HUT:CHIEF;
const chop=p=>S[p.res]>0&&S[p.res]>=Math.min(p.need,12)?p.p:p.res==='stone'?liveStone():liveTree()||GROVE;
const matTask=(id,t)=>({t,n:MATS[id].n,v:()=>S.mat[id]||0,gift:400,xp:80,go:()=>{const p=sites().find(p=>p.mat);return p&&chop(p)}});
const talkTask=(id,t)=>({t,n:1,v:()=>S.talked[id]?1:0,gift:50,xp:20,go:()=>CHIEF,talk:id});
const lvTask=n=>({t:'Seviye '+n+' ol',n,v:()=>S.level,gift:n*50,xp:0,go:hunting});
const towerTask=n=>({t:'Muhtardan '+n+'. gözcü kulesini diktir',n,v:()=>S.towers,gift:300*n,xp:60,go:()=>CHIEF});
const TASKLIST={
  meat:{t:'Tezgâha 15 et götür, tezgâhı aç',n:15,v:()=>S.setup.meat,gift:60,xp:20,go:()=>S.meat?STALL:hunting()},
  sell:{t:'Tezgâhın yanında durup 10 et sat',n:10,v:()=>S.sold.meat,gift:100,xp:25,go:()=>S.stock.meat?sellSpot():hunting()},
  hunter:{t:'Muhtarla konuş, bir avcı al',n:1,v:()=>S.crew.length,gift:150,xp:30,go:()=>boss()},
  clerk:{t:'Tezgâhtar tut',n:1,v:()=>S.clerks,gift:150,xp:40,go:()=>boss()},
  lv5:{t:'Seviye 5 ol',n:5,v:()=>S.level,gift:200,xp:0,go:hunting},
  talkFish:talkTask('talkFish','Muhtarla konuş'),
  find:{t:'Kayıp balıkçıyı bul (batı kapısı)',n:1,v:()=>S.friend,gift:100,xp:40,go:()=>friend},
  bring:{t:'Balıkçıyı muhtara getir',n:1,v:()=>S.brought,gift:300,xp:80,go:()=>dist(friend,hero)>250?friend:chiefPos},
  fishStall:{t:'Tezgâhı büyüt: 10 balık götür',n:10,v:()=>S.setup.fish,gift:250,xp:60,go:()=>S.fish>=Math.min(cap(),10-S.setup.fish)?STALL:SPOTS[0]},
  clerk2:{t:'2. tezgâhtarı al',n:2,v:()=>S.clerks,gift:300,xp:60,go:()=>boss()},
  talkHouse:talkTask('talkHouse','Muhtarla konuş'),
  house:{t:'Odun kes, 2 ev yap',n:2,v:()=>S.house.filter(h=>h>=HOUSEW).length,gift:400,xp:100,go:()=>{const p=sites()[0];return p&&chop(p)}},
  hut:{t:'İşçi kulübesi dik (odun)',n:HUTW,v:()=>S.hut,gift:300,xp:100,go:()=>{const p=sites()[0];return p&&chop(p)}},
  crew3:{t:'Kulübeden 3 avcıya ulaş',n:3,v:()=>S.crew.length,gift:300,xp:60,go:()=>boss()},
  upg:{t:'Kulübede bir avcıyı geliştir',n:1,v:()=>S.ups,gift:300,xp:60,go:()=>boss()},
  tower:{t:'Muhtardan bir kule diktir',n:1,v:()=>S.towers,gift:300,xp:60,go:()=>CHIEF},
  lv10:{t:'Seviye 10 ol',n:10,v:()=>S.level,gift:600,xp:0,go:hunting},
  raid:{t:'Ayı baskını! Köyü savun',n:RAID,v:()=>S.raidKills,gift:600,xp:100,go:()=>nearest_(wolves.filter(w=>w.f==='raid'))||{x:5000,y:5800}},
  talkRepair:talkTask('talkRepair','Muhtarla konuş'),
  repair:matTask('repair','Surları onar: odun götür'),
  wall2:matTask('wall2','Suru Sv.2 yap: odun götür'),
  talkBear:talkTask('talkBear','Muhtarla konuş'),
  build2:matTask('build2','Binaları Sv.2 yap: odun götür'),
  wall3:matTask('wall3','Suru Sv.3 yap: odun götür'),
  build3:matTask('build3','Binaları Sv.3 yap: odun götür'),
  talkShop:talkTask('talkShop','Muhtarla konuş'),
  shop:matTask('shop','Atölye kur: odun götür'),
  order:{t:'Marketten 1 özel sipariş teslim et',n:1,v:()=>S.ordersDone,gift:800,xp:150,go:()=>fillable()>=0?STALL:S.ware.fur||S.raw.fur?WORKSHOP:hunting()},
  lv12:lvTask(12),lv15:lvTask(15),lv18:lvTask(18),
  tower2:towerTask(2),tower3:towerTask(3),tower4:towerTask(4),
  talkEast:talkTask('talkEast','Muhtarla konuş'),
  tigers:{t:'Doğuda 3 kaplan avla',n:3,v:()=>S.tigers-S.tfrom,gift:1200,xp:200,go:()=>nearest_(wolves.filter(w=>w.type==='kaplan'))||FOREST.east},
  eastStall:{t:'Tezgâha 10 yaban eti götür',n:10,v:()=>S.setup.wild,gift:1200,xp:200,go:()=>S.wild?STALL:nearest_(drops.filter(d=>d.k==='wild'))||nearest_(wolves.filter(w=>w.f==='east'))||FOREST.east},
  lions:{t:'Doğuda 3 aslan avla',n:3,v:()=>S.lions-S.lfrom,gift:1500,xp:250,go:()=>nearest_(wolves.filter(w=>w.type==='aslan'))||FOREST.east},
  talkStone:talkTask('talkStone','Muhtarla konuş'),
  miner:{t:'İşçi kulübesinden madenci al',n:1,v:()=>S.miners,gift:500,xp:100,go:()=>HUT},
  wall4:matTask('wall4','Taş sur: kuzeydoğudan taş getir'),
  build4:matTask('build4','Taş binalar: taş getir'),
  bears:{t:'Ayı vadisinde 3 ayı avla (kuzey)',n:3,v:()=>S.bears-S.bfrom,gift:600,xp:120,go:()=>nearest_(wolves.filter(w=>w.type==='ayi'))||FOREST.ayi},
  bearStall:{t:'Tezgâha 10 ayı eti götür',n:10,v:()=>S.setup.bear,gift:600,xp:120,go:()=>S.bear?STALL:nearest_(drops.filter(d=>d.k==='bear'))||nearest_(wolves.filter(w=>w.type==='ayi'))||FOREST.ayi},
  clerk3:{t:'3. tezgâhtarı al',n:3,v:()=>S.clerks,gift:800,xp:150,go:()=>boss()}
};
const TASKS=ORDER.map(id=>TASKLIST[id]);
function endless(k){
  const c=Math.floor(k/3)+1;
  return [{t:(20*c)+' doğu avı yap',n:20*c,raw:()=>S.tigers+S.lions,gift:900*c,xp:80*c},{t:(80*c)+' et sat',n:80*c,raw:()=>S.sold.meat,gift:300*c,xp:40*c},{t:(50*c)+' balık sat',n:50*c,raw:()=>S.sold.fish,gift:400*c,xp:50*c},{t:(20*c)+' ayı avlansın',n:20*c,raw:()=>S.bears,gift:600*c,xp:60*c}][k%4];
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
  applyGrowth();gain(q.xp);save();
}
function goalPoint(){
  if(S.phase===0)return S.wood>=10?FIRE:liveTree();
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

// ---------- Konuşmalar ----------
let near_=false,fireAsk=null,menuOf='chief',talkWith=null;
function halt(){paused=true;stick.id=null;stick.dx=stick.dy=stick.sx=stick.sy=0;for(const k in keys)keys[k]=0}
function dialog(name,text){halt();$('talkName').textContent=name;$('talkText').textContent=text;$('talk').classList.add('on')}
function keeperTalk(){
  if(S.keeper===0)return;
  if(S.keeper===1){S.keeper=2;dialog('Muhtar','Hoş geldin yolcu. Kış sert, köy aç. Bana '+ASK+' et getirirsen kapıları sana açarım. Elindekini parça parça da verebilirsin.')}
  else{
    const n=Math.min(S.meat,ASK-S.given);S.meat-=n;S.given+=n;if(n)ses('sell');
    if(S.given<ASK)dialog('Muhtar',(n?'Sağ ol, '+n+' et aldım. ':'')+(ASK-S.given)+' et daha lazım.');
    else{S.phase=2;wolves=[];drops=[];S.wood=0;gain(30);ses('up');dialog('Muhtar','Köye hoş geldin! Tezgâhını kur. Ben kuyunun yanına gidiyorum; bir şey lazım olunca yanıma gelip Konuş düğmesine bas.')}
  }
  save();
}
const STORY={
  talkFish:'Bir arkadaşımız balık tutmaya gitti, geri dönmedi. Batı kapısından çık, göl kıyısında güneye bak. Onu bul getir.',
  talkHouse:'Köyümüz gelişiyor, misafir çoğaldı. Surları doğuya genişlettik. Odun kes, 2 ev yap.',
  talkRepair:'Surlar parçalandı! Güneydeki ağaçlardan odun kes, güneybatıdaki istife götür. Önce onaralım, sonra güçlendirelim.',
  talkShop:'Tezgâhımız artık market oldu! Özel siparişler gelecek. Kurt postu, ayı postu ve balık yağı işlemek için odun getir, bir atölye kuralım.',
  talkEast:'Surlar sağlam, dört kulemiz nöbette. Artık doğu kapısını açabiliriz! Orada kaplanlar ve aslanlar var, dikkatli ol.',
  talkStone:'Ahşap artık yetmiyor, taşa geçiyoruz. Kuzeydoğuda bir taş ocağı var: taşların yanında durup kır, buraya getir.',
  talkBear:'Kuzeydeki ayılar yolculara zarar veriyormuş. Ayı vadisine git, bir kontrol et; birkaç tanesini avla.'
};
function chiefTalk(){
  const q=task();
  if(q.talk&&!S.talked[q.talk]){
    S.talked[q.talk]=1;if(q.talk==='talkBear')S.bfrom=S.bears;if(q.talk==='talkEast'){S.tfrom=S.tigers;S.lfrom=S.lions}
    dialog('Muhtar',STORY[q.talk]);save();return;
  }
  openMenu('chief');
}
// yaklaşınca "Konuş" düğmesi çıkar; menü kendiliğinden açılmaz
function talk(){
  if(S.phase===1){
    const close=S.keeper>0&&dist(hero,KEEPER)<120;
    if(close&&!near_){near_=true;keeperTalk()}else if(!close&&dist(hero,KEEPER)>170)near_=false;
  }
  talkWith=null;
  if(S.phase>=2){
    if(fishStory()&&!S.friend&&dist(hero,friend)<150)talkWith='friend';
    else if(dist(hero,chiefPos)<150)talkWith='chief';
    else if(hutBuilt()&&dist(hero,HUT)<190)talkWith='hut';
    else if(shopBuilt()&&dist(hero,WORKSHOP)<190)talkWith='shop';
    else if(isMarket()&&dist(hero,STALL)<stallHalf()+40)talkWith='market';
  }
}
function talkPress(){
  if(talkWith==='friend'){S.friend=1;ses('up');dialog('Kayıp balıkçı','Şükür! Teknem parçalandı, kurtlardan da çıkamadım. Peşinden geliyorum, beni muhtara götür.');save()}
  else if(talkWith==='chief')chiefTalk();
  else if(talkWith)openMenu(talkWith);
}
const round10=v=>Math.round(v/10)*10;
const hirePrice=()=>round10(250*Math.pow(1.5,S.crew.length));
const clerkPrice=()=>round10(300*Math.pow(2.4,S.clerks));
const towerPrice=()=>round10(750*Math.pow(1.6,S.towers));
const levelPrice=l=>round10(300*Math.pow(1.8,l-MINLV));
function openMenu(who){halt();menuOf=who;fireAsk=null;menu_();$('lodge').classList.add('on')}
function menu_(){
  const box=$('lodgeList');box.innerHTML='';$('lodgeTitle').textContent={hut:'İşçi kulübesi',chief:'Muhtar',shop:'Atölye',market:'Market'}[menuOf];$('lodgeGold').textContent='Altının: 🪙 '+S.money;
  const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e};
  const btn=(text,parent,off,fn,cls)=>{const b=el('button',text,parent,cls);b.disabled=off;b.onclick=fn;return b};
  const buy=c=>{S.money-=c;sesAc();ses('up')},done=()=>{syncCrew();save();menu_()};
  if(menuOf==='market'){
    if(!shopBuilt()){el('p','Özel siparişler atölye kurulunca gelir.',box);return}
    el('h3','Özel siparişler',box);
    S.orders.forEach((o,i)=>{const W=WARE[o.k],row=el('div','',box,'row');el('span',W.icon+' '+o.n+' '+W.ad+' (var: '+S.ware[o.k]+')',row);
      btn('Ver 🪙'+o.gold,row,S.ware[o.k]<o.n,()=>{S.ware[o.k]-=o.n;S.money+=o.gold;S.ordersDone++;S.orders[i]=newOrder();gain(20);sesAc();ses('money');done()});
      btn('✕',row,false,()=>{S.orders[i]=newOrder();done()},'alt')});
    return;
  }
  if(menuOf==='shop'){
    el('h3','Atölye Sv.'+S.shopLv,box);el('p','Her turda her üründen en çok '+S.shopLv+' tane işlenir.',box);
    for(const k in WARE)el('p',WARE[k].icon+' '+WARE[k].ad+': '+S.ware[k]+' hazır · '+S.raw[k]+' bekliyor',box);
    if(S.shopLv<SHOPMAX){const c=shopPrice(),st=quarryOpen()?shopStone():0;
      btn('⬆ Geliştir — 🪙 '+c+(st?' + 🪨 '+st+' (istifte '+S.pile+')':''),box,S.money<c||S.pile<st,()=>{buy(c);S.pile-=st;S.shopLv++;done()})}
    return;
  }
  if(!stallOpen()){el('p','Önce tezgâhı kur: '+INFO.meat.setup+' et götür ('+S.setup.meat+'/'+INFO.meat.setup+').',box);return}
  if(menuOf==='hut'||!hutBuilt()){
    el('h3','Tezgâhtar '+S.clerks+'/'+maxClerk(),box);
    if(S.clerks<maxClerk()){const c=clerkPrice();btn('+ Tezgâhtar — 🪙 '+c,box,S.money<c,()=>{buy(c);S.clerks++;done()})}
    el('h3','Avcılar '+S.crew.length+'/'+maxCrew(),box);
    const jobs=['auto',...openJobs()];
    S.crew.forEach((h,i)=>{
      const row=el('div','',box,'row');el('span',(i+1)+'. Sv.'+h.lv+' · 🎒'+carryOf(h.lv),row);
      const job=jobs.includes(h.job)?h.job:'auto';
      btn(JOBNAME[job],row,jobs.length<3,()=>{h.job=jobs[(jobs.indexOf(job)+1)%jobs.length];done()},'alt');
      const c=levelPrice(h.lv);btn(h.lv>=MAXLEVEL?'En üst':'⬆ 🪙'+c,row,h.lv>=MAXLEVEL||S.money<c,()=>{buy(c);h.lv++;S.ups++;done()});
      btn(fireAsk===i?'Emin?':'✕',row,false,()=>{if(fireAsk!==i){fireAsk=i;menu_();return}fireAsk=null;S.crew.splice(i,1);hunters=[];done()},'alt');
    });
    if(S.crew.length<maxCrew()){const c=hirePrice();btn('+ Avcı al (Sv.2) — 🪙 '+c,box,S.money<c,()=>{buy(c);S.crew.push({lv:MINLV,job:'auto'});done()})}
    if(quarryOpen()&&menuOf==='hut'){
      el('h3','Madenciler '+S.miners+'/'+MAXMINER,box);el('p','Her biri '+MINERCARRY+' taş taşır. İstifte: '+S.pile+'/'+PILEMAX,box);
      if(S.miners<MAXMINER){const c=minerPrice();btn('+ Madenci al — 🪙 '+c,box,S.money<c,()=>{buy(c);S.miners++;done()})}
    }
  }else el('p','Tezgâhtar ve avcılar artık işçi kulübesinde.',box);
  if(menuOf==='chief'){
    el('h3','Kule '+S.towers+'/4',box);
    if(S.level<5)el('p',"Kuleler seviye 5'te açılır.",box);
    else if(S.towers<4){const c=towerPrice();btn('+ Kule dik — 🪙 '+c,box,S.money<c,()=>{buy(c);S.towers++;gain(15);done()})}
  }
}
$('lodgeClose').onclick=()=>{paused=false;$('lodge').classList.remove('on')};
$('talkOk').onclick=()=>{paused=false;$('talk').classList.remove('on')};
$('talkBtn').onclick=()=>{sesAc();talkPress()};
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
  $('woodPill').hidden=!(S.phase>=2&&(S.wood||sites().length));setText('wood',S.wood+'/'+WOODMAX);
  $('stonePill').hidden=!(quarryOpen()&&(S.stone||sites().some(t=>t.res==='stone')));setText('stone',S.stone+'/'+WOODMAX);
  $('fishPill').hidden=!S.fish;$('bearPill').hidden=!S.bear;$('wildPill').hidden=!S.wild;setText('wild',S.wild+'/'+cap());
  $('talkBtn').hidden=!talkWith||paused;
  setText('fish',S.fish+'/'+cap());setText('bear',S.bear+'/'+cap());
  requestAnimationFrame(loop);
}
// Oyun kapalıyken tezgâhtarlı köyler çalışır (en çok 2 saat)
function offline(){
  const sec=Math.min(7200,(Date.now()-S.time)/1000);if(!(sec>60)||!S.clerks)return;
  const earn=Math.floor(sec/60)*S.crew.length*price('meat');
  if(!earn)return;S.money+=earn;say(hero.x,hero.y-220,'Sen yokken '+earn+' altın kazandın');save();
}
const soundText=()=>$('sound').textContent=muted?'🔇 Ses kapalı':'🔊 Ses açık';
$('sound').onclick=()=>{muted=!muted;sesAc();try{localStorage.setItem('snowwar.ses',muted?'0':'1')}catch(e){}soundText()};soundText();
const NEWSKEY='snowwar.yenilik21';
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
