// The Troll Chieftain, a mini-boss, asked for by Clarence: a stronger Troll of higher rank, half as tall again as a fighter. He guards the chest in the Trolls' den in Orc Canyon, stands alone against up to four in Fight the Boss, and can be practised against.
// What the Troll does he does harder: the combo of three, and three spears one after the other instead of one. What only he does: he leaps on somebody far away, which flashes red. At half health he roars himself into a frenzy, unless his posture is broken before the roar is over; from then on his combo has five blows, and he leaps away and throws three spears at the player before he lands.
import { arenaNo } from '../../../definitions/catalog.js';
import { BOSS, BossSim, built, enlist } from '../../../engines/boss.js';
import { MobSim, Brawls, Throws, Spaced, FLYING } from '../../../engines/mob-abilities.js';
import { CHIEFTAIN_MOVES as M, CHIEFTAIN_CLIPS, FLINGS, RAIN, CRY, STRIDE, BODY, SCALE, BLOWS, bossPose, bossBones, bossSticks } from './chieftain-moves.js';
import { BLADE } from '../troll/troll-shared-moves.js';
import { joins } from '../../../definitions/registry.js';
import { STEP } from '../../../rules/sim.js';

// How far in front of him the middle of his blade is as he lands from the Skyfall.
const DIVE=(([a,b]) => b[2]-(b[2]-a[2])*BLADE/BODY.tip)(bossSticks(bossPose(M.skyfall,M.skyfall.hits[0].at)).spear);
export const CHIEFTAIN={ ...built('chieftain'), name:'Troll Chieftain', map:arenaNo('orcpit'), start:[-6,4],
  radius:.62, kneel:2.6, critical:2.0, struck:CHIEFTAIN_CLIPS.struck.total, ignite:CHIEFTAIN_CLIPS.ignite.total,
  turn:4.8, aim:5.2, walk:STRIDE.speed, accel:14, hot:0, haste:1, // hot 0: no second phase like a boss's, and no shockwave. His frenzy is f.wild
  step:2.6, nag:.08, keep:[3.3,1.9], follow:4.6, front:.60, backs:1.7, stretch:.4, // see TROLL
  frenzy:.5, // from this share of his health on he wants to roar
  waits:{ leapAt:4.5, diveAt:8, cryAt:5, rainAt:9 }, firsts:{ ...BOSS.firsts, leapAt:1.5, diveAt:4, cryAt:0, rainAt:0 } }; // leapAt: between two volleys. diveAt: between two leaps. cryAt: until he tries to roar again, once he is on his feet. rainAt: between two leaps with three spears

// The flight of a spear, see Throws in mob-abilities.js. Only one flies at a time: the one before is down when the next leaves his hand.
export const FLIGHT={ speed:19, size:.15, high:1.10, lead:.85, odds:.5, stays:1.1, drop:.06, bend:.035, edge:.10, over:2.2 };
// FALLING: that of the three out of the leap. They have further to go and still have to be down before the next one leaves his hand, so they are faster. f.spBig: whether the one in the air, or the last one, is one of these.
export const FALLING={ ...FLIGHT, speed:27 }, flightOf=f => f.spBig?FALLING:FLIGHT;
const LEADS={ fling1:0, fling2:.9 }; // the first spear goes to where the player is, the second to where they are running, the third to either
const STRINGS=[ { id:'stabs', moves:['gore','scythe'], near:0, far:4.3, w:2 }, { id:'combo', moves:['gore','scythe','crash'], near:0, far:4.3, w:4.5, calm:true }, { id:'reaped', moves:['gore','scythe','reaper','gore2','crash2'], near:0, far:4.3, w:6.5, wild:true },
  { id:'volley', moves:['fling1','fling2','fling3'], near:4.2, far:30, w:6, wait:'leapAt' }, { id:'spring', moves:['leapback'], near:0, far:3.3, w:1.4, wait:'leapAt' }, { id:'skyfall', moves:['skyfall'], near:3.6, far:9, w:5, wait:'diveAt' },
  { id:'rain', moves:['rain'], near:0, far:5, w:6, wild:true, wait:'rainAt' } ];
const from=(k, t) => bossBones(bossPose(M[k],t)).spear.at.map(v => v*SCALE), FROM=from('fling1',FLINGS.fling1.out), REACH=BODY.tip*SCALE;
const SHOTS=Object.fromEntries(Object.keys(FLINGS).map(k => [k,{ move:k, back:'leapback', out:FLINGS[k].out, flight:FLIGHT, from:FROM, reach:REACH, near:REACH }]));
const DROPS=RAIN.outs.map(out => ({ ...SHOTS.fling1, move:'rain', out, flight:FALLING, from:from('rain',out) })); // each of the three leaves his hand somewhere else, high over the ground
export const WARSPEAR=enlist({ id:'chieftain', spec:CHIEFTAIN, M, clips:CHIEFTAIN_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'warspear', variant:'warspear', blows:BLOWS, strings:STRINGS, spin:'', wakes:{ leapAt:.6, diveAt:3, rainAt:0 }, own:{ ...FLYING, spBig:0, wild:0 }, check:b => [0,1].includes(b.wild), bare:['free','attack','recoil'],
  attacks:{ combo:'gore scythe reaper gore2', jump:'crash crash2 skyfall', shot:'fling1 fling2 fling3 rain', step:'leapback warcry' }, red:'skyfall', drills:{ skip:['warcry'] }, sounds:{ warcry:[['roar',CRY.roars-.12],['roar',CRY.roars+.72]] }, shot:SHOTS.fling1, lobs:['volley'] });
// Does he hold a spear now?
export const armed=(f, t=f.t) => { if (f.state==='attack'&&f.move==='rain') { const last=RAIN.outs.findLast(o => t>=o-1e-6); return last===undefined||t>=(last===RAIN.outs.at(-1)?RAIN.again:last+RAIN.next); } const F=f.state==='attack'&&FLINGS[f.move]; return !F||t>=F.from&&t<F.out-1e-6||t>=F.next; };

const crying=f => f.state==='attack'&&f.move==='warcry'&&!f.wild;
const Chief=Base => class extends Throws(Base) {
  get kit() { return WARSPEAR; }
  get shot() {
    const f=this.s.f[1], S=f.state==='attack'&&f.move==='rain'?DROPS.find(o => f.t<=o.out+STEP+1e-6)||DROPS.at(-1):f.state==='attack'&&SHOTS[f.move]||SHOTS.fling1;
    return this.draws?S:{ ...S, flight:flightOf(f) }; } // draws: he is about to throw, so it is about the next spear and not about the one in the air
  aim(f, F) { const lead=LEADS[f.move]; if (lead===undefined) super.aim(f,F); else f.spLead=lead; }
  // His leap comes down with the point on the player, not past them.
  begins(f, foe, k) { super.begins(f,foe,k); if (k==='skyfall') f.far=Math.max(M[k].leap[0],Math.min(M[k].leap[1],this.span()-DIVE)); }
  may(o, f, foe, d) { return super.may(o,f,foe,d)&&(!o.wild||!!f.wild)&&(!o.calm||!f.wild); }
  special(f, foe) {
    if (f.wild||f.health>f.most*this.spec.frenzy||this.s.now<f.cryAt) return super.special(f,foe);
    f.moves=''; f.last='warcry'; this.begins(f,foe,'warcry'); return true; }
  during(f, m, quick) { const was=f.spT; this.draws=true; try { this.acts(f,m,quick); } finally { this.draws=false; } if (f.spT===0&&was!==0) f.spBig=+(f.move==='rain'); }
  acts(f, m, quick) {
    const foe=this.s.f[0]; if (f.move==='warcry') { if (this.passes(f,CRY.out,quick)) f.wild=1; return; }
    if (f.move==='rain') { super.during(f,m,quick); if (this.passes(f,RAIN.outs[0],quick)) f.spLead=FLIGHT.lead; if (this.passes(f,RAIN.outs[1],quick)) f.spLead=0; return; } // the second goes to where the player is running
    const next=f.moves.split(',')[0]; if (FLINGS[f.move]&&FLINGS[next]&&f.t>=m.chain) { f.moves=f.moves.split(',').slice(1).join(); this.begins(f,foe,next); return; } // however far away the player is
    super.during(f,m,quick); }
  // Neither blows nor a weapon in his back stop the roar, only a posture break does.
  covered(foe) { return crying(foe)||super.covered(foe); }
  breaks(i) { const f=this.s.f[1]; if (i&&crying(f)) f.cryAt=this.s.now+this.spec.kneel+this.spec.waits.cryAt; super.breaks(i); }
};
export class ChieftainSim extends Spaced(Chief(MobSim)) {}
// The same in Fight the Boss: one fight decides it, alone or with friends.
export class ChieftainBossSim extends Spaced(Chief(Brawls(BossSim))) {}
joins('chieftain',{ name:'Troll Chieftain', Sim:ChieftainSim, Duel:ChieftainBossSim, kit:WARSPEAR, throws:true, wide:.62, tall:1.5, mini:true });
