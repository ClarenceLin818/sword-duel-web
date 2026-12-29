// What a level sounds like where the player stands: loops that belong to a place, single sounds from somewhere near, and a short phrase of music now and then. Only for the ears: it never touches the fight. Files are in sounds/level.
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
  phrases:{ village:'village', bridge:'bridge', town:'town', bamboo:'bamboo', mountain:'mountain', castle:'castle' } },
// Scout Island. No crackle of campfires and only small waves at the water's edge: Clarence had both taken down before. The bell on the buoy comes from Big Toast's island.
isle:{
  parts:[['arena',x => x>215],['cave',(x,z) => Math.hypot((x-120.7)/19.5,(z-5)/13.5)<1],['cannon',x => x>168],['ridge',x => x>127],['camp',(x,z) => x>52&&x<86&&z>28],['hills',x => x>31],['beach',() => true]],
  loops:{
    surf:{ seconds:24, loud:.34, at:[[-1,32,5,26],[1,18,5,22],[2,50,5,22],[20,64,4,20],[62,79,4,20],[110,88,4,20],[196,34,4,20]] } },
  singles:[
    { files:['buoy1','buoy2'], every:[26,48], loud:.50, from:[222,31], reach:260 },
    { files:['gull1','gull2'], every:[14,34], loud:.30, parts:['beach','cannon','ridge'] }, { files:['bird1','bird2'], every:[8,20], loud:.26, parts:['hills','camp','ridge'] },
    { files:['cup1','cup2'], every:[9,20], loud:.34, from:[69.6,43.6], reach:26 }, { files:['cup1','cup2'], every:[9,20], loud:.34, from:[141.7,37.2], reach:26 },
    { files:['drip1','drip2','drip3'], every:[3,9], loud:.38, parts:['cave'] }, { files:['snore1'], every:[9,16], loud:.50, from:[128.4,3.6], reach:34 },
    { files:['rope1','rope2'], every:[8,18], loud:.34, from:[186.7,29.9], reach:26 }, { files:['banner1','banner2'], every:[9,20], loud:.26, parts:['cannon','ridge'] } ],
  phrases:{ beach:'beach', hills:'hills', camp:'camp', cave:'cave', ridge:'ridge', cannon:'cannon' } },
// Orc Canyon. The drums and the crowd of The Bonepit are heard from the start on and grow with every step.
canyon:{
  parts:[['arena',x => x>232],['den',(x,z) => Math.hypot((x-118)/16,(z+30)/12.5)<1],['tusks',x => x>189],['warcamp',(x,z) => x>150&&z<14],['gullet',x => x>88],['skinners',x => x>54],['ford',() => true]],
  loops:{
    torches:{ seconds:20, loud:.34, at:[[70,6,2,15],[172,0,2,17],[48,0,1,8],[86.4,0,1,8],[109,0,1,8],[151,-3,1,8],[199,0,1,8],[214.6,0,5,12]] },
    flies:{ seconds:16, loud:.16, at:[[63.6,11.2,1.5,9],[66.2,-.4,1.5,8],[162.6,5.4,1.5,9]] } },
  singles:[
    { files:['pit1','pit2'], every:[17,32], loud:.72, from:[266,0], reach:290 },
    { files:['stones1','stones2'], every:[13,30], loud:.34, parts:['ford','skinners','gullet','tusks'] }, { files:['vulture1'], every:[26,55], loud:.26, parts:['ford','gullet','tusks'] }, { files:['hollow1'], every:[18,40], loud:.24, parts:['ford','gullet'] },
    { files:['horn1','horn2'], every:[38,75], loud:.42, from:[172,0], reach:210 }, { files:['charms1','charms2'], every:[6,14], loud:.42, from:[42,-18], reach:22 },
    { files:['chain1','chain2'], every:[8,18], loud:.28, from:[132,4], reach:26 }, { files:['banner1','banner2'], every:[7,16], loud:.30, parts:['warcamp','tusks'] },
    { files:['drip1','drip3'], every:[5,13], loud:.34, parts:['den'] }, { files:['growl1','growl2'], every:[7,15], loud:.46, from:[123.5,-31.5], reach:32 } ],
  phrases:{ ford:'ford', skinners:'skinners', gullet:'gullet', den:'den', warcamp:'warcamp', tusks:'tusks' } },
// Kingsbell Road. The great bell of the square is heard from the fields on.
kingdom:{
  parts:[['arena',x => x>265],['tower',(x,z) => Math.hypot(x-126,z-31)<14.5],['garden',(x,z) => x>207&&z>12.2],['terrace',x => x>177],['lists',x => x>124],['village',x => x>64],['fields',() => true]],
  loops:{
    stream:{ seconds:20, loud:.28, at:[[59,-9,5,20],[59,0,5,20],[59,9,5,20]] },
    torches:{ seconds:20, loud:.30, at:[[76,-4,1.5,13],[205,0,1.5,14]] },
    bees:{ seconds:16, loud:.18, at:[[217.4,20,3,9],[12,9,3,11]] } },
  singles:[
    { files:['kingsbell'], every:[42,75], loud:.60, from:[337,0], reach:400 },
    { files:['lark1','lark2'], every:[8,20], loud:.24, parts:['fields'] }, { files:['sheep1','sheep2'], every:[14,32], loud:.26, parts:['fields'] }, { files:['mill1'], every:[7,14], loud:.42, from:[13,-18.6], reach:32 },
    { files:['rooster1'], every:[40,80], loud:.26, parts:['village'] }, { files:['dove1','dove2'], every:[9,22], loud:.28, parts:['village','garden','terrace'] },
    { files:['smith1','smith2'], every:[7,17], loud:.36, from:[204,-14], reach:62 }, { files:['horse1'], every:[10,22], loud:.36, from:[158,11], reach:32 },
    { files:['banner1','banner2'], every:[7,16], loud:.30, parts:['lists','terrace'] }, { files:['spark1','spark2'], every:[8,17], loud:.32, parts:['tower'] } ],
  phrases:{ fields:'fields', village:'market', tower:'tower', lists:'lists', garden:'garden', terrace:'vow' } } };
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
