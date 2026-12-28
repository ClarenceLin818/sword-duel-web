// The Hatamoto, an opponent for practice and one of the Shogun's own guards in the samurai level: a fighter's size, with a long sword and a standard on his back. A stronger Samurai, asked for by
// Clarence: more health, damage and posture, the same block, parry and combo of three, and two things of his own that flash red: a charged attack, and a grab that ends in a throw over his shoulder.
import { ARMS, RULES, STEP, SPECIAL, UNPARRYABLE, CHARGES, Sim } from './sim.js';
import { SCOUT, armWith, ScoutSim } from './scout.js';
import { EXTRA } from './moves.js';
import { BLADES } from './blades.js';
import { TOSS, DOWN, tossed, turned } from './hatamoto-moves.js';

// reach, clears, riposte and lunge: as in scout.js, for the length of his sword
export const HATAMOTO={ ...SCOUT, id:'hatamoto', arm:'hatamoto', look:22,
  health:SCOUT.health*2+2, posture:SCOUT.posture*2, dent:15, // six basic hits beat him, two parries break his posture, and clean hits alone don't before the sixth
  damage:SCOUT.damage.map(d => d*1.5), cost:SCOUT.cost.map(c => c*1.5), reach:[1.74,1.76,1.84], clears:[[.26,.47],[.28,.46],[.30,.42]], riposte:2.20, lunge:1.10, weight:{ hit:.10, block:.04, push:[.25,.35] }, sounds:undefined,
  charge:{ damage:26, cost:20, reach:1.85 }, throw:{ damage:28 },
  // His grab. near: from how far away he goes for it. reach: how far in front of him his hand catches someone, between the two middles. first, wait: seconds into a round before the first one, and between two.
  // often: how many of his attacks turn into it once he may. guarded: the same against someone who is blocking, because that is what it's for.
  grab:{ near:2.15, reach:1.22, first:2.5, wait:6, often:.35, guarded:.80 } };
armWith(HATAMOTO);
{ const A=ARMS[HATAMOTO.arm], M=A.M, base=(mv, more) => { const c=EXTRA['hatamoto_'+mv]; return { clip:'hatamoto_'+mv, speed:1, hit:c.hit, end:c.end, chain:null, guard:c.guard, total:c.total, glint:c.glint, next:null, near:0, parry:c.side, heavy:true, clears:null, root:c.ch.root, blade:null, arc:[-.35,.35], ...more }; };
  const { damage, cost, reach }=HATAMOTO.charge; for (const mv of CHARGES) { const m=M[mv]=base(mv,{ damage, posture:cost, reach, clears:[.22,.44] }), edge=Math.asin(RULES.radius/reach); m.blade=BLADES[HATAMOTO.arm]?.[mv]||null; if (m.blade) { const a=m.blade.map(r => Math.atan2(r[2],r[3])); m.arc=[Math.min(...a)-edge,Math.max(...a)+edge]; } m.travel=reach+m.root.at(-1)[1]; }
  M.grab=base('grab',{ damage:0, posture:0, reach:HATAMOTO.grab.reach, still:true }); M.grab.travel=HATAMOTO.grab.reach+1.05; M.hold=base('hold',{ damage:HATAMOTO.throw.damage, posture:0, reach:0, travel:0, sure:true, still:true }); }
if (!UNPARRYABLE.includes('grab')) UNPARRYABLE.push('grab');

// Someone he has caught is in the state 'held' until they stand again. On him, grabAt: when he may grab next. grips: he has someone. caught: how far away they were. way: the direction in which they are thrown.
export class HatamotoSim extends ScoutSim {
  get spec() { return HATAMOTO; }
  lineup(weapons) { const F=super.lineup(weapons); Object.assign(F[1],{ grabAt:this.spec.grab.first, grips:false, caught:1, way:0, luckless:0 }); return F; }
  // Unlike the other small mobs, holding attack charges it.
  buttons(f, i, idle) { const opening=f.opening; super.buttons(f,i,idle); if (f.mob&&!idle) f.opening=opening&&f.held; }
  // What his first blow would be, he sometimes turns into the grab.
  strike(f, aim, ang) { const what=super.strike(f,aim,ang); return f.mob&&what==='slash1'&&this.wants(f,this.s.f[0])?'grab':what; }
  wants(f, foe) {
    const g=this.spec.grab; if (this.s.now<f.riposteTill||this.dist()>g.near||!['free','attack'].includes(foe.state)||this.immune(foe)) return false; if (this.s.now<f.grabAt) return false;
    f.luckless=Math.imul(f.luckless+Math.round(this.s.now*120)|1,0x9E3779B1)>>>0; return ((f.luckless^f.luckless>>>15)>>>0)%1000<1000*(this.guarding(foe)?g.guarded:g.often); }
  start(f, move) { super.start(f,move); if (f.mob&&move==='grab') { f.grabAt=this.s.now+this.spec.grab.wait; f.opening=false; } }
  // Nobody stabs him in the back or stops him while he has someone in his hands.
  exposed(foe) { return !(foe.mob&&foe.move==='hold')&&super.exposed(foe); }
  steady(f) { return !!f.mob&&f.state==='attack'&&f.move==='hold'||super.steady(f); }
  resolve(i, move) {
    if (i!==1||move!=='grab'&&move!=='hold') return super.resolve(i,move); const s=this.s, [p,f]=s.f; f.landed=true;
    if (move==='grab') { f.caught=this.dist(); f.way=this.toward(p,f); this.set(p,'held',{ block:false, guardUntil:-9, queued:-9, want:'', clip:'', sprint:false, slide:0, air:-1, dive:-1, carry:0, riposteTill:-9, lockUntil:-9, guardLock:-9, vx:0, vz:0 }); this.emit('grab',0,{ move }); this.start(f,'hold'); f.homing=false; f.grips=true; return 'grab'; }
    if (p.state!=='held') return ''; const damage=this.blow(f,'hold').damage; if (!this.opts.endless) p.health=Math.max(0,p.health-damage); p.flash=0; p.calmAt=s.now; s.freeze=Math.max(s.freeze,RULES.hitPause);
    this.emit('drop',0,{ move }); this.emit('hit',0,{ move, damage, heavy:true, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false }); /* the last event, for God mode (island.js), in which he throws them too, but without any damage */ if (p.health<=0) { f.grips=false; this.set(p,'dead',{ block:false }); p.t=DOWN; } return 'hit'; }
  advance(f, foe, i, idle) { super.advance(f,foe,i,idle); if (f.mob&&f.grips) this.carries(f,foe); }
  // Whoever he throws goes where his clip says, and is on their feet again before he can strike.
  carries(f, p) {
    if (p.state!=='held') { f.grips=false; return; } const on=f.state==='attack'&&f.move==='hold';
    if (!on||f.t>=TOSS.up-1e-6) { f.grips=false; p.block=false; p.face=this.toward(p,f); if (on) this.set(p,'free',{ queued:-9 }); else this.set(p,'hit',{ hitFor:RULES.heavy[0], hitGuard:RULES.heavy[1], from:'hitH', queued:-9 }); return; }
    if (f.struck&&f.t<TOSS.near) f.struck=0; // in a level one swing hits each player once, and the throw is a blow of its own after the grab
    f.face=f.way+Math.PI*(1-turned(f.t)); const { along, aside }=tossed(f.t,f.caught), s=Math.sin(f.way), c=Math.cos(f.way); p.x=f.x+s*along+c*aside; p.z=f.z+c*along-s*aside; p.vx=p.vz=0;
    p.face=f.way+Math.PI*Math.min(1,Math.max(0,(f.t-TOSS.lies-.15)/.40)); this.keep(p,0); }
  separate() { if (!this.s.f[1].grips) return super.separate(); for (const f of this.s.f) this.keep(f,0); }
}
// What the player set for the AI, cut down to what he has. His charged attack comes out of the combo or by itself, as often as the fighters' AI does it.
export const hatamotoBot=set => ({ ...set, mode:set.mode==='dodge'?'full':set.mode, attackChoice:'any', combo:3, thrust:Math.min(1,1.5*set.thrust), dodge:0, dash:0, jump:0, through:0, sprint:false, moving:0, throws:0, strike:1 });
