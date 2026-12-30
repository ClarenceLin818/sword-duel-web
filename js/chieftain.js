// The Troll Chieftain, a mini-boss, asked for by Clarence: a stronger Troll of higher rank, half as tall again as a fighter. He guards the chest in the Trolls' den in Orc Canyon, stands alone against up to four in Fight the Boss, and can be practised against.
// What the Troll does he does harder: the combo of three, and three spears one after the other instead of one. What only he does: he leaps on somebody far away, which flashes red. At half health he roars himself into a frenzy, unless a blow stops him in time; from then on a fourth, red blow follows the combo.
import { arenaNo } from './catalog.js';
import { BOSS, BossSim, built, enlist } from './boss.js';
import { MobSim, Brawls, Throws, FLYING } from './blocks.js';
import { CHIEFTAIN_MOVES as M, CHIEFTAIN_CLIPS, FLINGS, CRY, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks } from './chieftain-moves.js';
import { joins } from './registry.js';

export const CHIEFTAIN={ ...built('chieftain'), name:'Troll Chieftain', map:arenaNo('orcpit'), start:[-6,4],
  radius:.62, kneel:2.6, critical:2.0, struck:CHIEFTAIN_CLIPS.struck.total, ignite:CHIEFTAIN_CLIPS.ignite.total,
  turn:4.8, aim:5.2, walk:STRIDE.speed, accel:14, hot:0, haste:1, // hot 0: no second phase like a boss's, and no shockwave. His frenzy is f.wild
  step:2.6, nag:.08, keep:[3.3,1.9], follow:4.6, front:.60,
  frenzy:.5, stopped:.75, // frenzy: from this share of his health on he wants to roar. stopped: how long he reels when a blow stops the roar
  waits:{ leapAt:4.5, diveAt:8, cryAt:5 }, firsts:{ ...BOSS.firsts, leapAt:1.5, diveAt:4, cryAt:0 } }; // leapAt: between two volleys. diveAt: between two leaps. cryAt: until he tries to roar again

// The flight of a spear, see Throws in blocks.js. Only one flies at a time: the one before is down when the next leaves his hand.
export const FLIGHT={ speed:19, size:.15, high:1.10, lead:.85, odds:.5, stays:1.1, drop:.06, bend:.035, edge:.10, over:2.2 };
const LEADS={ fling1:0, fling2:.9 }; // the first spear goes to where the player is, the second to where they are running, the third to either
const STRINGS=[ { id:'stabs', moves:['gore','scythe'], near:0, far:4.3, w:2 }, { id:'combo', moves:['gore','scythe','crash'], near:0, far:4.3, w:4.5, calm:true }, { id:'reaped', moves:['gore','scythe','crash','reaper'], near:0, far:4.3, w:6.5, wild:true },
  { id:'volley', moves:['fling1','fling2','fling3'], near:4.2, far:30, w:6, wait:'leapAt' }, { id:'spring', moves:['leapback'], near:0, far:3.3, w:1.4, wait:'leapAt' }, { id:'skyfall', moves:['skyfall'], near:3.6, far:9, w:5, wait:'diveAt' } ];
const FROM=(b => b.at.map(v => v*SCALE))(bossBones(bossPose(M.fling1,FLINGS.fling1.out)).spear), REACH=BODY.tip*SCALE;
const SHOTS=Object.fromEntries(Object.keys(FLINGS).map(k => [k,{ move:k, back:'leapback', out:FLINGS[k].out, flight:FLIGHT, from:FROM, reach:REACH, near:REACH }]));
export const WARSPEAR=enlist({ id:'chieftain', spec:CHIEFTAIN, M, clips:CHIEFTAIN_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'warspear', strings:STRINGS, spin:'', wakes:{ leapAt:.6, diveAt:3 }, own:{ ...FLYING, wild:0 }, check:b => [0,1].includes(b.wild), bare:['free','attack','recoil'],
  attacks:{ combo:'gore scythe', jump:'crash skyfall', heavy:'reaper', shot:'fling1 fling2 fling3', step:'leapback warcry' }, red:'skyfall reaper', drills:{ skip:['warcry'] }, sounds:{ warcry:[['roar',CRY.out-.12]] }, shot:SHOTS.fling1, lobs:['volley'] });
// Does he hold a spear now?
export const armed=(f, t=f.t) => { const F=f.state==='attack'&&FLINGS[f.move]; return !F||t>=F.from&&t<F.out-1e-6||t>=F.next; };

const Chief=Base => class extends Throws(Base) {
  get kit() { return WARSPEAR; }
  get shot() { const f=this.s.f[1]; return f.state==='attack'&&SHOTS[f.move]||SHOTS.fling1; }
  aim(f, F) { const lead=LEADS[f.move]; if (lead===undefined) super.aim(f,F); else f.spLead=lead; }
  may(o, f, foe, d) { return super.may(o,f,foe,d)&&(!o.wild||!!f.wild)&&(!o.calm||!f.wild); }
  special(f, foe) {
    if (f.wild||f.health>f.most*this.spec.frenzy||this.s.now<f.cryAt) return super.special(f,foe);
    f.moves=''; f.last='warcry'; this.begins(f,foe,'warcry'); return true; }
  during(f, m, quick) {
    const foe=this.s.f[0]; if (f.move==='warcry') { if (this.passes(f,CRY.out,quick)) f.wild=1; return; }
    const next=f.moves.split(',')[0]; if (FLINGS[f.move]&&FLINGS[next]&&f.t>=m.chain) { f.moves=f.moves.split(',').slice(1).join(); this.begins(f,foe,next); return; } // however far away the player is
    super.during(f,m,quick); }
  resolve(i, move) {
    const f=this.s.f[1], cries=i===0&&f.state==='attack'&&f.move==='warcry'&&!f.wild, how=super.resolve(i,move);
    if (cries&&how==='hit'&&f.state==='attack') { const till=this.spec.stopped; f.vx=f.vz=0; f.moves=''; f.cryAt=this.s.now+this.spec.waits.cryAt; this.set(f,'recoil',{ lockFor:till, lockUntil:this.s.now+till }); }
    return how; }
};
export class ChieftainSim extends Chief(MobSim) {}
// The same in Fight the Boss: one fight decides it, alone or with friends.
export class ChieftainBossSim extends Chief(Brawls(BossSim)) {}
joins('chieftain',{ name:'Troll Chieftain', Sim:ChieftainSim, Duel:ChieftainBossSim, kit:WARSPEAR, throws:true, wide:.62, tall:1.5, mini:true });
