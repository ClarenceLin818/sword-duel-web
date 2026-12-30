// How a boss blocks or parries a player: rarely, to disturb their rhythm. Asked for by Clarence, 30 Dec 2026: Sir Brightmane blocks, the Mountain Witch parries in her first phase, the Shogun does both, and the others do neither.
// It costs him no attack: only while he rests between two strings can he answer the start of a player's swing by raising his weapon. The swing that meets it is stopped, and he strikes back at once.
// What goes for the players goes for him: only from the front, a red attack gets through, a yellow one can only be parried, a block fills his posture bar and a parry fills that of whoever struck. What is thrown or shot gets through as well.
//
// What a kit brings, for each phase, the first and the second, '' where he doesn't do it:
// wards:{ raise: the move in which he holds his weapon in the way, from wards[0] to wards[1] in it. blocks, parries: the move that follows when a blow meets it. then: the attacks after that, as strings of moves }
// and in numbers.js wards:{ odds: how likely he answers a swing, once he may. wait: seconds until he may again. first: none sooner than this in a fight. parry: how often it is a parry, 0 to 1. lock: how long whoever he parried can't do anything }
import { STEP, RULES, ARMS } from './sim.js';

const SEES=1.5*STEP; // a swing that has begun just now
export const Wards=Base => class extends Base {
  get raises() { const W=this.kit.wards, f=this.s.f[1]; return W?W.raise[+!!f.hot]:''; }
  // Is his weapon in the way now?
  guarding(f) { if (!f.giant) return super.guarding(f); const k=this.raises; if (!k||f.state!=='attack'||f.move!==k) return false; const [from,to]=this.kit.M[k].wards; return f.t>=from-1e-6&&f.t<=to+1e-6; }
  // Would he answer this swing? One draw for each swing he sees coming.
  answers(f, p) {
    const W=this.spec.wards; if (!this.raises||this.only||this.god||f.wait<=0||this.s.now<f.guardAt||p.state!=='attack'||p.t>SEES||p.move==='throw'||p.move==='critical') return false; const m=this.blow(p,p.move);
    return !m.red&&!m.yellow&&this.dist()<=m.reach+.6&&this.off(f,p)<=RULES.guardArc&&this.random(f)<W.odds; }
  giant(f, foe, idle) {
    const was=f.state==='attack'&&f.move===this.raises, free=f.state==='free';
    if (!idle&&free&&this.answers(f,foe)) { f.guardAt=this.s.now+this.spec.wards.wait; f.moves=''; this.begins(f,foe,this.raises); }
    super.giant(f,foe,idle); if (was&&f.state==='free') f.wait=Math.min(f.wait,.1); } // nobody struck it: he goes on attacking
  resolve(i, move) {
    if (i!==0) return super.resolve(i,move); const s=this.s, [p,f]=s.f, m=this.blow(p,move);
    if (move==='throw'||move==='critical'||m.red||m.ranged||!this.guarding(f)||this.off(f,p)>RULES.guardArc) return super.resolve(i,move);
    const W=this.kit.wards, hot=+!!f.hot, parry=!!W.parries?.[hot]&&(!W.blocks?.[hot]||this.random(f)<this.spec.wards.parry); if (m.yellow&&!parry) return super.resolve(i,move);
    p.landed=p.stopped=true; p.vx=p.vz=0; f.calmAt=s.now; const dist=this.dist(), say=(kind, broke, posture) => this.emit(kind,1,{ move, broke, dist, shaft:false, pressed:0, window:0, posture });
    if (parry) {
      const toll=ARMS[p.w].parried; s.freeze=Math.max(s.freeze,RULES.parryPause); p.calmAt=s.now; p.posture+=toll; p.slide=.25; const broke=p.posture>=this.full(p); say('parry',broke,toll);
      if (broke) this.breaks(0); else { const till=s.now+this.spec.wards.lock; this.set(p,'recoil',{ from:m.parry, lockFor:this.spec.wards.lock, lockUntil:till, guardLock:till }); } }
    else { const cost=m.posture*RULES.blockCost; s.freeze=Math.max(s.freeze,this.weight(p,m,true)); f.posture+=cost; const broke=f.posture>=f.brim; f.posture=Math.min(f.posture,f.brim); say('block',broke,cost); if (broke) { this.breaks(1); return 'block'; } }
    const next=W.then[hot]; this.begins(f,p,(parry?W.parries:W.blocks)[hot]); f.moves=next[this.random(f)*next.length|0]; return parry?'parry':'block'; }
};
