// The Mounted Knight, an opponent for practice and for a level: an armoured rider on an armoured horse, asked for by Clarence. Three times a Knight's health and one and a half times his damage, a combo of three blows, and a charge that can neither be blocked nor parried and goes on through whoever it hits.
// Horse and rider are one body with one health bar. They fight by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase. What a rider does differently is here: his body is long instead of round, he only ever goes the way he faces, and he looks where he is going.
import { leapt } from './scout.js';
import { RULES, STEP, FLOORS, ATTACKS, Sim } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { KNIGHT } from './knight.js';
import { MOUNTED_MOVES as M, MOUNTED_CLIPS, MOUNTED_UNPARRYABLE, STRIDE, BODY, SCALE, bossPose, bossSticks } from './mounted-moves.js';

// Nine basic hits beat him. The posture is ours, three times a Knight's too: three parries break it, or fewer and some hits.
export const LIFE=[KNIGHT.health*3,KNIGHT.posture*3], HURTS={ hew:KNIGHT.damage[0]*1.5, cross:KNIGHT.damage[1]*1.5, trample:KNIGHT.damage[2]*1.5, ridedown:KNIGHT.damage[2]*2.25 };
for (const k in HURTS) for (const h of [M[k],...M[k].hits]) h.damage=HURTS[k];
export const MOUNTED={ ...BOSS, name:'Mounted Knight', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:KNIGHT.parried, basic:KNIGHT.basic, dent:13, // basic, dent: as in scout.js
  radius:.80, kneel:2.4, critical:1.85, struck:MOUNTED_CLIPS.struck.total, ignite:MOUNTED_CLIPS.ignite.total, hot:0, haste:1, // hot 0: he never gets a second phase
  turn:2.6, aim:3.6, walk:STRIDE.speed, accel:7, hooves:true, // radians a second standing and winding up, metres a second. hooves: how his steps sound
  step:3, pause:[[.35,.85],[.35,.85]], nag:.06, first:.6, front:.62,
  keep:[2.55,1.65], follow:4.4, // he rides up to within the first distance and backs under the second; a string goes on while the player is within follow
  fast:6.2, far:7 };            // how fast he canters, to somebody further away than this

// The charge. wait: seconds between two, first: none sooner than this in a round. near, most: from how far away it can start. beyond: how much free room he needs behind the player.
// speed, gain, brake: metres a second, and how quickly he gets there and stops again. steer: radians a second while he is further than blind from the player; nearer than that he goes straight on. past: how far past the player he starts to brake.
// side, reach: how far to the side and ahead of the middle of the horse somebody is ridden down, and sword: the same for the blade, on his right.
// off: he first rides away if the player is too close: how fast, how far, and for how long at most.
export const CHARGE={ wait:5.5, first:3, near:4.6, most:15, beyond:1.4, speed:11.5, gain:17, brake:16, steer:.95, blind:4.2, past:1.2, side:.82, reach:[-.9,1.45], sword:[.3,1.12,2.0], off:{ speed:6.2, far:7.5, least:4, time:2.6 } };
const STRINGS=[ { id:'hew', moves:['hew'], near:0, far:3.0, w:1 }, { id:'cuts', moves:['hew','cross'], near:0, far:3.0, w:2 }, { id:'combo', moves:['hew','cross','trample'], near:0, far:3.0, w:5 }, { id:'charge', moves:['ridedown'], near:0, far:CHARGE.most, w:5, wait:'leapAt' } ];
export const SABRE=enlist({ id:'mounted', spec:MOUNTED, M, clips:MOUNTED_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'cavalry', strings:STRINGS, spin:'', leap:'charge', unparryable:MOUNTED_UNPARRYABLE, steady:MOUNTED_UNPARRYABLE,
  numbers:['gait','offT','offA','round','stopAt','past'], sounds:{ ridedown:[['neigh',.22]] } });
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), clamp=(x,a,b) => Math.min(b,Math.max(a,x));
// Is he galloping, with nothing that can stop him? Is his blade red?
// With a wall behind the player he brakes before he reaches them, and still rides them down until he has slowed to 4 m/s.
const runs=f => f.stopAt<0||f.past<0&&f.gait>4;
export const rides=f => f.state==='attack'&&f.move==='ridedown'&&f.t>=M.ridedown.run&&runs(f);
export const reddens=(f, t) => f.state==='attack'&&f.move==='ridedown'&&runs(f)?clamp((t-M.ridedown.alarm+.40)/.06,0,1):0;

// What else begins in a level when he notices somebody.
export const wakes=(m, now) => Object.assign(m,{ leapAt:now+CHARGE.first*.5, gait:0, offT:0, round:0, stopAt:-1, past:-1 });

// f.gait: his speed forwards. f.offT: seconds left of riding away, or 0, and offA: which way. f.round: 1 while he turns round for a charge. f.stopAt: when he began to brake after one, or -1. f.past: how far he has gone since he passed the player, or -1.
export class MountedSim extends BossSim {
  get kit() { return SABRE; }
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; Object.assign(f,{ x:at, leapAt:CHARGE.first, gait:0, offT:0, offA:0, round:0, stopAt:-1, past:-1 }); }
  // Every basic hit takes the same from him, whatever the weapon, as from the Knight.
  blow(f, move) { const m=super.blow(f,move); return !f.giant&&move==='jumpAttack'?leapt(m,this.spec.basic):!f.giant&&ATTACKS.slice(0,3).includes(move)?{ ...m, damage:this.spec.basic, posture:Math.min(m.posture,this.spec.dent), near:0 }:m; }
  // Unlike the bosses he can be struck from behind, but not at a gallop.
  exposed(foe) { return foe.giant?['free','attack','recoil'].includes(foe.state)&&!rides(foe):super.exposed(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) { foe.moves=''; this.calms(foe); } }
  calms(f) { f.gait=0; f.offT=0; f.round=0; f.stopAt=-1; f.past=-1; }
  breaks(i) { super.breaks(i); if (i) this.calms(this.s.f[1]); }

  // ---------- a long body ----------
  // The point of the line along the horse that is nearest to somebody.
  nearest(p, f=this.s.f[1]) { const s=Math.sin(f.face), c=Math.cos(f.face), u=clamp((p.x-f.x)*s+(p.z-f.z)*c,BODY.back,BODY.front); return { x:f.x+s*u, z:f.z+c*u }; }
  // Distances count to the outside of his body, as if that were a fighter's.
  dist(i=0) { const p=this.s.f[i], q=this.nearest(p); return Math.hypot(p.x-q.x,p.z-q.z)-(BODY.wide-RULES.radius); }
  aims(f, foe, yaw) { return super.aims(f,foe,yaw)||foe.giant&&super.aims(f,{ ...foe, ...this.nearest(f,foe) },yaw); }
  touches(f, foe, m) {
    if (this.dist()>m.reach||f.t>m.end+1e-6) return false; const s=Math.sin(foe.face), c=Math.cos(foe.face);
    for (let k=0;k<=4;k++) { const u=BODY.back+(BODY.front-BODY.back)*k/4; if (Sim.prototype.touches.call(this,f,{ ...foe, x:foe.x+s*u, z:foe.z+c*u },m)) return true; } return false; }
  apart() {
    const [a,b]=this.s.f, there=b.state!=='dead'&&a.state!=='dead';
    if (there&&!rides(b)&&a.state!=='roll') { const q=this.nearest(a), need=RULES.radius+BODY.wide, d=Math.hypot(a.x-q.x,a.z-q.z), over=need-d; // he rides through people in a charge, and a roll goes under the horse
      if (over>0) { const ux=d>.001?(a.x-q.x)/d:Math.cos(b.face), uz=d>.001?(a.z-q.z)/d:-Math.sin(b.face);
        if (!this.yields(a,b,1)) { b.x-=ux*over; b.z-=uz*over; } // someone he can't touch stays where they are
        else { const k=Math.min(over,Math.max(8*STEP,over<.25?over:0)); a.x+=ux*k; a.z+=uz*k; this.keep(a,0); const r=this.nearest(a), left=need-Math.hypot(a.x-r.x,a.z-r.z); if (left>.01&&over<.25) { b.x-=ux*left; b.z-=uz*left; } } } }
    this.keep(a,0); this.keep(b,this.margin); }
  get margin() { return Math.min(.75,this.edge*2); }

  // ---------- where he can ride ----------
  // Can he go straight from here to there? A level answers this itself, see bind in island.js.
  path(from, x, z) { return this.open(x,z)>=this.margin-1e-6; }
  // Where he has to go to get to x, z: straight there, unless a level knows a way round.
  guide(f, x, z) { return [x,z]; }
  // How far he can ride in this direction, up to so many metres.
  room(f, a, most) { const s=Math.sin(a), c=Math.cos(a); let q=f, r=0; while (r<most-1e-6) { const n=Math.min(most,r+.5), x=f.x+s*n, z=f.z+c*n; if (!this.path(q,x,z)) return r; q={ x, z }; r=n; } return r; }
  lane(f, foe) { const d=this.span(); return this.room(f,Math.atan2(foe.x-f.x,foe.z-f.z),d+CHARGE.beyond)>=d+CHARGE.beyond-1e-6; } // is the way to the player free, and some room behind them?
  // Which way to ride off for a charge: a long free way, away from the player, without too sharp a turn. null: there is none.
  away2(f, foe) {
    let best=0, to=null; for (let i=0;i<16;i++) { const a=i*Math.PI/8, r=this.room(f,a,CHARGE.off.far); if (r<2) continue; const d=Math.hypot(f.x+Math.sin(a)*r-foe.x,f.z+Math.cos(a)*r-foe.z); if (d<CHARGE.near+.3) continue;
      const through=Math.cos(a-Math.atan2(foe.x-f.x,foe.z-f.z)); if (through>.35) continue; const w=Math.min(d,CHARGE.off.far)+1.2*Math.cos(a-f.face); if (w>best) { best=w; to=a; } } return to; }

  // ---------- what he does ----------
  decide(f, foe) {
    const d=this.span(); if (Math.abs(wrap(Math.atan2(foe.x-f.x,foe.z-f.z)-f.face))>.5) return; // keeps turning
    const can=STRINGS.filter(o => o.id==='charge'?this.s.now>=f.leapAt&&(d>=CHARGE.near&&d<=o.far?this.lane(f,foe):d<CHARGE.near&&this.away2(f,foe)!==null):d>=o.near&&d<=o.far), w=o => o.w*(o.id===f.last?.5:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; const o=can.find(o => (r-=w(o))<0)||can[0];
    if (o.id==='charge'&&d<CHARGE.near) { f.offA=this.away2(f,foe); f.offT=CHARGE.off.time; f.last='charge'; f.leapAt=this.s.now+CHARGE.wait; return; }
    this.string(f,foe,o.id); }
  string(f, foe, id) { super.string(f,foe,id); if (id==='charge') f.leapAt=this.s.now+CHARGE.wait; }
  begins(f, foe, k) { super.begins(f,foe,k); f.stopAt=-1; f.past=-1; f.offT=f.round=0; if (k==='ridedown') f.gait=0; }
  rests(f, extra) { super.rests(f,extra); this.calms(f); }
  // In a blow he keeps the player to the side of the horse's neck where the sword comes down.
  toward(f, foe) { const a=super.toward(f,foe), m=f.giant&&f.state==='attack'&&this.busy&&M[f.move]; return m?.slant?a+m.slant*Math.PI/180:a; }
  giant(f, foe, idle) {
    if (f.state==='free'&&!idle) return this.ride(f,foe);
    if (idle&&f.state==='attack'&&f.move==='ridedown'&&f.t>=M.ridedown.run) { f.t+=STEP; f.clipT+=STEP; return this.gallop(f,foe); } // the round is over, but no horse stops at once
    this.busy=true; try { super.giant(f,foe,idle); } finally { this.busy=false; } if (idle&&f.state!=='attack') f.gait=0; }
  during(f, m) {
    if (f.move==='ridedown') { if (f.t>=m.run) this.gallop(f,this.s.f[0]); return; }
    if (f.gait>0) { this.push(f,f.face,Math.min(f.gait*STEP,Math.max(0,this.dist()-1.0))); f.gait=Math.max(0,f.gait-12*STEP); } } // he comes in at a trot and is stopping
  // One step of the charge.
  gallop(f, foe) {
    const C=CHARGE, to=Math.atan2(foe.x-f.x,foe.z-f.z), d=this.span(), ahead=d*Math.cos(to-f.face), up=this.s.phase==='fight'&&foe.state!=='dead';
    if (f.past<0&&ahead<0) f.past=0;
    if (f.stopAt<0) {
      if (up&&f.past<0&&ahead>C.blind) this.turn(f,to,C.steer*STEP); f.gait=Math.min(C.speed,f.gait+C.gain*STEP);
      if (f.past<0&&!up) f.past=0; if (f.past>=0) f.past+=f.gait*STEP;
      const need=f.gait*f.gait/2/C.brake+.35; if (f.past>=C.past||f.t>M.ridedown.total-1.6||this.room(f,f.face,need)<need-1e-6) f.stopAt=f.t; }
    else f.gait=Math.max(0,f.gait-C.brake*STEP);
    const x=f.x+Math.sin(f.face)*f.gait*STEP, z=f.z+Math.cos(f.face)*f.gait*STEP; if (this.path(f,x,z)) { f.x=x; f.z=z; } else f.gait=0;
    if (f.stopAt>=0&&f.t-f.stopAt>=MOUNTED_CLIPS.halt.total) { this.ends(f); this.rests(f); } }
  // Between two strings: he rides up to the player, backs away, or rides off and turns round for a charge. He always goes the way he faces, and brakes before anything he can't ride through.
  ride(f, foe) {
    const s=this.s, S=this.spec, O=CHARGE.off, d=this.span(), to=Math.atan2(foe.x-f.x,foe.z-f.z), off=wrap(to-f.face); f.t+=STEP; f.clipT+=STEP; f.wait-=STEP; let want=0, face=to, turn=S.turn;
    if (foe.state==='dead') f.offT=f.round=0;
    else if (f.offT>0) { f.offT-=STEP; face=f.offA; const a=Math.abs(wrap(face-f.face)); want=O.speed*Math.max(.25,Math.cos(a)); turn=S.turn*1.15; if (d>=O.far||f.offT<=0||a<.3&&this.room(f,f.face,1.9)<1.9-1e-6) { f.offT=0; f.round=1; } }
    else if (f.round) { want=f.gait>2?1.6:0; turn=S.turn*1.25; if (Math.abs(off)<.12&&f.gait<1) { f.round=0; if (d>=O.least&&d<=CHARGE.most&&this.lane(f,foe)) { this.begins(f,foe,'ridedown'); return this.settles(f,foe); } } }
    else { if (f.wait<=0&&f.gait<4.5) { this.decide(f,foe); if (f.state!=='free') return this.settles(f,foe); }
      if (d>S.keep[0]) { const [x,z]=this.guide(f,foe.x,foe.z)||[foe.x,foe.z]; face=Math.atan2(x-f.x,z-f.z); const straight=Math.max(0,Math.cos(wrap(face-f.face))); want=(d>S.far?S.fast:S.walk)*(straight>.5?straight:0); want=Math.min(want,Math.sqrt(2*S.accel*Math.max(0,d-S.keep[0]))+.6); }
      else if (d<S.keep[1]&&f.wait>.3) want=-1; }
    const v=f.gait; f.gait+=clamp(want-v,-S.accel*1.6*STEP,S.accel*STEP); if (f.gait>.5) { const look=1.2+f.gait*f.gait/2/(S.accel*1.6), r=this.room(f,f.face,look); if (r<look-1e-6) f.gait=Math.min(f.gait,Math.max(0,r-1.0)*4); }
    this.turn(f,face,turn*STEP); f.vx=Math.sin(f.face)*f.gait; f.vz=Math.cos(f.face)*f.gait; f.x+=f.vx*STEP; f.z+=f.vz*STEP; this.settles(f,foe); }
  settles(f, foe) { // posture comes back, and a parry pushes him away, as for every giant
    if (f.posture>0&&this.s.now-f.calmAt>RULES.recoverDelay) f.posture=Math.max(0,f.posture-(f.health<f.most*RULES.hurtBelow/100?RULES.recoverHurt:RULES.recover)*STEP);
    if (f.slide>0) { const q=Math.min(f.slide,1.6*STEP); f.slide-=q; this.push(f,super.toward(f,foe)+Math.PI,q); } }

  strikes(f, foe, m, n) {
    const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c;
    if (f.move==='ridedown') { const C=CHARGE; return runs(f)&&f.gait>3&&(Math.abs(right)<=C.side&&ahead>=C.reach[0]&&ahead<=C.reach[1]||right>=C.sword[0]&&right<=C.sword[1]&&ahead>=0&&ahead<=C.sword[2]); }
    if (super.strikes(f,foe,m,n)) return true; const h=m.hits[n].arc, a=Math.atan2(right,ahead)*180/Math.PI; return !!h&&Math.hypot(x,z)<=h[0]&&a>=h[1]&&a<=h[2]; }
}
