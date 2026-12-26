// The sounds and music made for the Unreal version, played with the same pitches and volumes.
let ctx, out={}, bank={}, song, wanted=''; export const volume={ master:.8, fx:.9, music:.6 };
const TAKES={ block:3, break:1, charged:1, count:1, fall:1, go:1, hit:3, matchlost:1, matchwon:1, menuback:1, menumove:1, menuselect:1, parry:2, roundlost:1, roundwon:1, step:4, swing:3 }, SONGS={ duel:46.08, title:57.6 }; // how many versions of each sound there are; how long each piece is before it starts again
const load=async file => { const r=await fetch(new URL('../sounds/'+file,import.meta.url)); if (!r.ok) throw Error(file); return ctx.decodeAudioData(await r.arrayBuffer()); };
export function wake() { // browsers only allow sound after a click or key press
  if (!ctx) { const A=window.AudioContext||window.webkitAudioContext; if (!A) return; ctx=new A(); const c=ctx.createDynamicsCompressor(); c.connect(ctx.destination); for (const k of ['fx','music']) { out[k]=ctx.createGain(); out[k].connect(c); } level();
    for (const k in TAKES) { bank[k]=[]; for (let i=1;i<=TAKES[k];i++) load(k+i+'.flac').then(b => bank[k].push(b)).catch(() => {}); }
    for (const k in SONGS) load(`music-${k}.mp3`).then(b => { bank[k]=b; music(wanted); }).catch(() => {});
    document.addEventListener('visibilitychange',() => document.hidden?ctx.suspend():ctx.resume()); }
  if (ctx.state==='suspended'&&!document.hidden) ctx.resume(); }
export function level() { if (!ctx) return; out.fx.gain.value=volume.master*volume.fx; out.music.gain.value=volume.master*volume.music; }
// pitch 1 is as recorded. Every play is up to 5% higher or lower, unless exact is set.
export function play(name, { pitch=1, loud=1, exact }={}) {
  const b=bank[name]; if (!b?.length||ctx.state!=='running'||document.hidden) return;
  const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b[Math.floor(Math.random()*b.length)]; s.playbackRate.value=pitch*(exact?1:.95+Math.random()*.1); g.gain.value=loud; s.connect(g).connect(out.fx); s.start(); }
export function music(name) {
  wanted=name; if (!ctx||!bank[name]||song?.name===name) return; const t=ctx.currentTime;
  if (song) { song.g.gain.setTargetAtTime(0,t,.25); song.s.stop(t+1.5); }
  const s=ctx.createBufferSource(), g=ctx.createGain(), b=bank[name]; s.buffer=b; s.loop=true; s.loopEnd=Math.min(b.duration,SONGS[name]); g.gain.setValueAtTime(.0001,t); g.gain.setTargetAtTime(1,t,.4); s.connect(g).connect(out.music); s.start(); song={ name, s, g }; }
