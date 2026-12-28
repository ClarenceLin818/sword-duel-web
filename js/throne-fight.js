// The fight for the throne of Kingsbell: those of the friends who want it fight each other in the middle of the king's hall until one is left. When it begins and what follows is in kingdom.js.
// The rules are a free-for-all's, see brawl.js. Everyone has their player number here, while in the level they have the one of their place in its list, so who is up against whom is put into the one before each step and back into the other after it.
import { Sim, RULES } from './sim.js';
import { BrawlSim } from './brawl.js';
import { harder } from './levels.js';
import { RING, place } from './throne.js';

const [FAR]=place(RING.to), [NEAR]=place(RING.from), WHO=['foe','mark','prey','hitBy'];
// Nobody gets out of the ring, and nothing stands in it. The weapons they throw stay in it too.
const inside={
  open:(x, z) => Math.min(x-FAR,NEAR-x,RING.wide-Math.abs(z)),
  keep:(f, room=0) => { f.x=Math.min(NEAR-room,Math.max(FAR+room,f.x)); f.z=Math.min(RING.wide-room,Math.max(-RING.wide+room,f.z)); if (f.lx!==undefined) { f.lx=f.x; f.lz=f.z; } } };
// What somebody's levels give them counts here as well.
const levelled=road => ({ full:f => road.full(f), weak:f => f.health<road.most(f)*RULES.hurtBelow/100, blow(f, move) { return harder(f,Object.getPrototypeOf(this).blow.call(this,f,move),move); } });

export class ThroneFight extends BrawlSim {
  constructor(road) { super({ sides:road.seats.map((_,k) => k) }); this.road=road; this.on=[]; Object.assign(this,inside,levelled(road)); }
  get everyone() { return this.on??[]; } // the numbers of those who fight, also of those who have fallen
  finish() {} // the level decides what happens then
  // One step for these players. idle: they stand ready, and it hasn't begun.
  run(input, on, idle) {
    const r=this.road, s=r.s, F=r.seats.map(i => s.f[i]), other=k => on.find(j => j!==k&&F[j].state!=='dead')??on.find(j => j!==k)??k; this.on=on;
    for (const k of on) for (const w of WHO) { const j=r.playerAt(F[k][w]); F[k][w]=j>=0&&on.includes(j)&&j!==k?j:w==='foe'||w==='mark'?other(k):-1; }
    this.s={ ...s, f:F, freeze:0, phase:idle?'count':'fight' }; this.events=[]; this.step(input.map(i => i.loose?i:{ ...i, foe:r.playerAt(i.foe) })); s.now=this.s.now;
    for (const k of on) for (const w of WHO) if (F[k][w]>=0) F[k][w]=r.seat(F[k][w]);
    for (const e of this.events) r.events.push({ ...e, by:r.seat(e.by), vs:r.seat(e.vs??e.by), tick:s.tick }); }
}
// Any two of them as in a duel, for what the screen asks: would this attack reach, who is on their knees, and so on.
export class ThronePair extends Sim {
  constructor(road) { super({ practice:true }); Object.assign(this,inside,levelled(road)); }
  of(s, a, b) { Object.assign(this.s,{ f:[a,b], now:s.now, tick:s.tick, phase:s.phase, freeze:0 }); return this; }
}
