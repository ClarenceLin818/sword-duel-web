// The Scout, an opponent for practice: a fighter's size, little health and posture, and a stick. He has a combo of three blows, a block and a parry, and nothing
// else, while the player keeps every move. Asked for by Clarence: he dies from three basic hits, and one parry breaks his posture.
import { NUMBERS } from './numbers.js';
import { Sim, ARMS, RULES, RIPOSTE, IMPACT, ATTACKS, CHARGES, DASH, MOBILE, STEP, fighter } from './sim.js';
import { mark } from './attack-types.js';
import { EXTRA, curve } from './moves.js';
import { ASIDE } from './scout-moves.js';
import { BLADES, CLEARS, STRIKES } from './blades.js';
import { VARIANTS, classOf } from './weapon-classes.js';
import { joins } from './registry.js';

export const SCOUT={
  ...NUMBERS.scout, // his health, posture and damage, see there
  id:'scout', arm:'stick', meets:.12, look:'scout', // id: as in his card (catalog.js). look: his name in LOOKS (registry.js)
  // riposte: from how far his first blow after a parry reaches without help. lunge: how much further it may step then, more than the fighters', because the stick is short: a parry guarantees a hit.
  // His three blows. reach: the furthest distance between the two at contact, without the step of the attack. clears: as JUMP_CLEARS in sim.js.
  reach:[1.60,1.74,1.84], clears:[[.26,.48],[.24,.48],[.31,.44]],
  riposte:2.03, lunge:1.10, weight:{ hit:.08, block:.03, push:[.20,.30] },
  sounds:{ hit:'woodhit', block:'woodblock', parry:'woodparry' } }; // instead of the metal ones: hit when it strikes someone, the others whenever it meets a weapon
// Makes a weapon that has only a combo out of a spec like the one above: slash1, slash2 and so on, as many as the spec has damages for. Its clips are called after it, as in stick_slash1.
// blow: the kind of weapon whose reactions it causes. as: for a clip that isn't one of the usual three blows, the one of them it hurts like.
// charge: { damage, cost, reach, clears } if holding attack charges it, with a clip for each of CHARGES. grab: see Tosses in blocks.js, with the clips grab and hold; lunge: how far he steps for it.
// Somebody like the Scout with a weapon of a class, see weapon-classes.js: its weight, sound and how it hurts come from there. How far each blow reaches, which jumps clear it and from how far his answer to a parry lands are worked out from his clips and the length of his weapon (tools/blades.mjs), not written down.
const BODY=.35, ARRIVES=.05; // metres from the middle of whoever is hit to where the weapon meets them; how much nearer than its full reach a blow after a parry has to bring him
export const carrying=(variant, spec) => { const C=classOf(variant), of=BLADES[spec.arm]||{}, reach=spec.damage.map((_,i) => +(Math.max(0,...(of['slash'+(i+1)]||[]).map(r => r[3]))/100+BODY).toFixed(2));
  return { ...spec, variant, weight:VARIANTS[variant].weight, sounds:C.sounds||undefined, blow:C.hurts, reach, clears:spec.damage.map((_,i) => CLEARS[spec.arm]?.['slash'+(i+1)]??null), meets:C.meets, riposte:+(reach[0]+EXTRA[spec.arm+'_slash1'].ch.root.at(-1)[1]-ARRIVES).toFixed(2) }; };
// How far away somebody should stand as this blow lands. meets in his numbers: so many metres beyond the middle of the part that strikes, see weapon-classes.js; it comes from the class, or stands in his spec if his weapon has none yet.
const meet=(spec, mv) => spec.meets==null||STRIKES[spec.arm]?.[mv]==null?undefined:+(STRIKES[spec.arm][mv]+spec.meets).toFixed(2);
export const armWith=spec => { const id=spec.arm; RIPOSTE.reach[id]=spec.riposte; for (const k in spec.weight) IMPACT.weight[k][id]=spec.weight[k];
  const A=ARMS[id]={ id, type:id, blow:spec.blow||'sword', speed:1, parried:spec.parried, sounds:spec.sounds, M:Object.fromEntries(spec.damage.map((_,i) => { const mv='slash'+(i+1), c=EXTRA[id+'_'+mv], blade=BLADES[id]?.[mv]||null, edge=Math.asin(RULES.radius/spec.reach[i]), at=blade?blade.map(r => Math.atan2(r[2],r[3])):[0];
  return [mv,{ clip:id+'_'+mv, speed:1, hit:c.hit, end:c.end, chain:c.chain, guard:c.guard, total:c.total, next:i<spec.damage.length-1?'slash'+(i+2):null, as:c.as, damage:spec.damage[i], posture:spec.cost[i], reach:spec.reach[i], meets:meet(spec,mv), near:0, travel:spec.reach[i]+c.ch.root.at(-1)[1],
    parry:c.side, heavy:!!c.heavy, clears:spec.clears[i], root:c.ch.root, blade, arc:[Math.min(...at)-edge,Math.max(...at)+edge] }]; })) };
  const special=(mv, more) => { const c=EXTRA[id+'_'+mv]; return A.M[mv]={ clip:id+'_'+mv, speed:1, hit:c.hit, end:c.end, chain:null, guard:c.guard, total:c.total, glint:c.glint, next:null, near:0, parry:c.side, heavy:true, clears:null, root:c.ch.root, blade:null, arc:[-.35,.35], ...more }; }, { charge, grab }=spec;
  if (charge) for (const mv of CHARGES) { const { damage, cost, reach, clears }=charge, m=special(mv,{ damage, posture:cost, reach, clears }), edge=Math.asin(RULES.radius/reach); m.blade=BLADES[id]?.[mv]||null; if (m.blade) { const a=m.blade.map(r => Math.atan2(r[2],r[3])); m.arc=[Math.min(...a)-edge,Math.max(...a)+edge]; } m.travel=reach+m.root.at(-1)[1]; }
  if (grab) { special('grab',{ damage:0, posture:0, reach:grab.reach, still:true, travel:grab.reach+grab.lunge }); special('hold',{ damage:grab.damage, posture:0, reach:0, travel:0, sure:true, still:true }); }
  // Of which type each of them is, see attack-types.js: the blow that ends his combo can be a heavy one, holding attack is a charged attack.
  for (const mv in A.M) mark(A.M[mv],mv,mv==='grab'||mv==='hold'?mv:CHARGES.includes(mv)?'charged':'combo'); return A; };
armWith(SCOUT);

const BASIC=ATTACKS.slice(0,3);
// A jump attack takes as much from a mob as this many basic hits, so that one alone doesn't beat him. Chosen by Clarence, after playtesters found it too strong against mobs.
// How somebody whose weapon has meets keeps his distance. Until this share of the wind-up he judges it, then he goes through with it, so that whoever runs in under the blow or away from it in time has got out of it. back: how far he gives way at most, in metres. set: how long before the hit he stands.
export const SPACING={ judges:.62, back:.80, set:.03 };
export const LEAP=2, leapt=(m, basic) => ({ ...m, damage:Math.min(m.damage,LEAP*basic), near:0 });
// He is always fighter 1. mob, most and brim are part of the state: which opponent it is, and his full health and posture.
export class ScoutSim extends Sim {
  get spec() { return SCOUT; } // a variant of him brings its own
  begin(weapons, map) { super.begin([weapons[0],0],map); this.s.f=this.lineup([weapons[0],0]); }
  lineup(weapons) { const [you]=super.lineup(weapons), w=this.spec.arm; return [you,{ ...fighter(1,w,this.s.map), mob:this.spec.id, health:this.spec.health, most:this.spec.health, brim:this.spec.posture }]; }
  full(f) { return f.mob?f.brim:super.full(f); }
  weak(f) { return f.mob?f.health<f.most*RULES.hurtBelow/RULES.health:super.weak(f); }
  look(i) { return i?this.spec.look:0; }
  owner(i) { return i?-1:0; } // he never changes his weapon
  blow(f, move) { const m=super.blow(f,move); if (f.mob) return m; if (move==='jumpAttack') return leapt(m,this.spec.basic); return BASIC.includes(move)?{ ...m, damage:this.spec.basic, posture:Math.min(m.posture,this.spec.dent), near:0 }:m; }
  // stray: how much further forward (or, below 0, back) he has gone in this attack than his clip is drawn; strays: how much it is to be when the blow lands. The view needs both for his feet.
  start(f, move) { super.start(f,move); if (f.mob) f.stray=f.strays=0; }
  spaced(f, foe, step) {
    const m=this.move(f), at=f.mob&&m.meets; if (!at) return super.spaced(f,foe,step); const left=m.hit-SPACING.set-f.t, way=curve(m.root,m.hit)-curve(m.root,f.t)+step;
    if (f.t<=m.hit*SPACING.judges&&foe.state!=='dead'&&Math.cos(this.toward(f,foe)-f.face)>Math.SQRT1_2) f.strays=Math.min(0,Math.max(-SPACING.back-way,this.dist()-at-way)+f.stray);
    const more=left>STEP?(f.strays-f.stray)*Math.min(1,f.t/.08)*STEP/left:f.landed?0:f.strays-f.stray; f.stray+=more; return step+more; }
  // While he winds up, nobody walks or runs in under his weapon: their own way towards him ends where it needs them, with the steps he still has to take. A dash, a roll or a jump still gets past.
  separate() { const [p,f]=this.s.f, at=f.mob&&f.state==='attack'&&!f.landed&&this.move(f).meets;
    if (at&&f.t<=this.move(f).hit+STEP&&!MOBILE[p.state]&&p.state!=='dead') { const d=this.dist()||.001, x=(p.x-f.x)/d, z=(p.z-f.z)/d, way=curve(this.move(f).root,this.move(f).hit)-f.rootWas, over=Math.min(at+Math.max(0,way+f.strays-f.stray)-d,-(p.vx*x+p.vz*z)*STEP); if (over>0) { p.x+=x*over; p.z+=z*over; } }
    super.separate(); }
  riposte(f, foe) { return f.mob?Math.min(this.spec.lunge??RIPOSTE.step,Math.max(0,this.dist()+foe.slide-RIPOSTE.reach[f.w]+RIPOSTE.spare)):super.riposte(f,foe); }
  // The buttons for everything he can't do are dead, and holding attack only charges it for somebody with a charge in his numbers.
  buttons(f, i, idle) { const opening=f.opening; super.buttons(f,f.mob?{ ...i, dash:i.dash&&this.sidesteps(f), roll:false, jump:false, sprint:false }:i,idle); if (f.mob) f.opening=!!this.spec.charge&&!idle&&opening&&f.held; }
  // The only dash a mob has: a short step aside, and only while somebody comes down on him with a jump attack. Nothing but the distance saves him, he can be hit all the way.
  sidesteps(f) { const foe=this.s.f[0]; return !!f.mob&&this.spec.aside!==false&&foe.state==='attack'&&foe.move==='jumpAttack'&&!foe.landed; }
  spans(f) { return f.mob?ASIDE/DASH.distance:super.spans(f); }
  strike(f, aim, ang) { const what=super.strike(f,aim,ang); return f.mob&&what==='dashAttack'?f.t>=DASH.act-1e-6?'slash1':'':what; } // he has no attack of its own out of it
  dodged(f, m) { return this.s.f[1-this.s.f.indexOf(f)].state==='dash'&&!f.mob?false:super.dodged(f,m); }
  strides(f) { return f.mob&&this.spec.stride||super.strides(f); } // stride: for a mob who never runs
  throws(f) { return !f.mob&&super.throws(f); }
  kneels(f, foe, ang) { return !f.mob&&super.kneels(f,foe,ang); }
  rushing(f, ang) { return !f.mob&&super.rushing(f,ang); }
}
// What the player set for the AI, cut down to what he has. A staggered player gets his combo, and he always knows all of it.
export const scoutBot=set => ({ ...set, mode:set.mode==='dodge'?'full':set.mode, attackChoice:set.attackChoice==='thrust'?'any':set.attackChoice, combo:3, thrust:0, charge:0, dodge:0, dash:0, jump:0, through:0, sprint:false, moving:0, throws:0, strike:1 });
joins('scout',{ name:'Scout', Sim:ScoutSim, bot:scoutBot });
