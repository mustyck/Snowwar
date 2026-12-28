// Küçük 3D çizici: kütüphane gerektirmez, oyunun kuralları oyun.js'te aynen kalır.
'use strict';
const glc=document.createElement('canvas');glc.id='gl';document.body.insertBefore(glc,cv);
const gl=glc.getContext('webgl',{antialias:true});
if(!gl)document.getElementById('task').textContent='Bu telefonda 3D desteklenmiyor';
const U=1/70, YAW=0, PITCH=.82, FOV=42*Math.PI/180;
const SKY=[.73,.84,.91];

const VS=`attribute vec3 p,n;uniform mat4 vp,m;varying vec3 vn,vw;
void main(){vec4 w=m*vec4(p,1.);vw=w.xyz;vec3 a=m[0].xyz,b=m[1].xyz,d=m[2].xyz;vn=mat3(a/dot(a,a),b/dot(b,b),d/dot(d,d))*n;gl_Position=vp*w;}`;
const FS=`precision mediump float;varying vec3 vn,vw;uniform vec3 c,sky,ring;uniform vec2 mid;uniform vec4 open0,open1,open2;uniform float alpha,glow;
float far(vec4 r){return length(max(abs(vw.xz-r.xy)-r.zw,0.));}
void main(){vec3 n=normalize(vn);
 float sun=max(dot(n,normalize(vec3(-.45,.8,.4))),0.),h=n.y*.5+.5;
 vec3 col=c*(mix(vec3(.4,.48,.6),vec3(.6,.65,.72),h)+vec3(.44,.39,.3)*sun);
 col=mix(col,c,glow);
 float f=smoothstep(14.,30.,distance(vw.xz,mid))*.55;
 if(ring.z>0.)f=max(f,smoothstep(ring.z*.78,ring.z+.8,distance(vw.xz,ring.xy)));
 if(ring.z<=0.){float d=min(min(far(open0),far(open1)),far(open2));f=max(f,smoothstep(.4,4.,d)*.8);}
 gl_FragColor=vec4(mix(col,sky,f),alpha);}`;
const prog=gl.createProgram();
for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(prog,o)}
gl.linkProgram(prog);gl.useProgram(prog);
const LOC={};for(const k of ['vp','m','c','sky','ring','mid','open0','open1','open2','alpha','glow'])LOC[k]=gl.getUniformLocation(prog,k);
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
const COAT={'kadin-mor':['#7e4ba8','#f2e6f7'],'kadin-yesil':['#2f7a55','#e8efe4'],'dede-kahve':['#8a5a36','#e2d6c4'],'dede-yesil':['#4d6b4a','#d9dfd2'],kasiyer:['#9d3940','#f8fafc']};
function personModel(o,kind,moving){
  const [coat,trim]=COAT[kind],s=moving?Math.sin(o.walk):0,bob=moving?Math.abs(Math.cos(o.walk))*.07:Math.sin(T*2+o.x)*.012;
  blob(.55);
  for(const k of [-1,1]){push();move3(k*.19,.75,0);rx(k*s*.65);limb('#34414c',.58,.14);ball('#3b2b22',0,-.64,.07,.16,.12,.24);pop()}
  push();move3(0,bob,0);
  cone(coat,0,.62,0,.55,1.35);ball(coat,0,1.32,0,.39,.4,.3);ball(trim,0,.66,0,.52,.09,.52);ball(trim,0,1.64,0,.31,.12,.3);
  for(const k of [-1,1]){push();move3(k*.4,1.52,0);rz(k*.3);rx(-k*s*.5);limb(coat,.55,.12);ball('#4a3932',0,-.6,0,.11);pop()}
  ball('#f0c6a5',0,1.99,0,.34,.36,.32);
  for(const k of [-1,1])ball('#24252a',k*.13,2.03,.3,.045,.055,.035);
  const dede=kind.startsWith('dede');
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
function bearModel(o,moving){
  const s=moving?Math.sin(o.walk*.6):0;
  blob(1.45);
  for(const [x,z,k] of [[-.52,.7,1],[.52,.7,-1],[-.52,-.7,-1],[.52,-.7,1]]){push();move3(x,.95,z);rx(k*s*.5);limb('#d9d8d0',.85,.27);ball('#cfcdc4',0,-.9,.1,.28,.14,.34);pop()}
  ball('#eeece4',0,1.35,-.1,.85,.78,1.3);ball('#eeece4',0,1.55,.6,.7,.65,.6);
  push();move3(0,1.82,1.3);
  ball('#f4f2ea',0,0,0,.52,.48,.5);ball('#e4e1d6',0,-.14,.42,.27,.22,.32);ball('#24252a',0,-.07,.73,.1);
  for(const k of [-1,1]){ball('#e4e1d6',k*.35,.4,-.05,.17);ball('#24252a',k*.2,.11,.44,.06)}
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
  const wall=['#c99c6b','#b98a72','#9fb0b8','#c7b08a'][i%4],roof=['#a5434b','#3f6a7a','#6d4632'][i%3];
  blob(1.7);cube(wall,0,.85,0,1.9,1.7,1.5);cube('#4a3425',-.4,.55,.77,.5,1.1,.06);cube('#fde68a',.45,.95,.77,.45,.45,.06);
  push();move3(0,2.05,0);for(const k of [-1,1]){push();move3(k*.55,0,0);rz(-k*.6);cube(roof,0,0,0,1.4,.16,1.8);cube('#eef4f7',0,.14,0,1.3,.12,1.7);pop()}pop();
  cube('#7b8894',.55,2.35,-.3,.3,.7,.3);
  const s=(T*.6+i*.4)%1;ball('#e8edf2',.55+s*.3,2.8+s*.9,-.3,.14+s*.2,.14+s*.2,.14+s*.2,.6*(1-s),.6);
}
function gate(open){ // iki kanatlı kapı: biri geçerken açılır
  for(const x of [-1.9,1.9]){cube('#795039',x,1.3,0,.45,2.6,.45);cube('#eef4f7',x,2.7,0,.6,.2,.6)}
  for(const k of [-1,1]){push();move3(k*1.7,0,0);ry(-k*open*1.5);move3(-k*.83,0,0);
    for(let i=0;i<4;i++)cube('#a8794e',-.62+i*.41,.9,0,.3,1.6,.14);cube('#795039',0,.55,.1,1.65,.16,.08);cube('#795039',0,1.35,.1,1.65,.16,.08);pop()}
}
function holeModel(){shape('cyl','#dcebf3',0,0,0,.95,.08,.95);shape('cyl','#2f5d7c',0,.02,0,.62,.09,.62);for(let i=0;i<7;i++){const a=i*.9;shape('rock','#eef6fb',Math.cos(a)*.82,.1,Math.sin(a)*.82,.17,.14,.17)}}
// ---------- Sahne ----------
let VW=0,VH=0,dpr=1,vp=null;const cam={x:FIRE.x,y:FIRE.y};
function resize(){dpr=Math.min(1.8,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;for(const c of [cv,glc]){c.width=VW*dpr;c.height=VH*dpr}}
addEventListener('resize',resize);resize();
let eye=[0,0,0],basis=null,F=1;
function camera(){
  const asp=VW/VH,need=800*U; // ekrana yaklaşık bu kadar genişlik sığsın
  F=1/Math.tan(FOV/2);const d=Math.max(20,need*F/(2*Math.min(asp,1)));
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
function proj(wx,wy,h){ // dünya noktası → ekran
  const p=[wx*U,h||0,wy*U],v=[p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]];
  const [x,y,z]=basis.map(b=>b[0]*v[0]+b[1]*v[1]+b[2]*v[2]);
  return {x:VW/2+x*F/(-z)*VH/2,y:VH/2-y*F/(-z)*VH/2};
}
function badge(wx,wy,h,t,bg){const p=proj(wx,wy,h);ctx.font='800 14px system-ui';ctx.textAlign='center';const w=ctx.measureText(t).width+14;
  ctx.fillStyle=bg||'rgba(20,32,56,.85)';ctx.beginPath();ctx.roundRect(p.x-w/2,p.y-15,w,21,10);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,p.x,p.y)}

const seeded=(function(){let s=7;return ()=>(s=(s*16807)%2147483647)/2147483647})();
const trees=[],rocks=[],drifts=[];
const inPlay=(x,y)=>[VILLAGE,WOLFZ,LAKE].some(Y=>Math.abs(x-Y.x)<Y.a+110&&Math.abs(y-Y.y)<Y.b+110);
for(let y=100;y<H+300;y+=230)for(let x=100;x<W+300;x+=230){const px=x+seeded()*110,py=y+seeded()*100,s=.75+seeded()*.55;if(!inPlay(px,py)&&seeded()<.75)trees.push([px,py,s])}
for(const p of [[1580,2950],[2620,3100],[1600,3600],[2600,3550],[420,1600],[420,2600],[1400,1580],[1400,2620]])rocks.push(p);
for(let i=0;i<170;i++){const x=seeded()*(W+400)-200,y=seeded()*(H+400)-200,s=.6+seeded()*1.8;if(!inside(VILLAGE,{x,y},-80)&&!inside(LAKE,{x,y},-60))drifts.push([x,y,s])}
const near=(x,y,r)=>Math.abs(x-cam.x)<(r||1300)&&y-cam.y<900&&cam.y-y<1700;

function heading(o,fallback){ // yürüdüğü yöne döner
  const dx=o.x-(o.hx??o.x),dy=o.y-(o.hy??o.y),go=Math.hypot(dx,dy)>.05;o.hx=o.x;o.hy=o.y;
  if(o.ang===undefined)o.ang=fallback||0;
  const want=go?Math.atan2(dx,dy):fallback;
  if(want!==undefined){const d=Math.atan2(Math.sin(want-o.ang),Math.cos(want-o.ang));o.ang+=d*.3}
  return go;
}
function fenceDraw(Y,gates){ // kare çit
  const v=[[Y.x-Y.a,Y.y-Y.b],[Y.x+Y.a,Y.y-Y.b],[Y.x+Y.a,Y.y+Y.b],[Y.x-Y.a,Y.y+Y.b]];
  for(let e=0;e<4;e++){const a=v[e],b=v[(e+1)%4],total=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(total/120),len=total/n,ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
    for(let i=0;i<n;i++){const x=a[0]+(b[0]-a[0])*(i+.5)/n,y=a[1]+(b[1]-a[1])*(i+.5)/n;
      if(!near(x,y)||gates.some(g=>Math.hypot(g.x-x,g.y-y)<150))continue;
      at(x,y,ang,()=>{const L=len*U;push();move3(0,0,-L/2);fencePost();pop();push();move3(0,0,L/2);fencePost();pop();
        cube('#795039',0,.42,0,.12,.15,L);cube('#795039',0,.9,0,.12,.15,L)})}}
}
function towerModel(i){
  blob(1.3);for(const x of [-.6,.6])for(const z of [-.6,.6])cube('#795039',x,1.3,z,.18,2.6,.18);
  cube('#a8794e',0,2.65,0,1.8,.16,1.8);for(const z of [-.85,.85])cube('#8a6245',0,3,z,1.8,.14,.12);for(const x of [-.85,.85])cube('#8a6245',x,3,0,.12,.14,1.8);
  push();move3(0,2.7,0);scl(.6);hunterModel({walk:0},'#8a3d3d','#b85a5a',false,0);pop();
  for(const x of [-.75,.75])for(const z of [-.75,.75])cube('#795039',x,4,z,.1,2.6,.1);
  cone('#b3424a',0,5.2,0,1.15,.8);cone('#eef4f7',0,5.65,0,.5,.38);
}
function stackDraw(o,n,back,item){at(o.x,o.y,o.ang,()=>{for(let i=0;i<Math.min(n,15);i++)item(i%2?.03:-.03,1.05+i*.22,back)})}
const PADCOL='#e8702a';
function padDraw(p){
  gl.depthMask(false);at(p.x,p.y,0,()=>{cube('#ffffff',0,.03,0,2.4,.02,1.8,.75);const k=p.frac;if(k>0)cube(PADCOL,0,.05,.9*(1-k),2.4,.02,1.8*k,.55);
    for(const z of [-.9,.9])cube(PADCOL,0,.07,z,2.55,.02,.13);for(const x of [-1.2,1.2])cube(PADCOL,x,.07,0,.13,.02,1.85)});gl.depthMask(true);
}
const gateOpen={s:0,w:0,n:0,e:0};
function rectU(loc,Y){if(Y)gl.uniform4f(loc,Y.x*U,Y.y*U,Y.a*U,Y.b*U);else gl.uniform4f(loc,-999,-999,0,0)}
const box=(c,Y,y,h)=>cube(c,Y.x*U,y,Y.y*U,Y.a*2*U,h,Y.b*2*U);

function draw(){
  cam.x+=(hero.x-cam.x)*.12;cam.y+=(hero.y-cam.y)*.12;
  camera();bound=null;flash=false;
  gl.viewport(0,0,glc.width,glc.height);gl.clearColor(...SKY,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniformMatrix4fv(LOC.vp,false,vp);gl.uniform3fv(LOC.sky,SKY);gl.uniform2f(LOC.mid,cam.x*U,cam.y*U);
  gl.uniform3f(LOC.ring,FIRE.x*U,FIRE.y*U,reveal<1?(470+reveal*reveal*3000)*U:0);
  rectU(LOC.open0,VILLAGE);rectU(LOC.open1,WOLFZ);rectU(LOC.open2,has('lake')?LAKE:null);
  // zemin
  cube('#dcebf3',W*U/2,-.6,H*U/2,110,1.1,110);
  for(const [x,y,r] of drifts)if(near(x,y))ball('#e3eef5',x*U,-.13,y*U,r*.9,.15,r*.6);
  if(S.phase>0){
    box('#d3dde6',VILLAGE,-.04,.04);
    cube('#c4ced8',GATES.n.x*U,-.015,VILLAGE.y*U,1.7,.03,VILLAGE.b*2*U);
    cube('#c4ced8',VILLAGE.x*U,-.014,GATES.w.y*U,VILLAGE.a*2*U,.03,1.5);
  }
  box('#a9d3e8',LAKE,-.045,.04);
  for(let i=0;i<14;i++){const x=LAKE.x-450+(i*263)%900,y=LAKE.y-470+(i*347)%940;cube('#cdeaf6',x*U,-.02,y*U,1.6,.02,.09)}
  for(const h of HOLES)if(near(h.x,h.y))at(h.x,h.y,0,holeModel);
  for(const p of prints)cube('#b9cfe0',p.x*U,-.01,p.y*U,.22,.04,.3);
  const list=pads();for(const p of list)padDraw(p);
  // sabit nesneler
  for(const [x,y,s] of trees)if(near(x,y))at(x,y,x,()=>tree(s));
  for(const [x,y] of rocks)if(near(x,y))at(x,y,x,()=>{blob(1.1);shape('rock','#8fa3b4',0,.35,0,1,.7,.85);shape('rock','#eef4f7',0,.78,0,.7,.3,.6)});
  at(FIRE.x,FIRE.y,0,campfire);at(FIRE.x-270,FIRE.y-40,0,tent);
  if(S.phase===0||(!has('stall')&&S.pile))at(FIRE.x-130,FIRE.y+70,0,()=>{for(let i=0;i<Math.min(20,S.pile);i++)meatModel((i%3)*.45-.45,.18+Math.floor(i/6)*.28,Math.floor((i%6)/3)*.4)});
  if(S.phase>0){
    fenceDraw(VILLAGE,Object.values(GATES));
    for(const [k,g] of Object.entries(GATES)){
      const usable=openGates().includes(g),someone=usable&&[hero,...hunters].some(o=>dist(o,g)<170);
      gateOpen[k]+=((someone?1:0)-gateOpen[k])*.2;
      if(near(g.x,g.y))at(g.x,g.y,k==='w'||k==='e'?Math.PI/2:0,()=>gate(gateOpen[k]));
    }
    HOUSES.slice(0,townLevel()).forEach((h,i)=>{if(near(h.x,h.y))at(h.x,h.y,0,()=>houseModel(i))});
    if(has('stall'))at(LODGE.x,LODGE.y,0,lodgeModel);
    TOWERS.forEach((t,i)=>{if(S.towers[i]&&near(t.x,t.y))at(t.x,t.y,0,()=>towerModel(i))});
  }
  for(const r of R){
    if(!stallOpen(r))continue;const s=STALL[r],half=stallHalf(r),item=r==='et'?meatModel:fishModel;
    at(s.x,s.y,0,()=>{stallModel(half,r==='et'?'#b3424a':'#3a78a8');const cols=Math.floor(half*2*U/.6);for(let i=0;i<Math.min(cols*2,S.stock[r]);i++)item(-half*U+.35+(i%cols)*.6,1.38,Math.floor(i/cols)*.45-.1)});
    for(let i=0;i<S.clerks[r];i++){const x=s.x+(i-(S.clerks[r]-1)/2)*75,y=s.y-60;at(x,y,0,()=>personModel({x,y,walk:0},'kasiyer',false))}
    if(S.cash[r]>0){const c=cashAt(r);at(c.x,c.y,0,()=>{for(let i=0;i<Math.min(12,Math.ceil(S.cash[r]/20));i++)cube('#f2b61f',(i%2)*.4-.2,.08+Math.floor(i/2)*.14,0,.34,.11,.34)})}
    if(!S.clerks[r]){const p=sellSpot(r);gl.depthMask(false);at(p.x,p.y,0,()=>cyl(manning(r)?'#3fa866':'#e8702a',0,.02,0,1.1,.03));gl.depthMask(true)}
  }
  for(const d of drops)if(near(d.x,d.y)){const j=d.t<.35?Math.sin(d.t/.35*Math.PI)*.6:0;at(d.x,d.y,d.x,()=>{blob(.3);meatModel(0,.2+j,0)})}
  // canlılar
  for(const w of wolves){const go=heading(w);if(!near(w.x,w.y))continue;flash=w.hit>0;at(w.x,w.y,w.ang,()=>wolfModel(w,go));flash=false}
  for(const c of customers){const go=heading(c,c.state===2?undefined:Math.PI);if(near(c.x,c.y))at(c.x,c.y,c.ang,()=>personModel(c,c.kind,go));c.still=!go}
  for(const f of folk){const go=heading(f);if(near(f.x,f.y))at(f.x,f.y,f.ang,()=>personModel(f,f.kind,go))}
  for(const h of hunters){
    const fisher=h.r==='balik',go=heading(h,fisher&&h.t>0?-Math.PI/2:undefined);
    if(!near(h.x,h.y))continue;
    at(h.x,h.y,h.ang,()=>hunterModel(h,fisher?'#1f8a94':'#2f6fb0',fisher?'#4fb8c0':'#5a96cf',go,h.atk/.22));
    stackDraw(h,h.carry,-.66,fisher?fishModel:meatModel)}
  {const foe=hero.atk>0&&wolves.find(w=>dist(w,hero)<190);
    const movingNow=Math.hypot(stick.dx,stick.dy)>.15||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
    heading(hero,foe?Math.atan2(foe.x-hero.x,foe.y-hero.y):undefined);
    if(foe)hero.ang=Math.atan2(foe.x-hero.x,foe.y-hero.y);
    flash=hero.hurt>0;at(hero.x,hero.y,hero.ang,()=>hunterModel(hero,'#e8641e','#f28a3c',movingNow,hero.atk/.22));flash=false;
    stackDraw(hero,S.meat,-.66,meatModel);stackDraw(hero,S.fish,-1.1,fishModel)}
  for(const f of flies){const t=f.t,x=f.a.x+(f.b.x-f.a.x)*t,y=f.a.y+(f.b.y-f.a.y)*t;
    if(f.arrow)at(x,y,Math.atan2(f.b.x-f.a.x,f.b.y-f.a.y),()=>{cube('#5b3a26',0,f.h*(1-t)+.8*t,0,.07,.07,.9);cube('#dfe6ee',0,f.h*(1-t)+.8*t,.5,.16,.1,.2)});
    else (f.fish?fishModel:meatModel)(x*U,1.2+Math.sin(t*Math.PI)*1.6,y*U)}
  for(const p of parts)ball(p.color.length===4?'#ffffff':p.color,p.x*U,.8,p.y*U,.1,undefined,undefined,1,.7);

  // ---------- ekran üstü yazılar ----------
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,VW,VH);
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<60;i++){const x=(i*137.5+Math.sin(T+i)*18+T*8)%VW,y=(i*89+T*(22+i%5*7))%VH;ctx.beginPath();ctx.arc(x,y,1+i%3*.7,0,7);ctx.fill()}
  for(const p of list){badge(p.x,p.y,1.1,p.label,'#1b2a44');badge(p.x,p.y,.2,p.unit+' '+p.need,'#c2571a')}
  if(S.phase===0&&S.pile)badge(FIRE.x-130,FIRE.y+110,0,S.pile+'/20');
  for(const r of R){
    if(!stallOpen(r))continue;const s=STALL[r];badge(s.x,s.y-110,3.8,(r==='et'?'🥩 ':'🐟 ')+S.stock[r]);
    if(S.cash[r]>0){const c=cashAt(r);badge(c.x,c.y+40,0,'🪙 '+S.cash[r])}
    if(!S.clerks[r]&&!manning(r)&&S.stock[r]){const p=sellSpot(r);badge(p.x,p.y,.3,'Sat','#c2571a')}
  }
  if(S.phase>=2&&has('stall'))badge(LODGE.x,LODGE.y,4.4,'Avcı kulübesi','#1b2a44');
  if(hero.fishing>0){const p=proj(hero.x,hero.y,3.2);ctx.fillStyle='#1b2a44';ctx.fillRect(p.x-23,p.y-4,46,7);ctx.fillStyle='#38bdf8';ctx.fillRect(p.x-22,p.y-3,44*hero.fishing/1.2,5)}
  if(S.phase>=2)for(const [x,y,t] of [[3400,2100,'🐻 Ayı bölgesi yakında'],[2100,800,'🐯 Kaplan bölgesi yakında']])if(near(x,y))badge(x,y,1,t,'#1b2a44');
  for(const w of wolves)if(w.hp<w.max&&near(w.x,w.y)){const p=proj(w.x,w.y,2.1);ctx.fillStyle='#1b2a44';ctx.fillRect(p.x-23,p.y-4,46,7);ctx.fillStyle='#e5484d';ctx.fillRect(p.x-22,p.y-3,44*Math.max(0,w.hp)/w.max,5)}
  for(const c of customers)if(c.state!==2&&c.front)badge(c.x,c.y,3,(c.r==='et'?'🥩×':'🐟×')+c.want);
  for(const t of texts)badge(t.x,t.y,3.2+(1.6-t.life),t.t);
  const goal=goalPoint();
  if(goal&&dist(hero,goal)>220){const to=S.phase>0?route(hero,goal):goal,a=Math.atan2(to.y-hero.y,to.x-hero.x),p=proj(hero.x+Math.cos(a)*190,hero.y+Math.sin(a)*190,.2),q=proj(hero.x+Math.cos(a)*240,hero.y+Math.sin(a)*240,.2);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x));ctx.fillStyle='#e8702a';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-11,-14);ctx.lineTo(-4,0);ctx.lineTo(-11,14);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()}
  if(stick.id!==null){ctx.lineWidth=3;ctx.strokeStyle='rgba(27,42,68,.35)';ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.arc(stick.x,stick.y,55,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(232,112,42,.85)';ctx.beginPath();ctx.arc(stick.x+(stick.sx||0)*55,stick.y+(stick.sy||0)*55,24,0,7);ctx.fill()}
}
