// All sounds are made on the spot, so there are no sound files. These are stand-ins until the game has real ones.
let ctx, out, noise; export const volume={ master:.8, fx:.9 };
export function wake() { // browsers only allow sound after a click or key press
  if (!ctx) { const A=window.AudioContext||window.webkitAudioContext; if (!A) return; ctx=new A(); out=ctx.createGain(); const c=ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const d=noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
  if (ctx.state==='suspended') ctx.resume(); }
const env=(v,a,d) => { const g=ctx.createGain(), t=ctx.currentTime; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); g.connect(out); return g; };
const hiss=(v,a,d,type,f0,f1,q=1) => { const s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), t=ctx.currentTime; s.buffer=noise; f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+a+d); s.connect(f).connect(env(v,a,d)); s.start(t,Math.random()*.5); s.stop(t+a+d+.05); };
const tone=(v,a,d,type,f0,f1=f0) => { const o=ctx.createOscillator(), t=ctx.currentTime; o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+a+d); o.connect(env(v,a,d)); o.start(t); o.stop(t+a+d+.05); };
const S={
  swing:e => hiss(e.heavy?.3:.18,.07,.14,'bandpass',e.heavy?500:900,e.heavy?1300:2600,1.4),
  dash:() => hiss(.2,.02,.12,'bandpass',700,1700,1.1), roll:() => { hiss(.2,.03,.16,'bandpass',500,1100,1); setTimeout(() => ctx&&hiss(.22,.01,.16,'lowpass',500,160),170); }, jump:() => hiss(.16,.03,.14,'bandpass',500,1300,1.2), land:() => { hiss(.25,.003,.09,'lowpass',700,150); tone(.22,.003,.1,'sine',110,55); },
  glint:() => { tone(.09,.01,.3,'sine',2100,2500); tone(.05,.01,.35,'sine',3150); },
  hit:e => { hiss(.6,.003,e.heavy?.2:.12,'lowpass',1600,200); tone(.7,.003,e.heavy?.28:.16,'sine',e.heavy?130:180,45); },
  block:() => { hiss(.3,.002,.07,'bandpass',2400,1300,2); tone(.3,.002,.13,'triangle',420,330); tone(.15,.002,.1,'square',930,880); },
  parry:() => { hiss(.35,.001,.05,'highpass',5000,3500); [1320,1985,2790,4180].forEach((f,i) => tone(.2/(i+1),.001,.55-i*.09,'triangle',f,f*.995)); },
  break:() => { tone(.5,.004,.5,'sawtooth',300,50); hiss(.45,.004,.4,'lowpass',2400,150); tone(.2,.002,.6,'triangle',700,240); },
  ko:() => { tone(.7,.005,.7,'sine',110,32); hiss(.35,.005,.5,'lowpass',900,80); },
  tick:() => tone(.2,.004,.1,'triangle',440), go:() => tone(.28,.004,.35,'triangle',880), won:() => [523,659,784].forEach((f,i) => setTimeout(() => ctx&&tone(.2,.01,.3,'triangle',f),i*110)), lost:() => [392,330,262].forEach((f,i) => setTimeout(() => ctx&&tone(.2,.01,.35,'triangle',f),i*140)),
};
export function play(name, e={}) { if (!ctx||ctx.state!=='running'||document.hidden) return; out.gain.value=volume.master*volume.fx; if (out.gain.value>0) S[name]?.(e); }
