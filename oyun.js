'use strict';
const $=id=>document.getElementById(id), cv=$('c'), ctx=cv.getContext('2d');

// Dünya: tek köy; batıda göl ve iskele, kuzeyde ayı vadisi, güneyde ilk kamp ateşi
const W=9600,H=13700;
// köy kare değil: parçalardan oluşur, geliştikçe her yöne kanat ekler
const mk=(x0,y0,x1,y1)=>({x:(x0+x1)/2,y:(y0+y1)/2,a:(x1-x0)/2,b:(y1-y0)/2,x0,y0,x1,y1});
const CX=5000,CY=4500,HALF=1200; // köy her zaman kare
const RIVER={x0:6900,x1:7150,y1:3500,by:2800}; // madene giden yoldaki nehir ve köprü
const HALL={x:5000,y:4610},HALLSITE={x:5240,y:4790};
const HALLS=[1.7,2,1.6,1.65,1.65,1.45,1.48,1.51,1.54,1.57]; // seviyeye göre boy: evlerden hep büyük
const hallScale=()=>HALLS[Math.min(10,Math.max(1,S.lv.hall))-1];
const hallHalf=()=>{const l=S.lv.hall,k=hallScale()*35;return [(l>=6?3.4:l>=3?2.8:1.9)*k+30,(l>=3?1.9:1.5)*k+30]};
const hallFoot=()=>{const h=hallHalf();return (S.pos.hall||{}).r%2?[h[1],h[0]]:h};
const inHall=p=>{if(S.phase<2)return false;const [a,b]=hallFoot();return Math.abs(p.x-HALL.x)<a&&Math.abs(p.y-HALL.y)<b};
let VR=[mk(CX-HALF,CY-HALF,CX+HALF,CY+HALF)];
const inVil=(p,m=0)=>VR.some(r=>p.x>=r.x0+m&&p.x<=r.x1-m&&p.y>=r.y0+m&&p.y<=r.y1-m);
const SHORE=900; // gölün kıyısı
const INFO={meat:{ad:'et',icon:'🥩',price:8,setup:15},fish:{ad:'balık',icon:'🐟',price:13,setup:10},bear:{ad:'ayı eti',icon:'🍖',price:30,setup:10},deer:{ad:'geyik eti',icon:'🥓',price:42,setup:10},wild:{ad:'yaban eti',icon:'🍗',price:55,setup:10},mamut:{ad:'mamut eti',icon:'🦣',price:90,setup:10}};
const GOODS=['meat','fish','bear','deer','wild','mamut'];
const FIRE={x:5000,y:6800};
const FOREST={ana:{x:5000,y:4700,a:1650,b:1750},ayi:{x:4500,y:2000,a:800,b:550},east:{x:8500,y:4700,a:800,b:1000},mamut:{x:4800,y:600,a:900,b:450},geyik:{x:2200,y:6300,a:800,b:600}};
const K=Math.SQRT1_2;
const DOCK={x0:SHORE-200,x1:SHORE+40,y0:4230,y1:5170,y:4700}; // kıyı boyunca düz, geniş iskele
const FHUT={x:1130,y:4470},DEPO={x:1150,y:4960},FISHERMAN={x:1230,y:4580},REPAIRSITE={x:4620,y:3440},WESTEND=1800,WOODPRICE=1,STONEPRICE=20,MAXFISHER=3,FISHBAG=20;
const SPOTS=[3,4,2,5,1,6,0].map(i=>({x:DOCK.x0+55,y:DOCK.y0+80+i*130}));
const WELL={x:4610,y:4640},CHIEF={x:4880,y:4870},STALL={x:4850,y:4260},FIREPIT={x:4700,y:4880};
const QUARRY={x:8200,y:1900},MCHIEF={x:7890,y:2110},MDEPO={x:8430,y:2150},ROCK={x:8200,y:1990},ROCKN=3000; // maden: nehrin ötesinde, uzak kuzeydoğu
const VDEPO={x:4630,y:5170},MARKET={x:5440,y:4390},LOAD=100,CARTPRICE=500;
const WALLSITE={x:4480,y:5020},EVSITE={x:5340,y:4050},RAID=4;
const ODUNCU={x:5600,y:5120},LUMBER={x:5780,y:4880},MAXCUTTER=3;
// market, atölye, madenciler
const ISCI={x:5980,y:4460},TRADE={x:4600,y:4350},HOUR=3600,WAGE=[0,2000],WHOURS=[0,2],CUTMAX=5;
const WORKSHOP=MARKET,MINERCARRY=50,MAXMINER=3,SHOPMAX=5,RAWMAX=99;
const WARE={pelt:{ad:'Ayı postu',icon:'🐻',value:150},fur:{ad:'Kurt postu',icon:'🐺',value:60},oil:{ad:'Balık yağı',icon:'🛢️',value:50},hide:{ad:'Geyik derisi',icon:'🦌',value:100}};
const HUT={x:5960,y:5120},HOUSES=[{x:4790,y:3560},{x:5210,y:3560},{x:4790,y:3830},{x:5210,y:3830}];
const GROVE={x:5650,y:5800},LOST={x:2150,y:4640};
const woodMax=()=>100+10*(S.level-1); // odun ve taş sınırı seviyeyle büyür
const GATES={n:{x:5000,y:3350},s:{x:5000,y:5450},w:{x:4350,y:4700},e:{x:5650,y:4700},m:{x:5450,y:3800}};
const SIDE={n:[0,-1],s:[0,1],w:[-1,0],e:[1,0],m:[1,0]};
const KEEPER={x:5150,y:5820}; // muhtar ilk başta köy girişinde bekler
// ---------- Taşınabilen binalar ----------
const HOME={x0:3950,x1:6050,y0:3450,y1:5550}; // bina konabilecek alan
const MOVE={hall:{o:HALL,r:300,ad:'Belediye'},kulube:{o:HUT,r:200,ad:'Avcı kulübesi'},oduncu:{o:ODUNCU,r:200,ad:'Oduncu kulübesi'},isci:{o:ISCI,r:180,ad:'İşçi kulübesi'},
  ev0:{o:HOUSES[0],r:150,ad:'Ev 1'},ev1:{o:HOUSES[1],r:150,ad:'Ev 2'},ev2:{o:HOUSES[2],r:150,ad:'Ev 3'},ev3:{o:HOUSES[3],r:150,ad:'Ev 4'},
  stall:{o:STALL,r:190,ad:'Tezgâh'},well:{o:WELL,r:90,ad:'Kuyu'},
  vdepo:{o:VDEPO,r:200,ad:'Köy deposu'},market:{o:MARKET,r:270,ad:'Market'},trade:{o:TRADE,r:200,ad:'Ticaret binası'}};
const DEF={};for(const k in MOVE)DEF[k]={x:MOVE[k].o.x,y:MOVE[k].o.y};
const rotOf=id=>((S.pos[id]||{}).r||0)*Math.PI/2;
function applyPos(){
  for(const k in MOVE){const p=S.pos[k]||DEF[k];MOVE[k].o.x=p.x;MOVE[k].o.y=p.y}
  LUMBER.x=ODUNCU.x+180;LUMBER.y=ODUNCU.y-240;HALLSITE.x=HALL.x+240;HALLSITE.y=HALL.y+180;
}
// taşınan bina surun dışında kalırsa sur ona doğru genişler
const corners=()=>{const r=VR[0];return [{x:r.x0+45,y:r.y0+45},{x:r.x1-45,y:r.y0+45},{x:r.x0+45,y:r.y1-45},{x:r.x1-45,y:r.y1-45}]};
const MAXCLERK=4, MINLV=2, MAXLEVEL=6;

const KEY='snowwar.kayit13';
const goods=()=>({meat:0,fish:0,bear:0,deer:0,wild:0,mamut:0});
const fresh=()=>({phase:0,given:0,wood:0,money:0,meat:0,fish:0,bear:0,deer:0,mamut:0,mamuts:0,mfrom:0,tusk:0,work:[],pos:{},decor:[],car:null,caravans:0,deers:0,dfrom:0,hides:0,xp:0,level:1,keeper:0,kfrom:0,setup:goods(),stock:goods(),sold:goods(),
  clerks:0,cart:{},inf:{fish:0,stone:0},vstone:0,mdepo:0,crew:[],towers:0,tlv:1,lv:{dock:0,isci:0,trade:0,vdepo:0,depo:0,hall:1,house:0,oduncu:0,kulube:0,ev:1,sur:1,shop:0,repair:0},got:{},started:[],cutLv:1,rock:0,vil2:0,convoyOn:0,conv:0,v2:{house:0,stall:0,hut:0,hunters:0,cutters:0,till:0},dug:0,tid:null,roads:{},ore:{coal:0,iron:0,copper:0},mk:0,lastCar:0,cutters:0,lumber:0,fishers:0,depo:0,depoWarned:0,shipOk:0,friend:0,fx:LOST.x,fy:LOST.y,brought:0,talked:{},bfrom:0,ups:0,
  wolves:0,bears:0,task:0,from:0,wild:0,tigers:0,lions:0,tfrom:0,lfrom:0,stone:0,miners:0,pile:0,raw:{pelt:0,fur:0,oil:0,hide:0},ware:{pelt:0,fur:0,oil:0,hide:0},shopLv:1,orders:[],ordersDone:0,raid:0,raidKills:0,time:Date.now()});
let S=fresh();
let resetting=false;
function save(){if(resetting)return;S.time=Date.now();S.tid=ORDER[S.task]||null;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

const rand=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(Y,p,m=0)=>Math.abs(p.x-Y.x)<Y.a-m&&Math.abs(p.y-Y.y)<Y.b-m;
const ORDER=[ // seviye bantları: her satır 10 seviye
  // 1-10 kurt
  'meat','sell','hunter','clerk',
  // 10-20 balık
  'talkFish','find','bring','talkHarbor','harbor','fixDock','fisher','owner','talkWood','woodyard','cutter','talkHunt','hut','talkWorker','fixWorker','worker','talkHouse','house4','vdepo','fishStall','clerk2','crew3','hall2','upg',
  // 20-30 ayı
  'tower','kulube2','tower2','sur2','hall3','raid','talkRepair','repair','oduncu2','hall4','talkBear','bears','ev2','tower3','bearStall','kulube3','sur3','clerk3','vdepo2','hall5',
  // 30-40 geyik
  'talkShop','shop','order','talkDeer','deer','deerStall','hides','tower4','oduncu3','hall6','towerlv','ev3','talkStone','minemeet','talkMine','mineBreak','miner','vdepo3','hall7','sur4','kulube4',
  // 40-50 kaplan ve aslan
  'talkEast','tigers','eastStall','lions','talkVil2','escort','vil2meet','oduncu4','hall8','ev4','kulube5','vdepo4','hall9','ev5','evtas','oduncu5','hall10',
  // 50+ mamut ve ticaret
  'talkMamut','mamuts','mamutStall','talkTrade','fixTrade','caravan','decor3'];
const ORDER36=[ // eski kayıtları taşımak için
  // 1-10 kurt
  'meat','sell','hunter','clerk',
  // 10-20 balık
  'talkFish','find','bring','talkHarbor','harbor','fixDock','fisher','owner','talkWood','woodyard','cutter','talkHunt','hut','talkWorker','fixWorker','worker','talkHouse','house4','vdepo','fishStall','clerk2','crew3','hall2','upg',
  // 20-30 ayı
  'tower','kulube2','tower2','sur2','hall3','raid','talkRepair','repair','hall4','talkBear','bears','ev2','tower3','bearStall','kulube3','sur3','clerk3','hall5',
  // 30-40 geyik
  'talkShop','shop','order','talkDeer','deer','deerStall','hides','tower4','hall6','towerlv','ev3','talkStone','minemeet','miner','hall7','sur4','kulube4',
  // 40-50 kaplan ve aslan
  'talkEast','tigers','eastStall','lions','hall8','ev4','kulube5','hall9','ev5','evtas','hall10',
  // 50+ mamut ve ticaret
  'talkMamut','mamuts','mamutStall','talkTrade','fixTrade','caravan','decor3'];
const BANDS=['meat','talkFish','tower','talkShop','talkEast','talkMamut'];
const xpTotal=l=>40*(l-1)+10*(l-1)*(l-2); // l seviyesine kadar gereken toplam puan
function levelGoal(i){ // bu görev bitince kahraman en az kaçıncı seviyede olmalı
  let b=BANDS.length-1;while(b>0&&i<ORDER.indexOf(BANDS[b]))b--;
  const from=ORDER.indexOf(BANDS[b]),to=b+1<BANDS.length?ORDER.indexOf(BANDS[b+1]):ORDER.length;
  const lo=b?10*b:1;return lo+(10*(b+1)-lo)*(i-from+1)/(to-from);
}
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.lv&&d.crew){const i=ORDER.indexOf('fixDock');if(d.lv.dock===undefined&&(d.task>i||d.fishers>0)){if(d.task>=i)d.task++;d.lv.dock=1}{const n36=ORDER36.length,id=(d.tid==='vil2home'||d.tid==='vil2stall'?'oduncu4':d.tid)||ORDER36[d.task];d.task=id?ORDER.indexOf(id):d.task-n36+ORDER.length;if(d.task<0)d.task=0}S=Object.assign(fresh(),d);S.lv=Object.assign(fresh().lv,d.lv)}}catch(e){}
const passed=id=>S.phase>=2&&S.task>ORDER.indexOf(id), reached=id=>S.phase>=2&&S.task>=ORDER.indexOf(id);
const fishStory=()=>passed('talkFish'), dockOpen=()=>passed('bring'), bearOpen=()=>S.phase>=2&&!!S.talked.talkBear, quarryOpen=()=>S.phase>=2&&!!S.talked.talkStone, eastOpen=()=>S.phase>=2&&!!S.talked.talkEast, deerOpen=()=>S.phase>=2&&!!S.talked.talkDeer, mamutOpen=()=>S.phase>=2&&!!S.talked.talkMamut;
const mineOpen=()=>passed('mineBreak');
const northOpen=()=>S.phase>=2&&(!!S.talked.talkBear||reached('raid'));
const wallLv=()=>S.lv.sur, buildLv=()=>S.lv.ev>=6?4:S.lv.ev>=4?3:S.lv.ev>=2?2:1;
const shopBuilt=()=>S.lv.shop>0, isMarket=()=>S.clerks>=3||!!S.mk;
const wallBroken=()=>S.raid>0&&!S.lv.repair;
const hutBuilt=()=>S.lv.kulube>0;

// ---------- Geliştirmeler: hepsi birbirine bağlı ----------
const PROJ={
  hall:{name:'Belediye',max:10,p:HALLSITE,cost:l=>l<6?['wood',100*l]:['stone',100+50*(l-6)],icon:'🏛️',gain:'her ürün 1 altın pahalı satılır'},
  house:{name:'Ev',max:4,p:HOUSES[0],cost:()=>['wood',100],icon:'🏠',gain:'daha çok müşteri'},
  dock:{name:'İskele',max:1,p:{x:SHORE+110,y:4580},cost:()=>['wood',200],icon:'⚓',gain:'balık tutulur'},
  isci:{name:'İşçi kulübesi',max:1,p:ISCI,cost:()=>['wood',150],icon:'👷',gain:'onarım için işçi tutulur'},
  trade:{name:'Ticaret binası',max:3,p:TRADE,cost:l=>l<1?['wood',500]:['stone',200*l],icon:'⚖️',gain:'kervan ve köy süsleri'},
  oduncu:{name:'Oduncu kulübesi',max:5,p:ODUNCU,cost:l=>['wood',100*Math.max(1,l)],icon:'🪓',gain:'her seviye odun deposuna +2000'},
  vdepo:{name:'Köy deposu',max:5,p:VDEPO,cost:l=>['wood',100*Math.max(1,l)],icon:'📦',gain:'balık ve taş burada toplanır; her seviye balık +1 altın'},
  kulube:{name:'Avcı kulübesi',max:5,p:HUT,cost:l=>['wood',100*Math.max(1,l)],icon:'🛖',gain:'daha çok avcı, büyük çanta'},
  ev:{name:'Evler',max:6,p:EVSITE,cost:l=>l<5?['wood',100*l]:['stone',100],icon:'🏘️',gain:'daha çok müşteri, yüksek fiyat'},
  sur:{name:'Sur',max:4,p:WALLSITE,cost:l=>l<3?['wood',100*l]:['stone',100],icon:'🧱',gain:'sur güçlenir, +20 can'},
  depo:{name:'Balıkhane',max:5,p:DEPO,cost:l=>['wood',100*Math.max(1,l)],icon:'🐟',gain:'nakliye arabası hızlanır, bina büyür'},
  shop:{name:'Atölye bölümü',max:1,p:WORKSHOP,cost:()=>['wood',100]},
  repair:{name:'Sur onarımı',max:1,p:REPAIRSITE,cost:()=>['wood',100]}
};
function req(id){
  const L=S.lv,l=L[id];
  if(id==='hall'&&l>=6&&!quarryOpen())return 'Önce maden açılmalı';
  if(id==='hall'){const a=Math.min(5,Math.floor((l+1)/2)),b=Math.min(5,Math.floor(l/2)); // belediye diğer binalarla birlikte yükselir
    if(L.oduncu<a)return 'Önce oduncu kulübesi Sv.'+a;if(L.vdepo<b)return 'Önce köy deposu Sv.'+b}
  if(id==='oduncu'&&!reached('woodyard'))return 'Muhtar çağıracak';
  if(id==='dock'&&!S.talked.fisherman)return 'Önce balıkhaneyi bul';
  if(id==='isci'&&!reached('fixWorker'))return 'Muhtar çağıracak';
  if(id==='house'&&!L.isci)return 'Önce işçi kulübesini onar';
  if(id==='vdepo'&&L.house<4)return 'Önce 4 evi onar';
  if(id==='trade'&&!reached('fixTrade'))return 'Muhtar çağıracak';
  if(id==='depo'&&!l)return 'Önce balıkçıyla tanış';
  if(id==='kulube'){if(!reached('hut'))return 'Muhtar çağıracak';if(!L.oduncu)return 'Önce oduncu kulübesi kur';if(L.ev<l)return 'Önce evleri Sv.'+l+' yap'}
  if(id==='ev'){if(L.house<4)return 'Önce 4 evi tamamla';if(L.kulube<l)return 'Önce kulübeyi Sv.'+l+' yap';if(l===5&&!quarryOpen())return 'Önce taş ocağı açılmalı'}
  if(id==='sur'){if(l===1&&S.towers<2)return 'Önce 2. kuleyi dik';if(l===2&&L.kulube<3)return 'Önce kulübeyi Sv.3 yap';if(l===3){if(L.ev<3)return 'Önce evleri Sv.3 yap';if(!quarryOpen())return 'Önce taş ocağı açılmalı'}}
  return null;
}
function towerReq(){
  const n=S.towers+1,L=S.lv;
  return n===2&&L.kulube<2?'Önce kulübeyi Sv.2 yap':n===3&&(L.sur<2||L.ev<2)?'Önce suru ve evleri Sv.2 yap':n===4&&L.sur<3?'Önce suru Sv.3 yap':null;
}
const tlvReq=()=>S.lv.kulube<S.tlv+1?'Önce kulübeyi Sv.'+(S.tlv+1)+' yap':null;
const projName=id=>PROJ[id].name+(PROJ[id].max>1&&id!=='house'?' Sv.'+(S.lv[id]+1):'');
const openGoods=()=>GOODS.filter(g=>g==='meat'?S.phase>=2:g==='fish'?dockOpen():g==='bear'?bearOpen():g==='deer'?deerOpen():g==='mamut'?mamutOpen():eastOpen());
const ready=g=>openGoods().includes(g)&&S.setup[g]>=INFO[g].setup;
const stallOpen=()=>ready('meat');
const maxClerk=()=>passed('bearStall')?MAXCLERK:passed('fishStall')?2:1;
const maxCrew=()=>Math.min(mamutOpen()||eastOpen()?15:deerOpen()?14:bearOpen()?12:dockOpen()?8:5,3+3*S.lv.kulube);
function applyGrowth(){ // açılan görevlere göre köy kanatlanır, kapılar dışarı kayar
  applyPos();
  // taşınan bina dışarı taşarsa kare dört yana birlikte büyür
  let h=HALF;const need=(p,r)=>h=Math.max(h,Math.abs(p.x-CX)+r,Math.abs(p.y-CY)+r);
  for(const k in S.pos)if(MOVE[k])need(MOVE[k].o,MOVE[k].r);
  for(const d of S.decor)need(d,90);
  VR=[mk(CX-h,CY-h,CX+h,CY+h)];
  const at_=(axis,v)=>VR.filter(r=>axis==='y'?r.y0<v&&r.y1>v:r.x0<v&&r.x1>v);
  GATES.e.x=Math.max(...at_('y',4700).map(r=>r.x1));GATES.w.x=Math.min(...at_('y',4700).map(r=>r.x0));
  GATES.n.y=Math.min(...at_('x',5000).map(r=>r.y0));GATES.s.y=Math.max(...at_('x',5000).map(r=>r.y1));

  if(S.clerks>=3)S.mk=1; // market bir kez kurulunca kalır
  if(isMarket()){STALL.x=MARKET.x;STALL.y=MARKET.y+140}
}
const price=g=>(g==='fish'?Math.max(0,S.lv.vdepo-1):0)+INFO[g].price+S.towers+2*(S.lv.ev-1)+(S.lv.hall-1)+S.decor.length;
const stallHalf=()=>isMarket()?170:135+30*S.clerks+(dockOpen()?20:0)+(bearOpen()?20:0)+(deerOpen()?20:0)+(eastOpen()?20:0)+(mamutOpen()?20:0);
const sellSpot=()=>({x:STALL.x-stallHalf()-60,y:STALL.y+20});
const home=()=>S.phase>=2?{x:5040,y:4990}:{x:FIRE.x,y:FIRE.y+170};
const chiefPos={...(S.phase>=2?CHIEF:KEEPER),face:1,back:false,walk:0};
const friend={x:S.fx,y:S.fy,face:1,back:false,walk:0};
const hero={...home(),hp:100,face:1,back:false,walk:0,atk:0,cool:0,hurt:0,fishing:0};
const manning=()=>dist(hero,sellSpot())<130;
applyGrowth();
let wolves=[],drops=[],customers=[],flies=[],texts=[],hunters=[],T=0,reveal=S.phase>1||S.keeper>0?1:0,paused=true,tick=0,btick=0;
const say=(x,y,t)=>texts.push({x,y,t,life:1.6});

// ---------- Seviye: can, çanta, hız, silah hepsi seviyeyle artar ----------
const xpNeed=l=>40+20*(l-1);
const maxHp=()=>100+10*(S.level-1)+20*(S.lv.sur-1), cap=()=>10+2*(S.level-1);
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
const usable=()=>S.phase>=2?['s',...(fishStory()?['w']:[]),...(northOpen()?['n']:[]),...(eastOpen()?['e']:[]),]:[];
// açık bölgeler: köy + güney; batı balıkçı, kuzey ayı, doğu kaplan göreviyle açılır
// ---------- 2. köy: güney yolunun sonunda ----------
const V2={x:5000,y:12100},V2CHIEF={x:5000,y:11850},V2HOUSES=[{x:4300,y:11350},{x:5700,y:11350},{x:4300,y:12800},{x:5700,y:12800},{x:4750,y:12900},{x:5250,y:12900}],V2STALL={x:5000,y:12300},V2HUT={x:4200,y:12100},V2WOOD={x:5800,y:12100},V2MAX=5,V2CUT=3;
const escortOn=()=>S.phase>=2&&!S.vil2&&(ORDER[S.task]==='escort'||!!S.convoyOn);
const ROUTE2=[[5000,5850],[5000,6600],[5170,6800],[5000,7000],[5000,10850]],ROUTELEN=ROUTE2.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-ROUTE2[i][0],p[1]-ROUTE2[i][1]),0);
function routeAt(d){let i=0;for(;i<ROUTE2.length-2;i++){const L=Math.hypot(ROUTE2[i+1][0]-ROUTE2[i][0],ROUTE2[i+1][1]-ROUTE2[i][1]);if(d<=L)break;d-=L}
  const [ax,ay]=ROUTE2[i],[bx,by]=ROUTE2[i+1],L=Math.hypot(bx-ax,by-ay),f=Math.min(1,d/L);return {x:ax+(bx-ax)*f,y:ay+(by-ay)*f,ang:Math.atan2(bx-ax,by-ay)}}
const convoyPos=()=>routeAt(S.conv);
const inBox=(p,x0,y0,x1,y1)=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1;
const onBridge=p=>p.y>=RIVER.by-80&&p.y<=RIVER.by+80;
const regionBox=f=>{const F=FOREST[f];return [F.x-F.a,F.y-F.b,F.x+F.a,F.y+F.b]};
function openAreas(){ // açık bölgeler (köyün dışı)
  const out=[[3300,5500,6700,FIRE.y+450]];
  if(fishStory())out.push([dockOpen()?SHORE+20:WESTEND,3900,3900,6450]);
  if(deerOpen())out.push(regionBox('geyik'));
  if(northOpen())out.push([3300,1500,6700,3500],[3300,3300,3900,6000],[6100,3300,6700,6000]);
  if(mamutOpen())out.push([3900,FOREST.mamut.y-FOREST.mamut.b,5700,1550]);
  if(eastOpen())out.push([6200,FOREST.east.y-FOREST.east.b,FOREST.east.x+FOREST.east.a,FOREST.east.y+FOREST.east.b]);
  if(quarryOpen())out.push([6600,1500,9000,3000]);
  if(escortOn()||S.vil2)out.push([4450,5500,5550,10950],[3800,10900,6200,13300]);
  return out;
}
function allowed(p){
  if(inVil(p,-1))return true;
  if(p.x<SHORE+20||p.y>(escortOn()||S.vil2?H:FIRE.y+450))return false;
  if(p.x>RIVER.x0&&p.x<RIVER.x1&&p.y<RIVER.y1&&!onBridge(p))return false;
  return openAreas().some(b=>inBox(p,...b));
}
const atGate=(p,d)=>usable().some(k=>dist(GATES[k],p)<d);
function blocked(o,n){return inVil(o)!==inVil(n)&&!atGate(n,120)}
const onDock=p=>!!S.lv.dock&&p.x>=DOCK.x0&&p.x<=DOCK.x1&&p.y>=DOCK.y0&&p.y<=DOCK.y1;
function canStand(p){
  if(S.phase===0)return dist(p,FIRE)<460&&dist(p,FIRE)>85;
  if((!allowed(p)&&!(dockOpen()&&onDock(p)))||inHall(p))return false;
  if(S.phase===1&&(p.y<5840||(S.keeper===0&&dist(p,FIRE)>720)))return false;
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
// yol bulma: düz gidilemiyorsa kapılar ve köşeler üzerinden en kısa yol
const passable=p=>(allowed(p)||(dockOpen()&&onDock(p)))&&!inHall(p);
function clearLine(a,b){
  const L=dist(a,b),n=Math.ceil(L/15);let was=inVil(a);
  for(let i=1;i<=n;i++){const t=i/n,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},now=inVil(q);
    if(now!==was){ // duvarı kestiği noktayı tam bul: örnek aralığı sonucu değiştirmesin
      let lo=(i-1)/n,hi=t;for(let k=0;k<8;k++){const m=(lo+hi)/2;if(inVil({x:a.x+(b.x-a.x)*m,y:a.y+(b.y-a.y)*m})===was)lo=m;else hi=m}
      if(!atGate({x:a.x+(b.x-a.x)*hi,y:a.y+(b.y-a.y)*hi},115))return false}
    was=now;
    if(t*L>20&&(1-t)*L>20&&!passable(q))return false}
  return true;
}
const NAVX=[[4000,1525],[4800,1525],[5600,1525],[6650,3460],[6650,3750],[6650,5650],[6250,3260],[3500,3100],[6500,3100],[6500,6200],[3500,6200],[6800,2800],[7250,2800],[7890,2800],[6450,4700],[3500,4700],[4600,7150],[5400,7150],[4500,7200],[5500,7200],[3400,6400],[2900,6400],[3380,6200],[2900,6550],[4600,7300],[5400,7300],[4600,10700],[5400,10700],[4600,11000],[5400,11000],[5000,8800],[5000,9800],[3500,7150],[6500,7150],[5000,6200],[5000,10850],...[4300,4700,5100].map(y=>[SHORE-80,y])];
let graph={key:''};
function nav(){
  const key=[S.lv.dock,S.phase,S.lv.hall,northOpen(),...usable(),dockOpen(),fishStory(),bearOpen(),eastOpen(),deerOpen(),quarryOpen(),northOpen(),escortOn(),S.vil2,...VR.map(r=>[r.x0,r.y0,r.x1,r.y1].join(':')),HALL.x,HALL.y,mamutOpen()].join();
  if(graph.key===key)return graph;
  const pts=[],add=p=>{if(passable(p))pts.push(p)};
  for(const k of usable()){const g=GATES[k],d=SIDE[k];for(const s of [90,-90])add({x:g.x+d[0]*s,y:g.y+d[1]*s})}
  for(const r of VR)for(const [x,y,i,j] of [[r.x0,r.y0,-1,-1],[r.x1,r.y0,1,-1],[r.x1,r.y1,1,1],[r.x0,r.y1,-1,1]]){
    const o={x:x+i*80,y:y+j*80};if(!inVil(o))add(o);add({x:x-i*70,y:y-j*70})}
  for(const [x,y] of NAVX)add({x,y});
  const [ha,hb]=hallFoot();for(const i of [-1,1])for(const j of [-1,1])add({x:HALL.x+i*(ha+45),y:HALL.y+j*(hb+45)});
  const adj=pts.map(()=>[]);
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)if(clearLine(pts[i],pts[j])){const d=dist(pts[i],pts[j]);adj[i].push([j,d]);adj[j].push([i,d])}
  return graph={key,pts,adj};
}
function path(from,to){
  if(clearLine(from,to))return to;
  const {pts,adj}=nav(),D=pts.map(p=>clearLine(p,to)?dist(p,to):1e9),seen=[];
  for(;;){let u=-1;for(let i=0;i<D.length;i++)if(!seen[i]&&D[i]<1e9&&(u<0||D[i]<D[u]))u=i;
    if(u<0)break;seen[u]=1;for(const [v,w] of adj[u])if(D[u]+w<D[v])D[v]=D[u]+w}
  let best=to,min=1e9;
  pts.forEach((p,i)=>{const d=dist(from,p),v=d+D[i];if(d>1&&v<min&&clearLine(from,p)){min=v;best=p}});
  return best;
}
const memo=new WeakMap(); // yol yarım saniyede bir yeniden hesaplanır
function route(from,to,keep){ // keep: yürüyen, seçtiği ara noktaya varmadan fikir değiştirmez (ileri geri gidip gelmesin)
  const c=memo.get(from);
  if(c&&dist(c.to,to)<60&&(!c.w||dist(from,c.w)>1)&&(T-c.t<.5||keep&&c.w))return c.w||to;
  const w=path(from,to);memo.set(from,{t:T,to:{x:to.x,y:to.y},w:w===to?null:w});return w;
}
function walkTo(o,to,speed,dt){
  const w=route(o,to,true),d=dist(o,w);
  if(d<=1)return dist(o,to)<12;
  const s=Math.min(d,speed*dt),dx=(w.x-o.x)/d*s,dy=(w.y-o.y)/d*s;
  o.x+=dx;o.y+=dy;face(o,dx,dy);o.walk+=dt*11;return false;
}
function face(o,dx,dy){if(Math.abs(dx)>.2)o.face=dx>0?-1:1;if(Math.abs(dy)>.2)o.back=dy<0}

// ---------- Hayvanlar ----------
const GOODOF={ayi:'bear',mamut:'mamut',geyik:'deer',kaplan:'wild',aslan:'wild'};
const BEAST={gri:{hp:3,loot:2,bite:8,xp:4},beyaz:{hp:4,loot:3,bite:10,xp:6},siyah:{hp:7,loot:4,bite:14,xp:9},ayi:{hp:16,loot:4,bite:14,xp:18},geyik:{hp:14,loot:4,bite:0,xp:20},mamut:{hp:90,loot:6,bite:30,xp:90},kaplan:{hp:22,loot:4,bite:16,xp:24},aslan:{hp:30,loot:5,bite:20,xp:34}};
const wolfOk=(f,p)=>f==='v2'?Math.abs(p.x-V2.x)<1180&&Math.abs(p.y-V2.y)<1180:f==='escort'?Math.abs(p.x-5000)<540&&p.y>5780&&p.y<10850:f!=='ana'?inside(FOREST[f],p,30):
  allowed(p)&&p.x>SHORE+60&&!(passed('raid')&&p.y<VR[0].y0+60)&&!inVil(p,-60)&&(S.phase>=2?inside(FOREST.ana,p,30):dist(p,FIRE)<760&&dist(p,FIRE)>150&&p.y>5600);
function spawn(f,type){
  const Y=FOREST[f];let p,n=0;
  do{
    if(f==='ana'&&S.phase===1){const a=rand(0,6.28),d=rand(280,700);p={x:FIRE.x+Math.cos(a)*d,y:FIRE.y+Math.sin(a)*d}}
    else p={x:rand(Y.x-Y.a+60,Y.x+Y.a-60),y:rand(Y.y-Y.b+60,Y.y+Y.b-60)};
    n++}while(n<80&&(!wolfOk(f,p)||dist(p,hero)<270));
  if(!wolfOk(f,p))return;
  wolves.push({x:p.x,y:p.y,type,f,hp:BEAST[type].hp,max:BEAST[type].hp,face:1,back:false,walk:0,bite:1,hit:0,to:null});
}
function kill(w,auto){ // auto: avcı vurdu, kahramana seviye puanı yok
  if(!wolves.includes(w))return;
  if(w.f==='raid'){wolves.splice(wolves.indexOf(w),1);ses('kill');burst(w.x,w.y-50,'#b91c1c',16);S.raidKills++;S.money+=80;say(w.x,w.y-140,'+80 🪙');gain(BEAST.ayi.xp);
    if(S.raidKills>=RAID){say(hero.x,hero.y-280,'Baskın püskürtüldü!');save()}return}
  wolves.splice(wolves.indexOf(w),1);ses('kill');burst(w.x,w.y-50,'#b91c1c',10);if(w.f==='v2'&&v2q().hunt)S.v2.got=(S.v2.got||0)+1;if(!auto)gain(BEAST[w.type].xp);
  const meat_=GOODOF[w.type]||'meat';
  if(w.type==='ayi')S.bears++;else if(w.type==='kaplan')S.tigers++;else if(w.type==='aslan')S.lions++;else if(w.type==='geyik')S.deers++;else if(w.type==='mamut'){S.mamuts++;S.tusk++;say(w.x,w.y-220,'+1 fildişi')}else S.wolves++;
  if(meat_!=='mamut')addRaw(meat_==='meat'?'fur':meat_==='deer'?'hide':'pelt',w);
  for(let i=0;i<BEAST[w.type].loot;i++)drops.push({x:w.x+rand(-50,50),y:w.y+rand(-30,30),t:0,k:meat_});
}
let shake=0,parts=[],etick=0,dtick=0,mtick=0;
function burst(x,y,color,n){for(let i=0;i<n;i++){const a=rand(0,7),v=rand(80,260);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,color,life:rand(.3,.55)})}}
function fly(a,b,k){flies.push({a:{x:a.x,y:a.y-70},b:{x:b.x,y:b.y-50},t:0,k})}
// ağaçların hepsi kesilebilir; bir süre sonra aynı yerde yeniden büyür
const trees=[];
{let k=7;const rnd=()=>(k=(k*16807)%2147483647)/2147483647;
  const add=(x,y,z)=>trees.push({x,y,s:z,hp:3,hit:0,dead:0});
  const nearFire=(x,y)=>Math.hypot(x-FIRE.x,y-FIRE.y)<620||(Math.abs(x-FIRE.x)<650&&y>FIRE.y-100&&y<FIRE.y+1000); // ateşin önü açık
  const clear=(x,y)=>(x>4300&&x<5700&&y>5700)||(x>3700&&x<6300&&y>10800&&y<13400)||(x>RIVER.x0-100&&x<RIVER.x1+100&&y<RIVER.y1+100)||(x>4900&&x<8000&&Math.abs(y-RIVER.by)<150)||x<SHORE+140||(x>4000&&x<6300&&y>3100&&y<5900)||(x<5000&&Math.abs(y-4700)<780)||Math.abs(y-4700)<170||Math.hypot(x-GROVE.x,y-GROVE.y)<520||(x<FHUT.x+320&&y>4150&&y<5300)||
    Object.values(FOREST).some(F=>Math.abs(x-F.x)<F.a&&Math.abs(y-F.y)<F.b)||(Math.abs(x-5000)<200&&y<FIRE.y)||nearFire(x,y)||Math.hypot(x-QUARRY.x,y-QUARRY.y)<600||(x>QUARRY.x-500&&x<QUARRY.x+450&&y>QUARRY.y&&y<3000);
  for(let y=300;y<H+300;y+=240)for(let x=SHORE+90;x<W+300;x+=240){const px=x+rnd()*120,py=y+rnd()*100,z=.75+rnd()*.55;if(!clear(px,py)&&rnd()<.8)add(px,py,z)}
  // ateşin yanı ve arkası
  for(const [dx,dy] of [[-330,-60],[-250,-290],[0,-390],[260,-280],[350,-40],[-390,160]])add(FIRE.x+dx,FIRE.y+dy,.6);
  // geyik ormanının çamları
  for(const [x,y] of [[6560,6060],[6900,6000],[7500,6020],[8020,6100],[8100,6500],[7980,7050],[7450,7100],[6850,7080],[6520,6900],[7250,6350],[7700,6750],[6950,6700]])add(x-5100,y-250,.85);
  // köyün güneyindeki korular
  for(const [x,y] of [[5520,5680],[5760,5640],[5960,5760],[5620,5900],[5850,5980],[5400,5940],[6120,5600],[6180,5950],
    [4300,5600],[4480,5820],[4250,5950],[4620,6020],[4420,6200],[5650,6250],[5900,6350],[4200,6350]])if(x<3700||x>6300||y>5780)add(x,y,.7);
}
const liveTree=()=>trees.filter(t=>!t.dead&&!(S.phase>=2&&inVil(t))&&canStand(t)).sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
function chopping(dt,still){
  for(const t of trees){t.hit=Math.max(0,t.hit-dt);if(t.dead){t.dead-=dt;if(t.dead<=0){t.dead=0;t.hp=3}}}
  const max=S.phase===0?10:woodMax();
  if(S.phase===1||S.wood>=max||!still||hero.cool>0||wolves.some(w=>dist(w,hero)<130))return;
  const t=trees.find(t=>!t.dead&&!(S.phase>=2&&inVil(t))&&dist(t,hero)<125);if(!t)return;
  const gain_=S.phase===0?2:10;
  hero.cool=.55;hero.atk=.22;t.hp--;t.hit=.2;shake=6;ses('hit');face(hero,t.x-hero.x,t.y-hero.y);burst(t.x,t.y-60,'#fff',7);
  if(t.hp<=0){t.dead=45;S.wood=Math.min(max,S.wood+gain_);fly(t,hero,'wood');ses('pick');say(t.x,t.y-150,'+'+gain_+' 🪵')}
}

// Girdi: ekranda sürükle
const stick={id:null,x:0,y:0,dx:0,dy:0},keys={};
// tek parmak: yürü · iki parmak: yakınlaştır · düzenleme modunda: bina sürükle / haritayı kaydır
const touches=new Map();let pinch=null,edit=null;
const spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const stickOff=()=>{stick.id=null;stick.dx=stick.dy=stick.sx=stick.sy=0};
cv.addEventListener('pointerdown',e=>{
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(touches.size===2){pinch={d:spread()||1,z:zoom};stickOff();if(edit)editDrop(false);return}
  if(touches.size>2||pinch)return;
  if(edit){editDown(e);return}
  if(stick.id!==null)return;stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY;stick.dx=stick.dy=stick.sx=stick.sy=0;sesAc()});
cv.addEventListener('pointermove',e=>{
  const t=touches.get(e.pointerId);if(!t)return;t.x=e.clientX;t.y=e.clientY;
  if(pinch){if(touches.size===2)setZoom(pinch.z*pinch.d/(spread()||1));return}
  if(edit){editMove(e);return}
  if(e.pointerId!==stick.id)return;let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d}stick.sx=dx/m;stick.sy=dy/m;stick.dx=stick.sx;stick.dy=stick.sy});
const up=e=>{touches.delete(e.pointerId);if(!touches.size)pinch=null;if(edit)editDrop(true);if(e.pointerId===stick.id)stickOff()};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
// ---------- Köyü düzenle ----------
function movables(){
  const L=S.lv,out=[];
  for(const k in MOVE){
    if(k==='market'&&!isMarket())continue;if(k==='stall'&&isMarket())continue;if(k==='trade'&&!L.trade)continue;if(k==='vdepo'&&!L.vdepo)continue;
    out.push({id:k,o:MOVE[k].o,r:MOVE[k].r,ad:MOVE[k].ad});
  }
  S.decor.forEach((d,i)=>out.push({id:'d'+i,o:d,r:80,ad:DECOR[d.k].ad,dec:d}));
  return out;
}
function canPut(b,p){
  if(p.x<HOME.x0||p.x>HOME.x1||p.y<HOME.y0||p.y>HOME.y1)return false;
  if(b.id!=='hall'&&(Math.abs(p.x-5000)<60+b.r*.5||Math.abs(p.y-4700)<50+b.r*.4))return false; // yollar açık kalsın
  if([WELL,CHIEF,FIREPIT].filter(q=>b.id!=='well'||q!==WELL).some(q=>dist(q,p)<b.r*.6+50))return false;
  return !movables().some(m=>m.id!==b.id&&dist(m.o,p)<(m.r+b.r)*.65);
}
const TILE=140,ROADCOST=20;
const tileOf=p=>Math.floor(p.x/TILE)+','+Math.floor(p.y/TILE);
function paintRoad(e){
  const p=unproj(e.clientX,e.clientY),a=edit.last||p,n=Math.max(1,Math.ceil(dist(a,p)/(TILE/3)));edit.last={x:p.x,y:p.y};
  for(let i=1;i<=n;i++)paintTile({x:a.x+(p.x-a.x)*i/n,y:a.y+(p.y-a.y)*i/n});
}
function paintTile(g){
  const k=tileOf(g);
  if(edit.paint==='add'){if(!S.roads[k]&&S.money>=ROADCOST&&allowed(g)){S.roads[k]=1;S.money-=ROADCOST;ses('pick')}}
  else if(S.roads[k]){delete S.roads[k];S.money+=ROADCOST;ses('pick')}
}
function editRoad(){
  if(!edit)return;edit.road=!edit.road;edit.sel=null;$('editRoad').classList.toggle('on',edit.road);
  $('editHint').textContent=edit.road?'Parmağını sürükle: yol çiz (parça 20 altın). Yolun üstünden sürüklersen silinir':'Binayı sürükle · boş yeri sürükle: kaydır';
}
function editStart(){
  if(S.phase<2)return;edit={x:HALL.x,y:HALL.y,sel:null,drag:null};paused=true;stickOff();
  $('menu').classList.remove('on');$('editBar').hidden=false;$('talkBtn').hidden=true;
}
function editDown(e){
  if(edit.road){const g=unproj(e.clientX,e.clientY);edit.paint=S.roads[tileOf(g)]?'del':'add';edit.last=null;paintRoad(e);return}
  const hit=movables().map(m=>({m,p:proj(m.o.x,m.o.y,1)})).map(h=>({m:h.m,d:Math.hypot(h.p.x-e.clientX,h.p.y-e.clientY)})).sort((a,b)=>a.d-b.d)[0];
  const g=unproj(e.clientX,e.clientY);
  if(hit&&hit.d<60){edit.sel=hit.m.id;edit.drag={m:hit.m,ox:hit.m.o.x,oy:hit.m.o.y,dx:hit.m.o.x-g.x,dy:hit.m.o.y-g.y,moved:false,ok:true}}
  else edit.pan={x:e.clientX,y:e.clientY};
}
function editMove(e){
  if(edit.road){if(edit.paint)paintRoad(e);return}
  const d=edit.drag;
  if(d){const g=unproj(e.clientX,e.clientY),p={x:Math.round((g.x+d.dx)/20)*20,y:Math.round((g.y+d.dy)/20)*20};
    if(Math.hypot(p.x-d.ox,p.y-d.oy)>30)d.moved=true;if(!d.moved)return;d.m.o.x=p.x;d.m.o.y=p.y;d.ok=canPut(d.m,p)}
  else if(edit.pan){const a=unproj(edit.pan.x,edit.pan.y),b=unproj(e.clientX,e.clientY);
    edit.x=Math.max(3600,Math.min(6600,edit.x+a.x-b.x));edit.y=Math.max(2900,Math.min(6000,edit.y+a.y-b.y));cam.x=edit.x;cam.y=edit.y;edit.pan={x:e.clientX,y:e.clientY}}
}
function editDrop(keep){
  if(!edit)return;edit.pan=null;if(edit.paint){edit.paint=null;save()}const d=edit.drag;edit.drag=null;if(!d||!d.moved)return;
  const p={x:d.m.o.x,y:d.m.o.y};
  if(!keep||!d.ok){d.m.o.x=d.ox;d.m.o.y=d.oy;if(keep)ses('hit');return}
  if(!d.m.dec)S.pos[d.m.id]={x:p.x,y:p.y,r:(S.pos[d.m.id]||{}).r||0};
  applyGrowth();save();ses('up');
}
function editRotate(){
  const m=edit&&movables().find(m=>m.id===edit.sel);if(!m)return;
  if(m.dec)m.dec.r=(m.dec.r+1)%4;else{const p=S.pos[m.id]||{x:m.o.x,y:m.o.y,r:0};p.r=(p.r+1)%4;S.pos[m.id]=p}
  applyGrowth();save();ses('pick');
}
function editEnd(){
  editDrop(false);$('editRoad').classList.remove('on');$('editHint').textContent='Binayı sürükle · boş yeri sürükle: kaydır';edit=null;$('editBar').hidden=true;paused=false;
  for(const o of [hero,...hunters,...cutters,...fixers,chiefPos])if(!passable(o))Object.assign(o,o===chiefPos?CHIEF:home());
  customers=[];
}
$('editBtn').onclick=editStart;$('editDone').onclick=editEnd;$('editRot').onclick=editRotate;$('editRoad').onclick=editRoad;
addEventListener('keydown',e=>keys[e.key]=1);addEventListener('keyup',e=>keys[e.key]=0);

const prints=[];let stepT=0,foot=1;
function update(dt){
  for(const p of prints)p.life-=dt;while(prints[0]&&prints[0].life<=0)prints.shift();
  T+=dt;
  let dx=stick.dx+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),dy=stick.dy+(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  const m=Math.hypot(dx,dy);[dx,dy]=[(dx+dy)*Math.SQRT1_2,(dy-dx)*Math.SQRT1_2];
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
  chopping(dt,m<=.15);mining(dt,m<=.15);breakRock(dt,m<=.15);
  if(S.phase===0&&S.wood>=10&&dist(hero,FIRE)<200){S.phase=1;S.keeper=0;S.kfrom=S.wolves;S.wood=0;ses('up');say(hero.x,hero.y-200,'Ateş yandı! Kurtlar geliyor');save()}
  if(S.phase===1&&S.keeper===0&&S.wolves-S.kfrom>=HUNT){S.keeper=1;ses('up');say(hero.x,hero.y-220,'Uzakta bir köy var!');save()}
  // kurtlar ve ayılar
  if(S.phase>=1){
    const wn=wolves.filter(w=>w.f==='ana').length,bn=wolves.filter(w=>w.f==='ayi').length;
    const en=wolves.filter(w=>w.f==='east');etick-=dt;
    if(eastOpen()&&en.length<6&&etick<=0){spawn('east',en.filter(w=>w.type==='kaplan').length<=en.length/2?'kaplan':'aslan');etick=1.8}
    tick-=dt;if(wn<(S.phase>=2?(bearOpen()?16:fishStory()?13:10):7)+S.crew.length&&tick<=0){const q=Math.random();spawn('ana',S.phase>=2&&q<.1?'siyah':q<.25?'beyaz':'gri');tick=Math.max(.3,1.1-.08*S.crew.length)}
    dtick-=dt;if(deerOpen()&&wolves.filter(w=>w.f==='geyik').length<7&&dtick<=0){spawn('geyik','geyik');dtick=1.5}
    mtick-=dt;if(mamutOpen()&&wolves.filter(w=>w.f==='mamut').length<4&&mtick<=0){spawn('mamut','mamut');mtick=4}
    btick-=dt;if(bearOpen()&&bn<4+S.crew.length/2&&btick<=0){spawn('ayi','ayi');btick=1.6}
  }
  if(S.phase>=2)wolves=wolves.filter(w=>w.f==='raid'||!inVil(w,-20));
  raid(dt);
  for(const w of wolves){
    w.hit=Math.max(0,w.hit-dt);w.bite-=dt;
    if(w.f==='raid'){raider(w,dt);continue}
    const d=dist(w,hero),deer=w.type==='geyik',chase=!deer&&d<240&&wolfOk(w.f,hero),flee=deer&&d<260;
    let to=null,speed=55;
    if(chase){to=hero;speed=125}
    else if(w.f==='escort'){to=convoyPos();speed=90;if(dist(w,to)<170)to=w}
    else if(flee){speed=140;to={x:w.x*2-hero.x,y:w.y*2-hero.y};
      for(const k of [1,-1]){const n={x:w.x+(to.x-w.x)/d*60,y:w.y+(to.y-w.y)/d*60};if(wolfOk(w.f,n))break;to={x:w.x-(hero.y-w.y)*k,y:w.y+(hero.x-w.x)*k}}} // köşeye sıkışınca yana kaçar
    else{if(!w.to||dist(w,w.to)<20||Math.random()<dt*.2)w.to={x:w.x+rand(-150,150),y:w.y+rand(-110,110)};to=w.to}
    const l=dist(w,to);
    if(l>(chase?80:8)){
      const n={x:w.x+(to.x-w.x)/l*speed*dt,y:w.y+(to.y-w.y)/l*speed*dt};
      if(wolfOk(w.f,n)){face(w,n.x-w.x,n.y-w.y);w.x=n.x;w.y=n.y;w.walk+=dt*(chase||flee?12:6)}else w.to=null;
    }
    if(chase&&d<105&&w.bite<=0){
      w.bite=1.4;hero.hp-=BEAST[w.type].bite;shake=10;hero.hurt=.3;
      if(hero.hp<=0){hero.hp=maxHp();Object.assign(hero,home());if(S.meat||S.bear||S.deer||S.wild||S.mamut)say(hero.x,hero.y-190,'Taşıdığın et gitti');S.meat=S.bear=S.deer=S.wild=S.mamut=0;w.to=null}
    }
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.t>.35&&S[d.k]<cap()&&dist(d,hero)<110){fly(d,hero,d.k);ses('pick');S[d.k]++;drops.splice(i,1)}else if(d.t>60)drops.splice(i,1)}
  if(S.phase>=2&&dist(chiefPos,CHIEF)>12)walkTo(chiefPos,CHIEF,190,dt);
  lost(dt);
  deliver(dt);build(dt);repairers(dt);caravan(dt);craft(dt);orders();mine(dt);transport(dt);takeStone(dt);woodcut(dt);fishers_(dt);escort(dt);v2hunt(dt);v2check();village2(dt);towers(dt);market(dt);workers(dt);tasks();talk();
  for(const f of flies)f.t+=dt*3.2;flies=flies.filter(f=>f.t<1);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);shake=Math.max(0,shake-dt*40);
  for(const t of texts)t.life-=dt;texts=texts.filter(t=>t.life>0);
  if(S.phase>1||(S.phase===1&&S.keeper>0))reveal=Math.min(1,reveal+dt/3);
}

let act=0,bact=0;
let noDep=false;
function deliver(dt){
  if(noDep&&dist(hero,VDEPO)>230)noDep=false;
  act-=dt;if(S.phase<2||act>0)return;
  const g=openGoods().find(g=>S[g]>0&&(g==='fish'&&S.lv.vdepo?!noDep&&dist(hero,VDEPO)<190:dist(hero,STALL)<stallHalf()+90));if(!g)return;
  act=.05;S[g]--;fly(hero,g==='fish'&&S.lv.vdepo?VDEPO:STALL,g);ses('sell');stockUp(g,1);
}
function stockUp(g,n){ // önce tezgâhın o bölümü kurulur, fazlası satışa
  if(S.setup[g]<INFO[g].setup){
    const k=Math.min(n,INFO[g].setup-S.setup[g]);S.setup[g]+=k;
    if(S.setup[g]>=INFO[g].setup){S.stock[g]+=INFO[g].setup;gain(20);say(g==='fish'?VDEPO.x:STALL.x,(g==='fish'?VDEPO.y:STALL.y)-200,g==='meat'?'Tezgâh açıldı!':g==='fish'?'Balık satışı başladı!':'Tezgâh büyüdü!');save()}
    n-=k;
  }
  S.stock[g]+=n;
}
// arsalar: görevdeki ve muhtardan başlatılan geliştirmeler; yanında durunca malzeme akar
const sites=()=>{
  if(S.phase<2)return [];
  const q=TASKLIST[ORDER[S.task]],ids=new Set(S.started);if(q&&q.proj)ids.add(q.proj);
  return [...ids].filter(id=>S.lv[id]<PROJ[id].max&&!req(id)).map(id=>{const [res,n]=PROJ[id].cost(S.lv[id]);
    return {id,res,n,need:n-(S.got[id]||0),p:id==='house'?HOUSES[S.lv.house]:PROJ[id].p,name:projName(id)}});
};
function feed(t,n){
  S.got[t.id]=(S.got[t.id]||0)+n;
  if(t.need>n)return;
  S.lv[t.id]++;delete S.got[t.id];if(t.id!=='house'||S.lv.house>=4)S.started=S.started.filter(i=>i!==t.id);
  ses('up');burst(t.p.x,t.p.y-80,'#fbbf24',30);say(t.p.x,t.p.y-200,t.name+' tamam!');
  applyGrowth();if(t.id==='sur')hero.hp=maxHp();gain(25);save();
}
function build(dt){
  bact-=dt;if(bact>0)return;
  const t=sites().find(t=>S[t.res]>0&&dist(hero,t.p)<170);if(!t)return;
  bact=.3;const n=Math.min(S[t.res],t.need);S[t.res]-=n;fly(hero,t.p,t.res);ses('pick');say(t.p.x,t.p.y-150,'+'+n);feed(t,n);
}
// ---------- Oduncular: ağaç keser, odun kulübede birikir, arsalara gider ----------
let cutters=[];
const cutterPrice=()=>round10(200*Math.pow(1.6,S.cutters));
const lumberMax=()=>2000*Math.max(1,S.lv.oduncu);
const cutCarry=()=>50+20*(S.cutLv-1), cutUpPrice=()=>round10(400*Math.pow(1.8,S.cutLv-1));
function pickTree(c){
  let best=null,min=1e9;
  for(const t of trees){if(t.dead)continue;const d=Math.min(...usable().map(k=>dist(ODUNCU,GATES[k])+dist(GATES[k],t)));if(d<min&&allowed(t)&&!inVil(t,-80)&&!cutters.some(o=>o!==c&&o.tree===t)){min=d;best=t}}
  return best;
}
function woodcut(dt){
  while(cutters.length<S.cutters)cutters.push({i:cutters.length,x:ODUNCU.x+rand(-40,40),y:ODUNCU.y+110,carry:0,t:0,atk:0,face:1,back:false,walk:0,state:0,tree:null});
  for(const c of cutters){
    c.atk=Math.max(0,c.atk-dt);
    if(c.carry>=cutCarry())c.state=1;
    if(c.state===1){
      if(walkTo(c,{x:LUMBER.x+(c.i-1)*55,y:LUMBER.y+80},300+15*(S.cutLv-1),dt)){const n=Math.max(0,Math.min(c.carry,lumberMax()-S.lumber));S.lumber+=n;c.carry-=n;if(n)fly(c,LUMBER,'wood');if(!c.carry)c.state=0}
    }else{
      if(!c.tree||c.tree.dead)c.tree=pickTree(c);
      if(!c.tree)continue;
      if(dist(c,c.tree)<85||walkTo(c,c.tree,300+15*(S.cutLv-1),dt)){c.t+=dt;c.atk=.11+Math.sin(T*6+c.i)*.1;
        if(c.t>.4){c.t=0;const t=c.tree;t.hp--;t.hit=.2;if(t.hp<=0){t.dead=45;c.carry+=10;c.tree=null}}}
    }
  }
}
// ---------- Ayı baskını: güney suruna saldırırlar ----------
let rtick=0;
function raid(dt){
  if(ORDER[S.task]!=='raid'||S.phase<2)return;
  if(!S.raid){S.raid=1;S.raidKills=0;save();dialog('Muhtar','Ayılar köye saldırıyor! Kuzey kapısından çık, surları parçalamadan '+RAID+' ayıyı durdur!')}
  const n=wolves.filter(w=>w.f==='raid').length;rtick-=dt;
  if(n<Math.min(2,RAID-S.raidKills)&&rtick<=0){rtick=2;
    const x=Math.random()<.5?rand(4600,4850):rand(5150,5450),B=GATES.n.y;
    wolves.push({x,y:rand(B-600,B-400),type:'ayi',f:'raid',tx:x,hp:BEAST.ayi.hp,max:BEAST.ayi.hp,face:1,back:false,walk:0,bite:1,hit:0,to:null})}
}
function raider(w,dt){
  const chase=dist(w,hero)<230&&!inVil(hero,-20),to=chase?hero:{x:w.tx,y:GATES.n.y-80},l=dist(w,to);
  if(l>(chase?90:12)){const v=chase?120:80;face(w,to.x-w.x,to.y-w.y);w.x+=(to.x-w.x)/l*v*dt;w.y+=(to.y-w.y)/l*v*dt;w.walk+=dt*10}
  else if(!chase&&w.bite<=0){w.bite=1.6;burst(w.x,w.y-90,'#8a5a36',8);shake=Math.max(shake,4)}
  if(chase&&dist(w,hero)<110&&w.bite<=0){w.bite=1.5;hero.hp-=BEAST.ayi.bite;shake=10;hero.hurt=.3;
    if(hero.hp<=0){hero.hp=maxHp();Object.assign(hero,home());say(hero.x,hero.y-190,'Toparlan, tekrar saldır!')}}
}
// ---------- Balıkçılar: kulübeden tutulur; balıkhane varsa balığı orada depolar ----------
let fishers=[],loadT=0;
const fisherPrice=()=>round10(300*Math.pow(1.7,S.fishers));
function fishers_(dt){
  while(fishers.length<S.fishers)fishers.push({i:fishers.length,x:FHUT.x+rand(-40,40),y:FHUT.y+110,carry:0,t:0,atk:0,face:1,back:false,walk:0,state:0});
  for(const h of fishers){
    h.atk=Math.max(0,h.atk-dt);
    if(h.carry>=FISHBAG)h.state=1;
    if(h.state===1){
      const dest={x:DEPO.x+(h.i-1)*55,y:DEPO.y+110};
      if(walkTo(h,dest,240,dt)){
        S.depo+=h.carry;h.carry=0;fly(h,DEPO,'fish');h.state=0;
      }
    }else{
      const spot=SPOTS[h.i];
      if(walkTo(h,spot,240,dt)||dist(h,spot)<20){h.t+=dt;h.atk=.11+Math.sin(T*3+h.i)*.05;if(h.t>1){h.t=0;h.carry++;addRaw('oil')}}
    }
  }
  
}
// ---------- Nakliye: depoda 100 birikince araba köy deposuna götürür (tanesi 1 altın) ----------
const carts={};
const SRC={fish:{from:DEPO,have:()=>S.depo,take:n=>S.depo-=n,lv:()=>S.lv.depo},stone:{from:MDEPO,have:()=>S.mdepo,take:n=>S.mdepo-=n,lv:()=>1}};
// arabalar düz gitmez: yolu izler, surdan yalnız kapıdan geçer
function cartRoad(k){
  const from={x:SRC[k].from.x,y:SRC[k].from.y+130},to={x:VDEPO.x+(k==='fish'?-60:60),y:VDEPO.y+170};
  const g=k==='fish'?GATES.w:GATES.n;
  const mid=k==='fish'?[{x:from.x,y:g.y},{x:g.x-100,y:g.y},{x:g.x+100,y:g.y},{x:to.x,y:g.y}]
    :[{x:7890,y:RIVER.by},{x:7250,y:RIVER.by},{x:6800,y:RIVER.by},{x:5000,y:RIVER.by},{x:g.x,y:g.y-100},{x:g.x,y:g.y+100},{x:5000,y:4250},{x:4470,y:4420},{x:4470,y:to.y-150}];
  return [from,...mid.filter(passable),to];
}
function transport(dt){
  for(const k in SRC){const R=SRC[k];let c=carts[k];
    if(!c){if(!S.cart[k])continue;c=carts[k]={x:R.from.x,y:R.from.y+130,ang:0,face:1,back:false,walk:0,n:0}}
    const road=cartRoad(k);
    if(!S.inf[k]&&S.cart[k]&&S.lv.vdepo&&c.n===0&&dist(c,road[0])<40&&R.have()>=LOAD&&S.money>=LOAD){R.take(LOAD);S.money-=LOAD;S.inf[k]=LOAD}
    const speed=260+40*R.lv(),last=road.length-1;
    c.n=Math.max(0,Math.min(last,c.n));
    if(walkTo(c,road[c.n],speed,dt)){
      if(S.inf[k]){
        if(c.n<last)c.n++;
        else{if(k==='fish')stockUp('fish',S.inf.fish);else S.vstone+=S.inf.stone;
          say(VDEPO.x,VDEPO.y-200,'+'+S.inf[k]+(k==='fish'?' 🐟':' 🪨'));ses('money');S.inf[k]=0}
      }else if(c.n>0)c.n--;
    }
  }
}
// ---------- Maden: kayalar hiç bitmez, her vuruşta 5 taş ----------
const stones=[[-170,90],[-70,150],[40,170],[150,120],[-10,60]].map(([x,y])=>({x:QUARRY.x+x,y:QUARRY.y+y,hit:0}));
// taş çıktıkça maden de çıkar: 10 taşta 3 kömür, ilerledikçe 15 taşta 1 demir ya da bakır
function addOre(n){
  const a=S.dug,b=a+n,k=(from,step)=>Math.floor(Math.max(0,b-from)/step)-Math.floor(Math.max(0,a-from)/step);
  S.dug=b;S.ore.coal+=3*k(0,10);S.ore.iron+=k(200,30);S.ore.copper+=k(515,30);
}
let helpers=[];
function breakRock(dt,still){
  if(ORDER[S.task]!=='mineBreak'||S.phase<2){helpers=[];return}
  if(!S.helpersThere&&dist(hero,ROCK)<500)S.helpersThere=1;
  while(helpers.length<2)helpers.push({i:helpers.length,x:S.helpersThere?MCHIEF.x+helpers.length*90:CHIEF.x+helpers.length*90-45,y:S.helpersThere?MCHIEF.y+120:CHIEF.y+130,atk:0,t:0,face:1,back:false,walk:0});
  const hit=n=>{n=Math.min(n,ROCKN-S.rock);if(n<=0)return;S.rock+=n;S.mdepo+=n;addOre(n)};
  for(const h of helpers){
    if(!S.helpersThere){const to={x:hero.x+(h.i?90:-90),y:hero.y+70};if(dist(h,hero)>130)walkTo(h,passable(to)?to:hero,300,dt);continue}
    const spot={x:ROCK.x+(h.i?90:-90),y:ROCK.y+90};
    if(walkTo(h,spot,300,dt)||dist(h,spot)<25){h.t+=dt;h.atk=.11+Math.sin(T*6+h.i*3)*.1;if(h.t>.5){h.t=0;hit(15);burst(ROCK.x,ROCK.y-80,'#8fa3b4',5)}}
  }
  if(still&&hero.cool<=0&&dist(hero,ROCK)<210){hero.cool=.5;hero.atk=.22;shake=7;ses('hit');face(hero,ROCK.x-hero.x,ROCK.y-hero.y);hit(10);say(ROCK.x,ROCK.y-200,S.rock+'/'+ROCKN)}
}
const liveStone=()=>stones.slice().sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
function mining(dt,still){
  for(const t of stones)t.hit=Math.max(0,t.hit-dt);
  if(!mineOpen()||!still||hero.cool>0||S.stone>=woodMax()||wolves.some(w=>dist(w,hero)<130))return;
  const t=stones.find(t=>dist(t,hero)<150);if(!t)return;
  hero.cool=.5;hero.atk=.22;t.hit=.2;shake=7;ses('hit');face(hero,t.x-hero.x,t.y-hero.y);burst(t.x,t.y-50,'#8fa3b4',9);
  const n=Math.min(woodMax()-S.stone,5);S.stone+=n;addOre(n);fly(t,hero,'stone');say(t.x,t.y-150,'+'+n+' 🪨');
}
// köy deposunun yanında arsa taş istiyorsa çantaya yüklenir
let vt=0;
function takeStone(dt){
  vt-=dt;if(vt>0||!S.vstone||dist(hero,VDEPO)>190)return;
  const need=Math.min(woodMax(),sites().filter(t=>t.res==='stone').reduce((a,t)=>a+t.need,0))-S.stone;if(need<=0)return;
  vt=.3;const n=Math.min(need,S.vstone);S.vstone-=n;S.stone+=n;fly(VDEPO,hero,'stone');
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
const newOrder=()=>{const keys=Object.keys(WARE).filter(k=>k!=='hide'||deerOpen()),k=keys[Math.random()*keys.length|0],n=(k==='pelt'?2:4)+(Math.random()*4|0);
  return {k,n,gold:Math.round(n*WARE[k].value*(1+.1*(S.shopLv-1))/10)*10}};
function orders(){if(shopBuilt()&&isMarket())while(S.orders.length<3)S.orders.push(newOrder())}
const fillable=()=>S.orders.findIndex(o=>S.ware[o.k]>=o.n);
const shopPrice=()=>round10(1500*Math.pow(2,S.shopLv-1)), shopStone=()=>30*S.shopLv;
const minerPrice=()=>round10(1200*Math.pow(1.8,S.miners));
let miners=[];
function mine(dt){
  if(!mineOpen())return;
  while(miners.length<S.miners)miners.push({i:miners.length,x:MCHIEF.x+rand(-60,60),y:MCHIEF.y+rand(80,130),carry:0,t:0,atk:0,face:1,back:false,walk:0,state:0});
  for(const m of miners){
    m.atk=Math.max(0,m.atk-dt);
    if(m.carry>=MINERCARRY)m.state=1;
    if(m.state===1){
      if(walkTo(m,{x:MDEPO.x+(m.i-1)*55,y:MDEPO.y+90},230,dt)){S.mdepo+=m.carry;addOre(m.carry);m.carry=0;fly(m,MDEPO,'stone');m.state=0}
    }else{
      const spot={x:QUARRY.x+[-130,0,110][m.i%3],y:QUARRY.y+[150,230,190][m.i%3]};
      if(walkTo(m,spot,230,dt)||dist(m,spot)<20){m.t+=dt;m.atk=.11+Math.sin(T*5+m.i)*.1;if(m.t>.35){m.t=0;m.carry++}}
    }
  }
}
// kayıp balıkçı: bulunca peşimizden gelir
function lost(dt){
  if(!fishStory()||S.brought)return;
  if(!S.friend)return;
  if(dist(friend,hero)>95)walkTo(friend,hero,pace()*.95,dt);
  S.fx=friend.x;S.fy=friend.y;
  if(inVil(friend)&&dist(friend,chiefPos)<260){S.brought=1;S.talked.talkHarbor=1;ses('up');S.fx=friend.x;save();
    dialog('Muhtar','Köylümüz sağ salim döndü! Yolun ilerisinde eski bir balıkhane olduğunu söylüyor. Git bir kontrol et; doğruysa balık al, gel.')}
}
// kuledeki okçular köye yaklaşan hayvanı vurur, eti tezgâha gider
const towerCool={};
function towers(dt){
  if(S.phase<2)return;
  corners().slice(0,S.towers).forEach((t,i)=>{
    towerCool[i]=(towerCool[i]||0)-dt;if(towerCool[i]>0)return;
    const w=wolves.filter(w=>(w.f==='ana'||w.f==='raid')&&dist(w,t)<900).sort((a,b)=>dist(a,t)-dist(b,t))[0];if(!w)return;
    towerCool[i]=1.6/(1+.3*(S.tlv-1));w.hp--;w.hit=.15;flies.push({a:{x:t.x,y:t.y},b:{x:w.x,y:w.y},t:0,arrow:true});
    if(w.hp<=0&&w.f==='raid'){kill(w);return}
    if(w.hp<=0){wolves.splice(wolves.indexOf(w),1);const n=BEAST[w.type].loot;stockUp('meat',n);S.wolves++;addRaw('fur',w);burst(w.x,w.y-50,'#b91c1c',8);say(w.x,w.y-120,'+'+n+' 🥩')}
  });
}
// ---------- Müşteriler: tek tezgâh ----------
const KINDS=['kadin-mor','kadin-yesil','dede-kahve','dede-yesil'];
let custT=1;
const queuePos=i=>{const n=Math.max(1,S.clerks);return {x:STALL.x+(i%n-(n-1)/2)*80,y:STALL.y+110+Math.floor(i/n)*75}};
const custHome=()=>isMarket()?{x:MARKET.x+160,y:MARKET.y+310}:{x:5380,y:4190};
const pick_=()=>{const l=openGoods().filter(g=>ready(g)&&S.stock[g]>0);return l.length?l[Math.random()*l.length|0]:'meat'};
function market(dt){
  if(stallOpen()){
    custT-=dt;
    if(custT<=0){
      custT=rand(3,5)/(1+S.clerks*.5+S.towers*.15+S.lv.house*.25+(S.lv.ev-1)*.15);
      if(customers.filter(c=>c.state!==2).length<Math.max(1,S.clerks)+2)
        customers.push({...custHome(),kind:KINDS[Math.random()*4|0],good:pick_(),state:0,want:1+(Math.random()*4|0),wait:0,face:1,back:false,walk:0});
    }
    const line=customers.filter(c=>c.state!==2),servers=S.clerks||(manning()?1:0);
    const sale=c=>{const n=c.good,q=Math.min(c.want,S.stock[n]),g=q*price(n);S.stock[n]-=q;S.sold[n]+=q;S.money+=g;if(!S.clerks)gain(q);if(isMarket()){c.x=STALL.x+18;c.y=MARKET.y+70}c.state=2;c.inside=0;ses('sell');say(c.x,c.y-190,'+'+g)};
    if(isMarket())line.forEach((c,i)=>{
      if(!c.inside&&!walkTo(c,{x:STALL.x-18,y:MARKET.y+70},170,dt))return;
      c.inside=(c.inside||0)+dt;
      if(!(S.stock[c.good]>0&&ready(c.good)))c.good=pick_();
      if(c.inside>1.4&&S.stock[c.good]>0)sale(c);
    });
    else line.forEach((c,i)=>{
      const there=walkTo(c,queuePos(i),150,dt);
      c.front=there&&i<servers;
      if(c.front){c.back=true;c.wait+=dt;
        if(!(S.stock[c.good]>0&&ready(c.good)))c.good=pick_();
        const n=c.good;
        if(c.wait>1&&S.stock[n]>0){fly(n==='fish'&&S.lv.vdepo?VDEPO:STALL,c,n);ses('money');sale(c)}}
    });
  }
  for(const c of customers){
    c.moving=Math.abs(c.x-(c.px??c.x))+Math.abs(c.y-(c.py??c.y))>.05;c.px=c.x;c.py=c.y;
    if(c.state===2&&walkTo(c,custHome(),160,dt))c.gone=true;
  }
  customers=customers.filter(c=>!c.gone);
}
// ---------- Avcılar: kulübeden yönlendirilir; seçilmezse rastgele gider ----------
const carryOf=l=>20+5*(l-MINLV)+3*Math.max(0,S.lv.kulube-1);
const JOBNAME={auto:'⚖️ Otomatik',wolf:'🐺 Kurt',fish:'🐟 Balık',bear:'🐻 Ayı',deer:'🦌 Geyik',mamut:'🦣 Mamut',east:'🐯 Yaban'};
const JOBGOOD={wolf:'meat',fish:'fish',bear:'bear',deer:'deer',mamut:'mamut',east:'wild'};
const openJobs=()=>openGoods().filter(g=>g!=='fish').map(g=>g==='meat'?'wolf':g==='wild'?'east':g);
function syncCrew(){
  S.crew.forEach((c,i)=>{if(!hunters.some(h=>h.i===i))hunters.push({i,x:CHIEF.x+rand(-60,60),y:CHIEF.y+rand(40,90),carry:0,cool:0,atk:0,face:1,back:false,walk:0,state:0,t:0,job:null})});
  hunters=hunters.filter(h=>h.i<S.crew.length);
}
// elde en az olan et (yolda olan avcılar da sayılır)
function neediest(me,jobs){
  const have=j=>S.stock[JOBGOOD[j]]+hunters.reduce((a,h)=>a+(h!==me&&h.job===j?carryOf(S.crew[h.i].lv):0),0);
  return jobs.slice().sort((a,b)=>have(a)-have(b))[0];
}
function workers(dt){
  syncCrew();
  const taken=new Set(),jobs=openJobs();
  for(const h of hunters){
    const c=S.crew[h.i],lv=c.lv,speed=165+20*lv;
    h.cool-=dt;h.atk=Math.max(0,h.atk-dt);
    const want=c.job!=='auto'&&jobs.includes(c.job)?c.job:null;
    if(!h.carry&&(!h.job||(want&&h.job!==want)))h.job=want||neediest(h,jobs);
    if(!h.job)continue;
    const good=JOBGOOD[h.job];
    if(h.carry>=carryOf(lv))h.state=1;
    if(h.state===1){
      const toDepo=S.lv.vdepo&&ready(good);
      const dest=toDepo?{x:VDEPO.x+(h.i%6-2.5)*40,y:VDEPO.y+150}:isMarket()?{x:STALL.x+(h.i%6-2.5)*40,y:STALL.y+30}:{x:STALL.x+(h.i%6-2.5)*55,y:STALL.y-110-(h.i>5?60:0)};
      if(walkTo(h,dest,speed,dt)){stockUp(good,h.carry);fly(h,toDepo?VDEPO:STALL,good);h.carry=0;h.state=0;h.job=null}
    }else if(h.job!=='fish'){
      const f=h.job==='bear'?'ayi':h.job==='deer'?'geyik':h.job==='mamut'?'mamut':h.job==='east'?'east':'ana';
      const prey=wolves.filter(w=>w.f===f).sort((a,b)=>dist(a,h)-dist(b,h));
      const w=prey.find(w=>!taken.has(w))||prey[0];
      const d=drops.find(d=>d.k===good&&!taken.has(d)&&dist(d,h)<220);
      if(d){taken.add(d);if(walkTo(h,d,speed,dt)||dist(h,d)<50){drops.splice(drops.indexOf(d),1);h.carry++}}
      else if(w){taken.add(w);if(dist(h,w)>100)walkTo(h,w,speed,dt);else if(h.cool<=0){h.cool=Math.max(.4,1-.08*lv);h.atk=.22;w.hp-=.7+.3*lv;w.hit=.15;if(w.hp<=0&&wolves.includes(w))kill(w,true)}}
      else walkTo(h,f==='east'?{x:FOREST.east.x-600,y:FOREST.east.y+(h.i%6-2.5)*80}:f==='mamut'?{x:FOREST.mamut.x+(h.i%6-2.5)*90,y:FOREST.mamut.y+300}:f==='geyik'?{x:FOREST.geyik.x-500,y:FOREST.geyik.y+(h.i%6-2.5)*80}:f==='ayi'?{x:FOREST.ayi.x+(h.i%6-2.5)*70,y:FOREST.ayi.y+300}:{x:GATES.s.x+(h.i%6-2.5)*60,y:GATES.s.y+200},speed,dt);
    }else{
      const spot=SPOTS[h.i%SPOTS.length];
      if(walkTo(h,spot,speed,dt)||dist(h,spot)<20){h.t+=dt*(1+.25*(lv-1));h.atk=.11+Math.sin(T*3+h.i)*.05;if(h.t>1.4){h.t=0;h.carry++;addRaw('oil')}}
    }
  }
}

// ---------- Kervan eşliği ve 2. köy ----------
const AMBUSH=[.25,.55,.82];
let ambush=0;
function escort(dt){
  if(!escortOn()){wolves=wolves.filter(w=>w.f!=='escort');return}
  const c=convoyPos(),foes=wolves.filter(w=>w.f==='escort');
  if(ambush<AMBUSH.length&&S.conv>=AMBUSH[ambush]*ROUTELEN){ambush++;const a=routeAt(Math.min(ROUTELEN,S.conv+420));
    for(let i=0;i<3+ambush;i++){const type=ambush>2?'siyah':'beyaz';wolves.push({x:a.x+rand(-220,220),y:a.y+rand(-100,120),type,f:'escort',hp:BEAST[type].hp,max:BEAST[type].hp,face:1,back:false,walk:0,bite:1,hit:0,to:null})}
    say(c.x,c.y-220,'Kurtlar yolu kesti!')}
  if(dist(hero,c)<420&&!foes.some(w=>dist(w,c)<380)){S.conv=Math.min(ROUTELEN,S.conv+150*dt);
    if(S.conv>=ROUTELEN){S.vil2=1;S.convoyOn=0;ambush=0;ses('up');burst(c.x,c.y-80,'#fbbf24',30);save();say(c.x,c.y-230,'Köye vardık! Köy muhtarıyla konuş.')}}
}
// 2. köy oyun açıkken kendi kendine çalışır: avcılar depoya et, oduncular istife odun getirir, tezgâh satar
let v2t=0;
function village2(dt){
  if(!S.vil2)return;v2t+=dt;if(v2t<30)return;v2t=0;
  const v=S.v2;S.stock.meat+=v.hunters*6;S.lumber=Math.max(S.lumber,Math.min(lumberMax(),S.lumber+v.cutters*15));
  if(v.stall){const n=Math.min(S.stock.meat,4+3*v.house);S.stock.meat-=n;v.till+=n*price('meat')}
}
// ---------- 2. köyün kendi görevleri ----------
const V2Q=[
  {t:'Köye 30 et getir',give:'meat',n:30},{t:'2 ev yap',n:2,v:v=>v.house},{t:'Köye 150 odun getir',give:'wood',n:150},{t:'Tezgâh kur',n:1,v:v=>v.stall},
  {t:'Köyün çevresinde 10 kurt avla',hunt:1,n:10},{t:'Avcı kulübesi kur',n:1,v:v=>v.hut},{t:'2 avcı al',n:2,v:v=>v.hunters},{t:'1 oduncu tut',n:1,v:v=>v.cutters},
  {t:'Ev sayısını 4 yap',n:4,v:v=>v.house},{t:'Köye 100 et getir',give:'meat',n:100},{t:'Kurt sürüsünü dağıt: 20 kurt',hunt:1,n:20},{t:'6 evin hepsini yap',n:6,v:v=>v.house},{t:'Kışlık erzak: 300 odun getir',give:'wood',n:300}];
const v2q=()=>{const i=S.v2.q||0;if(i<V2Q.length)return V2Q[i];const k=i-V2Q.length;return {t:'Köye yardım: '+(100+k*20)+' et getir',give:'meat',n:100+k*20}};
const v2have=q=>Math.min(q.n,q.v?q.v(S.v2):S.v2.got||0);
const v2gift=()=>800+250*(S.v2.q||0);
const v2near=()=>!!S.vil2&&!!S.talked&&hero.y>10400;
const v2wolves=()=>wolves.filter(w=>w.f==='v2');
function v2check(){
  if(!S.vil2)return;const q=v2q();if(v2have(q)<q.n)return;
  const g=v2gift();S.money+=g;gain(80);S.v2.q=(S.v2.q||0)+1;S.v2.got=0;ses('up');say(hero.x,hero.y-260,'2. köy görevi tamam! +'+g+' 🪙');save();
}
let v2tick=0;
function v2hunt(dt){
  if(!S.vil2||!v2near()||!v2q().hunt){wolves=wolves.filter(w=>w.f!=='v2');return}
  v2tick-=dt;if(v2wolves().length<5&&v2tick<=0){v2tick=1.5;const a=rand(0,6.28),p={x:V2.x+Math.cos(a)*rand(950,1150),y:V2.y+Math.sin(a)*rand(950,1150)};
    if(dist(p,hero)>300){const type=Math.random()<.3?'siyah':'beyaz';wolves.push({...p,type,f:'v2',hp:BEAST[type].hp,max:BEAST[type].hp,face:1,back:false,walk:0,bite:1,hit:0,to:null})}}
}
// ---------- Görevler ----------
const HUNT=5, ASK=20;
const nearest_=list=>list.sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
const hunting=()=>nearest_(drops.filter(d=>d.k==='meat'))||nearest_(wolves.filter(w=>w.f==='ana'))||{x:GATES.s.x,y:GATES.s.y+400};
const boss=()=>hutBuilt()?HUT:CHIEF;
const builder=()=>S.lv.isci?ISCI:CHIEF, clerkAt=()=>S.lv.isci&&!isMarket()?STALL:boss();
const mamutGo=()=>nearest_(wolves.filter(w=>w.type==='mamut'))||FOREST.mamut;
const chop=(s)=>S[s.res]>0&&(S[s.res]>=Math.min(s.need,woodMax())||dist(hero,s.p)<180)?s.p:s.res==='stone'?(S.vstone?VDEPO:liveStone()):liveTree()||GROVE;
const projTask=(id,n,t)=>({t,n,proj:id,v:()=>S.lv[id],gift:100*n+200,xp:40+20*n,go:()=>{const s=sites().find(s=>s.id===id);return s?chop(s):CHIEF}});
const talkTask=(id,t)=>({t:'📣 Muhtar seni çağırıyor',n:1,v:()=>S.talked[id]?1:0,gift:50,xp:20,go:()=>CHIEF,talk:id});
const towerTask=n=>({get t(){return (S.lv.isci?'İnşaat ustasına ':'Muhtara ')+n+'. gözcü kulesini diktir'},tower:'new',n,lock:towerReq,v:()=>S.towers,gift:300*n,xp:60,go:()=>builder()});
const TASKLIST={
  meat:{t:'Tezgâha 15 et götür, tezgâhı aç',n:15,v:()=>S.setup.meat,gift:60,xp:20,go:()=>S.meat?STALL:hunting()},
  sell:{t:'Tezgâhın yanında durup 10 et sat',n:10,v:()=>S.sold.meat,gift:100,xp:25,go:()=>S.stock.meat?sellSpot():hunting()},
  hunter:{t:'Muhtarla konuş, bir avcı al',n:1,v:()=>S.crew.length,gift:150,xp:30,go:()=>boss()},
  clerk:{t:'Tezgâhtar tut',n:1,v:()=>S.clerks,gift:150,xp:40,go:()=>boss()},
  talkHouse:talkTask('talkHouse','Muhtarla konuş'),
  vdepo:projTask('vdepo',1,'Köy deposu kur: odun götür'),
  owner:{t:'Balıkhane şefiyle konuş',n:1,v:()=>S.talked.owner?1:0,gift:100,xp:30,go:()=>FISHERMAN},
  talkMine:talkTask('talkMine','Muhtarla konuş'),
  mineBreak:{t:'Maden girişindeki kayayı kır',n:ROCKN,v:()=>S.rock,gift:1500,xp:150,go:()=>({x:ROCK.x,y:ROCK.y+130})},
  minemeet:{t:'Madene git (nehrin ötesi), şefle konuş',n:1,v:()=>S.talked.minechief?1:0,gift:200,xp:50,go:()=>MCHIEF},
  fisher:{t:'Balıkçı kulübesinden bir balıkçı tut',n:1,v:()=>S.fishers,gift:250,xp:50,go:()=>FHUT},
  harbor:{t:'Yolu takip et: balıkhaneye git, balıkçıyla tanış',n:1,v:()=>S.talked.fisherman?1:0,gift:150,xp:40,go:()=>FISHERMAN},
  woodyard:projTask('oduncu',1,'Yıkık oduncu kulübesini onar'),
  talkHarbor:talkTask('talkHarbor'),talkWood:talkTask('talkWood'),talkHunt:talkTask('talkHunt'),talkWorker:talkTask('talkWorker'),
  fixDock:projTask('dock',1,'Yıkık iskeleyi onar: odun götür'),
  fixWorker:projTask('isci',1,'Yıkık işçi kulübesini onar'),
  worker:{t:'İnşaat ustasından ilk işçini al (ücretsiz)',n:1,v:()=>S.work.filter(v=>v!=null).length,gift:200,xp:40,go:()=>ISCI},
  talkMamut:talkTask('talkMamut'),talkTrade:talkTask('talkTrade'),
  mamuts:{t:'Uzak kuzeyde 3 mamut avla',n:3,v:()=>S.mamuts-S.mfrom,gift:3000,xp:300,go:mamutGo},
  mamutStall:{t:'Markete 10 mamut eti götür',n:10,v:()=>S.setup.mamut,gift:3000,xp:300,go:()=>S.mamut?STALL:nearest_(drops.filter(d=>d.k==='mamut'))||mamutGo()},
  fixTrade:projTask('trade',1,'Ticaret binasını kur: odun götür'),
  caravan:{t:'Ticaret binasından kervan gönder, dönmesini bekle',n:1,v:()=>S.caravans,gift:3000,xp:300,go:()=>TRADE},
  decor3:{t:'Ticaret binasından 3 köy süsü al',n:3,v:()=>S.decor.length,gift:4000,xp:400,go:()=>TRADE},
  cutter:{t:'Oduncu kulübesinden bir oduncu tut',n:1,v:()=>S.cutters,gift:200,xp:40,go:()=>ODUNCU},
  talkFish:talkTask('talkFish','Muhtarla konuş'),
  find:{t:'Yolu takip et: batıda kayıp köylüyü bul',n:1,v:()=>S.friend,gift:100,xp:40,go:()=>friend},
  bring:{t:'Köylüyü muhtara getir',n:1,v:()=>S.brought,gift:300,xp:80,go:()=>dist(friend,hero)>250?friend:chiefPos},
  fishStall:{t:'Köy deposuna 10 balık getir',n:10,v:()=>S.setup.fish,gift:250,xp:60,go:()=>S.fish>=Math.min(cap(),10-S.setup.fish)||S.fish&&dist(hero,VDEPO)<600?VDEPO:S.depo>0?FHUT:SPOTS[0]},
  clerk2:{t:'2. tezgâhtarı al',n:2,v:()=>S.clerks,gift:300,xp:60,go:()=>clerkAt()},
  hut:projTask('kulube',1,'Yıkık avcı kulübesini onar'),
  crew3:{t:'Kulübeden 3 avcıya ulaş',n:3,v:()=>S.crew.length,gift:300,xp:60,go:()=>boss()},
  upg:{t:'Kulübede bir avcıyı geliştir',n:1,v:()=>S.ups,gift:300,xp:60,go:()=>boss()},
  tower:towerTask(1),
  kulube2:projTask('kulube',2,'Kulübeyi Sv.2 yap'),
  tower2:towerTask(2),
  sur2:projTask('sur',2,'Suru Sv.2 yap, köy kuzeye büyüsün'),
  house4:projTask('house',4,'4 evi onar (işçiye ver ya da odun götür)'),
  raid:{t:'Ayı baskını! Köyü savun',n:RAID,v:()=>S.raidKills,gift:600,xp:100,go:()=>nearest_(wolves.filter(w=>w.f==='raid'))||{x:5000,y:GATES.n.y-400}},
  talkRepair:talkTask('talkRepair','Muhtarla konuş'),
  repair:projTask('repair',1,'Surları onar: odun götür'),
  talkBear:talkTask('talkBear','Muhtarla konuş'),
  bears:{t:'Ayı vadisinde 3 ayı avla (kuzey)',n:3,v:()=>S.bears-S.bfrom,gift:600,xp:120,go:()=>nearest_(wolves.filter(w=>w.type==='ayi'))||FOREST.ayi},
  ev2:projTask('ev',2,'Evleri Sv.2 yap'),
  tower3:towerTask(3),
  bearStall:{t:'Tezgâha 10 ayı eti götür',n:10,v:()=>S.setup.bear,gift:600,xp:120,go:()=>S.bear?STALL:nearest_(drops.filter(d=>d.k==='bear'))||nearest_(wolves.filter(w=>w.type==='ayi'))||FOREST.ayi},
  kulube3:projTask('kulube',3,'Kulübeyi Sv.3 yap'),
  sur3:projTask('sur',3,'Suru Sv.3 yap, köy güneye büyüsün'),
  clerk3:{t:'3. tezgâhtarı al',n:3,v:()=>S.clerks,gift:800,xp:150,go:()=>clerkAt()},
  talkShop:talkTask('talkShop','Muhtarla konuş'),
  shop:projTask('shop',1,'Markete atölye bölümü ekle: odun götür'),
  order:{t:'Marketten 1 özel sipariş teslim et',n:1,v:()=>S.ordersDone,gift:800,xp:150,go:()=>fillable()>=0?STALL:S.ware.fur||S.raw.fur?WORKSHOP:hunting()},
  ev3:projTask('ev',3,'Evleri Sv.3 yap'),
  tower4:towerTask(4),
  towerlv:{t:'İnşaat ustasından kuleleri Sv.2 yap',tower:'lv',n:2,lock:tlvReq,v:()=>S.tlv,gift:800,xp:120,go:()=>builder()},
  talkEast:talkTask('talkEast','Muhtarla konuş'),
  tigers:{t:'Doğuda 3 kaplan avla',n:3,v:()=>S.tigers-S.tfrom,gift:1200,xp:200,go:()=>nearest_(wolves.filter(w=>w.type==='kaplan'))||FOREST.east},
  eastStall:{t:'Tezgâha 10 yaban eti götür',n:10,v:()=>S.setup.wild,gift:1200,xp:200,go:()=>S.wild?STALL:nearest_(drops.filter(d=>d.k==='wild'))||nearest_(wolves.filter(w=>w.f==='east'))||FOREST.east},
  lions:{t:'Doğuda 3 aslan avla',n:3,v:()=>S.lions-S.lfrom,gift:1500,xp:250,go:()=>nearest_(wolves.filter(w=>w.type==='aslan'))||FOREST.east},
  talkStone:talkTask('talkStone','Muhtarla konuş'),
  talkDeer:talkTask('talkDeer','Muhtarla konuş'),
  deer:{t:'Güneybatıda 5 geyik avla',n:5,v:()=>S.deers-S.dfrom,gift:700,xp:120,go:()=>nearest_(drops.filter(d=>d.k==='deer'))&&S.deer<cap()?nearest_(drops.filter(d=>d.k==='deer')):nearest_(wolves.filter(w=>w.type==='geyik'))||FOREST.geyik},
  deerStall:{t:'Markete 10 geyik eti götür',n:10,v:()=>S.setup.deer,gift:700,xp:120,go:()=>S.deer?STALL:nearest_(drops.filter(d=>d.k==='deer'))||nearest_(wolves.filter(w=>w.type==='geyik'))||FOREST.geyik},
  hides:{t:'Markette 5 geyik derisi sat',n:5,v:()=>S.hides,gift:800,xp:150,go:()=>S.ware.hide?STALL:S.raw.hide?WORKSHOP:nearest_(wolves.filter(w=>w.type==='geyik'))||FOREST.geyik},
  oduncu2:projTask('oduncu',2,'Oduncu kulübesini Sv.2 yap'),oduncu3:projTask('oduncu',3,'Oduncu kulübesini Sv.3 yap'),
  oduncu4:projTask('oduncu',4,'Oduncu kulübesini Sv.4 yap'),oduncu5:projTask('oduncu',5,'Oduncu kulübesini Sv.5 yap'),
  vdepo2:projTask('vdepo',2,'Köy deposunu Sv.2 yap'),vdepo3:projTask('vdepo',3,'Köy deposunu Sv.3 yap'),vdepo4:projTask('vdepo',4,'Köy deposunu Sv.4 yap'),
  talkVil2:talkTask('talkVil2','Muhtarla konuş'),
  escort:{get t(){return 'Kervana eşlik et: yol %'+Math.round(100*S.conv/ROUTELEN)},n:1,v:()=>S.vil2,gift:2000,xp:200,go:()=>convoyPos()},
  vil2meet:{t:'2. köyün muhtarıyla konuş',n:1,v:()=>S.talked.vil2chief?1:0,gift:500,xp:100,go:()=>V2CHIEF},
  miner:{t:'Maden şefinden madenci al',n:1,v:()=>S.miners,gift:500,xp:100,go:()=>MCHIEF},
  sur4:projTask('sur',4,'Taş sur: taş götür (maden ya da köy deposu)'),
  kulube4:projTask('kulube',4,'Kulübeyi Sv.4 yap'),
  ev4:projTask('ev',4,'Evleri Sv.4 yap'),
  kulube5:projTask('kulube',5,'Kulübeyi Sv.5 yap'),
  ev5:projTask('ev',5,'Evleri Sv.5 yap'),
  evtas:projTask('ev',6,'Taş evler: taş getir'),
  ...Object.fromEntries([2,3,4,5,6,7,8,9,10].map(n=>['hall'+n,projTask('hall',n,'Belediyeyi Sv.'+n+' yap')]))
};
const TASKS=ORDER.map(id=>TASKLIST[id]);
function endless(k){
  const c=Math.floor(k/3)+1;
  return [{t:(20*c)+' aslan veya kaplan öldür',n:20*c,raw:()=>S.tigers+S.lions,go:()=>nearest_(wolves.filter(w=>w.f==='east'))||FOREST.east,gift:900*c,xp:80*c},{t:(80*c)+' et sat',n:80*c,raw:()=>S.sold.meat,gift:300*c,xp:40*c},{t:(50*c)+' balık sat',n:50*c,raw:()=>S.sold.fish,gift:400*c,xp:50*c},{t:(20*c)+' ayı avlansın',n:20*c,raw:()=>S.bears,gift:600*c,xp:60*c},{t:(20*c)+' geyik avlansın',n:20*c,raw:()=>S.deers,gift:600*c,xp:60*c},{t:(10*c)+' mamut avlansın',n:10*c,raw:()=>S.mamuts,gift:1500*c,xp:120*c}][k%6];
}
function task(){
  if(S.task<TASKS.length)return TASKS[S.task];
  const e=endless(S.task-TASKS.length);return {...e,v:()=>e.raw()-S.from,go:e.go||(()=>null)};
}
function tasks(){
  if(S.phase<2)return;
  const q=task();if(q.v()<q.n)return;
  const goal=S.task<TASKS.length?xpTotal(levelGoal(S.task)):0; // görev ödülü kahramanı bölge seviyesine taşır
  S.money+=q.gift;say(hero.x,hero.y-230,'Görev tamam! +'+q.gift+' 🪙');ses('up');
  S.task++;if(S.task>=TASKS.length)S.from=endless(S.task-TASKS.length).raw();
  applyGrowth();gain(Math.max(q.xp,Math.ceil(goal-xpTotal(S.level)-S.xp)));if(task().talk&&!S.talked[task().talk])say(hero.x,hero.y-300,'📣 Muhtar seni çağırıyor!');save();
}
function goalPoint(){
  if(S.phase===0)return S.wood>=10?FIRE:liveTree();
  if(S.phase===1){
    if(S.keeper===0)return hunting();
    if(S.keeper===2&&S.meat<Math.min(ASK-S.given,cap()))return hunting();
    return KEEPER;
  }
  if(v2near()&&S.talked.vil2chief){const q=v2q();return q.hunt?v2wolves().sort((a,b)=>dist(a,hero)-dist(b,hero))[0]||{x:V2.x,y:V2.y+1000}:V2CHIEF}
  return task().go();
}
function taskText(){
  if(v2near()&&S.talked.vil2chief){const q=v2q();return '2. köy: '+q.t+' ('+v2have(q)+'/'+q.n+')'}
  if(S.phase===0)return S.wood<10?'Ağaç kes, odun topla ('+S.wood+'/10)':'Ateşi yak';
  if(S.phase===1){
    if(S.keeper===0)return 'Kurtlar geldi! '+HUNT+' kurt avla ('+Math.min(HUNT,S.wolves-S.kfrom)+'/'+HUNT+')';
    if(S.keeper===1)return 'Köyü bul: oku takip et';
    return 'Muhtara '+ASK+' et götür ('+S.given+'/'+ASK+')'+(S.meat?' · elinde '+S.meat:'');
  }
  const q=task(),why=q.proj?q.v()<q.n&&req(q.proj):q.lock&&q.lock();
  if(why)return '🔒 '+why;
  return q.t+(q.talk?'':' ('+Math.max(0,Math.min(q.n,q.v()))+'/'+q.n+')')+' · 🎁 '+q.gift;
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
  talkFish:'Bir köylümüz balık tutmaya gitti, geri dönmedi. Batı kapısından çık, yolu takip et; uzakta onu bulacaksın.',
  talkHouse:'Evler dökülüyor! Bundan sonra onarım ve inşaat işleri inşaat ustasında: işçi kulübesinin önünde onunla konuş, işi oradan yaptır. İstersen sen de odun götürebilirsin. Bir de: tezgâhtarı artık tezgâhın kendisinden alacaksın; yanına gidip Konuş’a bas.',
  talkHarbor:'Bulup getirdiğin arkadaş ileride bir balıkhane olduğunu söyledi. Batı kapısından çık, yolu takip et ve bir kontrol et.',
  talkWood:'Köyümüz çok eski, onarılması gereken evler ve binalar var. Bunun için odun gerek ama oduncu kulübesi yıkık. Ağaç kes, önce onu onaralım.',
  talkHunt:'Oduncu kulübesi oldu. Ben artık işlere yetişemiyorum. Avcı kulübesini onaralım; avcıları bundan sonra oradan alırsın.',
  talkWorker:'Onarım işleri çok. Sana işçi vereyim, ama önce işçi kulübesini onarmak lazım. Bilesin: işçiler tüm işi senin adına yapar, ama kullandıkları malzemenin parası senden kesilir (odun tanesi 1 altın). İlk işçi ücretsiz.',
  talkMamut:'Uzak kuzeyde, ayı vadisinin de ötesinde mamutlar görülmüş! Eti çok değerli, fildişini de tüccarlar kapışır. Kuzeye yürü, ama dikkatli ol.',
  talkTrade:'Bu kadar malı köyde satamayız. Bir ticaret binası kuralım; kervanlarla uzak şehirlere satar, köyü de süsleriz.',
  talkRepair:'Surlar parçalandı! Güneydeki ağaçlardan odun kes, batı surunun dibindeki istife götür. Önce onaralım, sonra güçlendirelim.',
  talkShop:'Tezgâhımız artık büyük bir market! Özel siparişler gelecek. Kurt postu, ayı postu ve balık yağı işlemek için odun getir, markete bir atölye bölümü ekleyelim.',
  talkEast:'Surlar sağlam, dört kulemiz nöbette. Artık doğu kapısını açabiliriz! Orada kaplanlar ve aslanlar var, dikkatli ol.',
  talkStone:'Bir haftadır madenden kömür gelmiyor, ocaklar sönmek üzere. Kuzey kapısından çık, doğuya yürü, köprüden nehri geç ve maden şefine ne olduğunu sor.',
  talkMine:'Demek giriş çökmüş! Yalnız açılmaz. Sana bir süreliğine iki işçi veriyorum; madene dön, kayayı birlikte kırın.',
  talkVil2:'Güneydeki uzak köye mühürlü bir zarf ulaşmalı. Kervan hazır, ama yol kurtlarla dolu. Güney kapısından çık, kervanın yanından ayrılma.',
  talkDeer:'Güneybatıdaki ormanda, balıkhanenin güneyinde geyikler görülmüş. Eti iyi satılır, derisi de atölyede işlenince para eder. Güney kapısından çık, batıya yürü.',
  talkBear:'Kuzeydeki ayılar yolculara zarar veriyormuş. Ayı vadisine git, bir kontrol et; birkaç tanesini avla.'
};
function chiefTalk(){
  const q=task();
  if(q.talk&&!S.talked[q.talk]){
    S.talked[q.talk]=1;if(q.talk==='talkBear')S.bfrom=S.bears;if(q.talk==='talkDeer')S.dfrom=S.deers;if(q.talk==='talkMamut')S.mfrom=S.mamuts;if(q.talk==='talkEast'){S.tfrom=S.tigers;S.lfrom=S.lions}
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
    if(S.vil2&&dist(hero,V2CHIEF)<190)talkWith='vil2';
    else if(fishStory()&&!S.friend&&dist(hero,friend)<150)talkWith='friend';
    else if(dist(hero,chiefPos)<150)talkWith='chief';
    else if(hutBuilt()&&dist(hero,HUT)<190)talkWith='hut';
    else if(S.lv.isci&&dist(hero,ISCI)<180)talkWith='isci';
    else if(S.lv.trade&&dist(hero,TRADE)<190)talkWith='trade';
    else if(S.lv.oduncu&&dist(hero,ODUNCU)<180)talkWith='wood';
    else if(reached('harbor')&&(dist(hero,FISHERMAN)<170||dist(hero,FHUT)<180||dist(hero,DEPO)<190))talkWith='fhut';
    else if(quarryOpen()&&dist(hero,MCHIEF)<190)talkWith='mine';
    else if(S.lv.vdepo&&dist(hero,VDEPO)<170)talkWith='vdepo';
    else if(dist(hero,HALL)<230)talkWith='hall';
    else if(isMarket()&&dist(hero,STALL)<stallHalf()+40)talkWith='market';
    else if(S.lv.isci&&!isMarket()&&dist(hero,STALL)<stallHalf()+40)talkWith='stall';
  }
}
function talkPress(){
  if(talkWith==='friend'){S.friend=1;ses('up');dialog('Kayıp köylü','Şükür! Yolumu kaybettim, kurtlardan da çıkamadım. Peşinden geliyorum, beni muhtara götür.');save()}
  else if(talkWith==='chief')chiefTalk();
  else if(talkWith==='fhut'&&!S.talked.fisherman){S.talked.fisherman=1;S.lv.depo=1;ses('up');save();
    dialog('Balıkhane şefi','Eskiden burada büyük bir iskele vardı ama fırtınada yıkıldı. Bir aydır balık tutamıyoruz, balıkçıların çoğu işi bıraktı. Ben buradan ayrılamıyorum; benim için iskeleyi onarır mısın? Ağaç kesip odunu iskelenin başına götür.')}
  else if(talkWith==='fhut'&&!S.talked.owner&&S.fishers>0){S.talked.owner=1;ses('up');save();
    dialog('Balıkhane şefi','İstersen her 100 balık birikince nakliyeyle köye gönderebilirim, balık başı 1 altın. Köy deposu kurulunca gel, bir nakliye arabası al.')}
  else if(talkWith==='mine'&&!S.talked.minechief){S.talked.minechief=1;ses('up');save();
    dialog('Maden şefi',mineOpen()?'Hoş geldin! Kayalar hiç bitmez. Yanıma madenci tutabilirsin; taşla birlikte kömür, demir ve bakır da çıkar.':'Fırtınada giriş çöktü! Tek başıma açamam. Muhtara dön ve yardım iste.')}
  else if(talkWith)openMenu(talkWith);
}
const round10=v=>Math.round(v/10)*10;
const hirePrice=()=>round10(250*Math.pow(1.5,S.crew.length));
const clerkPrice=()=>round10(300*Math.pow(2.4,S.clerks));
const towerPrice=()=>round10(750*Math.pow(1.6,S.towers));
const levelPrice=l=>round10(300*Math.pow(1.8,l-MINLV));
let tab=0;
function openMenu(who){if(who==='vil2'&&!S.talked.vil2chief){S.talked.vil2chief=1;save();dialog('2. Köy muhtarı','Zarf elime ulaştı, sağ ol! Bu köyün sana ihtiyacı var. Yanıma gelip Konuş’a basınca köyün görevini görürsün.');return}halt();menuOf=who;fireAsk=null;tab=0;menu_();$('lodge').classList.add('on')}
function menu_(){
  const box=$('lodgeList');box.innerHTML='';$('lodgeTitle').textContent={hut:'Avcı kulübesi',wood:'Oduncu kulübesi',fhut:'Balıkhane',chief:'Muhtar',isci:'İnşaat ustası',stall:'Tezgâh',trade:'Ticaret binası',mine:'Maden',vdepo:'Depocu',vil2:'2. Köy',hall:'Bina seviyeleri',market:'Market'}[menuOf];$('lodgeGold').textContent='Altının: 🪙 '+S.money;
  const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.appendChild(e);return e};
  const btn=(text,parent,off,fn,cls)=>{const b=el('button',text,parent,cls);b.disabled=off;b.onclick=fn;return b};
  const buy=c=>{S.money-=c;sesAc();ses('up')},done=()=>{syncCrew();applyGrowth();save();menu_()};
  const tabs=names=>{const row=el('div','',box,'row');names.forEach((n,i)=>btn(n,row,false,()=>{tab=i;fireAsk=null;menu_()},i===tab?'':'alt'))};
  const towerRows=q=>{
    if(S.tjob){el('p','👷 Usta kule işinde, bitince haber verecek.',box);return}
    if(q.tower==='new'&&S.towers<q.n){const c=towerPrice(),why=towerReq()||(S.level<5&&'Seviye 5 gerekli');btn(why?'🔒 '+why:'+ Kule dik — 🪙 '+c,box,!!why||S.money<c,()=>{buy(c);towerJob('new');done()})}
    const tl=q.tower==='lv'?S.tlv<q.n:S.towers>=4&&S.tlv===2;
    if(tl){const c=round10(1200*Math.pow(2,S.tlv-1)),why=tlvReq();btn(why?'🔒 Hızlı ok: '+why:'⬆ Kuleler Sv.'+(S.tlv+1)+' — 🪙 '+c,box,!!why||S.money<c,()=>{buy(c);towerJob('lv');done()})}
  };
  const upRow=id=>{ // geliştirme satırı: kilitliyse nedenini söyler
    const P=PROJ[id],l=S.lv[id],row=el('div','',box,'row');
    el('span',P.icon+' '+P.name+(id==='house'?' '+l+'/4':P.max>1?' Sv.'+l:l?' ✓':''),row);
    if(l>=P.max){el('small',P.max>1?'En üst':'Kuruldu',row);return}
    const why=req(id),[res,n]=P.cost(l),q=TASKLIST[ORDER[S.task]],going=S.started.includes(id)||(q&&q.proj===id);
    btn(why?'🔒':going?(S.got[id]||0)+'/'+n+(res==='stone'?' 🪨':' 🪵'):'Başlat '+n+(res==='stone'?' 🪨':' 🪵'),row,!!why||going,()=>{S.started.push(id);done()});
    el('p',why?'🔒 '+why:P.gain,box);
  };
  const cartRow=(k,ad)=>{
    el('h3','Nakliye arabası',box);
    if(S.cart[k]){el('p','Her '+LOAD+' '+ad+' birikince köy deposuna gider ('+LOAD+' altın).'+(!S.lv.vdepo?' Önce köy deposu kurulmalı.':S.money<LOAD?' Altının yetmiyor.':S.inf[k]?' Araba yolda.':''),box);
      btn('Nakliyeyi durdur',box,false,()=>{S.cart[k]=0;if(S.inf[k]){SRC[k].take(-S.inf[k]);S.money+=S.inf[k];S.inf[k]=0}delete carts[k];done()},'alt')}
    else btn('Araba al — 🪙 '+CARTPRICE,box,S.money<CARTPRICE,()=>{buy(CARTPRICE);S.cart[k]=1;done()});
  };
  const fireRow=(key,label,n,fn)=>{ // işten çıkarma: iki dokunuş
    if(!n)return;btn(fireAsk===key?'Emin misin? ('+label+' çıkar)':'− '+label+' çıkar',box,false,()=>{if(fireAsk!==key){fireAsk=key;menu_();return}fireAsk=null;fn();done()},'alt');
  };
  const clerkRows=()=>{
    el('h3','Tezgâhtar '+S.clerks+'/'+maxClerk(),box);
    if(S.clerks<maxClerk()){const c=clerkPrice();btn('+ Tezgâhtar — 🪙 '+c,box,S.money<c,()=>{buy(c);S.clerks++;done()})}
    fireRow('clerk','Tezgâhtar',S.clerks,()=>{S.clerks--});
  };
  if(menuOf==='stall'){if(stallOpen())clerkRows();return}
  if(menuOf==='fhut'){
    if(!S.lv.dock){el('p','İskele yıkık, balık tutulamıyor. Odun kesip iskelenin başına götür: '+(S.got.dock||0)+'/'+PROJ.dock.cost()[1]+' 🪵',box);return}
    el('h3','Balıkçılar '+S.fishers+'/'+MAXFISHER,box);el('p','Tuttukları balık balıkhanede birikir. Depoda: 🐟 '+S.depo,box);
    trade('Depodan balık al',Math.max(0,Math.min(S.depo,cap()-S.fish)),n=>'Çantaya al: '+n+' 🐟',n=>{S.depo-=n;S.fish+=n;noDep=true;ses('pick')});
    if(S.fishers<MAXFISHER){const c=fisherPrice();btn('+ Balıkçı tut — 🪙 '+c,box,S.money<c,()=>{buy(c);S.fishers++;done()})}
    fireRow('fisher','Balıkçı',S.fishers,()=>{S.fishers--;fishers=[]});
    if(S.talked.owner){if(S.lv.vdepo)cartRow('fish','balık');else el('p','Köy deposu kurulunca nakliye arabası alabilirsin.',box)}
    upRow('depo');
    return;
  }
  if(menuOf==='mine'){
    if(!mineOpen()){el('p','Maden girişi çökük. Önce giriş açılmalı.',box);return}
    el('h3','Madenciler '+S.miners+'/'+MAXMINER,box);el('p','Her biri '+MINERCARRY+' taş taşır. Maden deposu: 🪨 '+S.mdepo,box);
    if(S.miners<MAXMINER){const c=minerPrice();btn('+ Madenci al — 🪙 '+c,box,S.money<c,()=>{buy(c);S.miners++;done()})}
    fireRow('miner','Madenci',S.miners,()=>{S.miners--;miners=[]});
    cartRow('stone','taş');
    return;
  }
  if(menuOf==='vil2'){
    if(!S.talked.vil2chief){S.talked.vil2chief=1;save()}
    {const q=v2q(),h=v2have(q);el('h3','🎯 Köy görevi: '+q.t,box);el('p',h+'/'+q.n+' · ödül 🪙 '+v2gift(),box);
      if(q.give){const k=q.give,n=Math.min(S[k],q.n-h);btn('Teslim et: '+n+(k==='wood'?' 🪵':' 🥩')+' (üstünde '+S[k]+')',box,!n,()=>{S[k]-=n;S.v2.got=h+n;v2check();done()})}}
    const v=S.v2,can=(w,g)=>S.lumber>=w&&S.money>=g,pay=(w,g)=>{S.lumber-=w;buy(g)};
    el('p','Odun, oduncu istifinden gider (istifte 🪵 '+S.lumber+'). Köy oyun açıkken her 30 saniyede çalışır.',box);
    const row=(ad,off,label,fn)=>{el('h3',ad,box);if(label)btn(label,box,off,()=>{fn();done()});else el('p','Tamam ✓',box)};
    row('🏠 Evler '+v.house+'/6 (daha çok müşteri)',!can(200,500),v.house<6&&'Ev yap — 🪵 200 + 🪙 500',()=>{pay(200,500);v.house++});
    row('🥩 Tezgâh (depodaki eti satar)',!can(300,1000),!v.stall&&'Tezgâh kur — 🪵 300 + 🪙 1000',()=>{pay(300,1000);v.stall=1});
    row('🛖 Avcı kulübesi',!can(300,1000),!v.hut&&'Kur — 🪵 300 + 🪙 1000',()=>{pay(300,1000);v.hut=1});
    if(v.hut){const c=round10(800*Math.pow(1.6,v.hunters));row('🏹 Avcılar '+v.hunters+'/'+V2MAX+' (depoya et)',S.money<c,v.hunters<V2MAX&&'+ Avcı al — 🪙 '+c,()=>{buy(c);v.hunters++});
      if(v.hunters)btn('− Avcı çıkar',box,false,()=>{v.hunters--;done()},'alt')}
    {const c=round10(600*Math.pow(1.6,v.cutters));row('🪓 Oduncular '+v.cutters+'/'+V2CUT+' (istife odun)',S.money<c,v.cutters<V2CUT&&'+ Oduncu tut — 🪙 '+c,()=>{buy(c);v.cutters++});
      if(v.cutters)btn('− Oduncu çıkar',box,false,()=>{v.cutters--;done()},'alt')}
    el('h3','Kasa: 🪙 '+v.till,box);btn('Kasayı topla',box,!v.till,()=>{S.money+=v.till;v.till=0;sesAc();ses('money');done()});
    return;
  }
  if(menuOf==='hall'){
    const line=(ad,v)=>{const row=el('div','',box,'row');el('span',ad,row);el('b',v,row)};
    for(const id in PROJ){const P_=PROJ[id],l=S.lv[id];if(!P_.icon)continue;line(P_.icon+' '+P_.name,id==='house'?l+'/4':P_.max>1?'Sv.'+l+' / '+P_.max:l?'Kuruldu':'Yok')}
    line('🗼 Gözcü kuleleri',S.towers+'/4 · Sv.'+S.tlv);line('🏪 Atölye',shopBuilt()?'Sv.'+S.shopLv+' / '+SHOPMAX:'Yok');line('🪓 Oduncu ustalığı','Sv.'+S.cutLv+' / '+CUTMAX);
    if(S.vil2){el('h3','2. Köy',box);line('🏠 Ev',S.v2.house+'/'+V2HOUSES.length);line('🥩 Tezgâh',S.v2.stall?'Kuruldu':'Yok');line('🛖 Avcı kulübesi',S.v2.hut?'Kuruldu':'Yok')}
    return;
  }
  // adet seçerek alım satım: − / yaz / + / Tümü
  const stepper=(max,start,onChange)=>{
    const row=el('div','',box,'row qty');let v=Math.min(start,max);
    const set=n=>{v=Math.max(0,Math.min(max,Math.floor(n)||0));inp.value=v;onChange(v)};
    btn('−10',row,false,()=>set(v-10),'alt');btn('−1',row,false,()=>set(v-1),'alt');
    const inp=el('input','',row);inp.type='number';inp.inputMode='numeric';inp.min=0;inp.max=max;
    inp.oninput=()=>{v=Math.max(0,Math.min(max,Math.floor(+inp.value)||0));onChange(v)};inp.onblur=()=>set(v);
    btn('+1',row,false,()=>set(v+1),'alt');btn('+10',row,false,()=>set(v+10),'alt');btn('Tümü',row,false,()=>set(max),'alt');
    inp.value=v;return ()=>v;
  };
  const trade=(title,max,label,fn)=>{ // tek ürünlük al / sat
    el('h3',title+' (en çok '+max+')',box);let b,q=0;
    const get=stepper(max,10,n=>{q=n;if(b){b.textContent=label(n);b.disabled=!n}});q=get();
    b=btn(label(q),box,!q,()=>{fn(q);done()});
  };
  if(menuOf==='vdepo'){
    el('p','Et, balık, taş, maden ve av ganimetleri burada birikir. İstediğin adette çantana al ya da toptan sat (tezgâh fiyatının %70’i).',box);
    const rows=depotItems().filter(i=>i.have>0||i.bag&&S[i.bag]>0);
    if(!rows.length)el('p','Depo boş.',box);
    for(const it of rows){
      el('h3',it.ad+' (depoda '+it.have+(it.bag?', çantanda '+S[it.bag]:'')+')',box);
      let q=0,take,sell;const paint=()=>{if(take){const n=Math.min(q,it.room());take.textContent='Çantaya al: '+n;take.disabled=!n}
        if(sell){const n=Math.min(q,it.have);sell.textContent='Sat: '+n+' — +'+n*it.val+' 🪙';sell.disabled=!n}};
      stepper(Math.max(it.have,it.bag?S[it.bag]:0),Math.min(10,it.have),n=>{q=n;paint()});q=Math.min(10,it.have);
      if(it.bag){take=btn('',box,true,()=>{const n=Math.min(q,it.room());it.add(-n);S[it.bag]+=n;noDep=true;ses('pick');done()});
        if(S[it.bag]>0)btn('Depoya koy: '+S[it.bag],box,false,()=>{it.add(S[it.bag]);S[it.bag]=0;done()},'alt')}
      if(it.val)sell=btn('',box,true,()=>{const n=Math.min(q,it.have);it.add(-n);S.money+=n*it.val;sesAc();ses('money');done()},'alt');
      paint();
    }
    upRow('vdepo');
    return;
  }
  if(menuOf==='wood'){
    tabs(['👷 İşçiler','🪵 Al / Sat']);
    el('p','İstifte: 🪵 '+S.lumber+'/'+lumberMax(),box);
    if(tab===0){
      el('h3','Oduncular '+S.cutters+'/'+MAXCUTTER,box);el('p','Seviye '+S.cutLv+': her oduncu '+cutCarry()+' odun taşır. Ormanda ağaç keser, odunu buraya yığar.',box);
      if(S.cutters<MAXCUTTER){const c=cutterPrice();btn('+ Oduncu tut — 🪙 '+c,box,S.money<c,()=>{buy(c);S.cutters++;say(hero.x,hero.y-230,'Oduncu ormana gidiyor!');done()})}
      if(S.cutLv<CUTMAX){const c=cutUpPrice();btn('⬆ Oduncu Sv.'+(S.cutLv+1)+' ('+(cutCarry()+20)+' odun) — 🪙 '+c,box,S.money<c,()=>{buy(c);S.cutLv++;done()})}
      fireRow('cutter','Oduncu',S.cutters,()=>{S.cutters--;cutters=[]});
    }else{
      trade('Odun al',Math.max(0,Math.min(S.lumber,woodMax()-S.wood,Math.floor(S.money/WOODPRICE))),n=>'Al: '+n+' 🪵 — 🪙 '+n*WOODPRICE,n=>{S.lumber-=n;S.wood+=n;buy(n*WOODPRICE)});
      trade('Odun sat',Math.max(0,Math.min(S.wood,lumberMax()-S.lumber)),n=>'Sat: '+n+' 🪵 — +'+n+' 🪙',n=>{S.wood-=n;S.lumber+=n;S.money+=n;sesAc();ses('money')});
    }
    upRow('oduncu');
    return;
  }
  if(menuOf==='isci'){
    el('h3','İşçiler',box);
    for(let i=0;i<WAGE.length;i++){
      const row=el('div','',box,'row'),v=S.work[i],has=v!=null&&(i===0||v>0);
      el('span',(i+1)+'. işçi: '+(i===0?(has?'çalışıyor (ücretsiz)':'yok'):v>0?Math.ceil(v/60)+' dk kaldı':v===0?'süresi bitti':'yok'),row);
      if(!has)btn(i?'Tut '+WHOURS[i]+' saat — 🪙 '+WAGE[i]:'Ücretsiz al',row,S.money<WAGE[i]||(i>0&&S.work[0]==null),()=>{buy(WAGE[i]);S.work[i]=i?WHOURS[i]*HOUR:1;done()});
      if(v!=null)btn(fireAsk==='w'+i?'Emin?':'✕',row,false,()=>{if(fireAsk!=='w'+i){fireAsk='w'+i;menu_();return}fireAsk=null;dismiss(i);done()},'alt');
    }
    el('p','İşçi malzemeyi taşır. Odun: oduncu istifinden, tanesi 🪙 '+WOODPRICE+' (istifte '+S.lumber+'). Taş: köy ya da maden deposundan (🪨 '+(S.vstone+S.mdepo)+'). İşçi süresi oyun açıkken işler.',box);
    tabs(['🎯 Görevdeki iş','📋 Diğer işler']);
    const q=task(),all=jobList(),isMain=id=>q.proj===id&&q.v()<q.n,list=all.filter(id=>tab===0?isMain(id):!isMain(id)),crew=S.work.some((v,i)=>v!=null&&(i===0||v>0));
    if(!list.length&&!(tab===0&&q.tower))el('p',tab===0?'Şu anki görevde ustalık iş yok. Görev: '+q.t:'Bekleyen başka iş yok.',box);
    for(const id of list){
      const [res,n]=PROJ[id].cost(S.lv[id]),got=S.got[id]||0,icon=res==='stone'?' 🪨':' 🪵',going=S.started.includes(id),main=q.proj===id&&q.v()<q.n;
      el('h3',PROJ[id].icon+' '+projName(id)+(main?' (görev)':''),box);
      el('p',got+'/'+n+icon+(going?(crew?' · 👷 işçi bu işte':' · işçi bekliyor'):''),box);
      if(!going)btn('👷 İşi yaptır'+(res==='wood'?' (odun 🪙 '+(n-got)*WOODPRICE+')':''),box,false,()=>{S.started.push(id);done()});
      else btn('İşi durdur',box,false,()=>{S.started=S.started.filter(i=>i!==id);done()},'alt');
      if(main){const c=skipPrice(q);
        btn(fireAsk==='skip'?'Emin misin? 🪙 '+c:'Altınla tamamla — 🪙 '+c,box,S.money<c,()=>{if(fireAsk!=='skip'){fireAsk='skip';menu_();return}fireAsk=null;buy(c);finishProj(q);done()},'alt')}
    }
    if(tab===0?q.tower:!q.tower)towerRows(q);
    return;
  }
  if(menuOf==='trade'){
    const l=S.lv.trade,rate=1.5+.1*(l-1),cap_=100*l;
    el('h3','Kervan (yük en çok '+cap_+')',box);
    el('p','Kervan ücretsiz: satışın tamamı senin.'+(S.lastCar?' Son kazanç: 🪙 '+S.lastCar:''),box);
    if(S.car){el('h3','Toplam kazanç: 🪙 '+S.car.gold,box);el('p',carText(),box).id='carT'}
    else{
      const list=[...openGoods().map(g=>({ad:INFO[g].icon+' '+INFO[g].ad,have:S.stock[g],val:price(g),take:n=>S.stock[g]-=n})),
        {ad:'🦷 fildişi',have:S.tusk,val:400,take:n=>S.tusk-=n},
        ...Object.keys(ORE).map(k=>({ad:ORE[k].ad,have:S.ore[k],val:ORE[k].val,take:n=>S.ore[k]-=n})),
        ...Object.keys(WARE).map(k=>({ad:WARE[k].icon+' '+WARE[k].ad,have:S.ware[k],val:WARE[k].value,take:n=>S.ware[k]-=n}))].filter(i=>i.have>0);
      const qty=list.map(()=>0);let b;
      const total=()=>({n:qty.reduce((a,v)=>a+v,0),g:Math.round(list.reduce((a,i,k)=>a+i.val*qty[k],0)*rate)});
      let sum;const paint=()=>{if(!b)return;const t=total();sum.textContent='Toplam kazanç: 🪙 '+t.g;b.textContent=t.n>cap_?'Yük fazla: '+t.n+'/'+cap_:'Gönder: '+t.n+' yük — 🪙 '+t.g;b.disabled=!t.n||t.n>cap_};
      for(let k=0;k<list.length;k++){el('h3',list[k].ad+' (var: '+list[k].have+')',box);stepper(Math.min(list[k].have,cap_),0,n=>{qty[k]=n;paint()})}
      if(!list.length)el('p','Satacak malın yok.',box);
      sum=el('h3','',box);
      b=btn('',box,true,()=>{const t=total();list.forEach((i,k)=>i.take(qty[k]));S.car={t:CARTIME,all:CARTIME,gold:t.g};sesAc();ses('money');done()});paint();
    }
    el('h3','Köy süsleri (her biri satış fiyatına +1)',box);
    for(const k in DECOR){const D=DECOR[k],row=el('div','',box,'row'),n=S.decor.filter(d=>d.k===k).length;el('span',D.ad+(n?' ×'+n:''),row);
      btn('🪙 '+D.gold,row,S.money<D.gold||S.decor.length>=DSPOTS.length,()=>{buy(D.gold);addDecor(k);done()})}
    el('p','Yerlerini ☰ menüdeki "Köyü düzenle" ile değiştirebilirsin.',box);
    upRow('trade');
    return;
  }
  if(menuOf==='market'){
    clerkRows();
    if(!shopBuilt()){el('p','Özel siparişler atölye bölümü kurulunca gelir.',box);upRow('shop');return}
    el('h3','Özel siparişler',box);
    S.orders.forEach((o,i)=>{const W=WARE[o.k],row=el('div','',box,'row');el('span',W.icon+' '+o.n+' '+W.ad+' (var: '+S.ware[o.k]+')',row);
      btn('Ver 🪙'+o.gold,row,S.ware[o.k]<o.n,()=>{S.ware[o.k]-=o.n;S.money+=o.gold;S.ordersDone++;if(o.k==='hide')S.hides+=o.n;S.orders[i]=newOrder();gain(20);sesAc();ses('money');done()});
      btn('✕',row,false,()=>{S.orders[i]=newOrder();done()},'alt')});
    if(deerOpen())trade('Geyik derisi sat',S.ware.hide,n=>'Sat: '+n+' 🦌 — +'+n*WARE.hide.value+' 🪙',n=>{S.ware.hide-=n;S.money+=n*WARE.hide.value;S.hides+=n;sesAc();ses('money')});
    el('h3','Atölye Sv.'+S.shopLv,box);el('p','Her turda her üründen en çok '+S.shopLv+' tane işlenir.',box);
    for(const k in WARE)el('p',WARE[k].icon+' '+WARE[k].ad+': '+S.ware[k]+' hazır · '+S.raw[k]+' bekliyor',box);
    if(S.shopLv<SHOPMAX){const c=shopPrice(),st=quarryOpen()?shopStone():0;
      btn('⬆ Geliştir — 🪙 '+c+(st?' + 🪨 '+st+' (depoda '+S.vstone+')':''),box,S.money<c||S.vstone<st,()=>{buy(c);S.vstone-=st;S.shopLv++;done()})}
    return;
  }
  if(!stallOpen()){el('p','Önce tezgâhı kur: '+INFO.meat.setup+' et götür ('+S.setup.meat+'/'+INFO.meat.setup+').',box);return}
  if(menuOf==='hut'||!hutBuilt()){
    if(S.lv.isci&&!isMarket())el('p','Tezgâhtar artık tezgâhtan alınır: tezgâhın yanında Konuş’a bas.',box);
    else clerkRows();
    el('h3','Avcılar '+S.crew.length+'/'+maxCrew(),box);
    const jobs=openJobs();
    if(jobs.length>1){
      el('h3','Kim nereye gitsin?',box);
      for(const j of jobs){
        const row=el('div','',box,'row'),n=S.crew.filter(h=>h.job===j).length,free=S.crew.find(h=>!jobs.includes(h.job));
        el('span',JOBNAME[j]+': '+n+' avcı · 📦 '+S.stock[JOBGOOD[j]],row);
        btn('−',row,!n,()=>{S.crew.find(h=>h.job===j).job='auto';done()},'alt');
        btn('+',row,!free,()=>{free.job=j;done()},'alt');
      }
      el('p',JOBNAME.auto+': '+S.crew.filter(h=>!jobs.includes(h.job)).length+' avcı, elde en az olan ete gider.',box);
    }
    S.crew.forEach((h,i)=>{
      const row=el('div','',box,'row');el('span',(i+1)+'. Sv.'+h.lv+' · 🎒'+carryOf(h.lv),row);
      const c=levelPrice(h.lv);btn(h.lv>=MAXLEVEL?'En üst':'⬆ 🪙'+c,row,h.lv>=MAXLEVEL||S.money<c,()=>{buy(c);h.lv++;S.ups++;done()});
      btn(fireAsk===i?'Emin?':'✕',row,false,()=>{if(fireAsk!==i){fireAsk=i;menu_();return}fireAsk=null;S.crew.splice(i,1);hunters=[];done()},'alt');
    });
    if(S.crew.length<maxCrew()){const c=hirePrice();btn('+ Avcı al (Sv.2) — 🪙 '+c,box,S.money<c,()=>{buy(c);S.crew.push({lv:MINLV,job:'auto'});done()})}
  }else el('p','Tezgâhtar ve avcılar artık avcı kulübesinde.',box);
  if(menuOf==='hut')upRow('kulube');
  if(menuOf==='chief'){
    if(!S.vil2&&!S.convoyOn&&passed('vil2stall'))btn('✉️ Zarfı 2. köye götür (kervana eşlik et)',box,false,()=>{S.convoyOn=1;S.conv=0;done()});
    btn('🏛️ Bina seviyeleri',box,false,()=>openMenu('hall'),'alt');
    const q=task(),id=q.proj;
    el('h3','Şu anki görev',box);
    el('p',q.t+(q.talk?'':' ('+Math.max(0,Math.min(q.n,q.v()))+'/'+q.n+')')+' · ödül 🪙 '+q.gift,box);
    if(S.lv.isci&&(id||q.tower))el('p','👷 Bu iş inşaat ustasında: işçi kulübesinin önünde onunla konuş.',box);
    else if(id){
      const why=q.v()<q.n&&req(id),t=sites().find(t=>t.id===id);
      if(why)el('p','🔒 '+why,box);
      else if(t){
        el('p','Teslim edilen: '+(S.got[id]||0)+'/'+t.n+(t.res==='stone'?' 🪨':' 🪵'),box);
        const c=skipPrice(q);
        btn(fireAsk==='skip'?'Emin misin? 🪙 '+c:'Altınla tamamla — 🪙 '+c,box,S.money<c,()=>{if(fireAsk!=='skip'){fireAsk='skip';menu_();return}fireAsk=null;buy(c);finishProj(q);done()},'alt');
      }
    }
    if(!S.lv.isci)towerRows(q);
  }
}
// altınla tamamlama: seviye başına 2000, taş isteyen işler yarı fiyat fazla
function skipPrice(q){
  const id=q.proj,l=S.lv[id];
  const base=id==='house'?2000*(q.n-l):2000*q.n;
  return PROJ[id].cost(l)[0]==='stone'?base*1.5:base;
}
function finishProj(q){
  const id=q.proj;
  while(S.lv[id]<q.n){S.lv[id]++}
  delete S.got[id];S.started=S.started.filter(i=>i!==id);
  applyGrowth();if(id==='sur')hero.hp=maxHp();ses('up');gain(25);
}
// ---------- Kule işi: usta kulenin yerine yürür, çalışır, sonra kule dikilir ----------
const towerSpot=()=>{const t=corners()[S.tjob.k==='new'?Math.min(3,S.towers):0];return {x:t.x+(t.x<CX?110:-110),y:t.y+(t.y<CY?110:-110)}};
function towerDone(){const k=S.tjob.k;S.tjob=0;if(k==='new')S.towers++;else S.tlv++;ses('up');gain(15);say(hero.x,hero.y-230,k==='new'?'Kule tamam!':'Kuleler güçlendi!');save()}
function towerJob(k){S.tjob={k,t:6,max:45};if(!S.lv.isci)towerDone();else say(ISCI.x,ISCI.y-200,'Usta yola çıktı!')}
// ---------- Onarım işçileri ----------
let fixers=[];
// bekleyen işler: görevle tanışılmış, en üste ulaşmamış ve kilidi olmayanlar
function jobList(){
  const seen=new Set(ORDER.slice(0,S.task+1).map(o=>TASKLIST[o].proj).filter(Boolean));
  for(const id of ['depo','vdepo','kulube','oduncu','trade'])if(S.lv[id]>0)seen.add(id);
  for(const id of S.started)seen.add(id);
  const main=task().proj;
  return [...seen].filter(id=>S.lv[id]<PROJ[id].max&&!req(id)).sort((a,b)=>(b===main)-(a===main));
}
const giveBack=h=>{if(!h||!h.carry)return;if(h.res==='stone')S.vstone+=h.carry;else{S.lumber+=h.carry;S.money+=h.carry*WOODPRICE}h.carry=0};
function dismiss(i){ // işçiyi çıkar; elindeki malzeme geri döner
  giveBack(fixers[i]);S.work[i]=null;
  while(S.work.length&&S.work[S.work.length-1]==null)S.work.pop();
}
function repairers(dt){
  if(S.tjob&&S.work[0]==null)S.work[0]=1; // kule işi için ücretsiz ilk işçi geri çağrılır
  while(fixers.length<S.work.length)fixers.push({i:fixers.length,x:ISCI.x+rand(-40,40),y:ISCI.y+110,carry:0,res:'wood',atk:0,face:1,back:false,walk:0});
  if(fixers.length>S.work.length)fixers.length=S.work.length;
  const can=r=>r==='wood'?S.lumber>0&&S.money>=WOODPRICE:S.vstone+S.mdepo>0;
  for(const h of fixers){
    if(S.work[h.i]==null)continue;
    if(h.i===0&&S.tjob&&!h.carry){const p=towerSpot(),there=walkTo(h,p,260,dt)||dist(h,p)<60;S.tjob.max-=dt;
      if(there){S.tjob.t-=dt;h.atk=.11+Math.sin(T*8)*.1;if(Math.random()<dt*3)burst(h.x,h.y-90,'#8a5a36',4)}
      if(S.tjob.t<=0||S.tjob.max<=0)towerDone();continue}
    const on=h.i===0||S.work[h.i]>0;if(on&&h.i)S.work[h.i]=Math.max(0,S.work[h.i]-dt);
    const jobs=on?sites().filter(t=>S.started.includes(t.id)):[];
    if(h.carry){
      const t=jobs.find(t=>t.res===h.res);
      if(!t){const d=h.res==='stone'?{x:VDEPO.x,y:VDEPO.y+140}:{x:LUMBER.x,y:LUMBER.y+80};if(walkTo(h,d,230,dt))giveBack(h)} // iş kalmadı: malzeme geri
      else if(walkTo(h,{x:t.p.x+(h.i?60:-60),y:t.p.y+90},230,dt)){const n=Math.min(h.carry,t.need);h.carry-=n;fly(h,t.p,h.res);feed(t,n)}
      continue;
    }
    const t=jobs.find(t=>can(t.res));
    if(!t){walkTo(h,{x:ISCI.x+(h.i?60:-60),y:ISCI.y+130},200,dt);continue}
    if(t.res==='wood'){
      if(walkTo(h,{x:LUMBER.x+(h.i?50:-50),y:LUMBER.y+80},230,dt)){const n=Math.min(50,S.lumber,t.need,Math.floor(S.money/WOODPRICE));S.lumber-=n;h.carry=n;h.res='wood';S.money-=n*WOODPRICE;say(LUMBER.x,LUMBER.y-150,'-'+n*WOODPRICE+' 🪙')}
    }else{
      const src=S.vstone?{x:VDEPO.x,y:VDEPO.y+140}:{x:MDEPO.x,y:MDEPO.y+100};
      if(walkTo(h,src,230,dt)){const k=S.vstone?'vstone':'mdepo',n=Math.min(50,S[k],t.need);S[k]-=n;h.carry=n;h.res='stone'}
    }
  }
}
const ORE={coal:{ad:'⚫ kömür',val:6},iron:{ad:'⛓️ demir',val:18},copper:{ad:'🟠 bakır',val:14}};
function depotItems(){
  const whole=v=>Math.max(1,Math.round(v*.7)),out=[];
  for(const g of openGoods())out.push({ad:INFO[g].icon+' '+INFO[g].ad,have:S.stock[g],val:whole(price(g)),bag:g,room:()=>Math.max(0,Math.min(S.stock[g],cap()-S[g])),add:n=>S.stock[g]+=n});
  if(quarryOpen()||S.vstone)out.push({ad:'🪨 taş',have:S.vstone,val:1,bag:'stone',room:()=>Math.max(0,Math.min(S.vstone,woodMax()-S.stone)),add:n=>S.vstone+=n});
  for(const k in ORE)out.push({ad:ORE[k].ad,have:S.ore[k],val:ORE[k].val,add:n=>S.ore[k]+=n});
  out.push({ad:'🦷 fildişi',have:S.tusk,val:280,add:n=>S.tusk+=n});
  for(const k in WARE)out.push({ad:WARE[k].icon+' '+WARE[k].ad,have:S.ware[k],val:whole(WARE[k].value),add:n=>S.ware[k]+=n});
  return out;
}
// ---------- Kervan ve süsler ----------
const CARTIME=120;
const carText=()=>'⏳ Kervan yolda: '+Math.ceil(S.car.t)+' sn';
function caravan(dt){
  if(!S.car)return;S.car.t-=dt;
  if(S.car.t<=0){S.money+=S.car.gold;S.lastCar=S.car.gold;S.caravans++;say(hero.x,hero.y-260,'Kervan döndü: +'+S.car.gold+' 🪙');ses('money');S.car=null;save()}
}
const DECOR={bayrak:{ad:'🚩 Bayrak',gold:500},fener:{ad:'🏮 Fener',gold:800},kardan:{ad:'⛄ Kardan adam',gold:300},cam:{ad:'🎄 Süslü çam',gold:1000},bank:{ad:'🪑 Bank',gold:400},heykel:{ad:'🗿 Heykel',gold:5000}};
const DSPOTS=[[4780,4440],[5200,4440],[4780,5050],[5200,5050],[4480,4900],[5520,5080],[4620,3400],[5380,3400],[4480,5350],[5520,5350],[4650,4100],[5350,4100]];
function addDecor(k){const [x,y]=DSPOTS.find(([x,y])=>!S.decor.some(d=>Math.hypot(d.x-x,d.y-y)<120))||DSPOTS[0];S.decor.push({k,x,y,r:0})}
$('lodgeClose').onclick=()=>{paused=false;$('lodge').classList.remove('on')};
$('talkOk').onclick=()=>{paused=false;$('talk').classList.remove('on')};
$('talkBtn').onclick=()=>{sesAc();talkPress()};
const hud={};
function setText(id,v){if(hud[id]!==v){hud[id]=v;$(id).textContent=v}}

let last=0,saveT=0;
function loop(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!paused&&!document.hidden){update(dt);saveT+=dt;if(saveT>3){saveT=0;save()}}
  else if(S.car&&menuOf==='trade'&&!document.hidden&&$('lodge').classList.contains('on')){ // ticaret ekranında süre akar
    caravan(dt);if(!S.car)menu_();else if($('carT'))$('carT').textContent=carText();
  }
  draw();
  setText('money',String(S.money));setText('hp',String(Math.ceil(hero.hp)));setText('task',taskText());
  setText('level',String(S.level));$('xp').style.width=Math.round(100*S.xp/xpNeed(S.level))+'%';
  setText('carry',S.phase===0?'🪵 '+S.wood+'/10':'🥩 '+S.meat+'/'+cap());
  $('woodPill').hidden=!(S.phase>=2&&(S.wood||sites().length));setText('wood',S.wood+'/'+woodMax());
  $('stonePill').hidden=!(quarryOpen()&&(S.stone||sites().some(t=>t.res==='stone')));setText('stone',S.stone+'/'+woodMax());
  $('fishPill').hidden=!S.fish;$('bearPill').hidden=!S.bear;$('mamutPill').hidden=!S.mamut;setText('mamut',S.mamut+'/'+cap());$('deerPill').hidden=!S.deer;setText('deer',S.deer+'/'+cap());$('wildPill').hidden=!S.wild;setText('wild',S.wild+'/'+cap());
  $('talkBtn').hidden=!talkWith||paused||!!edit;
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
const NEWSKEY='snowwar.yenilik40';
let seen=null;try{seen=localStorage.getItem(NEWSKEY)}catch(e){}
function showNews(){paused=true;$('menu').classList.remove('on');$('news').classList.add('on')}
$('newsOk').onclick=()=>{$('news').classList.remove('on');paused=false;try{localStorage.setItem(NEWSKEY,'1')}catch(e){}};
$('menuBtn').onclick=()=>{if(edit)return;paused=true;$('editBtn').hidden=S.phase<2;$('menu').classList.add('on')};
$('resume').onclick=()=>{paused=false;$('menu').classList.remove('on')};
$('showNews').onclick=showNews;
let sure=false;
$('reset').onclick=()=>{if(!sure){sure=true;$('reset').textContent='Emin misin? Bir daha dokun';return}resetting=true;try{localStorage.removeItem(KEY)}catch(e){}location.reload()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
addEventListener('pagehide',save);

// Yeni sürüm yayınlanınca oyun kendisi haber verir (telefonda eski sayfa kalmasın)
const SURUM=40;let yeni=0;
function surumBak(){
  fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{if(j.v>SURUM){yeni=j.v;$('update').hidden=false}}).catch(()=>{});
}
$('update').onclick=()=>{save();location.replace(location.pathname+'?s='+yeni)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)surumBak()});
addEventListener('pageshow',surumBak);setInterval(surumBak,120000);

// çizim dosyası (uc.js) sonradan yüklenir; oyun ancak hepsi gelince başlar
addEventListener('load',()=>{offline();if(seen)paused=false;else showNews();requestAnimationFrame(loop)});
