// Basit sesler
'use strict';
let actx=null,muted=false;try{muted=localStorage.getItem('snowwar.ses')==='0'}catch(e){}
function sesAc(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
const SES={hit:['triangle',170,55,.1,.14],pick:['sine',420,700,.08,.07],sell:['sine',560,860,.07,.05],money:['triangle',780,1260,.1,.07],up:['triangle',440,880,.34,.1],kill:['sawtooth',140,42,.2,.08]};
function ses(n){
  if(muted||!actx)return;const [type,a,b,d,v]=SES[n],t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
  o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.005,t+d);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+d+.02);
}
