// The Troll: an opponent for practice, a quarter taller than a fighter, with spears. He has a combo of three blows and throws his spears, and he never blocks or parries.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase. A thrown spear is gone: nobody can pick it up, and he always has another.
import { RULES, STEP, FLOORS, Sim, ATTACKS, MOBILE, height } from './sim.js';
import { BossSim, BOSS, enlist, pace } from './boss.js';
import { SCOUT, leapt } from './scout.js';
import { TROLL_MOVES as M, TROLL_CLIPS, THROWN, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks } from './troll-moves.js';

// One and a half times the Scout's health, posture and damage (the damage is in troll-moves.js). Like the Scout he loses the same to every basic hit, whatever the weapon: the fifth one beats him, and the second parry breaks his posture.
export const LIFE=[Math.round(SCOUT.health*1.5),SCOUT.posture*1.5];
export const TROLL={ ...BOSS, name:'Troll', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried, basic:SCOUT.basic, dent:14, // dent: the most posture a basic hit takes from him
  radius:.52, kneel:2.4, critical:1.9, struck:TROLL_CLIPS.struck.total, ignite:TROLL_CLIPS.ignite.total,
  turn:5.2, aim:5.6, walk:STRIDE.speed, accel:16, hot:0, haste:1, // hot 0: he never gets a second phase
  step:2.4, pause:[[.45,.95],[.45,.95]], nag:.08, first:.5,
  keep:[2.9,1.7], follow:3.8, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  quiet:true,                 // he walks like a fighter, without shaking the ground
  flinch:.32,                 // a hit makes him give way this long, unless he is in the middle of an attack
  leapWait:2.6, front:.50 };  // leapWait: seconds between two throws

// The flight of a spear. speed: metres a second. size: how far beside its line it still hits, besides the player's own width. high: how high it aims at the player. lead, odds: how far ahead of someone running he aims, and how often he does.
// over: further above somebody's feet than this it flies past them.
// stays: seconds it stands in the ground before it crumbles. drop: how much it sinks for every metre at least. bend: how quickly it dips once it is past the player.
export const FLIGHT={ speed:17, size:.14, high:1.10, lead:.85, odds:.5, stays:1.1, drop:.06, bend:.035, edge:.10, over:2.2 };
const STRINGS=[ { id:'stab', moves:['stab'], near:0, far:3.7, w:1.5 }, { id:'stabs', moves:['stab','sweep'], near:0, far:3.7, w:2 }, { id:'combo', moves:['stab','sweep','plunge'], near:0, far:3.7, w:4.5 }, { id:'throw', moves:['javelin'], near:3.3, far:30, w:6, wait:'leapAt' }, { id:'spring', moves:['skip'], near:0, far:3.3, w:1.6, wait:'leapAt' } ];
export const SPEARS=enlist({ id:'troll', spec:TROLL, M, clips:TROLL_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'trollspear', strings:STRINGS, spin:'', leap:'throw', unparryable:[],
  numbers:['spT','spX','spY','spZ','spA','spFall','spFar','spEnd','spHow','spLead'] });

// Where the spear's fist place is when he lets go of it, in real metres.
const FROM=(b => b.at.map(v => v*SCALE))(bossBones(bossPose(M.javelin,THROWN.out)).spear), REACH=BODY.tip*SCALE;
export const HOW={ flies:0, ground:1, struck:2, parried:3, edge:4 };
// Where the point of the spear is t seconds after it left his hand, and how far that is along its way. fall: how steeply it points down.
export const pointAt=(f, t, F=FLIGHT) => { const far=F.speed*t; const past=Math.max(0,far-f.spFar); return { along:far, x:f.spX+Math.sin(f.spA)*far, y:f.spY-f.spFall*far-F.bend*past*past, z:f.spZ+Math.cos(f.spA)*far, fall:Math.atan(f.spFall+2*F.bend*past) }; };
// What he throws, for whoever fights like him with something else (wizard.js). move: the attack it leaves his hand in, at out seconds. back: the move that gets him out of reach first. from: where his fist is then.
// still: this long before it leaves he stops turning.
// reach: how far in front of that its point starts. near: how far behind its start it can already strike somebody.
const SHOT={ move:'javelin', back:'skip', out:THROWN.out, flight:FLIGHT, from:FROM, reach:REACH, near:REACH };
// Does he hold a spear now?
export const armed=(f, t=f.t) => !(f.state==='attack'&&f.move==='javelin'&&t>=THROWN.out-1e-6&&t<THROWN.next);

// f.spT: seconds since the last spear left his hand, or -1; spX, spY, spZ: where its point was then; spA: which way it goes; spFall: how much it sinks for every metre as far as spFar, where the player was; spEnd: when its flight ended, or -1; spHow: how (HOW); spLead: how far ahead of the player he aims this time.
export class TrollSim extends BossSim {
  get kit() { return SPEARS; }
  get shot() { return SHOT; }
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; Object.assign(f,{ x:at, leapAt:1, spT:-1, spX:0, spY:0, spZ:0, spA:0, spFall:0, spFar:0, spEnd:-1, spHow:0, spLead:0 }); }
  blow(f, move) {
    if (f.giant) return super.blow(f,move==='throw'?this.shot.move:move);
    const m=super.blow(f,move); if (move==='jumpAttack') return leapt(m,this.spec.basic); return ATTACKS.slice(0,3).includes(move)?{ ...m, damage:this.spec.basic, posture:Math.min(m.posture,this.spec.dent), near:0 }:m; }
  // Unlike the bosses he can be struck from behind. He doesn't turn round before he is over it.
  exposed(foe) { return foe.giant?['free','attack','recoil'].includes(foe.state):super.exposed(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) foe.moves=''; }
  decide(f, foe) {
    const d=this.span(), a=this.toward(f,foe)-f.face; if (Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.5) return; // keeps turning
    const can=this.kit.strings.filter(o => d>=o.near&&d<=o.far&&(!o.wait||this.s.now>=f[o.wait])), w=o => o.w*(o.id===f.last?.5:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; this.string(f,foe,(can.find(o => (r-=w(o))<0)||can[0]).id); }
  string(f, foe, id) { super.string(f,foe,id); if (this.kit.strings.find(o => o.id===id).wait==='leapAt') f.leapAt=this.s.now+this.spec.leapWait; }
  begins(f, foe, k) { super.begins(f,foe,k); const F=this.shot.flight; if (k===this.shot.move) f.spLead=this.random(f)<F.odds?F.lead:0; }
  // Until the spear leaves his hand he turns to where he means to throw it.
  during(f, m, quick) {
    const { move, back, out, flight:F, from, reach, still=0 }=this.shot; if (f.move===back&&f.t>=m.chain) return this.begins(f,this.s.f[0],move);
    if (f.move!==move||f.t>out+STEP) return; const foe=this.s.f[0], late=f.spLead*(Math.max(0,out-f.t)+this.span()/F.speed), x=foe.x+foe.vx*late, z=foe.z+foe.vz*late, sn=Math.sin(f.face), cs=Math.cos(f.face), d=Math.hypot(x-f.x,z-f.z);
    if (f.t<=out-still+1e-6) this.turn(f,Math.atan2(x-f.x,z-f.z)+Math.asin(Math.min(.5,from[0]/Math.max(1,d))),this.spec.aim*quick*STEP); // from[0]: his fist is to the right of his middle
    if (f.t<out-1e-6||f.t-STEP*quick>=out-1e-6) return;
    const px=f.x+from[2]*sn-from[0]*cs, pz=f.z+from[2]*cs+from[0]*sn, far=Math.max(2.5,(foe.x-px)*sn+(foe.z-pz)*cs)-reach, up=this.floor(f.x,f.z), y=up+from[1], under=this.floor(foe.x,foe.z)-up; // the point is already an arm's and a spear's length in front of him
    Object.assign(f,{ spT:0, spX:px+sn*reach, spY:y, spZ:pz+cs*reach, spA:f.face, spFall:Math.max(F.drop,(from[1]-F.high)/Math.max(1.5,far))-under/Math.max(1.5,far), spFar:Math.max(1.5,far), spEnd:-1, spHow:HOW.flies, flyX:px, flyZ:pz }); this.emit('spear',1); }
  lands(f) { return f.giant&&(f.move===this.shot.move||f.move===this.shot.back)?false:super.lands(f); } // his hand doesn't hurt, the spear does
  // A level with hills brings its own floor and its own things in the way (canyon.js), and several players whom the spear can strike.
  floor() { return 0; }
  stops(from, to) { return this.open(to.x,to.z)<=-this.shot.flight.edge; }
  fly(i) { if (i!==1) return super.fly(i); const q=this.glide(); if (q&&!this.pierces(q)) this.comes(q); }
  // One step of the spear: where its point is now and was before, or nothing while none is flying.
  glide() {
    const f=this.s.f[1], F=this.shot.flight; if (f.spT<0) return null; f.spT+=STEP; if (f.spEnd>=0) { if (f.spT-f.spEnd>F.stays) f.spT=-1; return null; }
    const now=pointAt(f,f.spT,F); return { now, was:f.spT<=STEP+1e-6?-this.shot.near:now.along-F.speed*STEP }; }
  // Where it is now, or where it ended.
  get point() { const f=this.s.f[1]; return pointAt(f,f.spEnd>=0?f.spEnd:f.spT,this.shot.flight); }
  ended(how) { const f=this.s.f[1]; f.spEnd=f.spT; f.spHow=how; }
  // Does it strike the player in this step?
  pierces({ now, was }) {
    const F=this.shot.flight, [foe,f]=this.s.f, sn=Math.sin(f.spA), cs=Math.cos(f.spA), dx=foe.x-f.spX, dz=foe.z-f.spZ, along=dx*sn+dz*cs, side=dx*cs-dz*sn, feet=this.floor(foe.x,foe.z);
    if (this.s.phase!=='fight'||foe.state==='dead'||this.immune(foe)||Math.hypot(along-Math.max(was,Math.min(now.along,along)),side)>F.size+RULES.radius) return false;
    const safe=MOBILE[foe.state]?.safe; if (feet+height(foe)>=now.y+F.size||now.y>feet+F.over||safe&&foe.t>=safe[0]-1e-6&&foe.t<=safe[1]+1e-6) return false;
    this.ended(this.resolve(1,'throw')==='parry'?HOW.parried:HOW.struck); return true; }
  // Does it come down, or strike something?
  comes({ now, was }) { if (now.y<=this.floor(now.x,now.z)) this.ended(HOW.ground); else if (this.stops(pointAt(this.s.f[1],Math.max(0,was)/this.shot.flight.speed,this.shot.flight),now)) this.ended(HOW.edge); else return; this.emit('stuck',1); }
  // What he throws strikes by the rules for thrown weapons, but it is told as his own move, also in the levels (island.js), and not as a player's throw.
  named(data) { return this.flung&&data?.move==='throw'?{ ...data, move:this.shot.move }:data; }
  emit(kind, by, data) { super.emit(kind,by,this.named(data)); }
  shakes() { return false; } // whether a hit stops the attack he is in
  resolve(i, move) {
    const [,f]=this.s.f, was=f.state; let how; this.flung=i===1&&move==='throw'; try { how=super.resolve(i,move); } finally { this.flung=false; }
    if (i===0&&how==='hit'&&(was==='free'&&f.state==='free'||was==='attack'&&f.state==='attack'&&this.shakes(f))) { const s=this.s; f.vx=f.vz=0; f.moves=''; this.set(f,'recoil',{ lockFor:this.spec.flinch, lockUntil:s.now+this.spec.flinch }); }
    return how; }
}
