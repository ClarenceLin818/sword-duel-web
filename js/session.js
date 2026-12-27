// Keeps the copies of a fight in step over the network, one in each player's browser. This is "rollback":
// your own buttons act at once (after a delay of a few hundredths of a second), the others are assumed to keep doing
// what they last did, and when their real input arrives and differs, the last few ticks are replayed with it.
// Player 0 is the host. He has a line to everyone and passes the buttons on; the others only have a line to him.
// No network code here: send(message, player) goes out, receive(message, player) comes in.
import { TICK, NEUTRAL, unknown, BITS, WEAPON_IDS, ATTACKS, SPECIALS, CHARGES, PLAIN, FLOORS, STRUCK, copyState } from './sim.js';
const KEEP=240, SYNC=60;

export class Session {
  // idle: the input to use for the first ticks, before the first real one counts. count: how many players. id: which fight this is, so that late messages from the last one are left out.
  constructor(sim, me, delay, idle, send, clock=() => performance.now(), count=2, id=0) {
    Object.assign(this,{ sim, me, delay, idle, send, clock, count, id }); this.inputs=Array.from({ length:count },() => []); for (let i=0;i<delay;i++) this.inputs[me].push(idle);
    this.used=Array.from({ length:count },() => []); this.gone=Array(count).fill(null); // gone: the tick a player left at, the same on every machine
    this.lines=new Map(); for (const p of me?[0]:[...Array(count).keys()].slice(1)) this.lines.set(p,{ acked:Array(count).fill(0), rtt:0, lead:0, heard:clock(), stamp:null });
    this.ahead=count>2?32:24; this.snaps=new Map(); this.dirty=Infinity; this.acc=0; this.prev=null; this.odd=false;
    this.sync=null; this.synced=0; this.played=[]; this.stats={ rollbacks:0, deepest:0, repairs:0, stalls:0 }; this.onNudge=() => {};
  }
  get others() { return this.inputs.map((_,p) => p).filter(p => p!==this.me); }
  get rtt() { return Math.max(0,...[...this.lines.values()].map(l => l.rtt)); } set rtt(v) { for (const l of this.lines.values()) l.rtt=v; }
  // Up to which tick this player's buttons are known, and everyone's.
  upTo(p) { const n=this.inputs[p].length; return this.gone[p]!=null&&n>=this.gone[p]?Infinity:n; }
  get ready() { return Math.min(...this.others.map(p => this.upTo(p))); }
  get known() { return Math.min(this.ready,this.inputs[this.me].length,this.sim.s.tick); }
  get waiting() { return Math.max(0,...[...this.lines.values()].map(l => this.clock()-l.heard)); }
  // Whom the fight is waiting for, or -1: a line that has gone quiet, or the player whose buttons are furthest behind.
  get slow() { for (const [p,l] of this.lines) if (this.clock()-l.heard>700) return p; if (this.sim.s.tick-this.ready<this.ahead) return -1; return this.others.reduce((a,p) => this.upTo(p)<this.upTo(a)?p:a); }
  input(p, t) { if (this.gone[p]!=null&&t>=this.gone[p]) return null; const q=this.inputs[p]; return t<q.length?q[t]:q.length?q.at(-1):this.idle==null?NEUTRAL:unknown(this.idle); }
  receive(m, from=this.me?0:1) {
    const now=this.clock(), l=this.lines.get(from); if (!l||(m.n|0)!==this.id) return;
    if (m.t==='i' && Array.isArray(m.q) && Array.isArray(m.a)) {
      l.heard=now;
      for (const e of m.q) { if (!Array.isArray(e)) continue; const [p,f,list]=e; if (!Array.isArray(list)||!Number.isInteger(f)||p===this.me||(this.me?!this.inputs[p]:p!==from)) continue; const q=this.inputs[p];
        list.forEach((x,n) => { const at=f+n; if (at!==q.length||!Number.isInteger(x)||this.gone[p]!=null&&at>=this.gone[p]) return; q.push(x&BITS); if (at<this.sim.s.tick&&this.used[p][at]!==q[at]) this.dirty=Math.min(this.dirty,at); }); }
      if (this.me&&Array.isArray(m.x)) for (const e of m.x) if (Array.isArray(e)&&e[0]!==this.me&&this.inputs[e[0]]&&this.gone[e[0]]==null&&Number.isInteger(e[1])&&e[1]>=this.inputs[e[0]].length) this.leave(e[0],e[1]);
      m.a.forEach((n,p) => { if (this.inputs[p]) l.acked[p]=Math.max(l.acked[p],Math.min(n|0,this.inputs[p].length)); }); l.stamp=[m.c,now];
      if (m.e!=null) { const r=now-m.e-m.h; if (r>=0&&r<5000) l.rtt=l.rtt?l.rtt*.9+r*.1:r; }
      l.lead=l.lead*.9+(this.sim.s.tick-(m.k+l.rtt/2/1000/TICK))*.1;
    } else if (m.t==='s' && this.me && valid(m.s,this.sim)) this.sync=m.s;
  }
  // A player has left. The host decides at which tick, after their last button that reached him, and tells the others.
  leave(p, at=this.inputs[p].length) { if (this.gone[p]!=null) return; this.gone[p]=at; if (at<this.sim.s.tick) this.dirty=Math.min(this.dirty,at); if (!this.me) this.lines.delete(p); }
  replay() {
    // The host's copy is the referee. Browsers can round sums differently, so once a second the others check and correct theirs.
    const y=this.sync; if (y && this.ready>=y.tick && this.sim.s.tick>y.tick) { this.sync=null; const mine=this.snaps.get(y.tick);
      if (mine && this.dirty>=y.tick && JSON.stringify(mine)!==JSON.stringify(y)) { this.snaps.set(y.tick,y); this.dirty=y.tick; this.stats.repairs++; } }
    const to=this.sim.s.tick; if (this.dirty>=to) { this.dirty=Infinity; return; }
    const from=this.snaps.get(this.dirty); this.dirty=Infinity; if (!from) return; // older than anything kept; the next check repairs it
    const old=this.sim.s.f.map(f => [f.x,f.z]); this.stats.rollbacks++; this.stats.deepest=Math.max(this.stats.deepest,to-from.tick);
    this.sim.s=copyState(from); while (this.sim.s.tick<to) this.advance();
    this.sim.s.f.forEach((f,i) => { if (old[i]&&(old[i][0]!==f.x||old[i][1]!==f.z)) this.onNudge(i,old[i][0]-f.x,old[i][1]-f.z); });
  }
  advance() {
    const t=this.sim.s.tick, all=this.inputs.map((q,p) => { const x=this.input(p,t); this.used[p][t]=x; if (x===null&&q.length>=this.gone[p]) while (q.length<=t) q.push(null); return x; });
    this.snaps.set(t,copyState(this.sim.s)); this.snaps.delete(t-KEEP); this.prev=this.snaps.get(t); if (this.sim.opts.boss||this.sim.opts.brawl) this.sim.tick(all); else this.sim.tick(all[0],all[1]);
  }
  // Moves the fight on by dt seconds. read() gives this player's packed input and is asked once per tick.
  update(dt, read) {
    this.replay();
    // Whoever is ahead of the others slows down by up to 5%, so all wait equally little.
    const L=[...this.lines.values()], lead=L.length?L.reduce((a,l) => a+l.lead,0)/L.length:0; this.acc=Math.min(this.acc+dt*(1-Math.max(-.05,Math.min(.05,lead*.02))),.25); let sent=false;
    while (this.acc>=TICK) {
      if (this.sim.s.tick-this.ready>=this.ahead) { this.stats.stalls++; this.acc=0; break; }
      this.acc-=TICK; this.inputs[this.me].push(read()&BITS); this.advance(); sent=true;
    }
    this.odd=!this.odd; if (sent&&(this.count<3||this.odd)||dt===0||this.clock()-(this.last||0)>50) this.flush(); // with more players the host has more to send, so every second time is enough
    if (this.me===0) { const t=this.known; if (t-this.synced>=SYNC) { const s=t===this.sim.s.tick?this.sim.s:this.snaps.get(t); if (s) { this.synced=t; for (const p of this.lines.keys()) this.send({ t:'s', n:this.id, s },p); } } }
    return this.fresh();
  }
  // Every packet repeats all inputs the other side has not confirmed, so a late one does no harm. q: [player, first tick, inputs]. a: how much of everyone's is known here. x: who has left, and when.
  flush() { const now=this.last=this.clock(), a=this.inputs.map(q => q.length), x=this.gone.flatMap((t,p) => t==null?[]:[[p,t]]);
    for (const [to,l] of this.lines) { const q=[]; this.inputs.forEach((list,p) => { if (p===to||this.me&&p!==this.me) return; const f=l.acked[p], some=list.slice(f,Math.min(f+120,this.gone[p]??Infinity)); if (some.length) q.push([p,f,some]); });
      this.send({ t:'i', n:this.id, k:this.sim.s.tick, q, a, ...(this.me||!x.length?{}:{ x }), c:now, e:l.stamp?.[0], h:l.stamp?now-l.stamp[1]:0 },to); } }
  // Events not shown yet. A replay makes the same hit again a few ticks earlier or later, and that must not sound twice.
  fresh() {
    const out=[], now=this.sim.s.tick; this.played=this.played.filter(e => now-e.tick<120);
    for (const e of this.sim.events) if (!this.played.some(p => p.kind===e.kind&&p.by===e.by&&p.who===e.who&&p.move===e.move&&Math.abs(p.tick-e.tick)<=14)) { this.played.push(e); out.push(e); }
    this.sim.events.length=0; return out;
  }
}
// The other browser's word is not trusted blindly: a broken state would crash the drawing.
function valid(s, sim) { return sim.opts.boss?validBoss(s,sim):sim.opts.brawl?validBrawl(s,sim):validDuel(s); }
function validDuel(s, n=2, sides=2) {
  try { const num=o => Object.entries(o).every(([k,v]) => typeof v!=='number'||Number.isFinite(v));
    return num(s) && Number.isInteger(s.tick) && ['count','fight','end','over'].includes(s.phase) && !!FLOORS[s.map] && s.wins.length===sides && s.wins.every(Number.isInteger) && s.again.length===n && s.f.length===n &&
      s.f.every(f => num(f) && ['x','z','face','health','posture','t','flash','begun','still','clipT','air','coolAt','lockUntil','guardLock','lockFor','riposteTill','extra','extraWas','heading','rootWas','dive','pull','carry','carryFor','carryV','carryA','quietAt','flyFor','flyA','flyX','flyZ','fallX','fallZ','fallY','restX','restZ','restAt'].every(k => typeof f[k]==='number') && WEAPON_IDS.includes(f.w) && ['free','attack','hit','recoil','stagger','dead','dash','roll','jump','pickup'].includes(f.state) && (f.state==='attack'?[...ATTACKS,...SPECIALS,...CHARGES,...PLAIN,'critical'].includes(f.move):f.move==='') && typeof f.backed==='boolean' && ['','dash','roll','jump'].includes(f.want) && [0,1,2,3,4,5,6,7].includes(f.way) && ['','parryL','parryR','hitL','hitR','hitH','hitS',...STRUCK].includes(f.from) && ['','jolt','joltH','parryL','parryR'].includes(f.clip));
  } catch { return false; }
}
// The same for a fight between several: each checked like a duellist, and whom they are up against has to exist.
function validBrawl(s, sim) {
  try { const n=sim.sides.length, who=(x,least) => Number.isInteger(x)&&x>=least&&x<n;
    return validDuel(s,n,sim.s.wins.length) && s.f.every((f,i) => Number.isFinite(f.pause) && Number.isInteger(f.struck) && typeof f.gone==='boolean' && who(f.foe,0) && f.foe!==i && who(f.mark,0) && f.mark!==i && who(f.prey,-1) && who(f.hitBy,-1));
  } catch { return false; }
}
// The same for the boss fight: the players, who are checked like duellists, and among them, as fighter 1, the boss with his own states, moves and numbers.
function validBoss(s, sim) {
  try { const b=s.f[1], K=sim.kit, num=(f,keys) => keys.every(k => Number.isFinite(f[k])), team=s.f.filter((_,i) => i!==1), n=sim.s.again.length;
    return s.f.length===n+1 && validDuel({ ...s, f:team },n) && team.every(p => num(p,['pause','took','dealt']) && p.took<32 && typeof p.gone==='boolean') &&
      b.giant===true && b.w===K.arms && Object.values(b).every(v => typeof v!=='number'||Number.isFinite(v)) && num(b,['x','z','vx','vz','face','health','posture','most','brim','t','clipT','flash','begun','still','slide','lockUntil','guardLock','lockFor','calmAt','run','seed','hitN','wait','goWas','far','spinAt','leapAt',...(K.numbers||[])]) && b.most>0 && b.brim>0 && b.target!==1 && !!s.f[b.target] &&
      ['free','attack','hit','recoil','stagger','dead','ignite'].includes(b.state) && (b.state==='attack'?!!K.M[b.move]:b.move==='') && typeof b.hot==='boolean' && typeof b.last==='string' && typeof b.moves==='string' && b.moves.split(',').every(k => !k||!!K.M[k]) && (!K.check||K.check(b)); // check: whatever else a kit keeps in his state
  } catch { return false; }
}
