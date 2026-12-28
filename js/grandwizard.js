// The Grand Wizard: guards the chest on the roof of the wizards' tower, and can be fought in practice. Asked for by Clarence: red robes, more health and more damage than the Wizard, lightning from afar, and a teleport when a player gets too close.
// He fights by the Wizard's rules (wizard.js): he never blocks or parries, and a clean hit while he is casting stops the spell. His bolt can be blocked and parried, the storm can't, so his staff flashes red before it.
import { ARMS, RULES, STEP, MOBILE, height } from './sim.js';
import { enlist } from './boss.js';
import { SCOUT } from './scout.js';
import { WizardSim, WIZARD, FIRE } from './wizard.js';
import { GRAND_MOVES as M, GRAND_CLIPS, STORM, BLINK, STREAM, CAST, BODY, SCALE, bossPose, bossBones, bossSticks } from './grandwizard-moves.js';

// Eight basic hits beat him, whatever the weapon, and the second parry breaks his posture.
export const LIFE=[SCOUT.basic*8,SCOUT.posture*2];
export const GRAND={ ...WIZARD, name:'Grand Wizard', health:LIFE[0], posture:LIFE[1], pair:{ ...WIZARD.pair, size:[LIFE] }, dent:14,
  radius:.44, struck:GRAND_CLIPS.struck.total, ignite:GRAND_CLIPS.ignite.total, pause:[[.35,.80],[.35,.80]],
  leapWait:2.0,       // seconds between two spells at least
  stormWait:9, firstStorm:4,
  // The stream of lightning. It follows the player, but never faster than turn (radians a second) nor, where they are, than speed (metres a second; a player runs 5): whoever keeps running stays ahead of it.
  // size: how far beside its middle it still hurts, besides the player's own width. far: how long it is if nothing stops it. high: how high it aims at them.
  stream:{ wait:11, first:7, turn:.75, speed:3.4, size:.16, far:20, high:1.0 },
  // The teleport. close: a player nearer than this, from middle to middle, sets it off. wait: seconds until he can do it again, in which he has only his staff. first: not sooner in a fight.
  // from, to: how far from the player he wants to end up. far: how far away he can get in one go. room: how much free floor there has to be round the place. tries: how many places he looks at.
  blink:{ close:3.0, wait:5.5, first:1.5, from:7, to:11, far:16, room:1.2, tries:40 } };
// See FIRE in wizard.js. Lightning is nearly twice as fast, and like his fire two thirds of it get through a block.
export const LIGHTNING={ ...FIRE, speed:28, size:.18, high:1.10, stays:.55, drop:.02, bend:.01 };
const STRINGS=[ { id:'scepter', moves:['scepter'], near:0, far:2.7, w:5 }, { id:'throw', moves:['zap'], near:2.7, far:30, w:4, wait:'leapAt' }, { id:'twice', moves:['zap','zap'], near:5, far:14, w:3, wait:'leapAt' }, { id:'storm', moves:['storm'], near:3.2, far:30, w:7, wait:'stormAt' }, { id:'stream', moves:['stream'], near:3.5, far:18, w:7, wait:'streamAt' } ];
export const GRANDSTAFF=enlist({ id:'grandwizard', spec:GRAND, M, clips:GRAND_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'grandstaff', strings:STRINGS, spin:'', leap:'throw', unparryable:['storm','stream'], steady:['storm','stream','blink'],
  fire:'zap', cries:{ out:'zapbolt', ends:'zapburst', mark:'zapmark', falls:'thunder' }, // his own sounds in place of the fire's and of the paladin's spears, see main.js
  sounds:{ zap:[['zapgather',CAST.gather]], storm:[['zapgather',.10]], stream:[['zapgather',.30],...Array.from({ length:Math.round((STREAM.to-STREAM.from)/.5) },(_,i) => ['zapstream',STREAM.from+i*.5])], blink:[['blinkout',BLINK.out-.10],['blinkin',BLINK.back-.10]] },
  numbers:['spT','spX','spY','spZ','spA','spFall','spFar','spEnd','spHow','spLead','stormAt','blinkAt','toX','toZ','every','spears','streamAt','beam','beamFall'], check:b => Array.isArray(b.marks)&&b.marks.length<=STORM.calls.length*3&&b.marks.length%3===0&&b.marks.every(Number.isFinite) });
ARMS.grandstaff.sounds=SCOUT.sounds; // wood
const FROM=(b => b.at.map((v,i) => (v+b.y[i]*BODY.mallow)*SCALE))(bossBones(bossPose(M.zap,CAST.out)).staff);
const NOZZLE=(b => b.at.map((v,i) => (v+b.y[i]*BODY.mallow)*SCALE))(bossBones(bossPose(M.stream,STREAM.from)).staff); // the same for the stream
const SHOT={ move:'zap', back:'blink', out:CAST.out, flight:LIGHTNING, from:FROM, reach:0, near:FROM[2] };
// Is he nowhere at the moment? Nothing can touch him then.
export const vanished=(f, t=f.t) => f.state==='attack'&&f.move==='blink'&&t>=BLINK.out-1e-6&&t<BLINK.back-1e-6;

// Does the stream flow?
export const flows=(f, t=f.t) => f.state==='attack'&&f.move==='stream'&&t>=STREAM.from-1e-6&&t<STREAM.to-1e-6;
// The point of the stream that is this far from the staff.
export const streamAt=(f, far) => { const sn=Math.sin(f.face), cs=Math.cos(f.face); return { x:f.x+NOZZLE[2]*sn-NOZZLE[0]*cs+sn*far, z:f.z+NOZZLE[2]*cs+NOZZLE[0]*sn+cs*far, up:NOZZLE[1]-f.beamFall*far }; };

// f.streamAt: as below. f.beam: how long the stream is now. f.beamFall: how much it sinks for every metre.
// f.blinkAt, f.stormAt: not sooner than this. f.toX, f.toZ: where his teleport takes him. f.marks: the spots of the storm, as [number, x, z] one after the other, a new list each time, because copies of the state share it. f.every: seconds between two. f.spears: how many.
export class GrandWizardSim extends WizardSim {
  get kit() { return GRANDSTAFF; }
  get shot() { return SHOT; }
  place(weapons) { super.place(weapons); const f=this.s.f[1]; Object.assign(f,{ stormAt:GRAND.firstStorm, streamAt:GRAND.stream.first, beam:0, beamFall:0, blinkAt:GRAND.blink.first, toX:f.x, toZ:f.z, marks:[], every:STORM.calls[1]-STORM.calls[0], spears:STORM.calls.length }); }
  shakes(f) { return super.shakes(f)||f.move==='zap'&&f.t<CAST.out-1e-6||f.move==='storm'&&f.t<STORM.calls.at(-1)+STORM.falls||f.move==='stream'&&f.t<STREAM.to; }
  immune(f) { return !!f.giant&&vanished(f)||super.immune(f); }
  exposed(foe) { return !(foe.giant&&vanished(foe))&&super.exposed(foe); }
  dodged(f, m) { return !f.giant&&vanished(this.s.f[1])||super.dodged(f,m); }
  string(f, foe, id) { super.string(f,foe,id); if (id==='storm') { f.stormAt=this.s.now+GRAND.stormWait; f.leapAt=Math.max(f.leapAt,this.s.now+M.storm.total+.5); } if (id==='stream') { f.streamAt=this.s.now+GRAND.stream.wait; f.leapAt=Math.max(f.leapAt,this.s.now+M.stream.total+.3); f.stormAt=Math.max(f.stormAt,this.s.now+M.stream.total+2); } }
  // The stream turns after the player and ends where something stands in its way.
  pours(f, foe, quick) {
    const S=GRAND.stream, d=Math.max(1,this.span()), to=Math.atan2(foe.x-f.x,foe.z-f.z)+Math.asin(Math.min(.5,NOZZLE[0]/d)); if (f.t>=M.stream.aim) this.turn(f,to,Math.min(S.turn,S.speed/d)*quick*STEP);
    const y=this.floor(f.x,f.z); f.beamFall=(NOZZLE[1]-S.high-(this.floor(foe.x,foe.z)-y))/Math.max(2.5,d-NOZZLE[2]);
    if (f.beam&&Math.floor(f.t*20)===Math.floor((f.t-STEP*quick)*20)) return; // twenty times a second is enough for this
    let was=null; f.beam=S.far; for (let far=0;far<=S.far;far+=.5) { const p=streamAt(f,far), now={ x:p.x, y:y+p.up, z:p.z }; if (far&&(now.y<=this.floor(p.x,p.z)||this.stops(was,now))) { f.beam=far; break; } was=now; } }
  scorched(f, foe) {
    const p=streamAt(f,0), sn=Math.sin(f.face), cs=Math.cos(f.face), x=foe.x-p.x, z=foe.z-p.z, along=x*sn+z*cs, feet=this.floor(foe.x,foe.z)+height(foe), y=this.floor(f.x,f.z)+streamAt(f,along).up;
    return along>0&&along<=f.beam+RULES.radius&&Math.abs(x*cs-z*sn)<=GRAND.stream.size+RULES.radius&&y>feet-GRAND.stream.size&&y<feet+1.9; }
  // It hurts again and again but holds nobody fast: whoever is in it can still walk out.
  resolve(i, move) {
    if (i!==1||move!=='stream') return super.resolve(i,move); const [p,f]=this.s.f, damage=this.opts.endless?0:this.blow(f,move).damage; p.flash=0; if (this.god||!damage) { this.emit('burn',0,{ move, damage:0 }); return 'burn'; }
    p.health=Math.max(0,p.health-damage); this.emit('burn',0,{ move, damage }); if (p.health<=0) { p.slide=0; p.vx=p.vz=0; this.set(p,'dead',{ block:false }); } return 'burn'; }
  // Is there enough level floor round this place to stand on? A level can bring its own answer (as it does with floor and stops, see canyon.js), for example to keep him on a roof.
  fits(x, z) { const y=this.floor(x,z), r=GRAND.blink.room; for (let i=0;i<9;i++) { const a=i*Math.PI/4, k=i<8?r:0, u=x+Math.sin(a)*k, w=z+Math.cos(a)*k; if (this.open(u,w)<=0||Math.abs(this.floor(u,w)-y)>.3) return false; } return true; }
  // In a level this can be a list of { x, z }, the only places he may go to. Without one he looks for free floor.
  spots=null;
  // Where he goes: the first place he thinks of that is far enough from every player, or else the furthest of them all. Nothing if there is none.
  refuge(f) {
    const B=GRAND.blink, near=(x,z) => Math.min(...this.team.filter(p => p.state!=='dead').map(p => Math.hypot(p.x-x,p.z-z)),99); let best=null, most=Math.max(4,this.span()+1);
    const own=this.spots; if (own?.length) { const far=own.map(p => ({ ...p, d:near(p.x,p.z) })).filter(p => Math.hypot(p.x-f.x,p.z-f.z)>2).sort((a,b) => b.d-a.d), good=far.filter(p => p.d>=B.from), p=good.length?good[Math.min(good.length-1,this.random(f)*good.length|0)]:far[0]; return p&&p.d>this.span()+1?[p.x,p.z]:null; }
    for (let i=0;i<B.tries;i++) { const a=this.random(f)*2*Math.PI, r=B.far*Math.sqrt(this.random(f)), x=f.x+Math.sin(a)*r, z=f.z+Math.cos(a)*r; if (!this.fits(x,z)) continue; const d=near(x,z); if (d>=B.from&&d<=B.to) return [x,z]; if (d>most&&d<=B.to) { most=d; best=[x,z]; } }
    return best; }
  giant(f, foe, idle) {
    const B=GRAND.blink; if (!idle&&f.state==='free'&&this.s.now>=f.blinkAt&&foe.state!=='dead'&&this.span()<B.close) { const to=this.refuge(f); f.blinkAt=this.s.now+(to?B.wait:1); if (to) { f.toX=to[0]; f.toZ=to[1]; f.moves=''; f.last='blink'; this.begins(f,foe,'blink'); } }
    super.giant(f,foe,idle); }
  begins(f, foe, k) { f.beam=0; if (f.marks.length) f.marks=[]; super.begins(f,foe,k); }
  during(f, m, quick) {
    const foe=this.s.f[0], now=t => f.t>=t-1e-6&&f.t-STEP*quick<t-1e-6;
    if (f.move==='blink') { if (now(BLINK.moves)) { f.x=f.toX; f.z=f.toZ; if (f.lx!==undefined) { f.lx=f.x; f.lz=f.z; } f.vx=f.vz=0; f.slide=0; f.face=this.toward(f,foe); } } // lx, lz: where he stood last in a level, see keep in island.js
    if (f.move==='storm') STORM.calls.forEach((t,i) => {
      if (now(t)) { let { x, z }=foe; const lead=i&&this.random(f)<.6?STORM.falls*.75:0, u=x+foe.vx*lead, w=z+foe.vz*lead; if (lead&&this.open(u,w)>0) { x=u; z=w; } f.marks=[...f.marks,i,x,z]; this.emit('mark',1,{ move:'storm', spear:i }); } // the later ones also fall where somebody running will be
      if (now(t+STORM.falls)) this.emit('strike',1,{ move:'storm', spear:i }); });
    if (f.move==='stream'&&f.t<STREAM.to) this.pours(f,foe,quick);
    if (f.move==='blink'&&f.t>=m.chain) for (const [id,at] of [['stream',f.streamAt],['storm',f.stormAt]]) if (this.s.now>=at) return this.string(f,foe,id); // otherwise his bolt follows, see during in troll.js
    super.during(f,m,quick); }
  // Lightning strikes whoever stands on its spot. After one has struck, those already marked spare that player.
  lands(f) {
    if (!f.giant||f.state!=='attack'||!['storm','stream'].includes(f.move)) return super.lands(f); const foe=this.s.f[0]; if (foe.state==='dead') return false;
    const safe=MOBILE[foe.state]?.safe; if (safe&&foe.t>=safe[0]-1e-6&&foe.t<=safe[1]+1e-6||this.immune(foe)) return false;
    if (f.move==='stream') { const n=Math.floor((f.t-STREAM.from)/STREAM.every+1e-6); if (!flows(f)||n<=f.hitN||!this.scorched(f,foe)) return false; f.hitN=n; return true; }
    for (let k=0;k<f.marks.length;k+=3) { const i=f.marks[k], since=f.t-STORM.calls[i]-STORM.falls; if (i>f.hitN&&since>=-1e-6&&since<=.08+1e-6&&Math.hypot(foe.x-f.marks[k+1],foe.z-f.marks[k+2])<=STORM.ring) { f.hitN=f.marks.at(-3); return true; } }
    return false; }
}
