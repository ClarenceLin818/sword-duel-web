// The Shogun: a warlord with one katana, half as tall again as a fighter and the fastest of the bosses. He fights by Big Toast's rules (boss.js) with his own moves.
// At half health he drives the sword into himself and draws a short one out of his blood; from then on he fights with both, and his blood reaches players far away.
import { NUMBERS } from '../../../definitions/numbers.js';
import { STEP, RULES, height } from '../../../rules/sim.js';
import { BossSim, BOSS, apart, built, enlist } from '../../../engines/boss.js';
import { SHOGUN_MOVES as M, SHOGUN_CLIPS, SHOGUN_CLIPS2, STRIDE, THROW, FLURRY, LANCE, TIDES, OATH, bossPose, bossSticks, thrown } from './shogun-moves.js';
import { Wards } from '../../../rules/boss-blocking.js';
import { joins, lord } from '../../../definitions/registry.js';
import { arenaNo } from '../../../definitions/catalog.js';

export const SHOGUN={ ...built('shogun'), name:'The Shogun', map:arenaNo('shogun'), start:[-5,5],
  pair:{ ...built('shogun').pair, apart:2.4 },
  radius:.62, kneel:3.0, critical:2.4, struck:SHOGUN_CLIPS.struck.total, ignite:SHOGUN_CLIPS.ignite.total,
  turn:7, aim:5.5, walk:STRIDE.speed, run:7, accel:20, haste:1.12, // run: metres a second when the player is further than far
  keep:[3.1,1.5], far:5, follow:5.2, step:2.6, front:.70,
  nag:.04,
  // What waits on what: spinAt, leapAt, grabAt, lanceAt, tidesAt: the gale, the charged draw, the grab and the two attacks with blood
  shock:{ ...BOSS.shock, color:'#c4161c' },
  reach:[1.75,.62] }; // the grab: how far in front of him it catches someone, between the two middles, and how far to either side

// What he can do. See STRINGS in boss.js. Clarence, 30 Dec 2026: "attacks should be unique, having the same attack combo but with the final strike delayed will make the game feel inconsistent and frustrating". So every move always takes the same time, and the Held cut, his straight cut held for longer, comes on its own and not at the end of the combo that ends in the straight cut.
const STRINGS=[
  { id:'three', moves:['kesa','rise','fall'], near:0, far:4.8, w:4, hot:0 }, { id:'still', moves:['still'], near:0, far:4.8, w:3, hot:0 }, { id:'level', moves:['level','kesa2','lunge'], near:0, far:4.8, w:3, hot:0 },
  { id:'four', moves:['level','kesa2','rise','fall'], near:0, far:3.6, w:2.5, hot:0 }, { id:'lunge', moves:['lunge'], near:2.6, far:5.4, w:2, hot:0 }, { id:'dashcut', moves:['dashcut'], near:4.2, far:11, w:5, hot:0 },
  { id:'press', moves:['press','sidecut'], near:0, far:4.8, w:0, hot:3 }, { id:'needle', moves:['press','sidecut','needle'], near:0, far:4.8, w:0, hot:3 }, { id:'flow', moves:['flow','scissor'], near:0, far:4.8, w:0, hot:4 }, { id:'pins', moves:['press','sidecut','flow','scissor'], near:0, far:4.2, w:0, hot:2 },
  { id:'wings', moves:['twinrush','sidecut'], near:4.2, far:11, w:0, hot:4 }, { id:'lance', moves:['lance'], near:0, far:14, w:0, hot:3, wait:'lanceAt' }, { id:'tides', moves:['tides'], near:0, far:13, w:0, hot:3, wait:'tidesAt' },
  { id:'gale', moves:['gale'], near:1.5, far:9.5, w:3, hot:3, wait:'spinAt' }, { id:'iai', moves:['iai1'], near:0, far:6.2, w:3.5, hot:2.5, wait:'leapAt' }, { id:'seize', moves:['seize'], near:0, far:9.5, w:6, hot:10, wait:'grabAt' } ];
const STORM=['gale','twingale'], FIRM=['cast',...STORM]; // nothing staggers him during these
// The charged draw, asked for by Clarence 29 Dec 2026: the blade clicks home at .59 s, always, and the cut is heard as he lets go. No warning tone and no common swing.
const DRAWN=[['iaiclick',.59],['iaicut',M.iai1.hits[0].at-.08]];

export const DAISHO=enlist({ id:'shogun', music:'shogun', spec:SHOGUN, M, clips:SHOGUN_CLIPS, clips2:{ ...SHOGUN_CLIPS2, ignite:SHOGUN_CLIPS.ignite }, pose:bossPose, sticks:bossSticks, drills:{ skip:['cast'], far:{ twingale:9.5 }, hot:['twingale'], cold:['gale'] }, thick:.10, arms:'daisho', variant:'katana', by:NUMBERS.shogun, alone:'level lunge press sidecut needle flow', strings:STRINGS, spin:'gale', grabs:{ seize:{ hold:'cast', reach:SHOGUN.reach } }, holds:{ cast:{ release:THROW.free+2e-6, lands:THROW.lands, ahead:(t,from) => thrown(t,from).ahead, lost:{ lies:[RULES.heavy[0],RULES.heavy[1],'hitH'] }, pause:() => RULES.hitPause } }, attacks:{ combo:'kesa kesa2 rise fall level lunge press sidecut needle flow', charged:'iai1 still', heavy:'scissor', charge:'dashcut twinrush', whirl:'gale twingale', shot:'lance tides', grab:'seize', hold:'cast', ward:'bladeup bladeheld bladeturn' }, wards:{ raise:['bladeup',''], blocks:['bladeheld',''], parries:['bladeturn',''], then:[['kesa,rise','level','lunge'],['']] }, red:'cast', steady:['cast','lance','tides','seize','iai1',...STORM], streaks:['iai1',...STORM],
  own:{ waves:[] }, wakes:{ grabAt:SHOGUN.firsts.grabAt, lanceAt:SHOGUN.firsts.lanceAt, tidesAt:SHOGUN.firsts.tidesAt }, check:b => Array.isArray(b.waves)&&b.waves.length<=16&&b.waves.length%4===0&&b.waves.every(Number.isFinite),
  mute:['iai1'], solo:{ cast:[THROW.stomp-.15,THROW.stomp+.1] }, sounds:{ iai1:DRAWN, seize:[['sheathe',.12]], cast:[['slam',THROW.slam-.02],['bones',THROW.stomp-.01]], lance:[['bloodlance',LANCE.out-.02]], tides:TIDES.calls.map(t => ['bloodwave',t-.02]), ignite:'oath' } });

// How red the sky is, from 0 to 1: from the moment the sword goes in until he is beaten.
export const bloody=(f, t=f.t) => { const up=x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }; return !f.hot?0:f.state==='ignite'?up((t-OATH.stab)/1.4):f.state==='dead'?1-up((t-.4)/2.6):1; };
// Where wave k of f.waves is t seconds into the attack: how far it has come, or -1 when it isn't there.
export const wave=(f, k, t=f.t) => { const way=TIDES.from+(t-f.waves[k])*TIDES.speed; return t>=f.waves[k]&&way<=TIDES.far?way:-1; };

// f.grabAt, f.lanceAt, f.tidesAt: none sooner than this. f.caught: see grabs.js.
// f.waves: the waves of blood on their way, as [when it left his blade, x, z, which way] one after the other. A new list each time, because copies of the state share it.
export class ShogunSim extends Wards(BossSim) {
  get kit() { return DAISHO; }
  unbroken(f) { return f.state==='ignite'||f.state==='attack'&&FIRM.includes(f.move); }
  paces(f, d) { return f.wait<.45&&d>this.spec.far?this.spec.run:super.paces(f,d); }
  // He turns so fast that nobody is behind him for long, so he has no answer to that but turning.
  decide(f, foe) { const a=this.toward(f,foe)-f.face; if (Math.cos(a)>.75) super.decide(f,foe); }
  begins(f, foe, k) { if (k==='gale'&&f.hot) k='twingale'; if (f.waves.length) f.waves=[]; super.begins(f,foe,k); this.judges(f,M[f.move]); }
  // How far he goes with this move, so that he ends up at arm's length: judged anew until his aim is fixed.
  judges(f, m) { if (m.leap) f.far=Math.max(m.leap[0],Math.min(m.leap[1],f.goWas+this.span()-m.reach)); }
  during(f, m, quick) {
    if (this.holding(f)) return super.during(f,m,quick);
    const now=t => this.passes(f,t,quick), foe=this.s.f[0];
    if (f.t<Math.min(m.aim,m.hits[0].at)) this.judges(f,m);
    if (m.chases&&f.t>=m.chases[0]&&f.t<m.chases[1]) this.turn(f,this.toward(f,foe),m.chases[2]*STEP);
    if (f.move==='lance'&&now(LANCE.out)) this.emit('lance',1);
    if (f.move==='tides') TIDES.calls.forEach((t,i) => { if (now(t)) { f.waves=[...f.waves,t,f.x,f.z,f.face]; this.emit('wave',1,{ wave:i }); } }); }
  giant(f, foe, idle) {
    const was=f.t, rage=f.state==='ignite'; super.giant(f,foe,idle); if (rage) for (const t of [OATH.stab,OATH.burst]) if (was<t&&f.t>=t) this.emit('tremor',1,{ burst:t===OATH.burst });
    if (f.waves.length&&!(f.state==='attack'&&f.move==='tides')) f.waves=[]; }
  // Parrying a cut of the gale doesn't end it, and until the last one his posture can't break.
  blow(f, move) { const m=super.blow(f,move); return f.giant&&STORM.includes(move)&&f.hitN<M[move].hits.length-1?{ ...m, ranged:true, parried:Math.max(0,Math.min(FLURRY.toll,this.full(f)-1-f.posture)) }:m; }
  lands(f) {
    if (!f.giant||f.state!=='attack'||f.move!=='tides') return super.lands(f); const foe=this.s.f[0]; if (foe.state==='dead'||this.immune(foe)||this.slips(foe)) return false;
    for (let k=0;k<f.waves.length;k+=4) { if (k/4<=f.hitN) continue; const way=wave(f,k); if (way<0) continue; const [ahead,side]=this.aside(foe,f.waves[k+1],f.waves[k+2],f.waves[k+3]);
      if (Math.abs(ahead-way)<=TIDES.deep+this.spec.body[2]&&Math.abs(side)<=TIDES.wide+this.spec.body[2]) { f.hitN=k/4; return true; } }
    return false; }
  strikes(f, foe, m, n) {
    const [ahead,side]=this.aside(foe,f.x,f.z,f.face);
    if (f.move==='lance') { const [a]=bossSticks(bossPose(m,f.t)).l, up=height(foe), [y0,y1,r]=this.spec.body, p=[a[0],a[1],Math.max(a[2],Math.min(a[2]+LANCE.long,ahead))]; return apart([p,p,LANCE.wide],side,ahead,up+y0,up+y1)[0]<=r; } // the short sword and the streak of blood that one sees shoot straight out of it
    return super.strikes(f,foe,m,n); }
}
joins('shogun',lord(DAISHO,ShogunSim));
