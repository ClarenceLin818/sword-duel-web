// What a moment in a fight sounds like, and how it shakes the picture: every event of the rules comes through here once.
// It also keeps the music, the crowd and the sounds of the place up to date.
import { heard } from '../rules/effects.js';
import { lookOf } from '../rules/chests.js';
import { RULES, ARMS, FLOORS, MAP_IDS, THROW, IMPACT, height, lead } from '../rules/sim.js';
import { erupted, pace } from '../engines/boss.js';
import { BOSSES } from '../engines/bosses.js';
import { gotten } from '../engines/boss-levels.js';
import { TELEPORT } from '../rules/run.js';
import { CHEER } from '../drawing/crowd.js';
import { MAPS } from './settings.js';
import * as sound from '../sound/audio.js';
import { PIECES, scene } from '../sound/music.js';
import { gained } from './souls-bar.js';

export function createEventSounds({ G, view, input, getUi }) {
  const settings=G.S;
  const solo=(kit, move, t) => { const w=kit?.solo?.[move]; return !!w&&t>w[0]&&t<w[1]; }; // see solo in boss.js
  const jar=(what,suffered) => { const n=suffered?1:0; view.bump(IMPACT.shake[what][n],IMPACT.dip[what][n]); };
  // What only happens on Scout Island and in Orc Canyon.
  const onIsland=e => { const s=G.sim.s, f=s.f[e.by], own=e.by===G.me; // own: this player did it, and not a friend
    if (e.kind==='sip') { const g=sound.play('drink',{ exact:true }); if (own) G.gulps=g; }
    if (e.kind==='spare'&&own) { G.gulps?.gain.setTargetAtTime(0,G.gulps.context.currentTime,.03); G.gulps=null; }
    if (e.kind==='healed') { sound.play('heal',{ exact:true }); view.spark('heal',f,f); }
    if (e.kind==='portal') { for (const [t,name,pitch,loud] of OPENS) soon(t,name,{ pitch, loud }); view.rumble(.7,1.2); }
    if (e.kind==='through') { input.locked=false; for (const [t,name,pitch,loud] of AWAY) for (let n=0;n<G.sim.crew.length;n++) sounded(t+n*TELEPORT.each,name,{ pitch:pitch*(1+.06*n), loud, exact:true }); }
    if (e.kind==='bonk') {
      sound.play('bonk',{ loud:1.25 }); soon(.35,'heal',{ pitch:1.25, loud:.8, exact:true }); view.bonk(e.vs); view.bump(e.vs===G.me?1.2:own?.7:.3);
      if (e.vs===G.me) getUi().shout(`You’re back up|${G.nameOf(e.by)} brought you back`,2.2); }
    if (e.kind==='open') sound.play(lookOf(G.sim.stock[e.chest].spot,G.sim.road).sound,{ exact:true });
    if (e.kind==='found') {
      view.spark('heal',f,f);
      if (e.boon&&own) {
        sound.play('swing',{ pitch:1.4, loud:.6 }); if (G.boss) G.given[BOSSES[G.who].name]='taken';
        getUi().shout(gotten(e.what,a => getUi().key(a),G.sim),G.boss?2.2:3.2); } }
    if (e.kind==='boon'&&own) sound.play('fall',{ pitch:1.5, loud:.6 });
    if (e.kind==='lever') {
      sound.play('woodblock',{ pitch:.6, loud:1.2 }); sound.play('crack',{ pitch:.7, loud:.8 }); view.bump(own?.8:0);
      if (e.bridge) for (let i=1;i<9;i++) soon(i*.55,'crack',{ pitch:.5+.04*(i%3), loud:.35 }); }
    // Kingsbell Road: the drawbridge comes down, the castle's doors groan and give way step by step, and Sir Brightmane is beaten.
    if (e.kind==='thump') { sound.play('slam',{ pitch:.6, loud:1.2 }); sound.play('woodblock',{ pitch:.4 }); view.bump(1.2); }
    if (e.kind==='shuts') { soon(.1,'crack',{ pitch:.45, loud:.7 }); soon(1.45,'slam',{ pitch:.5, loud:1.1 }); soon(1.5,'woodblock',{ pitch:.35, loud:1 }); }
    if (e.kind==='doors') {
      for (const [t,name,pitch,loud] of G.land.walks?GATE:DOORS) soon(t,name,{ pitch, loud }); view.rumble(.5,G.land.walks?6:9);
      if (own) { input.locked=false; input.yaw=Math.PI/2; input.pitch=.1; } }
    if (e.kind==='crown') { input.locked=false; input.yaw=Math.PI/2; for (const [t,name,pitch,loud] of [CROWN,CROWN2,CROWN3][e.again||0]) soon(t,name,{ pitch, loud }); }
    if (e.kind==='act') {
      view.snap=true; input.clear(); if (e.act===1) { input.yaw=G.me===e.by?-Math.PI/2:Math.PI/2; input.pitch=-.1; }
      if (e.act===2) { for (const t of [0,1,2]) soon(t,'count',{ exact:true, loud:1 }); soon(3,'go',{ exact:true, loud:1 }); } }
    if (e.kind==='roar') { sound.play('roar',{ exact:true, pitch:[1.05,.9,1.18,.98][G.sim.playerAt?.(e.by)]||1 }); view.bump(1.3); }
    if (['descend','loot','haul','drops'].includes(e.kind)) for (const [t,name,pitch,loud] of REAPS[e.kind]) soon(t,name,{ pitch, loud });
    if (e.kind==='vow') sound.play(e.vow===1?'raise':'step',{ loud:.8 });
    if (e.kind==='freed') { view.bump(1.2); setTimeout(() => { if (!sound.endingPlays()) sound.play('matchwon',{ exact:true }); },700); }
    if (e.kind==='raise') sound.play('swing',{ pitch:1.5, loud:.4 });
    if (e.kind==='blast') {
      sound.play('shotgun'); sound.hush(); if (own&&!G.sim.god) cues.push({ at:s.now+.55, by:e.by, gun:true, name:'reload', o:{ exact:true, loud:.7 } });
      view.blast(e.by,f,!!G.sim.god); view.bump(own?2.1:.7*sound.volume.near,own?1.6:0); }
    if (e.kind==='souls'&&own) { gained(e.amount); sound.play('menuselect',{ pitch:1.35, exact:true }); }
    if (e.kind==='level'&&own) { sound.play('heal',{ pitch:1.45, exact:true }); getUi().grew(e.stat); }
    if (e.kind==='click'&&own) { sound.play('dry',{ exact:true }); getUi().empty(e.what); }
    if (e.kind==='dry'&&own) getUi().toast(e.full?'You’re at full health.':'No healing pots left.');
    if (e.kind==='hit'&&e.by&&s.f[e.by].state==='dead') sound.play('fall');
    if (e.kind==='load') { sound.play('step',{ loud:1.6 }); if (own) { input.locked=false; input.yaw=Math.PI/2; input.pitch=.1; } }
    if (e.kind==='fire') {
      if (G.land.ride==='catapult') {
        sound.play('swing',{ pitch:.45, loud:1.6 }); sound.play('woodblock',{ pitch:.45, loud:1.4 }); } else { sound.play('smash',{ pitch:.6, loud:1.3 }); sound.play('slam',{ pitch:.5, loud:1.3 }); }
      view.fired=0; view.bump(own?2.4:sound.volume.near,+own); if (own) input.pitch=-.2; }
    if (e.kind==='sink') { if (e.sea) { sound.play('splash'); view.splash(e.by,f.x,f.z); } }
    if (e.kind==='back'&&own) { view.snap=true; }
    if (e.kind==='land'&&e.hard) { sound.play('slam',{ pitch:1.2, loud:.7 }); view.puff(e.by,f.w); view.bump(own?.9:0,own?1.1:0); }
    if (e.kind==='touchdown') { sound.play('slam',{ pitch:.8 }); view.thud(e.by,f.w); view.bump(own?1.6:.5*sound.volume.near,+own); if (own) G.front(); } };
  const GUNFIRE=['raise','blast','click','found','boon']; // what the Gods' gift brings to a boss fight from the levels
  // Counts the deaths to each boss, but not those to a mini-boss on the way. In a level that waits until the player is back where they begin, which is also when they are asked.
  const reckon=e => {
    if (G.boss) { const { name }=BOSSES[G.who]; if (e.kind==='over') e.by===0?G.beat(name):G.fell(name); if (e.kind==='round') G.regift(); return; }
    if (!G.island) return; const { boss }=G.land; if (e.kind==='hit'&&G.sim.last(e.by)&&!G.sim.stands(e.by)) G.beat(boss);
    if (e.kind==='round'&&e.by===G.me&&G.killer) { const by=G.killer; G.killer=''; G.fell(by); } };
  const happened=e => {
    reckon(e);     if (!G.crew||e.by===G.me||e.vs===G.me) getUi().insp.add(e); const s=G.sim.s, isle=G.island;
    // big: a giant is part of this. gi: which fighter he is. rules: the ones he fights by.
    const gi=isle?s.f[e.by]?.giant?e.by:s.f[e.vs]?.giant?e.vs:0:1, big=isle?gi>0:G.giant, rules=isle&&big?G.sim.judge(gi):G.sim, apart=big?Math.hypot(s.f[gi].x-s.f[G.me].x,s.f[gi].z-s.f[G.me].z):0;
    if (big) view.giantOf[gi]?.happened(isle?{ ...e, by:e.by===gi?1:0 }:e); // What happens between a friend and somebody else is quieter the further away it is.
    if (G.crew) {
      const far=[e.by,e.vs].filter(i => s.f[i]).map(i => i===G.me?0:Math.hypot(s.f[i].x-s.f[G.me].x,s.f[i].z-s.f[G.me].z)),
        d=['ko','round','portal','through'].includes(e.kind)?0:Math.min(...far,99), reach=e.kind==='fire'?90:e.kind==='blast'?45:22;
      if (d>=reach) return; sound.volume.near=Math.min(1,1.25*(1-d/reach)); }
    try { if (isle||G.boss&&GUNFIRE.includes(e.kind)) onIsland(e); sounds(e,s,isle,gi,big,rules,apart); } finally { sound.volume.near=1; } };
  const sounds=(e,s,isle,gi,big,rules,apart) => {
    const other=G.brawl||isle?e.vs??(e.by<0?0:e.by):big?e.by===1?e.who??0:1:1-e.by, a=s.f[G.brawl||isle?Math.max(0,e.by):big?e.by===1?other:e.by:0],
      b=s.f[G.brawl||isle?other:1], mine=e.by===G.me, near=!(G.pair||G.brawl||G.crew)||mine||other===G.me; // other: whoever this happened with. near: false when it is between two others
    const span=Math.hypot(a.x-b.x,a.z-b.z);
    const m=(by,move) => ARMS[s.f[by].w].M[move], pitch=(by,move) => s.f[by].giant?big&&rules.kit?.pitch||.62:Math.min(1.15,Math.max(.8,.4/m(by,'slash1').hit))*(m(by,move)?.heavy?.88:1); // slower weapons sound deeper
    const own=(f,kind) => f.armed&&ARMS[f.w].sounds?.[kind], meets=(kind,by,on) => own(by,kind)||kind!=='hit'&&own(on,kind)||kind; // a wooden weapon sounds of wood, also against metal
    // A swing is heard just before it can hit, so its sound waits, and stays silent if the swing is stopped or turns into the charged attack.
    const later=(name,after,o) => { if (after!=null) cues.push({ at:s.now+after, by:e.by, move:e.move, name, o:{ ...o, loud:(o?.loud??1)*sound.volume.near } }); };
    const at=s.f[e.by], thrown=e.move==='throw', punch=e.move?.startsWith('punch');
    if (e.kind==='swing'&&!thrown&&!m(e.by,e.move)?.turns&&!(big&&e.by===gi&&(rules.kit.M[e.move]?.calls||rules.kit.mute?.includes(e.move)))) {
      const w=m(e.by,e.move); later('swing',(w.ahead??w.hit)/pace(at)-.1-e.since,punch?{ pitch:1.35, loud:.5 }:{ pitch:pitch(e.by,e.move) }); }
    // Once for each time round, the last one the loudest.
    if (e.kind==='whirl') { sound.play('swing',{ pitch:pitch(e.by,e.move)*(.92+.1*e.turn), loud:1.15+.15*e.turn }); if (mine) view.bump(.35); }
    const kit=big&&rules.kit, his=kit&&e.by===gi&&kit.M[e.move];
    if (e.kind==='swing'&&his) {
      for (const h of his.calls?[]:his.hits.slice(1).filter(h => !solo(kit,e.move,h.at))) later('swing',h.at/pace(at)-.1,{ pitch:kit.pitch||.62 });
      { const w=m(e.by,e.move); if (w?.red||w?.yellow) later('charged',(his.alarm??his.hits[0].at)/pace(at)-(w.yellow?lead(w,pace(at)).begins:.4),{ pitch:.8 }); }
      for (const [name,when] of kit.sounds?.[e.move]||[]) later(name,when/pace(at),{ exact:true }); }
    if (e.kind==='ignite') { sound.play('go',{ pitch:.6 }); view.bump(1.2); if (kit.sounds?.ignite) sound.play(kit.sounds.ignite,{ exact:true }); }
    // The shockwave of his rage, louder and harder the nearer he is.
    if (e.kind==='ignite') cues.push({ at:s.now+Math.max(0,kit.clips.ignite.burst-.4), by:e.by, move:'', name:'charged', o:{ pitch:.8, loud:sound.volume.near } });
    if (e.kind==='shock') { const close=Math.max(.3,1-apart/16); sound.play('slam',{ pitch:.5, loud:1.4*close }); sound.play('smash',{ pitch:.55, loud:1.1*close }); view.rumble(2.6*close,1.6); }
    if (e.kind==='tremor') { view.rumble(e.burst?2.6:3.2,1.4); }
    if (e.kind==='lance') view.bump(.7); if (e.kind==='wave') view.bump(.25);
    if (e.kind==='mark') {
      const F=s.f[gi], loud=Math.min(1,Math.sqrt(F.every/.5)); sound.play(kit.cries?.mark||'skymark',{ exact:true, loud:.8*loud });
      later(kit.cries?.falls||'skystrike',kit.M[e.move].falls-.20,{ pitch:.94+.03*(e.spear%3), loud }); }
    if (e.kind==='strike') {
      const F=s.f[gi], me=s.f[G.me]; let d=99; for (let k=0;k<F.marks.length;k+=3) if (F.marks[k]===e.spear) d=Math.min(d,Math.hypot(me.x-F.marks[k+1],me.z-F.marks[k+2]));
      view.bump(1.3*Math.max(.15,1-d/8),.6); }
    if (e.kind==='heal') view.bump(1.4*Math.max(.25,1-apart/14),1);
    // The orc's thrown axe is louder the nearer it is.
    if (['hurl','whirr','bounce','caught'].includes(e.kind)) {
      const o=s.f[gi], q=o.axeT>=0?rules.axeAt(o,o.axeT):o, close=Math.max(.2,1-Math.hypot(q.x-s.f[G.me].x,q.z-s.f[G.me].z)/18);
      if (e.kind==='hurl') sound.play('swing',{ pitch:.5, loud:1.4 }); else sound.play(e.kind,{ exact:e.kind!=='whirr', loud:e.kind==='whirr'?.9*close*close+.1:Math.max(.5,close) });
      if (e.kind==='bounce') view.bump(1.3*close,.6); if (e.kind==='caught') view.bump(.4*close); }
    // The Troll's spear: when it leaves his hand, and when it strikes the ground or the edge of the floor.
    // The Archer's bow has sounds of its own. The Wizard's bolt of fire instead roars when it leaves the staff, and bursts wherever it ends.
    // A kit can say itself how something of his sounds: a list of [name, how].
    const tells=kit?.tells?.(e,at,s.f[G.me],other===G.me||mine)||heard(e,s.f[G.me],other===G.me||mine); for (const [name,o] of tells||[]) sound.play(name,o);
    const fire=!!kit?.fire, cries={ out:'firebolt', ends:'fireburst', ...kit?.cries }, shoots=kit?.shoots, burns=fire&&e.move===kit.fire&&['hit','block','parry'].includes(e.kind);
    if (e.kind==='spear'&&!tells) fire?sound.play(cries.out):shoots?sound.play(shoots[at.move],{ exact:true }):sound.play('swing',s.f[e.by]?.spBig?{ pitch:.66, loud:1.6 }:{ pitch:.85, loud:1.2 });
    if (e.kind==='stuck'&&!tells) {
      const o=rules.point, me=s.f[G.me], close=Math.max(.25,1-Math.hypot(o.x-me.x,o.z-me.z)/14);
      fire?sound.play(cries.ends,{ loud:.8*close }):shoots?sound.play('arrowstick',{ loud:close }):sound.play('woodblock',{ pitch:.75, loud:.7*close }); }
    if (burns) sound.play(cries.ends);
    if (e.kind==='burn'&&kit&&e.move!==kit.fire) { sound.play(cries.ends,{ pitch:1.35, loud:.35 }); if (other===G.me||mine) view.bump(.35); } // a stream that hurts again and again
    if (e.kind==='grab') { sound.play('block',{ pitch:.55, loud:.9 }); view.bump(.7); } if (e.kind==='drop') sound.play('fall'); if (e.kind==='hit'&&e.move==='hold') view.rumble(kit?.hugs?.55:1.1);
    if (e.kind==='swing'&&(e.move==='jumpAttack'||e.move==='spinAttack')) sound.play('charged'); if (e.kind==='swing'&&!big&&e.move==='grab') later('charged',m(e.by,'grab').glint/pace(at)-e.since);
    if (e.kind==='charge') { const w=m(e.by,e.move); later('charged',w.hit/pace(at)-lead(w,pace(at)).begins-RULES.tapHold); later('swing',w.hit/pace(at)-.1-RULES.tapHold,{ pitch:pitch(e.by,e.move) }); }
    // A throw is heard when the weapon leaves the hand, and again when it falls on the floor. If it is stopped before that, it makes no sound.
    if (e.kind==='release') {
      const spins=THROW[at.w]?.spin; sound.play('swing',{ pitch:pitch(e.by,'thrust')*.9, loud:1.2 }); sound.hush();
      air[e.by]=sound.play(spins?'throwspin':'throwspear',{ pitch:(spins?spins/3.9:1)*(1+.2*at.flyK), loud:.8+.4*at.flyK }); }
    if (e.kind==='bonk') { sound.fade(air[e.by]); air[e.by]=null; }
    if (thrown&&['hit','block','parry','miss'].includes(e.kind)) { const k=e.kind==='miss'?e.by:other; sound.fade(air[k]); air[k]=null; } // the whoosh of its flight ends where the flight does
    if (thrown&&['hit','block','parry','miss'].includes(e.kind)&&!(e.kind==='hit'&&s.f[other].stuck)) cues.push({ at:s.now+(e.kind==='miss'&&at.fallY<=.2?THROW.stick.in:THROW.fall), by:e.kind==='miss'?e.by:other, drop:true, name:'knifestick', o:{ pitch:.62, loud:.9*sound.volume.near } }); // it sticks in the floor, unless it stays in whom it killed
    if (e.kind==='pickup') sound.play('swing',{ pitch:1.4, loud:.35 });
    if (e.kind==='return') sound.play('swing',{ pitch:1.7, loud:.3 });
    if (e.kind==='hit'&&e.head) { sound.play('critical',{ pitch:1.35, loud:.55 }); view.bump(.5); if (near) view.headshot(at.x,view.floor(at.x,at.z)+height(at)+.87*(at.giant?G.sim.tall(at):1.9),at.z); }
    if (['dash','roll','jump'].includes(e.kind)) sound.play('swing',{ pitch:1.2, loud:.45 }); if (e.kind==='land') sound.play('step',{ loud:1.6 });
    // A thrown weapon sparks where it struck, not halfway to the thrower.
    if (['hit','block','parry','break'].includes(e.kind)) {
      const leap=e.move==='jumpAttack', sure=e.move==='critical', floored=!big&&e.move==='hold'; if (floored) view.thud(e.by,'quillblade');
      if (!(big&&other===gi&&solo(kit,e.move,s.f[gi].t))) sound.play(floored?'slam':e.kind==='hit'&&leap?'smash':e.kind==='hit'&&sure?'critical':burns?e.kind:meets(e.kind,s.f[other],at),!sure&&(e.kind==='hit'||e.kind==='block')?punch?{ pitch:1.25, loud:.6 }:{ pitch:pitch(other,e.move) }:{ exact:true });
      if (big) {
        const by=e.by===gi, w=Math.atan2(b.x-a.x,b.z-a.z), o=by?Math.max(.6,span-rules.spec.radius):.35, p={ x:a.x+Math.sin(w)*o, z:a.z+Math.cos(w)*o };
        view.spark(e.kind,p,p,e.kind==='hit'&&(sure?2:leap||e.heavy?1:0)); } else if (thrown||span>3) {
          const by=s.f[other], w=thrown?by.flyA:Math.atan2(at.x-by.x,at.z-by.z); view.spark(e.kind,at,{ x:at.x-Math.sin(w)*.7, z:at.z-Math.cos(w)*.7 }); } else view.spark(e.kind,a,b,e.kind==='hit'&&(sure?2:leap?1:0));
      if (e.kind==='hit'&&(leap||sure)) near&&jar(sure?'critical':'jumpHit',mine); else view.bump({ hit:e.heavy?1.6:punch?.4:.9, block:.35, parry:.8, break:1.5 }[e.kind]*(mine&&e.kind!=='parry'?.6:1)*(near?1:.35)); }
    // The weapon on the floor after a jump attack, or after the axe's critical strike. The other player feels the first only from close by.
    if (e.kind==='slam'&&his) { sound.play('slam',{ pitch:.7 }); const round=!!his.hits.at(-1).ring; view.quake(round,gi); view.bump((round?2.2:1.2)*Math.max(.25,1-apart/14),round?1.5:.7); }
    else if (e.kind==='slam') {
      const leap=e.move==='jumpAttack'; sound.play('slam',{ pitch:pitch(e.by,'slash1') }); view.puff(e.by,s.f[e.by].w);
      if (leap&&(mine||(G.pair||G.brawl||isle?Math.hypot(s.f[e.by].x-s.f[G.me].x,s.f[e.by].z-s.f[G.me].z):G.sim.dist())<=IMPACT.slamRange)) jar('slam',!mine); }
    if (e.kind==='pull'&&near) jar('pull',!mine);
    if (e.kind==='ko') {
      sound.play('fall');
      if (e.by>=0) {
        const what=(s.phase==='over'||s.wins[e.side??e.by]>=G.sim.goal?'match':'round')+((G.boss||isle?e.by===0:G.brawl?e.side===G.sim.side(G.me):mine)?'won':'lost');
        const crowded=!!(FLOORS[s.map].walls||FLOORS[s.map].crowd);
        setTimeout(() => { if (!sound.endingPlays()) sound.play(what,{ exact:true, loud:crowded?1.4:1 }); },crowded?1800:700); } }
    if (e.kind==='go') sound.play('go',{ exact:true });
    view.mood.cheer({ go:CHEER.start, hit:e.move==='critical'?CHEER.break:e.heavy?CHEER.heavy:CHEER.hit, parry:CHEER.parry, break:CHEER.break, ko:CHEER.win }[e.kind]||0);
    const loudly={ go:[2,{ loud:.6, after:0 }], hit:e.move==='critical'?[3,{ loud:.8 }]:[e.heavy?2:1], parry:[2], break:[3,{ loud:.7 }], ko:[3,{ after:.15, rank:4 }] }[e.kind];
    if (loudly) sound.cheer(...loudly); if (e.kind==='parry') sound.hush();
    if (e.kind==='map'&&G.mode==='net') { getUi().close(); getUi().toast(G.me?`The host changed the map to ${MAPS[s.map][0]}.`:`Now on ${MAPS[s.map][0]}.`); }
    const first=s.wins.every(w => !w);
    if (e.kind==='round'&&(!isle||e.by===G.me)) { if (G.boss&&first) input.locked=settings.aim==='Locked on'; G.front(); input.foe=G.gripped=-1; if (isle) { view.snap=true; G.relock=settings.aim==='Locked on'; } }
    if (e.kind==='round'&&G.mode==='net'&&(G.again||!isle&&getUi().path[0]==='main'&&first)) { G.again=false; if (getUi().open) getUi().close(); }
  };
  // What is heard while somebody pushes the castle's doors open: seconds after their hands are on them, the sound, how high and how loud.
  const DOORS=[[.1,'woodblock',.45,.9],[.8,'crack',.45,.7],[1.5,'crack',.5,.8],...[...Array(5)].flatMap((_,i) => [[2.3+i*1.4,'crack',.42+.03*(i%2),.8],[2.5+i*1.4,'slam',.45,.35]]),[9.4,'woodblock',.35,1.1],[13.6,'slam',.5,1]],
    GATE=[[.1,'woodblock',.5,.9],[.6,'crack',.48,.7],[1.1,'crack',.52,.8],...[...Array(4)].flatMap((_,i) => [[1.6+i*1.1,'crack',.45+.03*(i%2),.8],[1.8+i*1.1,'slam',.48,.35]]),[6.1,'woodblock',.38,1.1],[8.9,'slam',.52,1]]; // the same for the great gate of the Shogun
  // And while they take the throne, by throne.js: steps, the stab, the throw, the crown on the floor, and the seat.
  const CROWN=[[.25,'step',1,1],[.65,'step',1,1],[1.05,'step',1,1],[1.88,'swing',.9,1.2],[2.05,'critical',1,1.1],[3.0,'swing',1.3,.6],[3.52,'woodblock',1.9,.6],
    [3.8,'step',.8,1],[4.2,'swing',.6,1.4],[4.92,'smash',.8,1],[4.96,'fall',1,.9],[5.55,'woodblock',2.2,.5],[5.9,'step',1,1],[6.25,'step',1,1],[6.55,'step',1,1],
    [7.55,'slam',.55,.8]],
    // The winner walks up and takes the crown off the empty throne, or wears it already. The first player steps down, the winner takes the crown off the floor and drags somebody.
    CROWN2=[...[.2,.55,.9,1.25,1.6,1.95,2.3,2.65,2.95].map(t => [t,'step',1,1]),[3.62,'woodblock',1.9,.6],...CROWN.filter(([t]) => t>5.1)],
    CROWN3=[...[.2,.55,.9,1.25,1.6,1.95,2.3].map(t => [t,'step',1,1]),...CROWN.filter(([t]) => t>5.7).map(([t,...c]) => [t-3.1,...c])],
    REAPS={ descend:[[.5,'woodblock',.7,.4],...[1.2,1.55,1.9,2.25,2.6,2.95,3.3,3.65,4].map(t => [t,'step',.95,1.1])],
      loot:[...[.2,.5,.8,1.1].map(t => [t,'step',1,1]),[1.87,'woodblock',1.9,.6],[3.42,'woodblock',2.2,.5]],
      haul:[...[.1,.55,1,1.45,1.9,2.35,2.8,3.25,3.7].flatMap((t,i) => [[t,'step',.85,1],[t+.05,'swing',.38+.03*(i%2),.5]])], drops:[[.12,'fall',.8,.7]] };
  // The portal: stones come out of the ground and into place, and then it lights up. AWAY: one player is taken away in the light.
  const OPENS=[[.0,'crack',.45,.9],[.12,'slam',.45,.7],...[...Array(6)].map((_,i) => [.35+i*.13,'woodblock',.42+.05*i,.7]),[1.0,'swing',.45,1.3],[1.35,'heal',.6,1.2]],
    AWAY=[[0,'heal',.75,.9],[.25,'swing',.55,.9],[.72,'swing',1.7,.9],[.9,'menuselect',1.9,.5]];
  const sounded=(after, name, o) => { const loud=o.loud; setTimeout(() => sound.play(name,{ ...o, loud }),after*1000); }; // by the clock on the wall, because the fight's own stands still at the end of a map
  const soon=(after, name, o) => cues.push({ at:G.sim.s.now+after, gun:true, name, o:{ ...o, loud:o.loud*sound.volume.near } });
  const air={}; // the whoosh of each fighter's thrown weapon while it flies
  let cues=[], beat=0, burning=false;

  // Once per picture or timer step: sounds that go on or are due now, and the music of the place.
  const update=() => {
    const s=G.sim.s, [fire,since]=G.mode==='title'?[0,0]:erupted(s.f[G.island?G.sim.giant:1]); if (fire&&!burning&&since<.5) { sound.erupt(); view.rumble(2.8,1.6); }
    burning=!!fire; sound.burning(burning&&s.phase==='fight',getUi().open);
    const tune=G.mode==='title'||!(G.boss||G.island)?null:scene(G.sim,G.island); sound.music(G.left?null:tune,getUi().open);
    sound.crowd(G.mode==='title'?'':G.island?G.sim.atTop&&G.land.top:MAP_IDS[s.map],view.mood.level,getUi().open,PIECES[tune?.piece]?.crowd);
    const here=G.mode!=='title'&&G.island&&!G.left&&s.f[G.me];
    sound.place(here?G.land.id:'',here?{ x:here.x, z:here.z, yaw:input.yaw }:null,{ noticed:!!here&&G.sim.chased, boss:!!here&&(!!tune||G.sim.atTop), quiet:getUi().open });
    if (G.mode!=='title') {
      const n=s.phase==='count'?Math.ceil((RULES.count-s.t)/(RULES.count/3)):0; if (n&&n!==beat) sound.play('count',{ exact:true }); beat=n;
      cues=cues.filter(c => {
        if (c.at>s.now+15||s.phase!=='fight') return false; if (s.now<c.at) return true; const f=s.f[c.by];
        if (c.gun) sound.play(c.name,c.o); else if (c.drop) { if (!f.armed) sound.play(c.name,c.o); } else if (f.move===c.move) { sound.play(c.name,c.o); sound.hush(); } return false; }); }
  };
  return { happened, update, forget() { cues=[]; } }; // forget: what was still to be heard, when a lesson begins anew
}
