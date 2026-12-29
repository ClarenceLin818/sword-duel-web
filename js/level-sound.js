// What a level sounds like where the player stands: loops that belong to a place, single sounds from somewhere near, and a short phrase of music now and then. Only for the ears: it never touches the fight.
// Asked for by Clarence, 29 Dec 2026: every part of a level has its own background sound, and four to six short phrases that play at moments and stop when an enemy notices the player. Full music is only for bosses (music.js).
// No loop is a long breath of noise: Clarence heard one as the waves of the sea. What has a sound of its own (a bell, a crow) is never in a loop, but comes at odd times, so that nothing is heard to come round again.
// PLAN of a level. loops: seconds: its length. at: places [x, z, near, far]: full within near metres, silent from far on. single: any one of files, every [least, most] seconds, heard in parts, or from: one place that it always comes from.
// parts: the first whose test fits is where the player is. phrases: which part has which.
export const PLANS={ castle:{
  parts:[['arena',(x,z) => x>271],['castle',(x,z) => x>187],['mountain',(x,z) => z<-9&&x>84],['bamboo',(x,z) => z>10.5&&x>94&&x<142],['town',x => x>100],['bridge',x => x>62],['village',() => true]],
  loops:{
    insects:{ seconds:32, loud:.5, at:[[24,-16,16,40],[27,17,15,38],[118,22,16,34],[86,-40,12,30],[165,-72,18,40]] },
    stream:{ seconds:20, loud:.3, at:[[72,-9,5,24],[72,0,5,24],[72,9,5,24]] },
    torches:{ seconds:20, loud:.30, at:[[52,3,1.5,10],[206,0,1.5,12],[254,0,3,16]] } },
  singles:[
    { files:['bell'], every:[45,80], loud:.62, from:[320,0], reach:400 },
    { files:['crow1','crow2'], every:[22,48], loud:.32, parts:['village','bridge','mountain'] }, { files:['kite1'], every:[35,70], loud:.30, parts:['village','bridge','town','castle'] },
    { files:['chime1','chime2','chime3'], every:[7,17], loud:.30, parts:['town','village'] }, { files:['watchman1'], every:[28,55], loud:.38, parts:['town'] },
    { files:['bamboo1','bamboo2','bamboo3'], every:[4,11], loud:.42, parts:['bamboo'] }, { files:['canes1','canes2'], every:[9,20], loud:.42, parts:['bamboo'] }, { files:['bamboo2'], every:[18,32], loud:.30, parts:['village'] },
    { files:['owl1'], every:[20,40], loud:.40, parts:['mountain'] }, { files:['charms1','charms2'], every:[6,14], loud:.44, from:[111,-97], reach:34 },
    { files:['banner1','banner2'], every:[5,13], loud:.34, parts:['castle'] }, { files:['drum1','drum2'], every:[16,30], loud:.60, parts:['castle'] } ],
  phrases:{ village:'village', bridge:'bridge', town:'town', bamboo:'bamboo', mountain:'mountain', castle:'castle' } } };
// after: seconds in a new part before its phrase. rest: at least this long between any two phrases. again: before the same part has its phrase once more.
export const RULES={ after:[2,5], rest:20, again:[90,180], fade:.35, loud:1.15 };
export const partAt=(plan, x, z) => plan.parts.find(([,is]) => is(x,z))[0];
const near=(L, x, z) => Math.max(...L.at.map(([a,b,r,far]) => { const k=Math.min(1,Math.max(0,(far-Math.hypot(x-a,z-b))/(far-r))); return k*k; }));
const PAD=.5, some=([a,b]) => a+Math.random()*(b-a), any=a => a[Math.floor(Math.random()*a.length)]; // PAD: each loop's file has half a second of its other end on both sides
// noise and tune: where the sounds and the phrases go. folder: a URL. rest: see RULES; a listening page may be less patient.
export function levelSound(ctx, noise, tune, folder, { rest=RULES.rest, onPhrase }={}) {
  const bank={}, all=ctx.createGain(); let plan=null, loops={}, due=[], part='', known=new Set(), wish=0, last=-99, playing=null; all.connect(noise);
  const get=name => { const b=bank[name]??={}; if (!b.buffer&&!(b.wait>ctx.currentTime)) { b.wait=ctx.currentTime+20; fetch(new URL(name+'.mp3',folder)).then(r => { if (!r.ok) throw Error(name); return r.arrayBuffer(); }).then(d => ctx.decodeAudioData(d)).then(d => { b.buffer=d; }).catch(() => {}); } return b.buffer; }; // what couldn't be loaded is asked for again a while later
  const one=(name, loud, pan=0) => { const b=get(name); if (!b) return false; const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; s.playbackRate.value=.96+Math.random()*.08; g.gain.value=loud; let to=g; if (ctx.createStereoPanner) { to=ctx.createStereoPanner(); to.pan.value=pan; g.connect(to); } s.connect(g); to.connect(all); s.start(); return true; };
  const hush=(slow=RULES.fade) => { if (!playing) return; const t=ctx.currentTime, p=playing; playing=null; p.g.gain.setTargetAtTime(0,t,slow); p.s.stop(t+slow*7); last=t; onPhrase?.(''); };
  const phrase=name => { const b=get('phrase-'+name); if (!b) return false; hush(.15); const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; g.gain.value=RULES.loud; s.connect(g).connect(tune); s.start(); const mine=playing={ s, g, name }; s.onended=() => { if (playing===mine) { playing=null; last=ctx.currentTime; onPhrase?.(''); } }; onPhrase?.(name); return true; };
  const stop=() => { hush(.1); const t=ctx.currentTime; for (const k in loops) { loops[k].g.gain.setTargetAtTime(0,t,.2); loops[k].s.stop(t+1.5); } loops={}; plan=null; part=''; };
  return { stop, phrase, single:(name, loud=.5) => one(name,loud), get part() { return part; }, get playing() { return playing?.name||''; },
    // Called every frame. me: { x, z, yaw } the player, yaw as in the fight. noticed: an enemy is after one of the players. boss: a boss fight is on, so all of this is silent. quiet: the menu is open.
    frame(id, me, { noticed=false, boss=false, quiet=false }={}) {
      if (!PLANS[id]) { if (plan) stop(); return; } const t=ctx.currentTime;
      if (plan!==PLANS[id]) { stop(); plan=PLANS[id]; known=new Set(); last=-99; due=plan.singles.map(o => t+some(o.every)*Math.random()); }
      all.gain.setTargetAtTime(boss?0:quiet?.5:1,t,.5); if (boss) { hush(); return; }
      for (const k in plan.loops) { const L=plan.loops[k], v=L.loud*near(L,me.x,me.z); let l=loops[k]; if (!l) { if (!v) continue; const b=get('bed-'+k); if (!b) continue; const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; s.loop=true; s.loopStart=PAD; s.loopEnd=PAD+L.seconds; g.gain.value=0; s.connect(g).connect(all); s.start(t,PAD+Math.random()*L.seconds); l=loops[k]={ s, g, v:0 }; }
        if (Math.abs(l.v-v)>.004||!v&&l.v) l.g.gain.setTargetAtTime(l.v=v,t,.4); }
      const now=partAt(plan,me.x,me.z);
      plan.singles.forEach((o,i) => { if (t<due[i]) return; due[i]=t+some(o.every); let v=o.loud, pan=Math.random()*1.4-.7;
        if (o.from) { const dx=o.from[0]-me.x, dz=o.from[1]-me.z, d=Math.hypot(dx,dz); v*=Math.max(0,1-d/o.reach)**.7; pan=d<1?0:.7*(dz*Math.sin(me.yaw||0)-dx*Math.cos(me.yaw||0))/d; } else if (!o.parts.includes(now)) { due[i]=t+Math.random()*o.every[0]; return; }
        if (v>.01) one(any(o.files),v*(.75+Math.random()*.25),pan); });
      if (now!==part) { part=now; wish=t+(known.has(now)?some(RULES.again):some(RULES.after)); if (plan.phrases[now]) get('phrase-'+plan.phrases[now]); }
      if (noticed) { hush(); wish=Math.max(wish,t+6); return; }
      if (!playing&&plan.phrases[part]&&t>wish&&t>last+rest&&phrase(plan.phrases[part])) { known.add(part); wish=t+some(RULES.again); }
      if (playing) wish=Math.max(wish,t+RULES.again[0]); } };
}
