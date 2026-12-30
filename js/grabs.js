// The grab: one set of rules for everybody who catches a player, holds them and lets them go, whoever it is. A type of attack, see attack-types.js. Asked for by Clarence, 30 Dec 2026:
// a wind-up, flashing red because no block and no parry helps, the player is caught and can't move, the camera comes closer, and it hurts more than a regular blow.
// The steps are always the same: he catches somebody ('grab'), does something to them with every blow of the hold ('hit'), they go where his hands go, and he lets them go ('drop').
// Meanwhile the player is in the state 'held', and f.caught says how far away they were when he caught them. How it looks: GRIPS in registry.js, warning in sim.js, clasp in view.js.
//
// What a kit brings (boss.js has these rules built in, so that is all it takes):
// grabs: { <move>: { hold: the move that follows. reach: [how far in front of him it catches somebody, between the two middles, how far to either side, and from where on] } }
// holds: { <move>: {
//   release: when he lets go. lands: when somebody dies whom this has killed, if that is sooner. ahead(t, from): how far in front of him they are at second t.
//   lies: [how long they lie, until when they can't block, the clip of it], or nothing if they come down on their feet. slides: how far they slide then.
//   lost: { lies, slides }: the same when something made him let go. then: moves that follow at once.
//   stares: they look at him, even with a free camera. calm: its blows don't shake the picture like heavy ones. pause(t): how long everything stands still at a blow at second t.
//   eye: a place of its own for the camera, see view.js } }
// What it hurts are the hits of the hold's clip, from numbers.js. The hits of the grab itself cost nothing.
import { STEP, RULES } from './sim.js';

// How a player is who has just been caught.
export const HELD={ block:false, guardUntil:-9, queued:-9, want:'', clip:'', sprint:false, slide:0, air:-1, dive:-1, carry:0, riposteTill:-9, lockUntil:-9, guardLock:-9, vx:0, vz:0 };

// ---------- the steps, for any kind of fight ----------
// f catches p.
export function catches(sim, p, f, move) { f.caught=sim.span(); sim.set(p,'held',HELD); sim.emit('grab',0,{ move }); return 'grab'; }
// One blow to somebody in his hands. In God mode it is seen and heard, and nothing else.
export function squeezes(sim, p, move, { damage, calm, pause=0 }) {
  const { god }=sim, s=sim.s; if (!sim.opts.endless) p.health=Math.max(0,p.health-damage); if (!god) { p.flash=0; p.calmAt=s.now; if (pause) s.freeze=Math.max(s.freeze,pause); }
  sim.emit('hit',0,{ move, damage, heavy:!calm, dist:sim.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false, ...(god&&{ god:true }) }); return 'hit'; }
// He lets go of p. Someone he has killed falls just the same.
export function frees(sim, p, move, { lies, slides=0 }) {
  p.block=false; if (p.health<=0) sim.set(p,'dead'); else if (!lies) sim.set(p,'free',{ queued:-9 }); else { const [hitFor,hitGuard,from]=lies; sim.set(p,'hit',{ hitFor, hitGuard, from, queued:-9 }); p.slide=slides; } sim.emit('drop',0,{ move }); }

// ---------- for everybody who fights by the bosses' rules ----------
export const Grabs=Base => class extends Base {
  grabs(k) { return this.kit.grabs?.[k]; }
  // What he does to somebody in his hands at the moment, or nothing.
  holding(f) { return f.giant&&f.state==='attack'?this.kit.holds?.[f.move]:undefined; }
  covered(foe) { return !!this.holding(foe)||super.covered(foe); }
  strikes(f, foe, m, n) {
    if (this.holding(f)) return foe.state==='held'; if (foe.state==='held'||m.hits[n].by==='none') return false; // whoever is in his hands already, and a moment that only makes something happen
    const G=this.grabs(f.move); return G?this.within(f,foe,G.reach,G.reach[2]):super.strikes(f,foe,m,n); }
  resolve(i, move) {
    const G=i===1&&this.grabs(move), H=i===1&&this.kit.holds?.[move]; if (!G&&!H) return super.resolve(i,move); const [p,f]=this.s.f;
    if (f.move!==move) return ''; // he has just caught somebody else: he has only two hands
    if (H) return this.infects(1,move,squeezes(this,p,move,{ damage:this.blow(f,move).damage, calm:H.calm, pause:H.pause?.(f.t) }));
    if (this.all) f.target=this.who; f.moves=''; catches(this,p,f,move); this.begins(f,p,G.hold); f.moves=this.kit.holds[G.hold].then||''; return 'grab'; }
  // Whoever he holds goes where his hands go.
  during(f, m, quick) {
    const H=this.holding(f), p=this.s.f[0]; if (!H) return super.during(f,m,quick); if (p.state!=='held') return;
    if (f.t>=H.release-1e-6||p.health<=0&&f.t>=H.lands-1e-6) return frees(this,p,f.move,H);
    this.brings(p,f,H.ahead(f.t,f.caught)); p.slide=0; if (H.stares) p.face=Math.atan2(-Math.sin(f.face),-Math.cos(f.face)); else if (!p.loose) p.face=this.toward(p,f); this.keep(p,0); }
  giant(f, foe, idle) { const was=f.move; super.giant(f,foe,idle); if (foe.state!=='held'||this.holding(f)) return; const k=this.kit.holds?.[was]?was:Object.keys(this.kit.holds||{})[0]; if (k) frees(this,foe,k,this.kit.holds[k].lost); } // something made him let go
};
