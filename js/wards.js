// How a boss blocks or parries a player: rarely, to disturb their rhythm. Asked for by Clarence, 30 Dec 2026: Sir Brightmane blocks, the Mountain Witch parries in her first phase, the Shogun does both, and the others do neither.
// It costs him no attack: only while he rests between two strings can he answer the start of a player's swing by raising his weapon. The swing that meets it is stopped.
// Clarence, 31 Dec 2026: "block the full combo and not retaliate, he should block the combo then proceed with his next attack", because the block is there to disturb the player's rhythm, not to punish them. So he keeps his guard up until the player's combo is over,
// rests as after any string of his own, and goes on with whatever comes next. A parry is another matter: he strikes back at once, but it has to stay rare, "a sudden shock to see an enemy parry you".
// What goes for the players goes for him: only from the front, a red attack gets through, a yellow one can only be parried, a block fills his posture bar and a parry fills that of whoever struck. What is thrown or shot gets through as well.
//
// What a kit brings, for each phase, the first and the second, '' where he doesn't do it:
// wards:{ raise: the move in which he holds his weapon in the way, from wards[0] to wards[1] in it. blocks: the move for a blow that has met it, in which he stays on guard in the same way and which begins again with every further blow. parries: the move for a parry, only of the first blow. then: the attacks after a parry, as strings of moves }
// and in numbers.js wards:{ odds: how likely he answers a swing, once he may. wait: seconds until he may again. first: none sooner than this in a fight. parry: how often it is a parry, 0 to 1, for somebody who does both. lock: how long whoever he parried can't do anything }
import { STEP, RULES, ARMS, ATTACKS } from './sim.js';

const SEES=1.5*STEP; // a swing that has begun just now
const GOES_ON=ATTACKS.slice(1); // the later blows of a combo: he never begins with the last one, there would be no combo left to meet
export const Wards=Base => class extends Base {
  get raises() { const W=this.kit.wards, f=this.s.f[1]; return W?W.raise[+!!f.hot]:''; }
  // The two moves in which he is on guard, and whether his weapon is in the way now.
  onGuard(f) { return !!this.raises&&f.state==='attack'&&(f.move===this.raises||f.move===this.kit.wards.blocks?.[+!!f.hot]); }
  guarding(f) { if (!f.giant) return super.guarding(f); if (!this.onGuard(f)) return false; const [from,to]=this.kit.M[f.move].wards; return f.t>=from-1e-6&&f.t<=to+1e-6; }
  // Is the player's next blow on its way, or can they still go on with their combo? For that long he keeps his weapon up. Once he has met a blow that is one combo: the first blow of the next one finds him ready to go on.
  pressing(p, met) { const m=p.state==='attack'&&this.blow(p,p.move); return !!m&&(p.t<m.hit?!met||GOES_ON.includes(p.move):!!m.next&&p.t<m.chain+RULES.buffer); }
  // Would he answer this swing? One draw for each swing he sees coming.
  answers(f, p) {
    const W=this.spec.wards; if (!this.raises||this.only||this.god||f.wait<=0||this.s.now<f.guardAt||p.state!=='attack'||p.t>SEES||p.move==='throw'||p.move==='critical'||p.move==='slash3') return false; const m=this.blow(p,p.move);
    return !m.red&&!m.yellow&&this.dist()<=m.reach+.6&&this.off(f,p)<=RULES.guardArc&&this.random(f)<W.odds; }
  giant(f, foe, idle) {
    const was=f.state==='attack'&&f.move===this.raises, free=f.state==='free';
    if (!idle&&this.guarding(f)&&this.pressing(foe,f.move!==this.raises)) f.t=Math.min(f.t,this.kit.M[f.move].wards[1]-.03);
    if (!idle&&free&&this.answers(f,foe)) { f.guardAt=this.s.now+this.spec.wards.wait; f.moves=''; this.begins(f,foe,this.raises); }
    super.giant(f,foe,idle); if (was&&f.state==='free') f.wait=Math.min(f.wait,.1); } // nobody struck it: he goes on attacking
  resolve(i, move) {
    if (i!==0) return super.resolve(i,move); const s=this.s, [p,f]=s.f, m=this.blow(p,move);
    if (move==='throw'||move==='critical'||m.red||m.ranged||!this.guarding(f)||this.off(f,p)>RULES.guardArc) return super.resolve(i,move);
    const W=this.kit.wards, hot=+!!f.hot, parry=f.move===W.raise[hot]&&!!W.parries?.[hot]&&(!W.blocks?.[hot]||this.random(f)<this.spec.wards.parry); if (m.yellow&&!parry) return super.resolve(i,move);
    p.landed=p.stopped=true; p.vx=p.vz=0; f.calmAt=s.now; const dist=this.dist(), say=(kind, broke, posture) => this.emit(kind,1,{ move, broke, dist, shaft:false, pressed:0, window:0, posture });
    if (parry) {
      const toll=ARMS[p.w].parried; s.freeze=Math.max(s.freeze,RULES.parryPause); p.calmAt=s.now; p.posture+=toll; p.slide=.25; const broke=p.posture>=this.full(p); say('parry',broke,toll);
      if (broke) this.breaks(0); else { const till=s.now+this.spec.wards.lock; this.set(p,'recoil',{ from:m.parry, lockFor:this.spec.wards.lock, lockUntil:till, guardLock:till }); } }
    else { const cost=m.posture*RULES.blockCost; s.freeze=Math.max(s.freeze,this.weight(p,m,true)); f.posture+=cost; const broke=f.posture>=f.brim; f.posture=Math.min(f.posture,f.brim); say('block',broke,cost); if (broke) { this.breaks(1); return 'block'; } }
    this.begins(f,p,(parry?W.parries:W.blocks)[hot]); const next=parry?W.then[hot]:['']; f.moves=next[this.random(f)*next.length|0]; return parry?'parry':'block'; }
};
