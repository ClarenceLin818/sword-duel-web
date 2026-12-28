// The Scoutmaster: an opponent for practice, half as tall again as a fighter, with nothing but his long arms. He fights by the bosses' rules (boss.js),
// but in rounds like a duelist, on any map and without a second phase. His hug can't be blocked or parried: whoever is caught is lifted to his eyes and screamed at.
import { RULES, STEP, FLOORS, Sim, IMPACT } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { SCOUT } from './scout.js';
import { SCOUTMASTER_MOVES as M, SCOUTMASTER_CLIPS, SCOUTMASTER_UNPARRYABLE, STRIDE, HOLD, BODY, SCALE, bossPose, bossSticks, carried } from './scoutmaster-moves.js';

// Three times the Scout's posture and, at first, health; then half as much health again, all as Clarence asked. A parry costs him as much as the Scout: three of them break his posture.
export const LIFE=[Math.round(SCOUT.health*3*1.5),SCOUT.posture*3];
export const SCOUTMASTER={ ...BOSS, name:'Scoutmaster', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried,
  radius:.55, kneel:2.4, critical:1.9, struck:SCOUTMASTER_CLIPS.struck.total, ignite:SCOUTMASTER_CLIPS.ignite.total,
  turn:4.8, aim:5.5, walk:STRIDE.speed, accel:14, hot:0, haste:1, // hot 0: he never gets a second phase
  step:2.4, pause:[[.10,.45],[.10,.45]], nag:.12, first:.4,
  keep:[2.5,1.25], follow:3.6, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  reach:2.05, wide:.80,       // the hug: how far in front of him it catches someone, between the two middles, and how far to either side
  hugWait:5, firstHug:2, guarded:2.5, // seconds between two hugs, none sooner than this in a round, and how much likelier it is against someone who is blocking
  front:.60 };

const STRINGS=[ { id:'swipe', moves:['swipe'], near:0, far:3.0, w:1.5 }, { id:'swipes', moves:['swipe','swipe2'], near:0, far:3.0, w:2 }, { id:'combo', moves:['swipe','swipe2','slam'], near:0, far:3.0, w:4 }, { id:'hug', moves:['grab'], near:0, far:3.3, w:6, wait:'leapAt' } ];
export const LONGARMS=enlist({ id:'scoutmaster', spec:SCOUTMASTER, M, clips:SCOUTMASTER_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'longarms', strings:STRINGS, spin:'', leap:'hug', unparryable:SCOUTMASTER_UNPARRYABLE, steady:['hold'],
  sounds:{ hold:[['scream',HOLD.scream[0]-.04]] } });

// Someone in his hands is in the state 'held'. f.from: how far away they were when he caught them.
export class ScoutmasterSim extends BossSim {
  get kit() { return LONGARMS; }
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; f.x=at; f.leapAt=this.spec.firstHug; f.from=1; }
  // Unlike the bosses he can be struck from behind, but not with someone in his arms. He doesn't turn round before he is over it.
  exposed(foe) { return foe.giant?['free','attack'].includes(foe.state)&&foe.move!=='hold':super.exposed(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) foe.moves=''; }
  decide(f, foe) {
    const d=this.span(), a=this.toward(f,foe)-f.face; if (Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.5) return; // keeps turning
    const can=STRINGS.filter(o => d<=o.far&&(!o.wait||this.s.now>=f[o.wait])), w=o => o.w*(o.id===f.last?.5:1)*(o.id==='hug'&&this.guarding(foe)?this.spec.guarded:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; this.string(f,foe,(can.find(o => (r-=w(o))<0)||can[0]).id); if (f.last==='hug') f.leapAt=this.s.now+this.spec.hugWait; }
  strikes(f, foe, m, n) {
    if (f.move==='hold') return foe.state==='held'; if (f.move!=='grab') return super.strikes(f,foe,m,n);
    const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), ahead=x*s+z*c; return ahead>0&&ahead<=this.spec.reach&&Math.abs(z*s-x*c)<=this.spec.wide; }
  resolve(i, move) {
    if (i!==1||move!=='grab'&&move!=='hold') return super.resolve(i,move); const s=this.s, [p,f]=s.f;
    if (move==='grab') { f.from=this.span(); this.set(p,'held',{ block:false, guardUntil:-9, queued:-9, want:'', clip:'', sprint:false, slide:0, air:-1, dive:-1, carry:0, riposteTill:-9, vx:0, vz:0 }); this.emit('grab',0,{ move }); this.begins(f,p,'hold'); return 'grab'; }
    const { damage }=this.blow(f,move); if (!this.opts.endless) p.health=Math.max(0,p.health-damage); p.flash=0; p.calmAt=s.now; this.emit('hit',0,{ move, damage, heavy:true, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false }); return 'hit'; }
  // Whoever he holds goes where his hands go, and falls when he throws them down. Someone the scream has killed dies there.
  during(f) {
    if (f.move!=='hold') return; const p=this.s.f[0]; if (p.state!=='held') return; if (f.t>=HOLD.release-1e-6) return this.drop(p,f,.9);
    const [ahead]=carried(f.t,f.from); p.x=f.x+Math.sin(f.face)*ahead; p.z=f.z+Math.cos(f.face)*ahead; p.vx=p.vz=0; if (!p.loose) p.face=this.toward(p,f); this.keep(p,0); }
  drop(p, f, slide) { p.block=false; if (p.health<=0) this.set(p,'dead'); else { this.set(p,'hit',{ hitFor:RULES.heavy[0]+.25, hitGuard:RULES.heavy[1]+.2, from:'hitH', queued:-9 }); p.slide=slide; } this.emit('drop',0,{ move:'hold' }); }
  apart() { if (this.s.f[0].state!=='held') return super.apart(); this.keep(this.s.f[0],0); this.keep(this.s.f[1],this.edge); }
  giant(f, foe, idle) { super.giant(f,foe,idle); if (foe.state==='held'&&!(f.state==='attack'&&f.move==='hold')) this.drop(foe,f,.2); } // something made him let go
}
