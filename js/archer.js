// The Archer: an opponent for practice and for the samurai level, a player's size, in samurai armor. Asked for by Clarence: arrows without end, by turns the usual aimed shot, the bow itself when a player comes close, and now and then a charged arrow that does extra damage.
// He fights by the Troll's rules (troll.js), with arrows in place of the spear. He never blocks or parries, and a clean hit while he draws the bow stops the shot.
import { ARMS } from './sim.js';
import { BOSS, enlist } from './boss.js';
import { SCOUT } from './scout.js';
import { TrollSim } from './troll.js';
import { ARCHER_MOVES as M, ARCHER_CLIPS, ARCHER_UNPARRYABLE, THROWN, HEAVY, STRIDE, BODY, bossPose, bossBones, bossSticks } from './archer-moves.js';

// Three basic hits beat him, whatever the weapon, and one parry breaks his posture, also that of an arrow.
export const LIFE=[SCOUT.health,SCOUT.posture];
export const ARCHER={ ...BOSS, name:'Archer', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried, basic:SCOUT.basic, dent:SCOUT.dent,
  radius:.40, kneel:2.4, critical:1.9, struck:ARCHER_CLIPS.struck.total, ignite:ARCHER_CLIPS.ignite.total,
  turn:5.2, aim:5.6, walk:STRIDE.speed, accel:16, hot:0, haste:1, step:1.6, pause:[[.35,.95],[.35,.95]], nag:.08, first:.6,
  keep:[11,5.5], follow:30, quiet:true, flinch:.40, leapWait:2.2, front:.42,
  chargeWait:8, firstCharge:4 }; // seconds between two charged arrows at least, and before the first one

// The flight of his two arrows, see FLIGHT in troll.js. stays: seconds until the next step of the rules forgets it. still: this long before it leaves he no longer turns, so that a late dodge gets out of the way.
const FLIGHT={ size:.10, high:1.12, drop:.02, edge:.05, over:2.2, stays:.45 };
export const ARROWS=[{ ...FLIGHT, speed:22, lead:.85, odds:.5, bend:.010 },{ ...FLIGHT, speed:30, lead:.90, odds:.75, bend:.006 }];
const STRINGS=[ { id:'swing', moves:['bowswipe'], near:0, far:2.6, w:2.5 }, { id:'swings', moves:['bowswipe','bowreturn'], near:0, far:2.6, w:3.5 }, { id:'spring', moves:['hopback'], near:0, far:3.6, w:2.5, wait:'leapAt' },
  { id:'throw', moves:['arrow'], near:2.8, far:30, w:5, wait:'leapAt' }, { id:'twice', moves:['arrow','arrow'], near:4, far:14, w:2.5, wait:'leapAt' }, { id:'charged', moves:['longdraw'], near:4, far:30, w:4, wait:'spinAt' } ];
export const YUMI=enlist({ id:'archer', spec:ARCHER, M, clips:ARCHER_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick, arms:'yumi', strings:STRINGS, spin:'', leap:'throw', unparryable:ARCHER_UNPARRYABLE,
  shoots:{ arrow:'bowshot', longdraw:'bowheavy' }, // what is heard when each arrow leaves the string, see main.js
  sounds:{ arrow:[['bowdraw',.30]], longdraw:[['bowstrain',.42]] }, numbers:['spT','spX','spY','spZ','spA','spFall','spFar','spEnd','spHow','spLead','spBig'] });
ARMS.yumi.sounds=SCOUT.sounds; // the bow is made of wood
// An arrow starts at his left fist, just before the point.
const shot=(move, out, flight, still) => { const at=bossBones(bossPose(M[move],out)).bow.at; return { move, back:'hopback', out, flight, still, from:[at[0],at[1]+.03,at[2]+.12], reach:0, near:at[2] }; };
export const SHOTS=[shot('arrow',THROWN.out,ARROWS[0],.04),shot('longdraw',HEAVY.out,ARROWS[1],.16)];

// f.spBig: whether the arrow in the air, or the last one, is a charged one. While he draws the next one that doesn't change yet.
export class ArcherSim extends TrollSim {
  get kit() { return YUMI; }
  get shot() { const f=this.s.f[1]; return SHOTS[this.draws?+(f.move==='longdraw'):f.spBig||0]; }
  place(weapons) { super.place(weapons); const f=this.s.f[1]; f.spBig=0; f.spinAt=ARCHER.firstCharge; }
  string(f, foe, id) { super.string(f,foe,id); if (id==='charged') { f.spinAt=this.s.now+this.spec.chargeWait; f.leapAt=this.s.now+this.spec.leapWait; } }
  drawing(fn) { this.draws=true; try { return fn(); } finally { this.draws=false; } }
  begins(f, foe, k) { this.drawing(() => super.begins(f,foe,k)); if (SHOTS.some(o => o.move===k)) { const F=SHOTS[+(k==='longdraw')].flight; f.spLead=this.random(f)<F.odds?F.lead:0; } }
  during(f, m, quick) { const was=f.spT; this.drawing(() => super.during(f,m,quick)); if (f.spT===0&&was!==0) f.spBig=+(f.move==='longdraw'); }
  lands(f) { return f.giant&&f.state==='attack'&&M[f.move].hits[0].by==='none'?false:super.lands(f); }
  // Nothing stops a charged arrow but getting out of its way.
  guarding(f) { return !(this.flung&&this.shot.move==='longdraw')&&super.guarding(f); }
  shakes(f) { return SHOTS.some(o => o.move===f.move&&f.t<o.out-1e-6); }
}
