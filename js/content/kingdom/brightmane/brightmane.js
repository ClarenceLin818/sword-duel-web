// Sir Brightmane, the paladin with the two-headed warhammer. He fights by Big Toast's rules (boss.js) with his own moves, and has a light
// that he calls down: it hurts everyone close to him and heals him, unless the players break it first. Quite apart from that he calls spears of light out of the sky, at the spots where the players stand.
import { NUMBERS } from '../../../definitions/numbers.js';
import { STEP } from '../../../rules/sim.js';
import { BossSim, BOSS, built, enlist } from '../../../engines/boss.js';
import { PALADIN_MOVES as M, PALADIN_CLIPS, STRIDE, BLOWS, BODY, SCALE, bossPose, bossSticks } from './brightmane-moves.js';
import { Wards } from '../../../rules/boss-blocking.js';
import { joins, lord } from '../../../definitions/registry.js';
import { arenaNo } from '../../../definitions/catalog.js';

// The light. below: he calls it when free under these shares of his health, once each. apart: never sooner after the last one, seconds.
// at: when it comes down, hurts everyone within reach and heals him by this share of his full health. From raise until then, this much
// damage breaks it (for one, two, three and four players), and so does a full posture bar.
export const LIGHT={ below:[.60,.30], apart:12, raise:.5, at:2.40, heal:.25, breaks:[24,40,54,68], reach:4.6, damage:M.light.damage, posture:M.light.posture };
Object.assign(M.light,{ hits:[{ damage:LIGHT.damage, posture:LIGHT.posture, heavy:true, side:'parryL', tall:3.2, by:'r', at:LIGHT.at, end:LIGHT.at+.08, near:LIGHT.reach }] });

// The spears. count: how many for one player and how many more for each other one who still stands, before and after half health. Each falls on one of them, drawn by lot. first: no sooner than this in a fight. apart: never sooner after the last ones, before and after half health. alone: how far apart from the light, before and after it, so that the two never run into each other.
// often: how likely he is, once he may, when the player is further off than `far` and otherwise; if not, he thinks again `again` seconds later. reach: how close to its spot a spear hurts, measured to the middle of the player.
export const SPEARS={ calls:M.spears.calls, count:[[5,3],[10,5]], falls:M.spears.falls, reach:M.spears.hits[0].ring, first:7, apart:[14,10], alone:6, often:[.9,.55], far:5.6, again:2 };

export const PALADIN={ ...built('bright'), keep:[4.4,2.2], name:'Sir Brightmane', map:arenaNo('kingdom'),
  struck:1.5, ignite:PALADIN_CLIPS.ignite.total, walk:STRIDE.speed,
  shock:{ ...BOSS.shock, color:'#ffd23c' },
  backs:2.4, stretch:.8 }; // the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that the head of the hammer meets them

// What he can do. See STRINGS in boss.js.
const STRINGS=[
  { id:'swing', moves:['swing'], near:0, far:5.6, w:2, hot:1 }, { id:'swings', moves:['swing','backswing'], near:0, far:5.6, w:3, hot:2 }, { id:'combo', moves:['swing','backswing','overhead'], near:0, far:5.2, w:2, hot:5 },
  { id:'overhead', moves:['overhead'], near:0, far:5.4, w:2, hot:1 }, { id:'butt', moves:['butt'], near:0, far:4.2, w:2, hot:1 }, { id:'buttup', moves:['butt','uppercut'], near:0, far:4.2, w:2, hot:3 }, { id:'uppercut', moves:['uppercut'], near:0, far:4.8, w:2, hot:2 },
  { id:'charge', moves:['charge'], near:3.6, far:9, w:4, hot:3 }, { id:'whirl', moves:['whirl'], near:0, far:6.0, w:2.5, hot:4, wait:'spinAt' }, { id:'quake', moves:['quake'], near:0, far:7, w:1.5, hot:2.5, wait:'leapAt' } ];

// When he calls spear number i.
export const called=(f,i) => SPEARS.calls[0]+i*f.every;
export const HAMMER=enlist({ id:'paladin', spec:PALADIN, M, clips:PALADIN_CLIPS, pose:bossPose, sticks:bossSticks, drills:{ far:{ light:LIGHT.reach-.4, spears:12, behind:4.4 } }, thick:BODY.thick*SCALE, arms:'hammer', variant:'warhammer', by:NUMBERS.bright, alone:'butt behind behindL', strings:STRINGS, spin:'whirl', music:'brightmane', attacks:{ combo:'swing backswing butt behind behindL', heavy:'overhead uppercut', charge:'charge', whirl:'whirl', area:'quake light spears', ward:'shaftup shaftheld' }, wards:{ raise:['shaftup','shaftup'], blocks:['shaftheld','shaftheld'] }, red:'whirl', blows:BLOWS, steady:['light','spears'],
  own:{ lights:0, lightAt:0, dented:0, spearsAt:SPEARS.first, spears:0, every:1, marks:[] }, wakes:{ spearsAt:SPEARS.first }, check:b => Array.isArray(b.marks)&&b.marks.length<=75&&b.spears<=25&&b.marks.length%3===0&&b.marks.every(Number.isFinite), sounds:{ light:[['gather',1.35],['light',LIGHT.at-.02]], ignite:'gather' } });

const turnTo=(f,foe) => { const a=Math.atan2(foe.x-f.x,foe.z-f.z)-f.face; return Math.atan2(Math.sin(a),Math.cos(a)); };
// f.spearsAt: no spears sooner than this. f.marks: the spots they are falling on, as [number of the spear, x, z] one after the other. f.spears: how many come this time. f.every: seconds between two of them. A new list each time, because copies of the state share it.
// f.lights: how many he has called. f.lightAt: no sooner than this. f.dented: how much he has been hurt during this one.
export class PaladinSim extends Wards(BossSim) {
  get kit() { return HAMMER; }
  spoilt(f, was, damage, broke) { if (was!=='attack'||f.move!=='light'||f.t<LIGHT.raise||f.t>=LIGHT.at) return false; f.dented+=damage; return broke||f.dented>=LIGHT.breaks[this.team.filter(p => !p.gone).length-1]; }
  standing() { return this.team.filter(p => p.state!=='dead'); }
  begins(f, foe, k) {
    if (k==='light') f.dented=0; if (f.marks.length) f.marks=[]; if (k==='spears') { const [one,more]=SPEARS.count[+f.hot], [a,...z]=SPEARS.calls; f.spears=one+more*Math.max(0,this.standing().length-1); f.every=(z[+f.hot]-a)/(f.spears-1); }
    super.begins(f,foe,k); }
  during(f, m, quick) {
    if (f.move==='spears') { const now=t => this.passes(f,t,quick);
      for (let i=0;i<f.spears;i++) { const t=called(f,i);
        if (now(t)) { const up=this.standing(), p=up[up.length>1?this.random(f)*up.length|0:0]; if (p) { f.marks=[...f.marks,i,p.x,p.z]; this.emit('mark',1,{ move:'spears', spear:i }); } }
        if (now(t+SPEARS.falls)) this.emit('strike',1,{ move:'spears', spear:i }); } return; }
    if (f.move!=='light'||f.t<LIGHT.at-1e-6||f.t-STEP*quick>=LIGHT.at-1e-6) return; const was=f.health; f.health=Math.min(f.most,f.health+f.most*LIGHT.heal); this.emit('heal',1,{ amount:f.health-was }); }
  // A spear hits whoever stands on its spot, whomever it was meant for.
  lands(f) {
    if (!f.giant||f.state!=='attack'||f.move!=='spears') return super.lands(f); const foe=this.s.f[0]; if (foe.state==='dead') return false;
    return !this.slips(foe)&&!this.immune(foe)&&this.spotted(f,foe,SPEARS.reach,i => called(f,i)+SPEARS.falls); }
  special(f, foe) { return this.shines(f,foe)||this.rains(f,foe); }
  rains(f, foe) { const s=this.s; if (s.now<f.spearsAt||Math.abs(turnTo(f,foe))>1) return false; if (this.random(f)>=SPEARS.often[this.span()>SPEARS.far?0:1]) { f.spearsAt=s.now+SPEARS.again; return false; }
    f.spearsAt=s.now+SPEARS.apart[+f.hot]; f.lightAt=Math.max(f.lightAt,s.now+M.spears.total+SPEARS.alone); f.moves=''; f.last='spears'; this.begins(f,foe,'spears'); return true; }
  shines(f, foe) { if (f.lights>=LIGHT.below.length||f.health>=f.most*LIGHT.below[f.lights]||this.s.now<f.lightAt) return false;
    f.lights++; f.lightAt=this.s.now+LIGHT.apart; f.spearsAt=Math.max(f.spearsAt,this.s.now+M.light.total+SPEARS.alone); f.moves=''; f.last='light'; this.begins(f,foe,'light'); return true; }
}
joins('bright',lord(HAMMER,PaladinSim));
