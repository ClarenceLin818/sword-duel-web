// Sir Brightmane, the paladin with the two-headed warhammer. He fights by Big Toast's rules (boss.js) with his own moves, and has a light
// that he calls down: it hurts everyone close to him and heals him, unless the players break it first.
import { STEP } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { PALADIN_MOVES as M, PALADIN_CLIPS, PALADIN_UNPARRYABLE, STRIDE, BLOWS, BODY, SCALE, bossPose, bossSticks } from './paladin-moves.js';

// The light. below: he calls it when free under these shares of his health, once each. apart: never sooner after the last one, seconds.
// at: when it comes down, hurts everyone within reach and heals him by this share of his full health. From raise until then, this much
// damage breaks it (for one, two, three and four players), and so does a full posture bar.
export const LIGHT={ below:[.60,.30], apart:12, raise:.5, at:2.40, heal:.25, breaks:[24,40,54,68], reach:4.6, damage:30, posture:24 };
Object.assign(M.light,{ damage:LIGHT.damage, posture:LIGHT.posture, hits:[{ damage:LIGHT.damage, posture:LIGHT.posture, heavy:true, side:'parryL', tall:3.2, by:'r', at:LIGHT.at, end:LIGHT.at+.08, near:LIGHT.reach }] });

export const PALADIN={ ...BOSS, name:'Sir Brightmane', map:5,
  struck:1.5, ignite:PALADIN_CLIPS.ignite.total, walk:STRIDE.speed,
  pause:[[.40,.80],[.15,.35]], // shorter rests than Big Toast's, because his blows take longer
  backs:2.4, stretch:.8 }; // the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that the head of the hammer meets them

// What he can do. See STRINGS in boss.js.
const STRINGS=[
  { id:'swing', moves:['swing'], near:0, far:5.6, w:2, hot:1 }, { id:'swings', moves:['swing','backswing'], near:0, far:5.6, w:3, hot:2 }, { id:'combo', moves:['swing','backswing','overhead'], near:0, far:5.2, w:2, hot:5 },
  { id:'overhead', moves:['overhead'], near:0, far:5.4, w:2, hot:1 }, { id:'butt', moves:['butt'], near:0, far:4.2, w:2, hot:1 }, { id:'buttup', moves:['butt','uppercut'], near:0, far:4.2, w:2, hot:3 }, { id:'uppercut', moves:['uppercut'], near:0, far:4.8, w:2, hot:2 },
  { id:'charge', moves:['charge'], near:3.6, far:9, w:4, hot:3 }, { id:'whirl', moves:['whirl'], near:0, far:6.0, w:2.5, hot:4, wait:'spinAt' }, { id:'quake', moves:['quake'], near:0, far:7, w:1.5, hot:2.5, wait:'leapAt' } ];

export const HAMMER=enlist({ id:'paladin', spec:PALADIN, M, clips:PALADIN_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'hammer', strings:STRINGS, spin:'whirl', leap:'quake', unparryable:PALADIN_UNPARRYABLE, blows:BLOWS, patient:true, steady:['light'],
  numbers:['lights','lightAt','dented'], sounds:{ light:[['gather',1.35],['light',LIGHT.at-.02]], ignite:'gather' } });

// f.lights: how many he has called. f.lightAt: no sooner than this. f.dented: how much he has been hurt during this one.
export class PaladinSim extends BossSim {
  get kit() { return HAMMER; }
  place(weapons) { super.place(weapons); Object.assign(this.s.f[1],{ lights:0, lightAt:0, dented:0 }); }
  spoilt(f, was, damage, broke) { if (was!=='attack'||f.move!=='light'||f.t<LIGHT.raise||f.t>=LIGHT.at) return false; f.dented+=damage; return broke||f.dented>=LIGHT.breaks[this.team.filter(p => !p.gone).length-1]; }
  during(f, m, quick) { if (f.move!=='light'||f.t<LIGHT.at-1e-6||f.t-STEP*quick>=LIGHT.at-1e-6) return; const was=f.health; f.health=Math.min(f.most,f.health+f.most*LIGHT.heal); this.emit('heal',1,{ amount:f.health-was }); }
  special(f, foe) { if (f.lights>=LIGHT.below.length||f.health>=f.most*LIGHT.below[f.lights]||this.s.now<f.lightAt) return false;
    f.lights++; f.lightAt=this.s.now+LIGHT.apart; f.dented=0; f.moves=''; f.last='light'; this.begins(f,foe,'light'); return true; }
}
