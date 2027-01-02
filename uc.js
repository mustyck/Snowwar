// Küçük 3D çizici: kütüphane gerektirmez, oyunun kuralları oyun.js'te aynen kalır.
'use strict';
const glc=document.createElement('canvas');glc.id='gl';document.body.insertBefore(glc,cv);
const gl=glc.getContext('webgl',{antialias:true});
if(!gl)document.getElementById('task').textContent='Bu telefonda 3D desteklenmiyor';
const U=1/70, YAW=Math.PI/4, PITCH=.82, FOV=42*Math.PI/180;
const SKY=[.73,.84,.91];

const VS=`attribute vec3 p,n;uniform mat4 vp,m;varying vec3 vn,vw;
void main(){vec4 w=m*vec4(p,1.);vw=w.xyz;vec3 a=m[0].xyz,b=m[1].xyz,d=m[2].xyz;vn=mat3(a/dot(a,a),b/dot(b,b),d/dot(d,d))*n;gl_Position=vp*w;}`;
const FS=`precision mediump float;varying vec3 vn,vw;uniform vec3 c,sky,ring;uniform vec2 mid;uniform vec4 rc[14];uniform float alpha,glow,zf;
float far(vec4 r){return length(max(abs(vw.xz-r.xy)-r.zw,0.));}
void main(){vec3 n=normalize(vn);
 float sun=max(dot(n,normalize(vec3(-.45,.8,.4))),0.),h=n.y*.5+.5;
 vec3 col=c*(mix(vec3(.4,.48,.6),vec3(.6,.65,.72),h)+vec3(.44,.39,.3)*sun);
 col=mix(col,c,glow);
 float f=smoothstep(14.,30.,distance(vw.xz,mid)/zf)*.55;
 if(ring.z>0.)f=max(f,smoothstep(ring.z*.78,ring.z+.8,distance(vw.xz,ring.xy)));
 if(ring.z<=0.){float d=1000.;for(int i=0;i<14;i++)d=min(d,far(rc[i]));f=max(f,smoothstep(.3,2.8,d));}
 gl_FragColor=vec4(mix(col,sky,f),alpha);}`;
const prog=gl.createProgram();
for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(prog,o)}
gl.linkProgram(prog);gl.useProgram(prog);
const LOC={};for(const k of ['vp','m','c','sky','ring','mid','alpha','glow','zf'])LOC[k]=gl.getUniformLocation(prog,k);
LOC.rc=gl.getUniformLocation(prog,'rc[0]');
const AP=gl.getAttribLocation(prog,'p'),AN=gl.getAttribLocation(prog,'n');
gl.enableVertexAttribArray(AP);gl.enableVertexAttribArray(AN);

function mesh(tris,smooth){ // tris: köşe üçlüleri
  const d=[];
  for(const [a,b,c] of tris){
    let nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    for(const v of [a,b,c])d.push(...v,...(smooth?v:[nx,ny,nz]));
  }
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);
  return {buf,n:d.length/6};
}
function sphereTris(a,b){
  const P=(i,j)=>{const t=Math.PI*i/b,f=2*Math.PI*j/a;return [Math.sin(t)*Math.cos(f),Math.cos(t),-Math.sin(t)*Math.sin(f)]},T=[];
  for(let i=0;i<b;i++)for(let j=0;j<a;j++){if(i)T.push([P(i,j),P(i+1,j),P(i,j+1)]);if(i<b-1)T.push([P(i,j+1),P(i+1,j),P(i+1,j+1)])}
  return T;
}
function tube(seg,top){ // yarıçap 1 (altta), yükseklik 1, tabanı y=0
  const T=[],P=(j,r,y)=>[Math.cos(2*Math.PI*j/seg)*r,y,-Math.sin(2*Math.PI*j/seg)*r];
  for(let j=0;j<seg;j++){const a=P(j,1,0),b=P(j+1,1,0),c=P(j+1,top,1),d=P(j,top,1);T.push([a,b,c]);if(top){T.push([a,c,d]);T.push([[0,1,0],d,c])}}
  return T;
}
const cubeTris=(()=>{const T=[],q=(a,b,c,d)=>T.push([a,b,c],[a,c,d]),h=.5;
  q([-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]);q([h,-h,-h],[-h,-h,-h],[-h,h,-h],[h,h,-h]);q([h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h]);
  q([-h,-h,-h],[-h,-h,h],[-h,h,h],[-h,h,-h]);q([-h,h,h],[h,h,h],[h,h,-h],[-h,h,-h]);q([-h,-h,-h],[h,-h,-h],[h,-h,h],[-h,-h,h]);return T})();
const MESH={cube:mesh(cubeTris),ball:mesh(sphereTris(16,10),true),rock:mesh(sphereTris(6,4)),cone:mesh(tube(8,0)),cyl:mesh(tube(12,1))};

// matris yığını (sütun öncelikli)
let M=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];const stackM=[];
const push=()=>stackM.push(M.slice()), pop=()=>{M=stackM.pop()};
function move3(x,y,z){for(let i=0;i<4;i++)M[12+i]+=M[i]*x+M[4+i]*y+M[8+i]*z}
function turn(a,i,j){const c=Math.cos(a),s=Math.sin(a);for(let k=0;k<4;k++){const u=M[i*4+k],v=M[j*4+k];M[i*4+k]=u*c+v*s;M[j*4+k]=v*c-u*s}}
const rx=a=>turn(a,1,2), ry=a=>turn(a,2,0), rz=a=>turn(a,0,1);
const scl=(x,y,z)=>{for(let k=0;k<4;k++){M[k]*=x;M[4+k]*=y??x;M[8+k]*=z??x}};
let bound=null,flash=false;
const hex={};function rgb(h){return hex[h]||(hex[h]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255))}
function shape(kind,color,x,y,z,sx,sy,sz,alpha,glow){
  const m=MESH[kind];push();move3(x,y,z);scl(sx,sy,sz);
  if(bound!==m){bound=m;gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.vertexAttribPointer(AP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(AN,3,gl.FLOAT,false,24,12)}
  gl.uniformMatrix4fv(LOC.m,false,M);gl.uniform3fv(LOC.c,rgb(flash?'#ffd0d0':color));gl.uniform1f(LOC.alpha,alpha??1);gl.uniform1f(LOC.glow,glow||0);
  gl.drawArrays(gl.TRIANGLES,0,m.n);pop();
}
const cube=(c,x,y,z,sx,sy,sz,a,g)=>shape('cube',c,x,y,z,sx,sy,sz,a,g), ball=(c,x,y,z,sx,sy,sz,a,g)=>shape('ball',c,x,y,z,sx,sy??sx,sz??sx,a,g),
  cone=(c,x,y,z,r,h)=>shape('cone',c,x,y,z,r,h,r), cyl=(c,x,y,z,r,h)=>shape('cyl',c,x,y,z,r,h,r);
// iki nokta arasında kalın uzuv
function limb(c,len,r){ball(c,0,-len/2,0,r,len/2+r*.6,r)}
const blob=(r)=>{gl.depthMask(false);shape('cyl','#35506e',0,.015,0,r,.01,r,.2);gl.depthMask(true)};
function at(wx,wy,ang,fn){push();move3(wx*U,0,wy*U);if(ang)ry(ang);fn();pop()}

// ---------- Modeller (ön yüz +z) ----------
function hunterModel(o,coat,light,moving,swing){
  const s=moving?Math.sin(o.walk):0,bob=moving?Math.abs(Math.cos(o.walk))*.09:Math.sin(T*2.4)*.015;
  blob(.62);
  for(const k of [-1,1]){push();move3(k*.23,.95,0);rx(k*s*.7);limb('#34414c',.75,.17);ball('#252f38',0,-.82,.09,.19,.14,.3);pop()}
  push();move3(0,bob,0);
  ball(coat,0,1.35,0,.5,.62,.36);ball(light,0,.93,0,.51,.2,.38);ball(light,0,1.72,0,.5,.22,.36);
  cube('#624634',0,1.14,.34,.6,.1,.08);ball('#fbbf24',0,1.14,.4,.07);
  ball('#624634',0,1.4,-.4,.36,.46,.24);cyl('#a8794e',0,1.78,-.45,.2,.22);
  ball('#b94a42',0,1.87,0,.37,.15,.35);
  ball('#f0c6a5',0,2.22,.03,.39,.42,.36);ball('#49362e',0,2.45,-.07,.41,.23,.38);
  ball('#f0c6a5',0,2.17,.39,.08,.07,.08);
  for(const k of [-1,1]){ball('#24252a',k*.15,2.29,.36,.048,.065,.04);ball('#e5a49a',k*.21,2.11,.32,.09,.05,.04)}
  ball(coat,0,2.56,-.01,.43,.22,.41);ball('#eef2f5',0,2.49,0,.46,.08,.43);ball('#eef2f5',0,2.82,0,.12);
  for(const k of [-1,1]){
    push();move3(k*.48,1.72,0);rz(k*.18);
    rx(k===1&&swing>0?-2.3+Math.sin((1-swing)*Math.PI/2)*2.6:-k*s*.6);
    limb(coat,.62,.15);ball('#4a3932',0,-.68,0,.14);
    if(k===1){cube('#8a5a36',0,-.68,.42,.09,.09,1.0);cube('#dfe6ee',0,-.56,.85,.07,.4,.26)}
    pop();
  }
  pop();
}
const COAT={'kadin-mor':['#7e4ba8','#f2e6f7'],'kadin-yesil':['#2f7a55','#e8efe4'],'dede-kahve':['#8a5a36','#e2d6c4'],'dede-yesil':['#4d6b4a','#d9dfd2'],kasiyer:['#9d3940','#f8fafc'],muhtar:['#2b3a55','#d4a017'],bekci:['#5a3d2b','#8fa3b4']};
function personModel(o,kind,moving){
  const [coat,trim]=COAT[kind],s=moving?Math.sin(o.walk):0,bob=moving?Math.abs(Math.cos(o.walk))*.07:Math.sin(T*2+o.x)*.012;
  blob(.55);
  for(const k of [-1,1]){push();move3(k*.19,.75,0);rx(k*s*.65);limb('#34414c',.58,.14);ball('#3b2b22',0,-.64,.07,.16,.12,.24);pop()}
  push();move3(0,bob,0);
  cone(coat,0,.62,0,.55,1.35);ball(coat,0,1.32,0,.39,.4,.3);ball(trim,0,.66,0,.52,.09,.52);ball(trim,0,1.64,0,.31,.12,.3);
  for(const k of [-1,1]){push();move3(k*.4,1.52,0);rz(k*.3);rx(-k*s*.5);limb(coat,.55,.12);ball('#4a3932',0,-.6,0,.11);pop()}
  ball('#f0c6a5',0,1.99,0,.34,.36,.32);
  for(const k of [-1,1])ball('#24252a',k*.13,2.03,.3,.045,.055,.035);
  const dede=kind.startsWith('dede')||kind==='muhtar';
  if(kind==='bekci'){ball('#4a5a6a',0,2.22,-.04,.38,.26,.36);cyl('#795039',.62,0,.1,.06,2.6);cone('#dfe6ee',.62,2.6,.1,.14,.4)}
  if(dede){ball('#e8edf0',0,1.82,.2,.24,.19,.16);ball('#7d858c',0,2.27,-.02,.37,.2,.36);ball('#e8edf0',0,2.19,0,.39,.07,.38)}
  else if(kind==='kasiyer'){ball('#4a2c1a',0,2.2,-.05,.36,.24,.34);cyl('#f8fafc',0,2.34,0,.25,.14)}
  else{ball('#3b2314',0,2.18,-.08,.39,.3,.37);ball('#3b2314',.27,1.8,.12,.11,.33,.11);ball(coat,0,2.4,-.03,.3,.14,.3)}
  pop();
}
function wolfModel(o,moving){
  const F={gri:['#737d86','#cfd6dc'],beyaz:['#e4e9ee','#ffffff'],siyah:['#2c333d','#5b6470']}[o.type],s=moving?Math.sin(o.walk):0;
  blob(.8);
  push();scl(1.15);
  for(const [x,z,k] of [[-.28,.45,1],[.28,.45,-1],[-.28,-.45,-1],[.28,-.45,1]]){push();move3(x,.62,z);rx(k*s*.75);limb(F[0],.55,.11);ball(F[1],0,-.6,.05,.11,.08,.15);pop()}
  move3(0,Math.abs(Math.cos(o.walk))*(moving?.07:0),0);
  ball(F[0],0,.83,-.05,.42,.4,.75);ball(F[1],0,.76,.35,.34,.36,.34);
  push();move3(0,1.17,.68);
  ball(F[0],0,0,0,.34,.32,.32);ball(F[1],0,-.08,.28,.17,.14,.25);ball('#24252a',0,-.04,.52,.07);
  for(const k of [-1,1]){push();move3(k*.19,.2,-.03);rz(-k*.25);cone(F[0],0,0,0,.13,.34);pop();ball('#f5c542',k*.14,.06,.28,.055)}
  pop();
  push();move3(0,.98,-.7);rx(-2.1+s*.15);cone(F[0],0,0,0,.2,.8);pop();
  pop();
}
function deerModel(o,moving){
  const body='#a8693a',light='#f1e3cc',dark='#5a3a24',s=moving?Math.sin(o.walk):0;
  blob(.8);push();
  for(const [x,z,k] of [[-.24,.45,1],[.24,.45,-1],[-.24,-.45,-1],[.24,-.45,1]]){push();move3(x,.95,z);rx(k*s*.4);limb(body,.9,.1);ball(dark,0,-.94,.03,.09,.07,.11);pop()}
  move3(0,Math.abs(Math.cos(o.walk))*(moving?.1:0),0);
  ball(body,0,1.15,-.05,.36,.36,.72);ball(light,0,1.2,-.72,.22,.24,.12);
  push();move3(0,1.25,.48);rx(.5);ball(body,0,.36,0,.17,.48,.2);pop();
  push();move3(0,1.93,.87);
  ball(body,0,0,0,.21,.21,.25);ball(light,0,-.07,.22,.11,.1,.18);ball(dark,0,-.04,.4,.06);
  for(const k of [-1,1]){ball('#241a14',k*.15,.05,.16,.045);
    push();move3(k*.22,.12,-.08);rz(-k*.9);cone(body,0,0,0,.08,.26);pop();
    push();move3(k*.11,.16,-.02);rz(-k*.45);cyl('#d9c7a3',0,0,0,.04,.62);
    for(const [h,a] of [[.22,.9],[.44,.75]]){push();move3(0,h,0);rz(-k*a);cyl('#d9c7a3',0,0,0,.032,.3);pop()}pop()}
  pop();pop();
}
function ursus(o,moving){
  const s=moving?Math.sin(o.walk*.6):0;
  blob(1.45);
  for(const [x,z,k] of [[-.52,.7,1],[.52,.7,-1],[-.52,-.7,-1],[.52,-.7,1]]){push();move3(x,.95,z);rx(k*s*.5);limb('#d9d8d0',.85,.27);ball('#cfcdc4',0,-.9,.1,.28,.14,.34);pop()}
  ball('#eeece4',0,1.35,-.1,.85,.78,1.3);ball('#eeece4',0,1.55,.6,.7,.65,.6);
  push();move3(0,1.82,1.3);
  ball('#f4f2ea',0,0,0,.52,.48,.5);ball('#e4e1d6',0,-.14,.42,.27,.22,.32);ball('#24252a',0,-.07,.73,.1);
  for(const k of [-1,1]){ball('#e4e1d6',k*.35,.4,-.05,.17);ball('#24252a',k*.2,.11,.44,.06)}
  pop();
}
function bigCat(o,moving){
  const lion=o.type==='aslan',body=lion?'#d9a54a':'#e8761f',belly=lion?'#f2dca8':'#f7eee0',s=moving?Math.sin(o.walk*.8):0;
  blob(1.15);push();scl(1.15);
  for(const [x,z,k] of [[-.36,.55,1],[.36,.55,-1],[-.36,-.55,-1],[.36,-.55,1]]){push();move3(x,.75,z);rx(k*s*.6);limb(body,.65,.17);ball(belly,0,-.7,.07,.17,.1,.21);pop()}
  ball(body,0,1.02,-.05,.52,.48,.95);ball(belly,0,.86,.1,.4,.32,.7);
  if(!lion)for(let i=0;i<5;i++)cube('#2b2320',0,1.12,-.75+i*.33,1.02-Math.abs(i-2)*.09,.62,.09);
  push();move3(0,1.42,.92);
  if(lion){ball('#8a5226',0,0,-.1,.62,.62,.42);ball('#a3662f',0,-.2,-.02,.46,.46,.36)}
  ball(body,0,0,.1,.38,.36,.34);ball(belly,0,-.1,.38,.2,.16,.2);ball('#24252a',0,-.02,.57,.07);
  for(const k of [-1,1]){ball(body,k*.27,.32,.02,.13);ball('#24252a',k*.15,.08,.41,.055)}
  if(!lion)for(const k of [-1,1]){cube('#2b2320',k*.3,.02,.3,.18,.05,.1);cube('#2b2320',k*.1,.27,.35,.05,.18,.08)}
  pop();
  push();move3(0,1.15,-.95);rx(-1.9+s*.2);cyl(body,0,0,0,.08,.85);ball(lion?'#8a5226':'#2b2320',0,.9,0,.13);pop();
  pop();
}
function meatModel(x,y,z){push();move3(x,y,z);ball('#a83e43',0,0,0,.3,.17,.2);ball('#f0d8cf',.24,.03,0,.09);pop()}
function tree(s){scl(s);blob(1.1);cyl('#795039',0,0,0,.24,1.2);for(let j=0;j<3;j++){const r=1.25-j*.22,y=.9+j*.9;cone('#315c59',0,y,0,r,1.8);cone('#eaf4f7',0,y+1.12,0,r*.42,.7)}}
function tent(){blob(2);push();ry(.9);
  for(const k of [-1,1]){push();move3(k*.68,.95,0);rz(-k*.95);cube('#b98d5c',0,0,0,2.35,.12,2.4);cube('#eef4f7',-k*.75,k*0+.09,0,.8,.08,2.45);pop()}
  cube('#4a3425',0,.55,1.05,.9,1.1,.1);cube('#795039',0,1.92,0,.14,.14,2.8);pop()}
function campfire(){
  for(let i=0;i<9;i++){const a=i*.7;shape('rock',i%2?'#7b8894':'#98a5b0',Math.cos(a)*.85,.15,Math.sin(a)*.85,.3,.22,.3)}
  for(let i=0;i<4;i++){push();move3(0,.2,0);ry(i*.8);rz(1.45);cyl('#6d4632',0,-.6,0,.13,1.2);pop()}
  const f=Math.sin(T*9)*.12,f2=Math.sin(T*13+1)*.1;
  shape('cone','#f97316',0,.15,0,.42,1.25+f,.42,1,.85);shape('cone','#fbbf24',.14,.2,.18,.25,.85+f2,.25,1,.9);shape('cone','#fde047',-.15,.2,.14,.18,.65-f,.18,1,.9);
}
function fencePost(){cube('#a8794e',0,.6,0,.2,1.2,.2);cube('#eef4f7',0,1.25,0,.3,.14,.3)}
function stallModel(half,roof){ // tezgâhtar arttıkça tezgâh uzar
  const w=half*2*U;blob(w*.6);
  cube('#795039',0,.55,.1,w,1.1,.9);cube('#a8794e',0,1.15,.1,w+.3,.16,1.15);
  for(const x of [-w/2,w/2])cube('#a8794e',x,1.75,-1.55,.16,3.5,.16);
  push();move3(0,3.6,-1.55);rx(.2);const n=Math.max(4,Math.round(w/.55)),s=(w+.4)/n;
  for(let i=0;i<n;i++)cube(i%2?'#f2ede4':roof,-(w+.4)/2+s*(i+.5),0,0,s,.14,1.1);cube('#eef4f7',0,.12,-.3,w+.5,.12,.45);pop();
}
function fishModel(x,y,z){push();move3(x,y,z);ball('#5b8fb0',0,0,0,.3,.11,.13);ball('#d9ecf5',.04,-.04,0,.22,.08,.11);push();move3(-.33,0,0);rz(-1.57);cone('#3f6f8f',0,-.08,0,.13,.2);pop();ball('#1b2a44',.2,.04,.09,.03);pop()}
function lodgeModel(){
  blob(3.2);cube('#8a6245',0,1.2,-.7,3.8,2.4,2);
  for(let i=0;i<5;i++)cube('#6d4632',0,.25+i*.5,.33,3.85,.06,.06);
  cube('#3b2b22',0,.8,.34,1,1.6,.1);ball('#fbbf24',.3,.8,.42,.08);
  for(const x of [-1.3,1.3]){cube('#fde68a',x,1.4,.34,.6,.6,.08);cube('#6d4632',x,1.4,.4,.08,.6,.04)}
  push();move3(0,3.1,-.7);for(const k of [-1,1]){push();move3(k*1.1,0,0);rz(-k*.55);cube('#4a5a6a',0,0,0,2.6,.2,2.5);cube('#eef4f7',0,.18,0,2.5,.16,2.4);pop()}pop();
  push();move3(0,2.75,.4);rz(.8);cube('#8a5a36',0,0,0,.12,1.1,.1);cube('#dfe6ee',-.2,.4,0,.35,.3,.08);pop();
  push();move3(0,2.75,.4);rz(-.8);cube('#8a5a36',0,0,0,.12,1.1,.1);cube('#dfe6ee',.2,.4,0,.35,.3,.08);pop();
}
function houseModel(i){
  const lv=buildLv(),v=i%4,wall=lv>=4?['#9daab6','#aab4bd','#8f9aa8','#a8b0b0'][v]:['#c99c6b','#b98a72','#9fb0b8','#c7b08a'][v],roof=['#a5434b','#3f6a7a','#6d4632','#4f7a52'][v];
  const H=v===2?2.3:1.7,wide=v===1?1.55:1.9;
  blob(1.7);cube(wall,0,H/2,0,wide,H,1.5);cube('#4a3425',v===3?.4:-.4,.55,.77,.5,1.1,.06);cube('#fde68a',v===3?-.45:.45,.95,.77,.45,.45,.06);
  if(v===2){cube('#fde68a',-.45,1.75,.77,.38,.38,.06);cube('#fde68a',.45,1.75,.77,.38,.38,.06);cube('#6d4632',0,1.38,.8,wide+.1,.12,.12)}
  if(v===1){cube(wall,1.05,.6,-.1,.6,1.2,1.2);push();move3(1.1,1.35,-.1);rz(-.45);cube(roof,0,0,0,.85,.12,1.4);pop()} // yan oda
  if(v===3){for(const x of [-.85,.85])cube('#795039',x,.6,1.2,.1,1.2,.1);cube(roof,0,1.25,1.05,2,.1,.65)} // sundurma
  push();move3(0,H+.35,0);for(const k of [-1,1]){push();move3(k*wide*.29,0,0);rz(-k*(v===2?.8:.6));cube(roof,0,0,0,wide*.74,.16,1.8);cube('#eef4f7',0,.14,0,wide*.68,.12,1.7);pop()}pop();
  const cx=v%2?-.55:.55;cube('#7b8894',cx,H+.65,-.3,.3,.7,.3);
  if(lv>=2){cube('#7b8894',0,.14,0,wide+.15,.3,1.66);for(const x of [-wide/2,wide/2])cube('#6d4632',x,H*.56,.76,.14,H*.94,.08)}
  if(lv>=3){cube('#6d4632',0,H-.02,.77,wide+.05,.14,.08);cube('#b3424a',v===3?.4:-.4,1.25,.95,.75,.1,.4)}
  if(lv>=4)for(const x of [-.6,.1,.7])for(const y of [.45,1.3])cube('#7b8894',x*wide/1.9,y,-.76,.45,.22,.04);
  const s=(T*.6+i*.4)%1;ball('#e8edf2',cx+s*.3,H+1.1+s*.9,-.3,.14+s*.2,.14+s*.2,.14+s*.2,.6*(1-s),.6);
}
const fence=(w,d)=>{for(let x=-w/2;x<=w/2+.01;x+=w/3)for(const z of [-d/2,d/2])cube('#a8794e',x,.25,z,.09,.5,.09);for(let z=-d/2;z<=d/2+.01;z+=d/3)for(const x of [-w/2,w/2])cube('#a8794e',x,.25,z,.09,.5,.09);
  for(const z of [-d/2,d/2])cube('#8a5a36',0,.36,z,w,.07,.05);for(const x of [-w/2,w/2])cube('#8a5a36',x,.36,0,.05,.07,d)};
function garden(i){ // Sv.2'den itibaren her evin kendi bahçesi
  const v=i%4;fence(1.5,2);
  if(v===0){for(const x of [-.45,0,.45]){cube('#6d4a32',x,.04,0,.28,.08,1.7);for(let z=-.65;z<=.7;z+=.32)ball('#5f9e4a',x,.16,z,.11,.1,.11)}} // sebze
  else if(v===1){for(const z of [-.5,.5]){cyl('#795039',0,0,z,.09,.6);ball('#3f7d4a',0,.85,z,.42,.4,.42);for(const [a,b] of [[.3,.2],[-.25,-.28],[0,.35]])ball('#c8452f',a,.85,z+b,.08)}} // meyve
  else if(v===2){cube('#6d4a32',0,.03,0,1.3,.06,1.8);for(let x=-.5;x<=.5;x+=.25)for(let z=-.7;z<=.7;z+=.28)cube('#d9b24a',x,.25,z,.07,.4,.07)} // tarla
  else{for(const [x,z] of [[-.3,-.5],[.3,.1],[-.2,.55]]){ball('#f2ede4',x,.22,z,.2,.18,.24);ball('#f2ede4',x,.42,z+.18,.11);cube('#e8702a',x,.42,z+.32,.06,.05,.1)}cube('#c99c6b',.35,.3,-.6,.55,.6,.55);gable(.65,.65,.6,.25,'#6d4632')} // kümes
}
function yard(kind){ // meslek bahçeleri
  fence(1.5,2.2);
  if(kind==='isci'){for(let i=0;i<4;i++)cube('#c99c6b',-.25,.08+i*.11,-.6,.8,.09,.34);for(let i=0;i<6;i++)shape('rock','#9daab6',.35-(i%2)*.3,.18+Math.floor(i/3)*.18,.15+(i%3)*.22,.18,.15,.18);
    for(const x of [-.45,.15])cube('#795039',x,.28,.75,.1,.56,.3);cube('#a8794e',-.15,.6,.75,.9,.1,.16);cube('#cfd8e0',-.1,.72,.75,.5,.1,.03)}
  else if(kind==='kulube'){for(const x of [-.55,.55])cube('#6d4632',x,.6,-.55,.09,1.2,.09);cube('#6d4632',0,1.18,-.55,1.25,.07,.07);for(const [x,c] of [[-.3,'#8a6245'],[.05,'#b9b3a8'],[.38,'#e3d3b8']])cube(c,x,.82,-.55,.28,.62,.05);
    cyl('#795039',0,0,.6,.07,.7);ball('#f2ede4',0,.95,.6,.38,.38,.08);ball('#c8452f',0,.95,.67,.22,.22,.05);ball('#f2ede4',0,.95,.72,.09,.09,.03)}
  else{for(let r=0;r<3;r++)for(let i=0;i<3-r;i++){push();move3(-.3+i*.3+r*.15,.14+r*.24,-.45);rx(1.5708);cyl('#9c6a42',0,-.4,0,.14,.8);cyl('#d9b98c',0,.4,0,.13,.03);pop()}
    for(const [x,z] of [[.4,.35],[-.35,.7]])cyl('#8a5a36',x,0,z,.22,.3);cube('#795039',.4,.55,.35,.07,.55,.07);cube('#cfd8e0',.52,.74,.35,.24,.2,.06)}
}
function gate(open){ // iki kanatlı ahşap kapı
  for(const x of [-1.9,1.9]){cube('#6d4632',x,1.55,0,.5,3.1,.5);cube('#eef4f7',x,3.2,0,.65,.2,.65)}cube('#8a5a36',0,2.95,0,4.3,.26,.3);cube('#eef4f7',0,3.15,0,4.3,.14,.34);
  for(const k of [-1,1]){push();move3(k*1.7,0,0);ry(-k*open*1.5);move3(-k*.83,0,0);
    for(let i=0;i<4;i++)cube('#a8794e',-.62+i*.41,.95,0,.36,1.9,.16);cube('#4a3425',0,.55,.11,1.65,.14,.08);cube('#4a3425',0,1.45,.11,1.65,.14,.08);pop()}
}
function wellModel(){
  blob(1.4);shape('cyl','#8fa3b4',0,0,0,.95,.8,.95);shape('cyl','#2f5d7c',0,.05,0,.68,.77,.68);
  for(const x of [-.9,.9])cube('#795039',x,1.4,0,.16,2.8,.16);cube('#8a5a36',0,2.35,0,1.9,.12,.12);cube('#3b2b22',0,1.85,0,.05,1,.05);cube('#a8794e',0,1.3,0,.35,.32,.35);
  push();move3(0,2.95,0);for(const k of [-1,1]){push();move3(0,0,k*.36);rx(k*.6);cube('#a5434b',0,0,0,2.3,.12,.9);cube('#eef4f7',0,.11,0,2.2,.09,.8);pop()}pop();
}
function woodModel(){blob(.6);for(const [z,y] of [[-.18,.13],[.18,.13],[0,.38]]){push();move3(0,y,z);rz(1.57);cyl('#8a5a36',0,-.45,0,.15,.9);cyl('#d9b98c',0,-.47,0,.1,.94);pop()}}
function pierModel(){ // kıyı boyunca düz iskele; yerel +z güneye uzanır
  const w=(DOCK.x1-DOCK.x0)*U,L=(DOCK.y1-DOCK.y0)*U,ok=!!S.lv.dock;
  if(ok){cube('#a8794e',0,0,0,w,.05,L);for(let z=-L/2+.3;z<L/2;z+=.55)cube('#8a5a36',0,.035,z,w,.02,.09);cube('#6d4632',-w/2,.12,0,.18,.2,L)}
  else{cube('#a8794e',w*.2,0,-L*.4,w*.6,.05,L*.18);for(let i=0;i<9;i++){push();move3((i%3-1)*.6,-.08,-L*.25+i*L*.08);ry(i*1.3);rz((i%2-.5)*.5);cube(i%2?'#8a5a36':'#9c6a42',0,0,0,1.1,.07,.3);pop()}}
  for(let z=-L/2;z<=L/2+.01;z+=L/6)for(const k of [-1,1]){push();move3(k*w/2,-.3,z);if(!ok&&z>-L*.3){rz(k*.45);rx((Math.round(z*3)%2?1:-1)*.3)}cyl('#6d4632',0,0,0,.18,ok?.9:.6);pop()}
}
function boatModel(){
  cube('#6d4632',0,.12,0,1.1,.2,2.4);for(const x of [-.6,.6])cube('#8a5a36',x,.35,0,.14,.35,2.4);
  for(const k of [-1,1]){push();move3(0,.35,k*1.35);ry(.785);cube('#8a5a36',0,0,0,.75,.35,.75);pop()}for(const z of [-.5,.5])cube('#a8794e',0,.4,z,1.1,.08,.22);
}
// ---------- Sahne ----------
let VW=0,VH=0,dpr=1,vp=null;const cam={x:FIRE.x,y:FIRE.y};
function resize(){dpr=Math.min(1.8,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;for(const c of [cv,glc]){c.width=VW*dpr;c.height=VH*dpr}}
addEventListener('resize',resize);resize();
let eye=[0,0,0],basis=null,F=1;
function camera(){
  const asp=VW/VH,need=950*U; // ekrana yaklaşık bu kadar genişlik sığsın
  F=1/Math.tan(FOV/2);const d=Math.max(20,need*F/(2*Math.min(asp,1)))*zoom;
  const t=[cam.x*U+rand(-shake,shake)*U/2,1,cam.y*U];
  const zc=[Math.sin(YAW)*Math.cos(PITCH),Math.sin(PITCH),Math.cos(YAW)*Math.cos(PITCH)];
  eye=t.map((v,i)=>v+zc[i]*d);
  const xc=[Math.cos(YAW),0,-Math.sin(YAW)];
  const yc=[zc[1]*xc[2]-zc[2]*xc[1],zc[2]*xc[0]-zc[0]*xc[2],zc[0]*xc[1]-zc[1]*xc[0]];
  basis=[xc,yc,zc];
  const dot=(a)=>a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2];
  const V=[xc[0],yc[0],zc[0],0, xc[1],yc[1],zc[1],0, xc[2],yc[2],zc[2],0, -dot(xc),-dot(yc),-dot(zc),1];
  const n=1,f=120,P=[F/asp,0,0,0, 0,F,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0];
  vp=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+r]*V[c*4+k];vp[c*4+r]=s}
}
let zoom=1;try{zoom=+localStorage.getItem('snowwar.zoom')||1}catch(e){}
function setZoom(z){zoom=Math.max(.6,Math.min(2,z));try{localStorage.setItem('snowwar.zoom',zoom.toFixed(2))}catch(e){}}
function unproj(sx,sy){ // ekran noktası → yer (yaklaşıp düzelterek)
  let x=cam.x,y=cam.y;
  for(let i=0;i<8;i++){const p=proj(x,y,0),a=proj(x+40,y,0),b=proj(x,y+40,0),
    ax=(a.x-p.x)/40,ay=(a.y-p.y)/40,bx=(b.x-p.x)/40,by=(b.y-p.y)/40,det=ax*by-bx*ay,ex=sx-p.x,ey=sy-p.y;
    x+=(ex*by-bx*ey)/det;y+=(ax*ey-ex*ay)/det}
  return {x,y};
}
function proj(wx,wy,h){ // dünya noktası → ekran
  const p=[wx*U,h||0,wy*U],v=[p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]];
  const [x,y,z]=basis.map(b=>b[0]*v[0]+b[1]*v[1]+b[2]*v[2]);
  return {x:VW/2+x*F/(-z)*VH/2,y:VH/2-y*F/(-z)*VH/2};
}
function badge(wx,wy,h,t,bg){const p=proj(wx,wy,h);ctx.font='800 14px system-ui';ctx.textAlign='center';const w=ctx.measureText(t).width+14;
  ctx.fillStyle=bg||'rgba(20,32,56,.85)';ctx.beginPath();ctx.roundRect(p.x-w/2,p.y-15,w,21,10);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,p.x,p.y)}

const seeded=(function(){let s=7;return ()=>(s=(s*16807)%2147483647)/2147483647})();
const rocks=[],drifts=[];
for(const F of Object.values(FOREST))for(const [i,j] of [[-.85,-.6],[.9,-.2],[-.9,.5],[.8,.75]])rocks.push([F.x+i*F.a,F.y+j*F.b]);
for(let i=0;i<300;i++){const x=SHORE+90+seeded()*(W-SHORE),y=seeded()*(H+400)-200,s=.6+seeded()*1.8;if(!inside({x:5175,y:4650,a:1100,b:1200},{x,y}))drifts.push([x,y,s])}
const near=(x,y,r)=>{const dx=x-cam.x,dy=y-cam.y,u=(dx-dy)*Math.SQRT1_2,v=-(dx+dy)*Math.SQRT1_2;const k=Math.max(1,zoom);return Math.abs(u)<(r||1400)*k&&v>-1200*k&&v<2200*k};

function heading(o,fallback){ // yürüdüğü yöne döner
  const dx=o.x-(o.hx??o.x),dy=o.y-(o.hy??o.y),go=Math.hypot(dx,dy)>.05;o.hx=o.x;o.hy=o.y;
  if(o.ang===undefined)o.ang=fallback||0;
  const want=go?Math.atan2(dx,dy):fallback;
  if(want!==undefined){const d=Math.atan2(Math.sin(want-o.ang),Math.cos(want-o.ang));o.ang+=d*.3}
  return go;
}
function wallDraw(){ // sivri kazıklı sur: köy parçalarının dış kenarları
  const gs=usable().map(k=>GATES[k]),lv=wallLv(),top=GATES.n.y;
  for(const r of VR)for(const [ax,ay,bx,by,ox,oy] of [[r.x0,r.y0,r.x1,r.y0,0,-1],[r.x1,r.y0,r.x1,r.y1,1,0],[r.x1,r.y1,r.x0,r.y1,0,1],[r.x0,r.y1,r.x0,r.y0,-1,0]]){
    const n=Math.round(Math.hypot(bx-ax,by-ay)/50),side=ox!==0;
    for(let i=0;i<n;i++){const x=ax+(bx-ax)*(i+.5)/n,y=ay+(by-ay)*(i+.5)/n;
      if(inVil({x:x+ox*14,y:y+oy*14})||!near(x,y,900)||gs.some(g=>Math.hypot(g.x-x,g.y-y)<140))continue;
      if(wallBroken()&&oy===-1&&y<=top+5&&i%3<2){push();move3(x*U,0,y*U);rz(i%2?.7:-.5);cyl('#6d4632',0,0,0,.3,.45+i%3*.3);pop();continue}
      if(lv>=4){const sx=side?.55:52*U,sz=side?52*U:.55;cube(i%2?'#8b98a5':'#9daab6',x*U,.95,y*U,sx,1.9,sz);if(i%2)cube('#c4ced8',x*U,2.08,y*U,sx*.8,.36,sz*.8);continue}
      const h=1.2+.35*lv;cyl(i%2?'#8a5a36':'#7d5031',x*U,0,y*U,.34,h);cone('#d9b98c',x*U,h,y*U,.34,.45);
      if(lv>=2)cube('#4a3425',x*U,h*.65,y*U,side?.74:52*U,.16,side?52*U:.74);
      if(lv>=3)cube('#3b4650',x*U,h*.28,y*U,side?.76:52*U,.14,side?52*U:.76)}}
}
function towerModel(i){
  blob(1.3);for(const x of [-.6,.6])for(const z of [-.6,.6])cube('#795039',x,1.3,z,.18,2.6,.18);
  cube('#a8794e',0,2.65,0,1.8,.16,1.8);for(const z of [-.85,.85])cube('#8a6245',0,3,z,1.8,.14,.12);for(const x of [-.85,.85])cube('#8a6245',x,3,0,.12,.14,1.8);
  push();move3(0,2.7,0);scl(.6);hunterModel({walk:0},'#8a3d3d','#b85a5a',false,0);pop();
  for(const x of [-.75,.75])for(const z of [-.75,.75])cube('#795039',x,4,z,.1,2.6,.1);
  cone('#b3424a',0,5.2,0,1.15,.8);cone('#eef4f7',0,5.65,0,.5,.38);
}
function stackDraw(o,n,back,item){at(o.x,o.y,o.ang,()=>{for(let i=0;i<Math.min(n,15);i++)item(i%2?.03:-.03,1.05+i*.22,back)})}
const gateOpen={};
const box=(c,x,y,w,d,h,l)=>cube(c,x*U,h,y*U,w*U,l||.04,d*U);
const person=(p,kind,ang)=>at(p.x,p.y,ang||0,()=>personModel({x:p.x,y:p.y,walk:0},kind,false));
function mark(x,y,t,col){const p=proj(x,y,3.4+Math.sin(T*4)*.15);ctx.fillStyle=col;ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='900 17px system-ui';ctx.textAlign='center';ctx.fillText(t,p.x,p.y+6)}
function site(p,done,need,roofed){ // arsa: odun geldikçe temel yükselir
  if(!near(p.x,p.y))return;
  at(p.x,p.y,0,()=>{
    if(done>=need){roofed();return}
    for(const x of [-.9,.9])for(const z of [-.7,.7])cube('#795039',x,.35,z,.16,.7,.16);
    const h=done/need*1.5;if(h>0)cube('#c99c6b',0,h/2,0,1.8,h,1.4);
  });
}
function hutModel(){ // avcı kulübesi: kütük ev, dik çatı, geyik boynuzu
  const l=S.lv.kulube;scl(1.3+.05*(l-1));blob(1.7);
  for(let i=0;i<6;i++)cube(i%2?'#7d5031':'#8a5a36',0,.14+i*.26,0,1.9+(i%2)*.14,.25,1.5+((i+1)%2)*.14);
  cube('#2f2118',-.4,.55,.8,.5,1.1,.06);cube('#fde68a',.45,.95,.8,.42,.42,.06);gable(2.2,1.9,1.55,1.05,'#4f6b45');
  cube('#e3d3b8',-.4,1.45,.86,.14,.14,.08);for(const k of [-1,1]){push();move3(-.4+k*.2,1.6,.86);rz(-k*.7);cube('#e3d3b8',0,0,0,.07,.42,.07);cube('#e3d3b8',k*.08,.06,0,.2,.06,.06);pop()}
  if(l>=2){cube('#8a6245',-1.35,.6,-.1,.8,1.2,1.2);gable(1,1.5,1.2,.45,'#6d4632')}
  if(l>=3){for(const x of [-.75,.75])cube('#795039',x,.6,1.2,.1,1.2,.1);cube('#a5434b',0,1.3,1.05,1.7,.1,.55)}
  if(l>=4){cube('#8a5a36',.6,2.7,0,.7,.7,.7);cube('#fde68a',.6,2.75,.37,.3,.26,.04);push();move3(.6,3.05,0);cone('#4f6b45',0,0,0,.65,.6);pop()}
  if(l>=5){cube('#5b3a26',0,3.6,0,.06,.9,.06);cube('#e8702a',.3,3.9,0,.55,.3,.04)}
  cube('#8a5a36',1.5,.9,.9,.12,1.8,.12);cube('#e8702a',1.5,1.9,.9,.9,.6,.08);cube('#dfe6ee',1.5,1.9,.96,.12,.4,.04);cube('#dfe6ee',1.5,2.02,.96,.34,.14,.05);
  if(l>=2){push();move3(2.2,0,-.3);yard('kulube');pop()}
}
function oduncuModel(){ // oduncu: açık kütük sundurması ve küçük oda
  const l=Math.max(1,S.lv.oduncu);scl(1.1+.06*(l-1));blob(1.8);
  cube('#b98a5a',-.55,.75,-.1,.9,1.5,1.3);cube('#4a3425',-.55,.5,.57,.4,1,.05);
  for(const x of [.15,1.25])for(const z of [-.7,.6])cube('#6d4632',x,.75,z,.13,1.5,.13);gable(2.4,1.8,1.5,.7,'#8a5a36');
  for(let r=0;r<3;r++)for(let i=0;i<3;i++){push();move3(.4+i*.33,.16+r*.27,-.05);rx(1.5708);cyl('#9c6a42',0,-.5,0,.15,1);cyl('#d9b98c',0,.5,0,.14,.03);pop()}
  cyl('#8a5a36',-1.3,0,.8,.34,.55);cube('#795039',-1.3,.95,.8,.1,.8,.1);cube('#cfd8e0',-1.15,1.25,.8,.3,.24,.08);
  if(l>=3){cube('#c99c6b',-.55,2.3,-.1,.6,.55,.6);cube('#fde68a',-.55,2.33,.22,.24,.22,.04);push();move3(-.55,2.6,-.1);cone('#6d4632',0,0,0,.55,.45);pop()}
  if(l>=4){push();move3(.6,0,1.25);woodModel();pop()}
  if(l>=5){cube('#5b3a26',.7,2.6,0,.06,.8,.06);cube('#3fa866',.98,2.85,0,.5,.28,.04)}
  if(l>=2){push();move3(2.3,0,-.1);yard('oduncu');pop()}
}
// belediye: Sv.1 küçük kulübe, her seviyede bir ekleme, Sv.10'da kuleli konak
const win=(x,y,z,side)=>cube('#fbd96a',x,y,z,side?.06:.26,.34,side?.26:.06);
function gable(w,d,h,rise,col,axisZ){ // iki yana eğimli karlı çatı
  push();move3(0,h,0);if(axisZ)ry(1.5708);const half=Math.hypot(d/2,rise),a=Math.atan2(rise,d/2);
  for(const k of [-1,1]){push();move3(0,rise/2,k*d/4);rx(k*a);cube(col,0,0,0,w,.13,half+.14);cube('#eef4f7',0,.1,-k*.1,w-.14,.09,half*.72);pop()}
  cube('#eef4f7',0,rise+.1,0,w,.12,.22);
  for(let i=0;i<4;i++)cube('#d8c3a0',0,rise*(i+.4)/4.4,0,w-.3,rise/4.4,d*(1-(i+.8)/4.4));
  pop();
}
function hallModel(lv){
  const w=lv>=6?3.4:lv>=3?2.8:1.9,d=lv>=3?1.9:1.5,floor=lv>=3?'#8f9aa3':'#a9774c',h1=1.25,h2=lv>=5?1.05:0,top=h1+h2,roof=lv>=4?'#7d4a35':'#6d4632';
  blob(w*.85);
  cube(floor,0,h1/2,0,w,h1,d);cube('#4a3425',0,.45,d/2+.02,.5,.9,.06);
  if(h2){cube('#eadcc0',0,h1+h2/2,0,w+.12,h2,d+.12);cube('#5b3a26',0,h1+.04,0,w+.18,.1,d+.18);
    for(let x=-w/2;x<=w/2+.01;x+=w/4){cube('#5b3a26',x,h1+h2/2,d/2+.08,.09,h2,.05);cube('#5b3a26',w/2+.08,h1+h2/2,x*d/w,.05,h2,.09)}}
  if(lv>=4)for(const k of [-1,1]){win(k*w*.32,.75,d/2+.03);win(w/2+.03,.75,k*d*.24,true)}
  if(h2)for(let i=0;i<(lv>=6?4:3);i++){const n=lv>=6?4:3,x=-w/2+w*(i+.5)/n;win(x,h1+.55,d/2+.12)}
  if(h2)for(const k of [-1,1])win(w/2+.13,h1+.55,k*d*.22,true);
  if(!h2)win(-w*.3,.8,d/2+.03);
  gable(w+.4,d+.4,top,lv>=3?.95:.75,roof);
  if(lv>=2){cube('#7b8894',-w*.32,top+.85,-d*.2,.3,.85,.3);const t=(T*.5)%1;ball('#e8edf2',-w*.32+t*.3,top+1.4+t*.9,-d*.2,.14+t*.2,.14+t*.2,.14+t*.2,.6*(1-t),.6)}
  if(lv>=6){push();move3(w/2-.6,0,d/2+.45);cube(floor,0,h1/2,0,1.2,h1,.9);cube('#eadcc0',0,h1+h2/2,0,1.28,h2,.96);for(const x of [-.3,.3])win(x,h1+.55,.51);cube('#4a3425',0,.45,.47,.45,.9,.06);gable(1.3,1.4,top,.75,roof,true);pop()}
  if(lv>=7)for(const x of (lv>=8?[-w*.3,0]:[-w*.22])){push();move3(x,top+.35,d/2-.15);cube('#eadcc0',0,0,0,.42,.45,.45);win(0,0,.24);cube('#eef4f7',0,.3,0,.55,.16,.6);pop()}
  if(lv>=8)for(const x of [-w/2-.45,w/2+.45]){cube('#3b4650',x,.8,d/2+.3,.09,1.6,.09);ball('#fde68a',x,1.7,d/2+.3,.16,.18,.16)}
  if(lv>=9){const y=top+.75;cube('#8f9aa3',0,y+.45,-.1,.9,1.3,.9);win(0,y+.6,.37);win(.47,y+.6,-.1,true);cube('#8a5a36',0,y+1.18,-.1,1.15,.14,1.15);
    if(lv>=10){for(const x of [-.45,.45])for(const z of [-.55,.35])cube('#5b3a26',x,y+1.55,z,.11,.7,.11);push();move3(0,y+1.85,-.1);cone(roof,0,0,0,.95,1);cone('#eef4f7',0,.6,0,.44,.48);pop();cube('#5b3a26',0,y+3.2,-.1,.06,.9,.06);cube('#e8702a',.3,y+3.45,-.1,.55,.3,.04)}
    else cube('#eef4f7',0,y+1.3,-.1,1,.14,1)}
  if(lv>=10){for(const x of [-.9,.9]){cube('#8a5a36',x,.28,d/2+1.15,.7,.1,.25);for(const k of [-.28,.28])cube('#5b3a26',x+k,.12,d/2+1.15,.08,.24,.2)}for(const x of [-w/2-.7,w/2+.7])cube('#8f9aa3',x,.28,0,.2,.56,d+.8)}
}
function mineScenery(){ // kuzeydoğudaki büyük dağ ve maden girişi
  for(const [dx,dy,k] of [[0,-430,5.2],[-280,-330,3.6],[280,-320,3.8],[-130,-230,2.6],[150,-220,2.7],[-330,-130,1.7],[320,-110,1.8]])
    if(near(QUARRY.x+dx,QUARRY.y+dy,1100))at(QUARRY.x+dx,QUARRY.y+dy,dx,()=>{blob(k);shape('rock','#687582',0,.6*k,0,k,k*.95,k*.85);shape('rock','#eef4f7',0,1.28*k,0,k*.62,k*.32,k*.52)});
  if(near(QUARRY.x,QUARRY.y,900))at(QUARRY.x,QUARRY.y-90,0,()=>{scl(1.6);cube('#1f2730',0,.65,.05,1.1,1.3,.3);for(const x of [-.65,.65])cube('#6d4632',x,.8,.25,.22,1.6,.22);cube('#8a5a36',0,1.65,.25,1.7,.24,.26);cube('#eef4f7',0,1.82,.25,1.6,.1,.3);
    for(const x of [-.3,.3])cube('#4a3425',x,.03,1.2,.09,.06,1.8);cube('#4a4f57',0,.45,1.3,.8,.45,.6);shape('rock','#9daab6',0,.75,1.3,.35,.22,.25)});
}
function mdepoModel(){ // maden deposu: sundurma altında taş yığını
  blob(2);for(const x of [-1,1])for(const z of [-.7,.7])cube('#6d4632',x,.8,z,.16,1.6,.16);gable(2.4,1.8,1.6,.55,'#4a5a6a');
  for(let i=0;i<Math.min(18,Math.ceil(S.mdepo/20));i++)shape('rock','#9daab6',(i%3)*.55-.55,.2+Math.floor(i/6)*.3,(Math.floor(i/3)%2)*.5-.2,.3,.24,.3);
}
function vdepoModel(){ // köy deposu: ambar; seviye arttıkça genişler ve yükselir
  const lv=S.lv.vdepo,w=2+.2*(lv-1),h=1.3+.12*(lv-1);blob(w);
  cube('#a8794e',0,h/2,0,w,h,1.5);for(const x of [-w/2,0,w/2])cube('#6d4632',x,h/2,.77,.12,h,.06);cube('#4a3425',-w/4,.5,.78,.6,1,.05);
  gable(w+.3,1.8,h,.75,'#a5434b');
  if(lv>=3){cube('#fde68a',w/4,h*.65,.78,.35,.35,.05)}
  for(let i=0;i<Math.min(6,Math.ceil(S.stock.fish/20));i++)cube('#8a5a36',w/2+.4,.2+Math.floor(i/2)*.36,(i%2)*.45,.4,.34,.4);
  for(let i=0;i<Math.min(9,Math.ceil(S.vstone/30));i++)shape('rock','#9daab6',-w/2-.45,.18+Math.floor(i/3)*.28,(i%3)*.4-.3,.24,.2,.24);
}
function horseModel(go){ // +z yönüne bakar; yürürken bacakları sallanır
  const c='#8b5a32',d='#3b2517',a=go?Math.sin(T*11)*.45:0;
  for(const [x,z,f] of [[-.22,-.42,1],[.22,-.42,-1],[-.22,.42,-1],[.22,.42,1]]){push();move3(x,.75,z);rx(a*f);cube(c,0,-.33,0,.16,.66,.18);cube(d,0,-.7,0,.19,.14,.22);pop()}
  cube(c,0,1.02,0,.66,.58,1.3);
  push();move3(0,1.25,.6);rx(.55);cube(c,0,.3,0,.3,.72,.34);cube(d,0,.34,-.2,.1,.72,.14);pop();
  cube(c,0,1.86,1.12,.34,.34,.6);cube('#c99c6b',0,1.79,1.43,.28,.24,.14);
  for(const x of [-.11,.11]){cube(c,x,2.1,.94,.09,.18,.09);ball('#1b1b1b',x*1.6,1.92,1.22,.045)}
  push();move3(0,1.2,-.68);rx(.45);cube(d,0,-.3,0,.14,.62,.14);pop();
}
function cartModel(k,full,go){ // at arabası
  blob(1.1);push();move3(0,0,1.95);blob(.8);horseModel(go);pop();
  for(const x of [-.42,.42])cube('#6d4632',x,.75,1.35,.07,.07,1.6); // koşum okları
  blob(1);cube('#8a5a36',0,.65,0,1,.25,1.5);for(const x of [-.55,.55])for(const z of [-.45,.45]){push();move3(x,.35,z);rz(1.5708);cyl('#3b2b22',0,-.07,0,.35,.14);pop()}
  if(full)for(let i=0;i<6;i++){const x=(i%2)*.44-.22,z=Math.floor(i/2)*.42-.42;if(k==='fish'){push();move3(x,.95,z);scl(.8);fishModel(0,0,0);pop()}else shape('rock','#9daab6',x,.95,z,.26,.22,.26)}
}
function caravanAt(){ // kervan yoldan gider: ticaret binası → doğu kapısı → uzaklar, sonra döner
  if(!S.car)return null;
  const p=1-S.car.t/S.car.all,k=p<.5?p*2:(1-p)*2;if(k>=.5)return null;
  const g=GATES.e,pts=[{x:TRADE.x,y:TRADE.y+170},{x:TRADE.x,y:4890},{x:5420,y:4890},{x:5420,y:g.y},{x:g.x,y:g.y},{x:7600,y:g.y}];
  const len=pts.slice(1).map((q,i)=>dist(pts[i],q)),total=len.reduce((a,v)=>a+v,0);
  const carts_=[0,230].map(o=>{let d=Math.max(0,k*2*total-o),i=0;while(i<len.length-1&&d>len[i])d-=len[i++];
    const a=pts[i],b=pts[i+1],f=Math.min(1,d/(len[i]||1));
    return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,ang:Math.atan2(b.x-a.x,b.y-a.y)+(p<.5?0:Math.PI)}});
  return {carts:carts_};
}
const builderPos=()=>({x:ISCI.x-150,y:ISCI.y+130});
function village2Draw(){
  if(!near(V2.x,V2.y,3200))return;
  const v=S.v2,bob=k=>({walk:T*7+k}),R=1200;
  for(let x=V2.x-R;x<=V2.x+R;x+=80)for(const y of [V2.y-R,V2.y+R])if(Math.abs(x-V2.x)>150&&near(x,y))at(x,y,0,fencePost);
  for(let y=V2.y-R+80;y<V2.y+R;y+=80)for(const x of [V2.x-R,V2.x+R])if(Math.abs(y-V2.y-30)>150&&near(x,y))at(x,y,0,fencePost);
  at(V2.x,V2.y-R,0,()=>gate(1));
  V2HOUSES.forEach((p,i)=>at(p.x,p.y,0,()=>{if(i<v.house){scl(1.3);houseModel(i+1)}else if(i<2)ruin();else tent()}));
  if(v.stall){at(V2STALL.x,V2STALL.y,0,()=>stallModel(170,'#2f8f83'));person({x:V2STALL.x,y:V2STALL.y-60},'kasiyer');
    for(let i=0;i<1+v.house;i++)person({x:V2STALL.x-140+i*75,y:V2STALL.y+120},['kadin-mor','dede-kahve','kadin-yesil','dede-yesil'][i%4])}
  if(v.hut)at(V2HUT.x,V2HUT.y,0,()=>{scl(1.1);houseModel(2)});
  if(v.cutters)at(V2WOOD.x,V2WOOD.y,0,()=>{blob(1);woodModel();scl(1.4);woodModel()});
  for(let i=0;i<v.hunters+v.cutters;i++){const h=i<v.hunters,base=h?V2HUT:V2WOOD,a=T*.5+i*1.9,x=base.x+(h?190:-190)+Math.cos(a)*130,y=base.y+Math.sin(a)*160;
    at(x,y,Math.atan2(-Math.sin(a),Math.cos(a)*1.2),()=>hunterModel(bob(i),h?'#2f6fb0':'#3d7a4a',h?'#5a96cf':'#62a56f',true,0))}
  at(V2.x+260,V2.y,0,wellModel);
  person(V2CHIEF,'muhtar');
}
function marketModel(){ // büyük market: çarşı binası, ortada kapı
  const big=S.clerks>=4,sh=shopBuilt();scl(1.25);blob(3);
  cube('#e6d3ad',0,1.1,-.2,3.4,2.2,1.8);for(const x of [-1.7,-.6,.6,1.7])cube('#6d4632',x,1.1,.72,.12,2.2,.06);
  cube('#4a3425',0,.65,.72,.85,1.3,.06);for(const x of [-1.15,1.15]){cube('#fde68a',x,.95,.72,.75,.65,.05);cube('#b3424a',x,1.5,.95,.95,.1,.5)}
  for(let i=0;i<7;i++)cube(i%2?'#eef4f7':'#b3424a',-.6+i*.2,1.55,1,.2,.1,.6);
  gable(3.8,2.2,2.2,1,'#a5434b');
  cube('#fbbf24',0,2.15,.78,1.3,.38,.08);
  if(big){cube('#e6d3ad',0,3.1,-.2,1.1,.8,.9);cube('#fde68a',0,3.15,.27,.35,.35,.05);push();move3(0,3.5,-.2);cone('#a5434b',0,0,0,.9,.9);pop()}
  if(sh){cube('#8a6245',2.25,.75,-.2,1.1,1.5,1.5);gable(1.3,1.8,1.5,.55,'#4a5a6a');cube('#7b8894',2.5,2.2,-.5,.3,.9,.3);const s=(T*.8)%1;ball('#e8edf2',2.5+s*.3,2.8+s,-.5,.16+s*.2,.16+s*.2,.16+s*.2,.6*(1-s),.6)}
}
function fhutModel(){ // ağ ve balık sırığı olan kıyı kulübesi
  scl(1.15);houseModel(1);
  for(const z of [-.5,.9])cube('#795039',1.6,.7,z,.1,1.4,.1);cube('#8a5a36',1.6,1.4,.2,.08,.08,1.6);
  for(let i=0;i<4;i++){push();move3(1.6,1.05,-.3+i*.34);rx(1.5708);scl(.7);fishModel(0,0,0);pop()}
}
function depoModel(){ // balıkhane: açık sundurma ve sandıklar; seviye arttıkça büyür
  const lv=Math.max(1,S.lv.depo),w=2+.3*(lv-1);blob(w);
  cube('#8a5a36',0,.1,0,w,.2,1.8);for(const x of [-w/2+.1,w/2-.1])for(const z of [-.8,.8])cube('#6d4632',x,.9,z,.16,1.6,.16);
  gable(w+.3,2,1.65,.6,'#3f6a7a');
  const n=Math.min(3+lv,Math.ceil(S.depo/50));
  for(let i=0;i<n;i++){const x=-w/2+.45+(i%4)*.55,y=.38+Math.floor(i/4)*.36,z=.55;cube('#a8794e',x,y,z,.48,.34,.45);push();move3(x,y+.22,z);scl(.6);fishModel(0,0,0);pop()}
}
function ruin(){ // yıkık bina: kırık duvar, çökmüş çatı, kar
  blob(1.5);cube('#8d7a68',-.85,.45,0,.18,.9,1.4);cube('#8d7a68',.85,.3,.2,.18,.6,.9);cube('#9b8773',-.2,.6,-.7,1.3,1.2,.16);cube('#9b8773',.6,.25,-.7,.45,.5,.16);
  push();move3(.2,.55,.1);rz(.55);cube('#5b4636',0,0,0,1.6,.14,1.2);cube('#eef4f7',.1,.1,0,1,.1,1.1);pop();
  push();move3(-.5,.1,.8);ry(.6);cube('#6d4632',0,0,0,1.2,.14,.16);pop();ball('#eef4f7',.5,.08,.75,.4,.14,.3);
}
function isciModel(){ // işçi kulübesi: düz damlı atölye, vinç kolu
  scl(1.25);blob(1.7);cube('#c2a06a',0,.85,0,2,1.7,1.5);cube('#4a3425',-.35,.6,.77,.7,1.2,.06);cube('#fde68a',.55,1,.77,.4,.4,.06);
  cube('#6d4632',0,1.76,0,2.2,.14,1.7);cube('#eef4f7',0,1.88,0,2.05,.12,1.55);
  cube('#fbbf24',.75,2.5,-.4,.12,1.3,.12);cube('#fbbf24',.25,3.1,-.4,1.2,.11,.11);cube('#4a3425',-.28,2.8,-.4,.04,.55,.04);cube('#8b98a5',-.28,2.48,-.4,.24,.16,.24);
  cyl('#8a5a36',-1.3,0,.8,.1,1.5);cube('#8b98a5',-1.3,1.55,.8,.6,.28,.28);cube('#fbbf24',-.35,1.38,.8,.7,.2,.08);
  if(buildLv()>=2){push();move3(2.1,0,.1);yard('isci');pop()}
}
function tradeModel(){
  const l=Math.max(1,S.lv.trade);scl(1.45+.12*(l-1));houseModel(3);
  for(const x of [-1.2,1.2])cube('#795039',x,.8,1.25,.12,1.6,.12);for(let i=0;i<6;i++)cube(i%2?'#f2ede4':'#2f8f83',-1.05+i*.42,1.65,1.1,.42,.1,.7);
  for(const [x,c] of [[-1.55,'#a8794e'],[1.55,'#8a5a36']]){cube(c,x,.28,.6,.55,.55,.55);cube(c,x,.75,.55,.4,.4,.4)}
  cube('#795039',0,3.3,0,.1,1.4,.1);cube('#fbbf24',.38,3.75,0,.7,.45,.04);
  if(l>=2){push();move3(-1.9,0,-.5);scl(.7);woodModel();pop()}
  if(l>=3){cyl('#c99c6b',1.8,0,-.7,.45,2.4);cone('#2f8f83',1.8,2.4,-.7,.6,.7)}
}
function decorModel(k){
  blob(.5);
  if(k==='bayrak'){cyl('#6d4632',0,0,0,.08,2.8);cube('#e8702a',.5,2.45,0,.95,.6,.05)}
  else if(k==='fener'){cyl('#3b4650',0,0,0,.09,2);cube('#fde68a',0,2.2,0,.4,.45,.4,1,.8);cone('#a5434b',0,2.42,0,.38,.3)}
  else if(k==='kardan'){ball('#f4f8fb',0,.4,0,.48);ball('#f4f8fb',0,1.05,0,.34);ball('#f4f8fb',0,1.55,0,.25);cone('#e8702a',0,1.55,.3,.07,.25);for(const x of [-.1,.1])ball('#1b2a44',x,1.63,.22,.045);cyl('#2b2f36',0,1.72,0,.2,.3)}
  else if(k==='cam'){cyl('#795039',0,0,0,.14,.5);for(let j=0;j<3;j++)cone('#2f6b52',0,.4+j*.55,0,.85-j*.2,1);ball('#fbbf24',0,2.6,0,.16);for(let i=0;i<9;i++){const a=i*2.1;ball(['#e5484d','#fbbf24','#60a5fa'][i%3],Math.cos(a)*(.7-i*.055),.7+i*.19,Math.sin(a)*(.7-i*.055),.09)}}
  else if(k==='bank'){cube('#a8794e',0,.5,0,1.5,.12,.5);cube('#a8794e',0,.9,-.24,1.5,.45,.1);for(const x of [-.65,.65])cube('#5b3a26',x,.25,0,.12,.5,.45)}
  else{cube('#8b98a5',0,.35,0,1,.7,1);cube('#c4ced8',0,1.25,0,.45,1.1,.35);ball('#c4ced8',0,2.1,0,.28);cube('#c4ced8',.38,1.7,0,.16,.8,.16)}
}
function mamutModel(o,moving){
  const fur='#6b4a35',dark='#4a3224',s=moving?Math.sin(o.walk*.7):0;
  blob(2);push();
  for(const [x,z,k] of [[-.65,.75,1],[.65,.75,-1],[-.65,-.75,-1],[.65,-.75,1]]){push();move3(x,1.2,z);rx(k*s*.35);limb(dark,1.15,.3);pop()}
  move3(0,Math.abs(Math.cos(o.walk*.7))*(moving?.08:0),0);
  ball(fur,0,1.85,-.15,1.05,1.05,1.45);ball(fur,0,2.35,.35,.85,.85,.85);
  push();move3(0,2.35,1.3);ball(fur,0,0,0,.65,.7,.6);
  for(const k of [-1,1]){ball(dark,k*.62,0,-.2,.14,.42,.32);ball('#1b1410',k*.34,.14,.5,.07);
    push();move3(k*.33,-.3,.42);rx(1.15);cyl('#f1ead8',0,0,0,.11,.8);push();move3(0,.8,0);rx(-.95);cone('#f1ead8',0,0,0,.11,.75);pop();pop()}
  push();move3(0,-.15,.5);rx(2.75+s*.12);cyl(dark,0,0,0,.2,.85);push();move3(0,.82,0);rx(-.45);cyl(dark,0,0,0,.14,.65);pop();pop();
  pop();pop();
}
function villageDraw(){
  for(const r of VR)box('#dde6ee',r.x,r.y,r.a*2,r.b*2,-.04);
  box('#c4ced8',5000,(GATES.n.y+GATES.s.y)/2,120,GATES.s.y-GATES.n.y,-.015);box('#c4ced8',(GATES.w.x+GATES.e.x)/2,4700,GATES.e.x-GATES.w.x,110,-.014);
  wallDraw();
  const car=caravanAt();
  const movers=[hero,...hunters,...cutters,...fixers,...miners,...fishers,...Object.values(carts),...customers,...(car?car.carts:[]),...(fishStory()&&!S.brought?[friend]:[]),...(escortOn()?[convoyPos()]:[])];
  for(const k of usable().length?usable():['s']){const g=GATES[k];
    if(!near(g.x,g.y))continue;
    const someone=usable().includes(k)&&movers.some(o=>dist(o,g)<170);
    gateOpen[k]=(gateOpen[k]||0)+((someone?1:0)-(gateOpen[k]||0))*.2;
    at(g.x,g.y,k==='w'||k==='e'||k==='m'?Math.PI/2:0,()=>gate(gateOpen[k]));
  }
  corners().forEach((t,i)=>{if(!near(t.x,t.y))return;at(t.x,t.y,0,()=>{if(i<S.towers){scl(1+.08*(S.tlv-1));towerModel(i)}else{for(const x of [-.6,.6])for(const z of [-.6,.6])cube('#795039',x,.6,z,.2,1.2,.2);cube('#a8794e',0,1.25,0,1.6,.14,1.6)}})});
  const list=sites(),going=id=>list.find(t=>t.id===id);
  // yıkık binalar onarıldıkça ayağa kalkar
  HOUSES.forEach((p,i)=>{if(!near(p.x,p.y))return;const t=i===S.lv.house&&going('house');
    if(i<S.lv.house)at(p.x,p.y,rotOf('ev'+i),()=>{scl(1.35);houseModel(i);if(buildLv()>=2){push();move3(i%2?1.95:-1.95,0,0);scl(.85);garden(i);pop()}});
    else if(t&&S.got.house)site(p,S.got.house,t.n);
    else at(p.x,p.y,rotOf('ev'+i),ruin)});
  for(const [id,model] of [['oduncu',oduncuModel],['kulube',hutModel],['isci',isciModel]]){const p=PROJ[id].p,t=going(id);
    if(S.lv[id]){if(near(p.x,p.y))at(p.x,p.y,rotOf(id),model)}
    else if(t&&S.got[id])site(p,S.got[id],t.n);
    else if(near(p.x,p.y))at(p.x,p.y,rotOf(id),()=>{scl(1.2);ruin()})}
  if(S.lv.trade){if(near(TRADE.x,TRADE.y))at(TRADE.x,TRADE.y,rotOf('trade'),tradeModel);const t=going('trade');if(t)at(TRADE.x,TRADE.y+150,0,()=>shape('rock','#9daab6',0,.25,0,.5,.4,.5))}
  else if(going('trade'))site(TRADE,S.got.trade||0,going('trade').n);
  for(const d of S.decor)if(near(d.x,d.y))at(d.x,d.y,d.r*Math.PI/2,()=>decorModel(d.k));
  if(S.lv.vdepo){if(near(VDEPO.x,VDEPO.y))at(VDEPO.x,VDEPO.y,rotOf('vdepo'),vdepoModel);if(going('vdepo'))at(VDEPO.x,VDEPO.y+130,0,woodModel)}
  else if(going('vdepo'))site(VDEPO,S.got.vdepo||0,going('vdepo').n);
  if(isMarket()&&near(MARKET.x,MARKET.y))at(MARKET.x,MARKET.y,rotOf('market'),marketModel);
  if(isMarket()&&going('shop'))at(MARKET.x+200,MARKET.y+90,0,woodModel);
  if(S.lv.oduncu&&S.lumber&&near(LUMBER.x,LUMBER.y))at(LUMBER.x,LUMBER.y,0,()=>{for(let i=0;i<Math.min(20,Math.ceil(S.lumber/20));i++)cube(i%2?'#8a5a36':'#9c6a42',(i%2)*.1,.15+Math.floor(i/4)*.26,(i%4)*.3-.45,1.1,.24,.26)});
  if(near(HALL.x,HALL.y))at(HALL.x,HALL.y,rotOf('hall'),()=>{scl(hallScale());hallModel(S.lv.hall)});
  if(near(WELL.x,WELL.y))at(WELL.x,WELL.y,0,wellModel);
  for(const t of list)if((t.id==='hall'||t.id==='ev'||t.id==='sur'||t.id==='repair'||t.id==='kulube'&&S.lv.kulube||t.id==='oduncu'&&S.lv.oduncu||t.id==='depo'&&false)&&near(t.p.x,t.p.y))at(t.p.x,t.p.y+(t.id==='kulube'||t.id==='oduncu'?130:0),0,()=>{if(t.res==='wood'){woodModel();move3(1,0,.3);woodModel()}else for(const [x,z] of [[0,0],[.7,.2],[.3,.6]])shape('rock','#9daab6',x,.25,z,.4,.32,.4)});
  if(near(FIREPIT.x,FIREPIT.y))at(FIREPIT.x,FIREPIT.y,0,()=>{scl(.7);campfire()});
}

function draw(){
  if(edit){cam.x=edit.x;cam.y=edit.y}else{cam.x+=(hero.x-cam.x)*.12;cam.y+=(hero.y-cam.y)*.12}
  camera();bound=null;flash=false;
  gl.viewport(0,0,glc.width,glc.height);gl.clearColor(...SKY,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniformMatrix4fv(LOC.vp,false,vp);gl.uniform3fv(LOC.sky,SKY);gl.uniform2f(LOC.mid,cam.x*U,cam.y*U);gl.uniform1f(LOC.zf,Math.max(1,zoom));
  gl.uniform3f(LOC.ring,FIRE.x*U,FIRE.y*U,reveal<1?((S.phase?820:520)+reveal*reveal*4200)*U:0);
  { const r=VR[0],list=[mk(r.x0-70,r.y0-90,r.x1+70,r.y1+70),...openAreas().map(([x0,y0,x1,y1])=>mk(x0-60,y0-80,x1+60,y1+60))];
    if(fishStory())list.push(mk(dockOpen()?SHORE-260:WESTEND-60,3900,3900,5600));
    const data=new Float32Array(56);for(let i=0;i<14;i++){const r=list[i];data.set(r?[r.x*U,r.y*U,r.a*U,r.b*U]:[-999,-999,0,0],i*4)}
    gl.uniform4fv(LOC.rc,data); }
  // zemin, göl, yollar
  box('#dcebf3',(SHORE+W+600)/2,H/2,W+600-SHORE,H+1200,-.6,1.1);
  box('#4f93ad',SHORE-1500,H/2,3000,H+1200,-.55,1.05);
  for(let i=0;i<46;i++){const x=SHORE-1200+(i*263)%1130,y=DOCK.y-1500+(i*347)%3000;if(near(x,y))box('#bfe0ee',x,y,90+i%3*40,14,-.015)}
  for(let i=0;i<9;i++){const x=SHORE-800+(i*197)%420,y=DOCK.y-1100+i*290;if(near(x,y)&&Math.abs(y-DOCK.y)>200)shape('cyl','#e8f4fa',x*U,-.08,y*U,1+i%3*.5,.1,1+i%3*.4)}
  for(const [x,y,r] of drifts)if(near(x,y))ball('#e3eef5',x*U,-.13,y*U,r*.9,.15,r*.6);
  { const mx=(RIVER.x0+RIVER.x1)/2,w=RIVER.x1-RIVER.x0; // nehir ve köprü
    box('#4f93ad',mx,(RIVER.y1-800)/2,w,RIVER.y1+800,-.007);shape('cyl','#4f93ad',mx*U,-.012,RIVER.y1*U,w*U*.62,.01,w*U*.62);
    for(let y=200;y<RIVER.y1;y+=330)if(near(mx,y))box('#bfe0ee',mx+((y*7)%100)-50,y,60,12,-.0045);
    if(near(mx,RIVER.by))at(mx,RIVER.by,0,()=>{const L=(w+60)*U;cube('#a8794e',0,.06,0,L,.08,1.7);for(let x=-L/2+.25;x<L/2;x+=.45)cube('#8a5a36',x,.105,0,.04,.02,1.7);
      for(const z of [-.85,.85]){cube('#6d4632',0,.55,z,L,.1,.1);for(let x=-L/2;x<=L/2+.01;x+=L/4)cube('#6d4632',x,.3,z,.12,.6,.12)}});
  }
  if(escortOn()||S.vil2){ // güney yolu ve 2. köy
    box('#c4ced8',5000,(FIRE.y+V2.y-600)/2,130,V2.y-600-FIRE.y,-.0118);
    box('#dde6ee',V2.x,V2.y,2400,2400,-.035);box('#c4ced8',V2.x,V2.y,130,2400,-.011);box('#c4ced8',V2.x,V2.y+30,2400,130,-.0112);village2Draw()}
  if(escortOn()){const c=convoyPos();if(near(c.x,c.y))for(const o of [0,-220]){const p=routeAt(Math.max(0,S.conv+o));at(p.x,p.y,p.ang,()=>cartModel('fish',true,dist(hero,c)<420))}}
  for(const k in S.roads){const [i,j]=k.split(',').map(Number),x=(i+.5)*TILE,y=(j+.5)*TILE;
    if(!near(x,y))continue;box('#c4ced8',x,y,130,130,-.009);
    if(S.roads[(i+1)+','+j])box('#c4ced8',x+TILE/2,y,16,130,-.0091);
    if(S.roads[i+','+(j+1)])box('#c4ced8',x,y+TILE/2,130,16,-.0092)}
  if(S.phase>0){
    box('#c4ced8',(SHORE+GATES.w.x)/2,4700,GATES.w.x-SHORE,130,-.012);
    box('#c4ced8',5000,(FOREST.ayi.y+GATES.n.y)/2,130,GATES.n.y-FOREST.ayi.y,-.012);
    box('#c4ced8',5000,(GATES.s.y+FIRE.y)/2,120,FIRE.y-GATES.s.y,-.012);
    box('#c4ced8',(GATES.e.x+FOREST.east.x)/2,4700,FOREST.east.x-GATES.e.x,120,-.012);
    villageDraw();
    if(mamutOpen())box('#c4ced8',5000,(FOREST.mamut.y+FOREST.ayi.y)/2,130,FOREST.ayi.y-FOREST.mamut.y,-.0125);
    if(deerOpen())box('#c4ced8',(FOREST.geyik.x+5000)/2,6100,5000-FOREST.geyik.x,115,-.0115); // geyik ormanına giden yol
    if(quarryOpen()){ // maden yolu: köprüden geçer
      box('#c4ced8',(5000+7890)/2,RIVER.by,2890,120,-.011);box('#c4ced8',7890,(RIVER.by+2110)/2,120,RIVER.by-2110,-.01)}
    if(dockOpen()){ // iskele ve kayıklar
      at((DOCK.x0+DOCK.x1)/2,(DOCK.y0+DOCK.y1)/2,0,pierModel);
      for(const [x,y,a] of [[SHORE-340,DOCK.y-300,.2],[SHORE-330,DOCK.y+330,-.15],[SHORE-90,DOCK.y1+170,1.8]])if(near(x,y))at(x,y,a,boatModel);
    }
  }
  for(const p of prints)cube('#b9cfe0',p.x*U,.005,p.y*U,.22,.02,.3);
  if(quarryOpen()&&near(QUARRY.x,QUARRY.y))mineScenery();
  if(dockOpen()&&near(FHUT.x,FHUT.y))at(FHUT.x,FHUT.y,0,fhutModel);
  if(dockOpen()&&near(DEPO.x,DEPO.y)){const t=sites().find(t=>t.id==='depo');
    at(DEPO.x,DEPO.y,0,depoModel);if(t)at(DEPO.x+130,DEPO.y+40,0,woodModel)}
  for(const h of fishers){const go=heading(h,h.t>0&&h.state===0?-Math.PI/2:undefined);if(!near(h.x,h.y))continue;
    at(h.x,h.y,h.ang,()=>hunterModel(h,'#1f8a94','#4fb8c0',go,h.atk/.22));stackDraw(h,Math.ceil(h.carry/3),-.66,fishModel)}
  if(quarryOpen()){
    for(const t of stones)if(mineOpen()&&near(t.x,t.y))at(t.x,t.y,t.x,()=>{rz(t.hit>0?Math.sin(t.hit*60)*.09:0);blob(1);shape('rock','#8b98a5',0,.55,0,.9,.85,.8);shape('rock','#b8c4ce',.35,.95,.1,.45,.45,.45);cube('#fbbf24',-.3,.8,.65,.18,.14,.1)});
    if(!mineOpen()&&near(ROCK.x,ROCK.y)){const k=1-.65*S.rock/ROCKN;at(ROCK.x,ROCK.y,0,()=>{scl(k);blob(2);for(const [x,y,z,r] of [[0,.9,0,1.4],[-1,.55,.4,.8],[1.05,.6,.3,.85],[.2,1.9,-.1,.75]])shape('rock',y>1.5?'#a8b4be':'#7b8894',x,y,z,r,r*.85,r*.8)})}
    for(const h of helpers){const go=heading(h,h.t>0?Math.PI:undefined);if(near(h.x,h.y))at(h.x,h.y,h.ang,()=>{hunterModel(h,'#b5651d','#e09a4f',go,h.atk/.22);ball('#fbbf24',0,2.62,0,.46,.24,.44)})}
    if(near(MDEPO.x,MDEPO.y))at(MDEPO.x,MDEPO.y,0,mdepoModel);
    if(near(MCHIEF.x,MCHIEF.y))person(MCHIEF,'dede-kahve')}
  for(const k in carts){const c=carts[k],go=heading(c);if(near(c.x,c.y))at(c.x,c.y,c.ang,()=>cartModel(k,!!S.inf[k],go))}
  for(const t of trees)if(near(t.x,t.y)&&!(S.phase>=2&&inVil(t))){
    if(t.dead)at(t.x,t.y,0,()=>{cyl('#795039',0,0,0,.22,.3);cyl('#d9b98c',0,.3,0,.17,.03)});
    else{const k=t.hit>0?Math.sin(t.hit*60)*.09:0;at(t.x,t.y,t.x,()=>{rz(k);tree(t.s)})}}
  for(const [x,y] of rocks)if(near(x,y))at(x,y,x,()=>{blob(1.1);shape('rock','#8fa3b4',0,.35,0,1,.7,.85);shape('rock','#eef4f7',0,.78,0,.7,.3,.6)});
  if(S.phase===0){
    at(FIRE.x,FIRE.y,0,()=>{for(let i=0;i<9;i++){const a=i*.7;shape('rock',i%2?'#7b8894':'#98a5b0',Math.cos(a)*.85,.15,Math.sin(a)*.85,.3,.22,.3)}});
  }else at(FIRE.x,FIRE.y,0,campfire);
  if(S.phase<2)at(FIRE.x-270,FIRE.y-40,0,tent);
  { // tek muhtar: girişte bekler, sonra kuyunun yanına yürür
    const c=chiefPos,go=heading(c,S.phase<2?0:undefined);if(near(c.x,c.y))at(c.x,c.y,c.ang,()=>personModel(c,'muhtar',go))}
  if(dockOpen()&&near(FISHERMAN.x,FISHERMAN.y))person(FISHERMAN,'dede-yesil');
  if(S.phase>=2&&S.lv.vdepo&&near(VDEPO.x,VDEPO.y))person({x:VDEPO.x+140,y:VDEPO.y+110},'dede-yesil');
  if(S.phase>=2&&S.lv.isci&&near(ISCI.x,ISCI.y)){const b=builderPos();person(b,'dede-kahve');at(b.x,b.y,0,()=>ball('#fbbf24',0,2.75,0,.5,.26,.48))}
  // kayıp köylü
  if(fishStory()&&!S.brought){const go=heading(friend,0);if(near(friend.x,friend.y))at(friend.x,friend.y,friend.ang,()=>personModel(friend,'dede-kahve',go))}
  // tek tezgâh: açılan her ürünle büyür
  if(S.phase>=2&&!isMarket()&&near(STALL.x,STALL.y)){
    const s=STALL,half=stallHalf();
    at(s.x,s.y,0,()=>{stallModel(half,'#b3424a');const cols=Math.floor(half*2*U/.6);let k=0;
      for(const g of openGoods().filter(g=>g!=='fish')){const n=Math.min(cols,ready(g)?S.stock[g]:S.setup[g]),item=meatModel;
        for(let i=0;i<n;i++){push();move3(-half*U+.35+(i%cols)*.6,1.38,k*.27-.3);if(g!=='meat')scl(1.25);item(0,0,0);pop()}k++}});
    for(let i=0;i<S.clerks;i++)person({x:s.x+(i-(S.clerks-1)/2)*80,y:s.y-60},'kasiyer');
    if(stallOpen()&&!S.clerks){const p=sellSpot();gl.depthMask(false);at(p.x,p.y,0,()=>cyl(manning()?'#3fa866':'#e8702a',0,.02,0,1.1,.03));gl.depthMask(true)}
  }
  for(const d of drops)if(near(d.x,d.y)){const j=d.t<.35?Math.sin(d.t/.35*Math.PI)*.6:0;at(d.x,d.y,d.x,()=>{blob(.3);meatModel(0,.2+j,0)})}
  // canlılar
  for(const w of wolves){const go=heading(w);if(!near(w.x,w.y))continue;flash=w.hit>0;at(w.x,w.y,w.ang,()=>{if(w.type==='ayi'){scl(.9);ursus(w,go)}else if(w.type==='kaplan'||w.type==='aslan')bigCat(w,go);else if(w.type==='geyik')deerModel(w,go);else if(w.type==='mamut')mamutModel(w,go);else wolfModel(w,go)});flash=false}
  for(const c of customers){if(c.inside&&c.state!==2)continue;const go=heading(c,c.state===2?undefined:Math.PI);if(near(c.x,c.y))at(c.x,c.y,c.ang,()=>personModel(c,c.kind,go))}
  for(const h of hunters){
    const fisher=h.job==='fish',go=heading(h,fisher&&h.t>0?-Math.PI/2:undefined);
    if(!near(h.x,h.y))continue;
    const col=fisher?['#1f8a94','#4fb8c0']:h.job==='bear'?['#7a3d8a','#a866b8']:h.job==='deer'?['#8a6a2a','#b8934a']:h.job==='mamut'?['#4a5568','#8494ab']:['#2f6fb0','#5a96cf'];
    at(h.x,h.y,h.ang,()=>hunterModel(h,col[0],col[1],go,h.atk/.22));
    stackDraw(h,h.carry,-.66,fisher?fishModel:meatModel)}
  for(const h of fixers){const go=heading(h);if(S.work[h.i]==null||!near(h.x,h.y))continue;
    at(h.x,h.y,h.ang,()=>{hunterModel(h,'#b5651d','#e09a4f',go,0);ball('#fbbf24',0,2.62,0,.46,.24,.44)});
    stackDraw(h,Math.ceil(h.carry/5),-.66,(x,y,z)=>h.res==='stone'?shape('rock','#9daab6',x,y,z,.3,.22,.3):cube('#8a5a36',x,y,z,.7,.18,.2))}
  const car=caravanAt();if(car)for(const c of car.carts)if(near(c.x,c.y))at(c.x,c.y,c.ang,()=>cartModel('fish',true,true));
  for(const c of cutters){
    const go=heading(c,c.t>0&&c.state===0?Math.PI:undefined);if(!near(c.x,c.y))continue;
    at(c.x,c.y,c.ang,()=>hunterModel(c,'#3d7a4a','#62a56f',go,c.atk/.22));
    stackDraw(c,Math.ceil(c.carry/10),-.66,(x,y,z)=>cube('#8a5a36',x,y,z,.7,.18,.2))}
  for(const m of miners){
    const go=heading(m,m.t>0&&m.state===0?Math.PI:undefined);if(!near(m.x,m.y))continue;
    at(m.x,m.y,m.ang,()=>{hunterModel(m,'#8a7a2f','#d4b93a',go,m.atk/.22);ball('#fbbf24',0,2.62,0,.46,.24,.44);ball('#fff7c2',0,2.62,.42,.1)});
    stackDraw(m,Math.ceil(m.carry/5),-.66,(x,y,z)=>shape('rock','#9daab6',x,y,z,.24,.18,.24))}
  {const foe=hero.atk>0&&wolves.find(w=>dist(w,hero)<190);
    const movingNow=Math.hypot(stick.dx,stick.dy)>.15||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
    heading(hero,foe?Math.atan2(foe.x-hero.x,foe.y-hero.y):undefined);
    if(foe)hero.ang=Math.atan2(foe.x-hero.x,foe.y-hero.y);
    flash=hero.hurt>0;at(hero.x,hero.y,hero.ang,()=>hunterModel(hero,'#e8641e','#f28a3c',movingNow,hero.atk/.22));flash=false;
    stackDraw(hero,S.meat+S.bear+S.deer+S.wild+S.mamut,-.66,meatModel);stackDraw(hero,S.fish,-1.1,fishModel)}
  for(const f of flies){const t=f.t,x=f.a.x+(f.b.x-f.a.x)*t,y=f.a.y+(f.b.y-f.a.y)*t;
    if(f.arrow)at(x,y,Math.atan2(f.b.x-f.a.x,f.b.y-f.a.y),()=>{cube('#5b3a26',0,3.4*(1-t)+.8*t,0,.07,.07,.9);cube('#dfe6ee',0,3.4*(1-t)+.8*t,.5,.16,.1,.2)});
    else if(f.k==='stone')shape('rock','#9daab6',x*U,1.2+Math.sin(t*Math.PI)*1.6,y*U,.22,.2,.22);
    else if(f.k==='wood')cube('#8a5a36',x*U,1.2+Math.sin(t*Math.PI)*1.6,y*U,.6,.18,.18);
    else (f.k==='fish'?fishModel:meatModel)(x*U,1.2+Math.sin(t*Math.PI)*1.6,y*U)}
  for(const p of parts)ball(p.color.length===4?'#ffffff':p.color,p.x*U,.8,p.y*U,.1,undefined,undefined,1,.7);

  // ---------- ekran üstü yazılar (yalnız yakındakiler) ----------
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,VW,VH);
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<45;i++){const x=(i*137.5+Math.sin(T+i)*18+T*8)%VW,y=(i*89+T*(22+i%5*7))%VH;ctx.beginPath();ctx.arc(x,y,1+i%3*.7,0,7);ctx.fill()}
  const close=(p,d)=>dist(p,hero)<(d||450);
  if(S.phase===1&&S.keeper>0&&close(KEEPER,700)){mark(KEEPER.x,KEEPER.y,S.keeper===1?'!':'?','#e8702a');badge(KEEPER.x,KEEPER.y,.1,'Muhtar')}
  if(S.phase>=2){
    if(S.vil2&&close(V2CHIEF,700)){badge(V2CHIEF.x,V2CHIEF.y,3.1,'2. Köy muhtarı'+(S.v2.till?' 🪙'+S.v2.till:''));if(!S.talked.vil2chief)mark(V2CHIEF.x+60,V2CHIEF.y,'!','#e8702a')}
    if(escortOn()&&close(convoyPos(),800)){const c=convoyPos();badge(c.x,c.y,3,'✉️ Kervan')}
    if(close(chiefPos,600)){badge(chiefPos.x,chiefPos.y,3.1,'Muhtar');const q=task();if(q.talk&&!S.talked[q.talk])mark(chiefPos.x+60,chiefPos.y,'!','#e8702a')}
    if(fishStory()&&!S.friend&&close(friend,700))mark(friend.x,friend.y,'!','#3a78a8');
    if(reached('harbor')&&close(FHUT,600)){badge(FHUT.x,FHUT.y,4,'Balıkçı kulübesi');badge(FISHERMAN.x,FISHERMAN.y,3,'Balıkhane şefi');if(!S.talked.fisherman||!S.talked.owner&&S.fishers)mark(FISHERMAN.x+60,FISHERMAN.y,'!','#e8702a')}
    if(dockOpen()&&close(DEPO,700))badge(DEPO.x,DEPO.y,3.6,'Balıkhane Sv.'+Math.max(1,S.lv.depo)+' 🐟 '+S.depo);
    if(close(HALL,600))badge(HALL.x,HALL.y,hallScale()*(S.lv.hall>=10?6.6:S.lv.hall>=9?5.4:S.lv.hall>=5?3.8:2.7),'Belediye Sv.'+S.lv.hall);
    if(hutBuilt()&&close(HUT,600))badge(HUT.x,HUT.y,4.4,'Avcı kulübesi Sv.'+S.lv.kulube);
    if(S.lv.oduncu&&close(ODUNCU,600))badge(ODUNCU.x,ODUNCU.y,3.6,'Oduncu kulübesi · 🪵 '+S.lumber+(S.cutters?' · 🪓 '+S.cutters:''));
    if(S.lv.isci&&close(ISCI,600)){badge(ISCI.x,ISCI.y,3.6,'İşçi kulübesi');const b=builderPos();badge(b.x,b.y,3.1,'İnşaat ustası')}
    if(S.lv.trade&&close(TRADE,600))badge(TRADE.x,TRADE.y,5,'Ticaret Sv.'+S.lv.trade+(S.car?' · kervan '+Math.ceil(S.car.t)+' sn':''));
    if(dockOpen()&&!S.lv.dock&&!sites().some(t=>t.id==='dock')&&close(PROJ.dock.p,700))badge(PROJ.dock.p.x,PROJ.dock.p.y,2,'Yıkık iskele');
    for(const [id,p] of [['oduncu',ODUNCU],['kulube',HUT],['isci',ISCI]])if(!S.lv[id]&&!sites().some(t=>t.id===id)&&close(p,450))badge(p.x,p.y,2.4,'Yıkık '+PROJ[id].name.toLowerCase());
    if(S.lv.vdepo&&close(VDEPO,600)){badge(VDEPO.x,VDEPO.y,3.4,'Köy deposu 🥩'+openGoods().reduce((a,g)=>a+S.stock[g],0)+(S.vstone?' 🪨'+S.vstone:''));badge(VDEPO.x+140,VDEPO.y+110,3.1,'Depocu')}
    if(isMarket()&&close(STALL,600)){badge(MARKET.x,MARKET.y,6.2,'Market');if(shopBuilt()&&fillable()>=0)mark(STALL.x+stallHalf(),STALL.y,'!','#3fa866')}
    for(const t of sites())if(close(t.p,600))badge(t.p.x,t.p.y,2.6,t.name+(t.res==='stone'?' 🪨 ':' 🪵 ')+t.need,'#c2571a');
    if(quarryOpen()&&close(QUARRY,800)){badge(QUARRY.x,QUARRY.y-100,4,'Maden');badge(MCHIEF.x,MCHIEF.y,3,'Maden şefi');badge(MDEPO.x,MDEPO.y,3,'🪨 '+S.mdepo);if(!S.talked.minechief)mark(MCHIEF.x+60,MCHIEF.y,'!','#e8702a')}
    if(close(STALL,600)){
      const miss=isMarket()?[]:openGoods().filter(g=>g!=='fish'&&!ready(g));
      if(miss.length)badge(STALL.x,STALL.y,4.2,'Tezgâh: '+miss.map(g=>INFO[g].icon+' '+(INFO[g].setup-S.setup[g])).join(' '),'#c2571a');
      const have=openGoods().filter(g=>ready(g)&&(g!=='fish'||isMarket()));if(have.length)badge(STALL.x,STALL.y-110,3.8,have.map(g=>INFO[g].icon+' '+S.stock[g]).join('  '));
      if(stallOpen()&&!S.clerks&&!manning()&&S.stock.meat){const p=sellSpot();badge(p.x,p.y,.3,'Sat','#c2571a')}
    }
  }
  if(hero.fishing>0){const p=proj(hero.x,hero.y,3.2);ctx.fillStyle='#1b2a44';ctx.fillRect(p.x-23,p.y-4,46,7);ctx.fillStyle='#38bdf8';ctx.fillRect(p.x-22,p.y-3,44*hero.fishing/1.2,5)}
  for(const w of wolves)if(w.hp<w.max&&near(w.x,w.y)){const p=proj(w.x,w.y,w.type==='ayi'?2.9:w.type==='kaplan'||w.type==='aslan'||w.type==='geyik'?2.6:w.type==='mamut'?4.2:2.1);ctx.fillStyle='#1b2a44';ctx.fillRect(p.x-23,p.y-4,46,7);ctx.fillStyle='#e5484d';ctx.fillRect(p.x-22,p.y-3,44*Math.max(0,w.hp)/w.max,5)}
  for(const c of customers)if(c.state!==2&&c.front&&close(c))badge(c.x,c.y,3,INFO[c.good].icon+'×'+c.want);
  for(const t of texts)badge(t.x,t.y,3.2+(1.6-t.life),t.t);
  if(edit){ // taşınabilen binalar
    for(const m of movables()){const p=proj(m.o.x,m.o.y,1),on=edit.sel===m.id,bad=on&&edit.drag&&!edit.drag.ok;
      ctx.strokeStyle=bad?'#e5484d':on?'#3fa866':'#e8702a';ctx.lineWidth=on?5:2.5;ctx.beginPath();ctx.arc(p.x,p.y,on?34:24,0,7);ctx.stroke();
      if(on||!m.dec)badge(m.o.x,m.o.y,3.4,m.ad)}
    return;
  }
  const goal=goalPoint();
  if(goal&&dist(hero,goal)>170){const to=S.phase>0?route(hero,goal):goal,a=Math.atan2(to.y-hero.y,to.x-hero.x),p=proj(hero.x+Math.cos(a)*190,hero.y+Math.sin(a)*190,.2),q=proj(hero.x+Math.cos(a)*240,hero.y+Math.sin(a)*240,.2);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x));ctx.fillStyle='#e8702a';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-11,-14);ctx.lineTo(-4,0);ctx.lineTo(-11,14);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()}
  if(stick.id!==null){ctx.lineWidth=3;ctx.strokeStyle='rgba(27,42,68,.35)';ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(stick.x,stick.y,55,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(232,112,42,.85)';ctx.beginPath();ctx.arc(stick.x+(stick.sx||0)*55,stick.y+(stick.sy||0)*55,24,0,7);ctx.fill()}
}
