// Gemini sürümündeki çizim karakterler, bizim dünyanın ölçüsüne uyarlandı.
'use strict';
const OUT='#1e293b', WARM='#451a03';
function box(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.stroke()}
function oval(x,y,rx,ry,rot,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,7);ctx.fill();ctx.stroke()}
function legs(walk,moving,color){
  const st=moving?Math.sin(walk):0;
  ctx.strokeStyle=OUT;ctx.lineWidth=1.5;
  for(const [x,d] of [[-6,-1],[1,1]]){const up=Math.max(0,d*(moving?Math.cos(walk):0))*3.5;
    box(x+d*st*4.5,-8-up,7,13,2,color);box(x+d*st*4.5-1,2-up,10,4.5,2,'#3b1d0b')}
}
// facing: 1 sağa, -1 sola
function drawHunter(x,y,facing,walk,moving,swing,coat,dark,scarf,size){
  const st=moving?Math.sin(walk):0,bob=moving?Math.abs(st)*2.8:Math.sin(T*2.4+x)*.4;
  shadow(x,y,58);
  ctx.save();ctx.translate(x,y);ctx.scale(facing*size,size);ctx.translate(0,-5);
  legs(walk,moving,'#1e293b');
  ctx.translate(0,-bob);ctx.strokeStyle=WARM;ctx.lineWidth=1.6;
  box(-17,-34,9,26,3,'#5c2d16');
  ctx.strokeStyle=OUT;ctx.lineWidth=1.8;
  box(-12,-28,24,24,8,coat);
  ctx.fillStyle=WARM;ctx.fillRect(-12,-11,24,4.5);ctx.fillStyle='#fbbf24';ctx.fillRect(-3.2,-11.6,6.4,5.6);
  box(-11,-28,22,5,2.5,scarf);
  oval(-1,-36,12.2,12.2,0,dark);oval(2,-30,11.5,5.5,0,'#f1f5f9');oval(3,-37,8.6,8.6,0,'#f5d0a9');
  ctx.fillStyle='#0f172a';for(const e of [1.5,6.8]){ctx.beginPath();ctx.arc(e,-38,1.4,0,7);ctx.fill()}
  // baltalı kol
  ctx.translate(6,-21);ctx.rotate(swing>0?-1.3+Math.sin(swing*Math.PI)*2.5:.2+st*.25);
  ctx.lineWidth=1.6;box(-3.5,-4,14,8,4,coat);
  ctx.fillStyle='#78350f';ctx.fillRect(8,-2.2,24,4.4);ctx.strokeRect(8,-2.2,24,4.4);
  ctx.fillStyle='#e2e8f0';ctx.beginPath();ctx.moveTo(25,-2.5);ctx.lineTo(33,-13);ctx.quadraticCurveTo(39,-2.5,33,7);ctx.lineTo(25,2.5);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawWolf(x,y,facing,walk,moving,hurt,fur){
  const run=moving?Math.sin(walk):0,[dk,mid,lt]=hurt?['#fca5a5','#fecaca','#fee2e2']:fur;
  shadow(x,y,75);
  ctx.save();ctx.translate(x,y-27);ctx.scale(facing*3,3);ctx.lineCap='round';
  ctx.beginPath();for(const [a,b,d] of [[-13,-15,-1],[-8,-7,1],[8,8,-1],[13,15,1]]){ctx.moveTo(a,-4);ctx.lineTo(b+d*run*6,8-Math.max(0,d*run)*2)}
  ctx.strokeStyle=OUT;ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle=dk;ctx.lineWidth=3.6;ctx.stroke();
  ctx.translate(0,-Math.abs(run)*1.5);ctx.strokeStyle=OUT;ctx.lineWidth=1.6;
  ctx.fillStyle=mid;ctx.beginPath();ctx.moveTo(-18,-13);ctx.quadraticCurveTo(-36,-20+run*4,-34,-4);ctx.quadraticCurveTo(-27,-9,-16,-8);ctx.fill();ctx.stroke();
  oval(0,-10,22,11.5,-.05,mid);oval(17,-15,10,8.5,-.25,lt);oval(23,-18,10,7.2,.08,mid);
  for(const e of [15,21]){ctx.fillStyle=dk;ctx.beginPath();ctx.moveTo(e,-23);ctx.lineTo(e+2,-33);ctx.lineTo(e+7,-23);ctx.fill();ctx.stroke()}
  ctx.fillStyle='#fde047';ctx.beginPath();ctx.arc(25,-19,2,0,7);ctx.fill();
  ctx.fillStyle='#0f172a';ctx.beginPath();ctx.arc(32.5,-17,2.4,0,7);ctx.fill();
  ctx.restore();
}
function drawBear(x,y,facing,walk,moving,hurt){
  const s=moving?Math.sin(walk):0,top=hurt?'#fee2e2':'#fff',sh=hurt?'#fca5a5':'#cbd5e1';
  shadow(x,y,110);
  ctx.save();ctx.translate(x,y-50);ctx.scale(facing*2.8,2.8);ctx.strokeStyle=OUT;ctx.lineWidth=1.6;
  box(-16+s*5,-6,13,22,6,'#94a3b8');box(17-s*5,-6,13,22,6,'#94a3b8');
  box(-28-s*5,-4,15,22,7,sh);box(9+s*5,-4,16,22,7,sh);
  oval(-2,-18,35,22,-.05,top);oval(21,-38,5,6,0,sh);oval(26,-24,18,14,.1,top);
  ctx.fillStyle='#0f172a';for(const [a,b,r] of [[43,-21,3.6],[33,-28,2.2]]){ctx.beginPath();ctx.arc(a,b,r,0,7);ctx.fill()}
  ctx.restore();
}
const STYLES={'kadin-mor':['#7e22ce','#3b0764','#fbcfe8'],'kadin-yesil':['#166534','#14532d','#fde047'],'dede-kahve':['#92400e','#451a03','#e2e8f0'],'dede-yesil':['#1e40af','#172554','#e2e8f0']};
function drawPerson(x,y,facing,walk,moving,kind){
  const [coat,hat,scarf]=STYLES[kind]||['#9f1239','#451a03','#f8fafc'],bob=moving?Math.abs(Math.sin(walk))*2.2:Math.sin(T*2+x)*.4;
  shadow(x,y,45);
  ctx.save();ctx.translate(x,y);ctx.scale(facing*3.5,3.5);ctx.translate(0,-5);
  legs(walk,moving,'#1e293b');
  ctx.translate(0,-bob);ctx.strokeStyle=OUT;ctx.lineWidth=1.4;
  box(-10,-26,20,23,7,coat);box(-9,-27,18,5,2.5,scarf);
  if(kind&&kind.startsWith('kadin'))box(-11,-40,8,20,4,'#3b2314');
  oval(0,-34,8.5,8.5,0,'#f5d0a9');
  if(kind&&kind.startsWith('dede'))oval(2,-29,6,4.5,0,'#e2e8f0');
  ctx.fillStyle='#0f172a';for(const e of [0,5]){ctx.beginPath();ctx.arc(e,-35,1.2,0,7);ctx.fill()}
  ctx.fillStyle=hat;ctx.beginPath();ctx.arc(0,-36,9,Math.PI,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}

// Basit sesler
let actx=null,muted=false;try{muted=localStorage.getItem('snowwar.ses')==='0'}catch(e){}
function sesAc(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
const SES={hit:['triangle',170,55,.1,.14],pick:['sine',420,700,.08,.07],sell:['sine',560,860,.07,.05],money:['triangle',780,1260,.1,.07],up:['triangle',440,880,.34,.1],kill:['sawtooth',140,42,.2,.08]};
function ses(n){
  if(muted||!actx)return;const [type,a,b,d,v]=SES[n],t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
  o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.005,t+d);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+d+.02);
}
