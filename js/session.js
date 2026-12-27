// Keeps two copies of the duel in step over the network, one in each browser. This is "rollback":
// your own buttons act at once (after a delay of a few hundredths of a second), the other player is assumed to keep doing
// what they last did, and when their real input arrives and differs, the last few ticks are replayed with it.
// No network code here: send(message) goes out, receive(message) comes in.
import { BOSS_MOVES } from './boss-moves.js';
import { TICK, NEUTRAL, BITS, WEAPON_IDS, ATTACKS, SPECIALS, CHARGES, PLAIN, FLOORS, STRUCK, copyState } from './sim.js';
const AHEAD=24, KEEP=240, SYNC=60;

export class Session {
  // idle: the input to use for the first ticks, before the first real one counts
  constructor(sim, me, delay, idle, send, clock=() => performance.now()) {
    Object.assign(this,{ sim, me, delay, send, clock }); this.inputs=[[],[]]; for (let i=0;i<delay;i++) this.inputs[me].push(idle);
    this.idle=idle; this.used=[]; this.snaps=new Map(); this.acked=0; this.dirty=Infinity; this.acc=0; this.prev=null; this.rtt=0; this.lead=0; this.heard=clock(); this.stamp=null;
    this.sync=null; this.synced=0; this.played=[]; this.stats={ rollbacks:0, deepest:0, repairs:0, stalls:0 }; this.onNudge=() => {};
  }
  get theirs() { return this.inputs[1-this.me]; }
  get waiting() { return this.clock()-this.heard; }
  receive(m) {
    const now=this.clock();
    if (m.t==='i' && Array.isArray(m.i) && Number.isInteger(m.f)) {
      this.heard=now; const q=this.theirs;
      m.i.forEach((x,n) => { const at=m.f+n; if (at!==q.length||!Number.isInteger(x)) return; q.push(x&BITS); if (at<this.sim.s.tick&&this.used[at]!==q[at]) this.dirty=Math.min(this.dirty,at); });
      this.acked=Math.max(this.acked,Math.min(m.a|0,this.inputs[this.me].length)); this.stamp=[m.c,now];
      if (m.e!=null) { const r=now-m.e-m.h; if (r>=0&&r<5000) this.rtt=this.rtt?this.rtt*.9+r*.1:r; }
      this.lead=this.lead*.9+(this.sim.s.tick-(m.k+this.rtt/2/1000/TICK))*.1;
    } else if (m.t==='s' && this.me===1 && (this.sim.opts.pair?validPair:valid)(m.s)) this.sync=m.s;
  }
  replay() {
    // The host's copy is the referee. Browsers can round sums differently, so once a second the guest checks and corrects its own.
    const y=this.sync; if (y && this.theirs.length>=y.tick && this.sim.s.tick>y.tick) { this.sync=null; const mine=this.snaps.get(y.tick);
      if (mine && this.dirty>=y.tick && JSON.stringify(mine)!==JSON.stringify(y)) { this.snaps.set(y.tick,y); this.dirty=y.tick; this.stats.repairs++; } }
    const to=this.sim.s.tick; if (this.dirty>=to) { this.dirty=Infinity; return; }
    const from=this.snaps.get(this.dirty); this.dirty=Infinity; if (!from) return; // older than anything kept; the next check repairs it
    const old=this.sim.s.f.map(f => [f.x,f.z]); this.stats.rollbacks++; this.stats.deepest=Math.max(this.stats.deepest,to-from.tick);
    this.sim.s=copyState(from); while (this.sim.s.tick<to) this.advance();
    this.sim.s.f.forEach((f,i) => { if (old[i][0]!==f.x||old[i][1]!==f.z) this.onNudge(i,old[i][0]-f.x,old[i][1]-f.z); });
  }
  advance() {
    const t=this.sim.s.tick, q=this.theirs, them=t<q.length?q[t]:q.length?q.at(-1):NEUTRAL, both=[0,0];
    both[this.me]=this.inputs[this.me][t]; both[1-this.me]=this.used[t]=them; this.snaps.set(t,copyState(this.sim.s)); this.snaps.delete(t-KEEP); this.prev=this.snaps.get(t); this.sim.tick(both[0],both[1]);
  }
  // Moves the duel on by dt seconds. read() gives this player's packed input and is asked once per tick.
  update(dt, read) {
    this.replay();
    // Whoever is ahead of the other slows down by up to 5%, so both wait equally little.
    this.acc=Math.min(this.acc+dt*(1-Math.max(-.05,Math.min(.05,this.lead*.02))),.25); let sent=false;
    while (this.acc>=TICK) {
      if (this.sim.s.tick-this.theirs.length>=AHEAD) { this.stats.stalls++; this.acc=0; break; }
      this.acc-=TICK; this.inputs[this.me].push(read()&BITS); this.advance(); sent=true;
    }
    if (sent||dt===0||this.clock()-(this.last||0)>50) this.flush();
    if (this.me===0 && Math.min(this.theirs.length,this.sim.s.tick)-this.synced>=SYNC) { const t=Math.min(this.theirs.length,this.sim.s.tick), s=t===this.sim.s.tick?this.sim.s:this.snaps.get(t); if (s) { this.synced=t; this.send({ t:'s', s }); } }
    return this.fresh();
  }
  // Every packet repeats all inputs the other side has not confirmed, so a lost one does no harm.
  flush() { const q=this.inputs[this.me], now=this.clock(); this.last=now; this.send({ t:'i', k:this.sim.s.tick, f:this.acked, i:q.slice(this.acked,this.acked+120), a:this.theirs.length, c:now, e:this.stamp?.[0], h:this.stamp?now-this.stamp[1]:0 }); }
  // Events not shown yet. A replay makes the same hit again a few ticks earlier or later, and that must not sound twice.
  fresh() {
    const out=[], now=this.sim.s.tick; this.played=this.played.filter(e => now-e.tick<120);
    for (const e of this.sim.events) if (!this.played.some(p => p.kind===e.kind&&p.by===e.by&&p.who===e.who&&p.move===e.move&&Math.abs(p.tick-e.tick)<=14)) { this.played.push(e); out.push(e); }
    this.sim.events.length=0; return out;
  }
}
// The other browser's word is not trusted blindly: a broken state would crash the drawing.
function valid(s) {
  try { const num=o => Object.entries(o).every(([k,v]) => typeof v!=='number'||Number.isFinite(v));
    return num(s) && Number.isInteger(s.tick) && ['count','fight','end','over'].includes(s.phase) && !!FLOORS[s.map] && s.wins.length===2 && s.wins.every(Number.isInteger) && s.again.length===2 && s.f.length===2 &&
      s.f.every(f => num(f) && ['x','z','face','health','posture','t','flash','begun','still','clipT','air','coolAt','lockUntil','guardLock','lockFor','riposteTill','extra','extraWas','heading','rootWas','dive','pull','carry','carryFor','carryV','carryA','quietAt','flyFor','flyA','flyX','flyZ','fallX','fallZ','fallY','restX','restZ','restAt'].every(k => typeof f[k]==='number') && WEAPON_IDS.includes(f.w) && ['free','attack','hit','recoil','stagger','dead','dash','roll','jump','pickup'].includes(f.state) && (f.state==='attack'?[...ATTACKS,...SPECIALS,...CHARGES,...PLAIN,'critical'].includes(f.move):f.move==='') && ['','dash','roll','jump'].includes(f.want) && [0,1,2,3,4,5,6,7].includes(f.way) && ['','parryL','parryR','hitL','hitR','hitH','hitS',...STRUCK].includes(f.from) && ['','jolt','joltH','parryL','parryR'].includes(f.clip));
  } catch { return false; }
}
// The same for the boss fight: two players, who are checked like duellists, and between them the boss with his own states, moves and numbers.
function validPair(s) {
  try { const [a,b,c]=s.f, num=(f,keys) => keys.every(k => Number.isFinite(f[k])), team=[a,c];
    return s.f.length===3 && valid({ ...s, f:team }) && team.every(p => num(p,['pause','took','dealt']) && p.took<4 && typeof p.gone==='boolean') &&
      b.giant===true && b.w==='sticks' && Object.values(b).every(v => typeof v!=='number'||Number.isFinite(v)) && num(b,['x','z','vx','vz','face','health','posture','most','brim','t','clipT','flash','begun','still','slide','lockUntil','guardLock','lockFor','calmAt','run','seed','hitN','wait','goWas','far','spinAt','leapAt']) && b.most>0 && b.brim>0 && [0,2].includes(b.target) &&
      ['free','attack','hit','recoil','stagger','dead','ignite'].includes(b.state) && (b.state==='attack'?!!BOSS_MOVES[b.move]:b.move==='') && typeof b.hot==='boolean' && typeof b.last==='string' && typeof b.moves==='string' && b.moves.split(',').every(k => !k||!!BOSS_MOVES[k]);
  } catch { return false; }
}
