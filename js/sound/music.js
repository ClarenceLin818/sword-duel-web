// Boss fight music: phase 1 loops until the boss loses half his health; then a build-up that fits after any moment of it, and phase 2 loops until the end.
// Everything is timed on the audio clock, so a busy picture can't make it stumble. Only for the ears: it never touches the fight.
// The music is our own. How it was made is in the project's files (music/source); it is played on CC0 recordings of single notes by Versilian Studios (VSCO 2 CE, VCSL).
import { KITS } from '../definitions/registry.js';
// A boss's kit says which piece is his (music, see boss.js). One without has none.
export const PIECES={ // loops: length of phase 1 and 2 in seconds. rage: how long the boss's rage takes. lead: when phase 1 begins after the intro. again: where phase 1 may begin on another try, in seconds. loud: how loud it is played, if not 1. crowd: how loud the arena's crowd is in his fight, if not 1
  toast:{ loops:[24*240/112,32*240/132], lead:8*60/112, rage:2.4, again:[0,16*240/112] },
  brightmane:{ loops:[20*240/96,24*240/108], lead:8*60/96, rage:2.4, again:[0,4*240/96] },
  chop:{ loops:[20*240/104,28*240/122], lead:8*60/104, rage:2.4, again:[0,8*240/104], loud:1.6, crowd:.45 },
  shogun:{ loops:[20*240/96,32*240/144], lead:8*60/96, rage:3.9, again:[0,10] },
  witch:{ loops:[32*180/112,270*60/304], lead:9*60/112, rage:2.4, again:[0,24*60/112] },
};
const PARTS=['intro','p1','rise','p2','win','lose'], PAD=.5; // each loop file has half a second of its other end on both sides
export function bossMusic(ctx, out, folder) {
  const bank={}; let now=null, boss='', filter=ctx.createBiquadFilter(), calm=ctx.createGain(); filter.type='lowpass'; filter.frequency.value=20000; filter.connect(calm).connect(out);
  const load=name => bank[name]??=Promise.all(PARTS.map(async k => { const r=await fetch(new URL(`${name}-${k}.mp3`,folder)); if (!r.ok) throw Error(k); return [k,await ctx.decodeAudioData(await r.arrayBuffer())]; })).then(Object.fromEntries).catch(e => { delete bank[name]; throw e; });
  const one=(b, at, { loop, from=0, up=0 }={}) => { const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; if (loop) { s.loop=true; s.loopStart=PAD; s.loopEnd=PAD+loop; }
    if (up) { g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(1,at+up); } s.connect(g).connect(filter); s.start(at,(loop?PAD:0)+from); return { s, g, at, from, loop }; };
  const fade=(x, t, slow) => { if (!x) return; x.g.gain.cancelScheduledValues(t); if (x.at>t) { x.s.stop(); return; } x.g.gain.setTargetAtTime(0,t,slow); x.s.stop(t+slow*7); };
  const clear=(t, slow) => { now?.playing.forEach(x => fade(x,t,slow)); };
  return {
    load,
    async start(name, again=false) { boss=name; const mine=now={ phase:0, playing:[], dead:false }, b=await load(name); if (now!==mine) return; const t=ctx.currentTime+.05, P=PIECES[name];
      filter.frequency.cancelScheduledValues(t); filter.frequency.setValueAtTime(20000,t); let from=0, at=t;
      if (again) from=P.again[Math.floor(Math.random()*P.again.length)]; else { mine.playing.push(one(b.intro,t)); at=t+(P.lead??b.intro.duration); }
      mine.playing.push(mine.main=one(b.p1,at,{ loop:P.loops[0], from, up:again?.05:0 })); mine.phase=1; mine.b=b; },
    // the boss is enraged. since: seconds of his rage already gone, when someone sees it late
    rage(since=0) { if (now?.phase!==1) return; const t=ctx.currentTime+.02, P=PIECES[boss], b=now.b; clear(t,.12); now.playing=[]; if (since<.4) now.playing.push(one(b.rise,t)); const at=t+Math.max(0,P.rage-since); now.playing.push(now.main=one(b.p2,at,{ loop:P.loops[1] })); now.phase=2; },
    end(won) { if (!now||now.phase>2) return; if (!now.phase) { this.stop(); return; } const t=ctx.currentTime+.02; if (won) clear(t,.25); else { filter.frequency.setTargetAtTime(300,t,.4); clear(t,.7); }
      const last=ctx.createGain(), s=ctx.createBufferSource(); s.buffer=now.b[won?'win':'lose']; s.connect(last).connect(calm); s.start(t+(won?0:.5)); now={ phase:3, playing:[{ s, g:last, at:t }], b:now.b }; },
    stop(slow=.2) { if (now) clear(ctx.currentTime,slow); now=null; },
    quiet(on) { calm.gain.setTargetAtTime((on?.5:1)*(PIECES[boss]?.loud??1),ctx.currentTime,.1); },
    get ending() { return now?.phase===3; },
  };
}
// What should be heard now, from the state of the fight. null: nothing.
// hot: he is in his second phase, since when in seconds (99: long ago). over: '', 'won' or 'lost'. waits: he hasn't started yet. count: the countdown runs.
export function scene(sim, island) {
  const s=sim.s, at=island?sim.tune??(sim.atTop?sim.giant:0):1, f=s.f[at], piece=at&&f?.giant&&KITS[f.w].music; if (!piece) return null; // tune: a level with more than one boss says itself whose music it is
  const over=island?f.state==='dead'?'won':sim.p.state==='dead'?'lost':'':s.phase==='end'||s.phase==='over'?s.winner===0?'won':'lost':'';
  return { piece, hot:!!f.hot, since:f.state==='ignite'?f.t:99, over, waits:!!island&&!sim.after(at), count:s.phase==='count' }; }
// Keeps a player (bossMusic) in step with scene(), called every frame. Online a fight can be wound back a little, so only a countdown takes phase 2 back to phase 1.
export function follower(player) {
  let at='off', piece='', hot=false; const tried=new Set();
  return w => {
    if (!w) { if (at!=='off') player.stop(); at='off'; return; }
    if (w.over) { if (at==='on') player.end(w.over==='won'); if (at!=='off') at='over'; return; }
    if (at!=='on'||piece!==w.piece||hot&&!w.hot&&w.count) { if (w.waits) return; piece=w.piece; hot=false; at='on'; Promise.resolve(player.start(piece,tried.has(piece))).catch(() => {}); tried.add(piece); }
    if (w.hot) { hot=true; player.rage(w.since); } };
}
