// The Grand Wizard: guards the chest on the roof of the wizards' tower, and can be fought in practice. Asked for by Clarence: red robes, more health and more damage than the Wizard, lightning from afar, and a teleport when a player gets too close.
// He fights like the Wizard (wizard.js), and the teleport is the block Blinks (mob-abilities.js): he never blocks or parries, and a clean hit while he is casting stops the spell. His bolt can be blocked and parried, the storm can't, so his staff flashes red before it.
import { ARMS, RULES, STEP, height } from '../../../rules/sim.js';
import { built, enlist } from '../../../engines/boss.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { MobSim, Throws, Blinks, FLYING, BLINKING, vanished } from '../../../engines/mob-abilities.js';
import { WIZARD, FIRE } from '../wizard/wizard.js';
import { GRAND_MOVES as M, GRAND_CLIPS, STORM, BLINK, STREAM, CAST, BODY, SCALE, bossPose, bossBones, bossSticks } from './grand-wizard-moves.js';
import { joins } from '../../../definitions/registry.js';

// A Mini-boss (TYPES in numbers.js): so many basic hits and parries beat him, whatever the weapon.
export const GRAND={ ...built('grandwizard',WIZARD), name:'Grand Wizard',
  radius:.44, struck:GRAND_CLIPS.struck.total, ignite:GRAND_CLIPS.ignite.total,
  // leapAt: seconds between two spells at least, and before the first one in a round. stormAt, streamAt: the same for the storm and the stream.
  waits:{ leapAt:2, stormAt:9, streamAt:11 }, firsts:{ ...WIZARD.firsts, stormAt:4, streamAt:7 },
  // The stream of lightning. It follows the player, but never faster than turn (radians a second) nor, where they are, than speed (metres a second; a player runs 5): whoever keeps running stays ahead of it.
  // size: how far beside its middle it still hurts, besides the player's own width. far: how long it is if nothing stops it. high: how high it aims at them.
  stream:{ turn:.75, speed:3.4, size:.16, far:20, high:1.0 },
  // The teleport, see Blinks in mob-abilities.js. While he waits for the next one he has only his staff.
  blink:{ close:3.0, wait:5.5, first:1.5, from:7, to:11, far:16, room:1.2, tries:40 } };
// See FIRE in wizard.js. Lightning is nearly twice as fast, and like his fire two thirds of it get through a block.
export const LIGHTNING={ ...FIRE, speed:28, size:.18, high:1.10, stays:.55, drop:.02, bend:.01 };
const STRINGS=[ { id:'scepter', moves:['scepter'], near:0, far:2.7, w:5 }, { id:'throw', moves:['zap'], near:2.7, far:30, w:4, wait:'leapAt' }, { id:'twice', moves:['zap','zap'], near:5, far:14, w:3, wait:'leapAt' }, { id:'storm', moves:['storm'], near:3.2, far:30, w:7, wait:'stormAt', holds:{ leapAt:.5 } }, { id:'stream', moves:['stream'], near:3.5, far:18, w:7, wait:'streamAt', holds:{ leapAt:.3, stormAt:2 } } ];
const FROM=(b => b.at.map((v,i) => (v+b.y[i]*BODY.mallow)*SCALE))(bossBones(bossPose(M.zap,CAST.out)).staff);
export const GRANDSTAFF=enlist({ id:'grandwizard', spec:GRAND, M, clips:GRAND_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'grandstaff', strings:STRINGS, spin:'', wakes:{ leapAt:.6, stormAt:4, streamAt:7, blinkAt:1 }, bare:['free','attack','recoil'],
  own:{ ...FLYING, ...BLINKING, beam:0, beamFall:0, marks:[], every:STORM.calls[1]-STORM.calls[0], spears:STORM.calls.length },
  shot:{ move:'zap', back:'blink', out:CAST.out, flight:LIGHTNING, from:FROM, reach:0, near:FROM[2], frail:true }, blink:{ by:'blink', ...BLINK },
  attacks:{ combo:'scepter', shot:'zap', area:'storm stream', teleport:'blink' }, steady:['storm','stream','blink'],
  fire:'zap', cries:{ out:'zapbolt', ends:'zapburst', mark:'zapmark', falls:'thunder' }, // his own sounds in place of the fire's and of the paladin's spears, see main.js
  sounds:{ zap:[['zapgather',CAST.gather]], storm:[['zapgather',.10]], stream:[['zapgather',.30],...Array.from({ length:Math.round((STREAM.to-STREAM.from)/.5) },(_,i) => ['zapstream',STREAM.from+i*.5])], blink:[['blinkout',BLINK.out-.10],['blinkin',BLINK.back-.10]] },
  check:b => Array.isArray(b.marks)&&b.marks.length<=STORM.calls.length*3&&b.marks.length%3===0&&b.marks.every(Number.isFinite) });
ARMS.grandstaff.sounds=WOOD_SOUNDS; // wood
const NOZZLE=(b => b.at.map((v,i) => (v+b.y[i]*BODY.mallow)*SCALE))(bossBones(bossPose(M.stream,STREAM.from)).staff); // the same for the stream
export { vanished };

// Does the stream flow?
export const flows=(f, t=f.t) => f.state==='attack'&&f.move==='stream'&&t>=STREAM.from-1e-6&&t<STREAM.to-1e-6;
// The point of the stream that is this far from the staff.
export const streamAt=(f, far) => { const sn=Math.sin(f.face), cs=Math.cos(f.face); return { x:f.x+NOZZLE[2]*sn-NOZZLE[0]*cs+sn*far, z:f.z+NOZZLE[2]*cs+NOZZLE[0]*sn+cs*far, up:NOZZLE[1]-f.beamFall*far }; };

// f.streamAt: as below. f.beam: how long the stream is now. f.beamFall: how much it sinks for every metre.
// f.blinkAt, f.stormAt: not sooner than this. f.toX, f.toZ: where his teleport takes him. f.marks: the spots of the storm, as [number, x, z] one after the other, a new list each time, because copies of the state share it. f.every: seconds between two. f.spears: how many.
export class GrandWizardSim extends Blinks(Throws(MobSim)) {
  get kit() { return GRANDSTAFF; }
  shakes(f) { return super.shakes(f)||f.move==='storm'&&f.t<STORM.calls.at(-1)+STORM.falls||f.move==='stream'&&f.t<STREAM.to; }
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
    p.health=Math.max(0,p.health-damage); this.emit('burn',0,{ move, damage }); if (p.health<=0) { p.slide=0; p.vx=p.vz=0; this.set(p,'dead',{ block:false }); } return this.infects(1,move,'burn'); }
  begins(f, foe, k) { f.beam=0; if (f.marks.length) f.marks=[]; super.begins(f,foe,k); }
  during(f, m, quick) {
    const foe=this.s.f[0], now=t => this.passes(f,t,quick);
    if (f.move==='storm') STORM.calls.forEach((t,i) => {
      if (now(t)) { let { x, z }=foe; const lead=i&&this.random(f)<.6?STORM.falls*.75:0, u=x+foe.vx*lead, w=z+foe.vz*lead; if (lead&&this.open(u,w)>0) { x=u; z=w; } f.marks=[...f.marks,i,x,z]; this.emit('mark',1,{ move:'storm', spear:i }); } // the later ones also fall where somebody running will be
      if (now(t+STORM.falls)) this.emit('strike',1,{ move:'storm', spear:i }); });
    if (f.move==='stream'&&f.t<STREAM.to) this.pours(f,foe,quick);
    if (f.move==='blink'&&f.t>=m.chain) for (const [id,at] of [['stream',f.streamAt],['storm',f.stormAt]]) if (this.s.now>=at) return this.string(f,foe,id); // otherwise his bolt follows, see Throws
    super.during(f,m,quick); }
  // Lightning strikes whoever stands on its spot. After one has struck, those already marked spare that player.
  lands(f) {
    if (!f.giant||f.state!=='attack'||!['storm','stream'].includes(f.move)) return super.lands(f); const foe=this.s.f[0]; if (foe.state==='dead') return false;
    if (this.slips(foe)||this.immune(foe)) return false;
    if (f.move==='stream') { const n=Math.floor((f.t-STREAM.from)/STREAM.every+1e-6); if (!flows(f)||n<=f.hitN||!this.scorched(f,foe)) return false; f.hitN=n; return true; }
    return this.spotted(f,foe,STORM.ring,i => STORM.calls[i]+STORM.falls); }
}
joins('grandwizard',{ name:'Grand Wizard', Sim:GrandWizardSim, kit:GRANDSTAFF, throws:true, taste:{ far:true }, wide:.44, tall:1.15 });
