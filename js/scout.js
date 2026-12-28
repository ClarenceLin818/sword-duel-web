// The Scout, an opponent for practice: a fighter's size, little health and posture, and a stick. He has a combo of three blows, a block and a parry, and nothing
// else, while the player keeps every move. Asked for by Clarence: he dies from three basic hits, and one parry breaks his posture.
import { Sim, ARMS, RULES, RIPOSTE, IMPACT, ATTACKS, DASH, fighter } from './sim.js';
import { EXTRA } from './moves.js';
import { ASIDE } from './scout-moves.js';
import { BLADES } from './blades.js';

export const SCOUT={
  id:'scout', arm:'stick', look:8, // id: as in mobs.js. look: his place in LOOKS (view.js)
  // Every basic hit takes the same from him, whatever the weapon, so that it is always the third one that beats him. Any other attack takes at least as much.
  health:23, basic:8,
  // A parry fills his posture bar, whatever it held. Two blocked hits do too, but clean hits don't before the third.
  posture:40, dent:19, // dent: the most a basic hit takes from it
  // riposte: from how far his first blow after a parry reaches without help. lunge: how much further it may step then, more than the fighters', because the stick is short: a parry guarantees a hit.
  // His three blows. reach: the furthest distance between the two at contact, without the step of the attack. clears: as JUMP_CLEARS in sim.js.
  damage:[8,8,12], cost:[10,10,12], reach:[1.60,1.74,1.84], clears:[[.26,.48],[.24,.48],[.31,.44]],
  parried:40, riposte:2.03, lunge:1.10, weight:{ hit:.08, block:.03, push:[.20,.30] },
  sounds:{ hit:'woodhit', block:'woodblock', parry:'woodparry' } }; // instead of the metal ones: hit when it strikes someone, the others whenever it meets a weapon
// Makes a weapon that has only a combo out of a spec like the one above: slash1, slash2 and so on, as many as the spec has damages for. Its clips are called after it, as in stick_slash1.
// blow: the kind of weapon whose reactions it causes. as: for a clip that isn't one of the usual three blows, the one of them it hurts like.
export const armWith=spec => { const id=spec.arm; RIPOSTE.reach[id]=spec.riposte; for (const k in spec.weight) IMPACT.weight[k][id]=spec.weight[k];
  return ARMS[id]={ id, type:id, blow:'sword', speed:1, parried:spec.parried, sounds:spec.sounds, M:Object.fromEntries(spec.damage.map((_,i) => { const mv='slash'+(i+1), c=EXTRA[id+'_'+mv], blade=BLADES[id]?.[mv]||null, edge=Math.asin(RULES.radius/spec.reach[i]), at=blade?blade.map(r => Math.atan2(r[2],r[3])):[0];
  return [mv,{ clip:id+'_'+mv, speed:1, hit:c.hit, end:c.end, chain:c.chain, guard:c.guard, total:c.total, next:i<spec.damage.length-1?'slash'+(i+2):null, as:c.as, damage:spec.damage[i], posture:spec.cost[i], reach:spec.reach[i], near:0, travel:spec.reach[i]+c.ch.root.at(-1)[1],
    parry:c.side, heavy:!!c.heavy, clears:spec.clears[i], root:c.ch.root, blade, arc:[Math.min(...at)-edge,Math.max(...at)+edge] }]; })) }; };
armWith(SCOUT);

const BASIC=ATTACKS.slice(0,3);
// A jump attack takes as much from a mob as this many basic hits, so that one alone doesn't beat him. Chosen by Clarence, after playtesters found it too strong against mobs.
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
  riposte(f, foe) { return f.mob?Math.min(this.spec.lunge??RIPOSTE.step,Math.max(0,this.dist()+foe.slide-RIPOSTE.reach[f.w]+RIPOSTE.spare)):super.riposte(f,foe); }
  // The buttons for everything he can't do are dead, and holding attack never charges it.
  buttons(f, i, idle) { super.buttons(f,f.mob?{ ...i, dash:i.dash&&this.sidesteps(f), roll:false, jump:false, sprint:false }:i,idle); if (f.mob) f.opening=false; }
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
