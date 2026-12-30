// The Depraved Scout, an opponent for practice: the Scout gone wild. Asked for by Clarence: tattered, much faster and wilder, he falls over at the end of his combo, and he
// never blocks or parries. His health and posture are the Scout's. Once he starts swinging he can't stop until all five blows are done, and then he lies on the floor.
import { NUMBERS } from './numbers.js';
import { Sim, ARMS, IMPACT } from './sim.js';
import { SCOUT, ScoutSim, armWith } from './scout.js';
import { FALL } from './depraved-moves.js';
import { joins } from './registry.js';
export const DEPRAVED={ ...SCOUT, ...NUMBERS.depraved, id:'depraved', aside:false, arm:'splinter', look:'depraved',
  reach:[1.62,1.62,1.62,1.62,1.72], clears:[[.24,.46],[.24,.46],[.24,.46],[.24,.46],[.28,.44]],
  weight:{ hit:.05, block:.02, push:[.12,.30] } };
export const LAST='slash'+DEPRAVED.damage.length;
armWith(DEPRAVED); ARMS[DEPRAVED.arm].M[LAST].falls=true; IMPACT.dust.scale[DEPRAVED.arm]=1.2;

export class DepravedSim extends ScoutSim {
  get spec() { return DEPRAVED; }
  // The block button is dead, and every blow brings the next one. Unlike the Scout he may sprint, to get to you.
  buttons(f, i, idle) {
    if (!f.mob) return super.buttons(f,i,idle);
    Sim.prototype.buttons.call(this,f,{ ...i, block:false, dash:false, roll:false, jump:false },idle); f.opening=false;
    if (!idle&&f.state==='attack'&&this.move(f).next) f.queued=this.s.now; }
  // From the end of his last blow until he is up on his feet again he can't do anything, and being hit neither stops the fall nor gets him up sooner.
  falling(f) { return !!f.mob&&f.state==='attack'&&f.move===LAST&&f.t>=FALL.from; }
  exposed(foe) { return !this.falling(foe)&&super.exposed(foe); }
  resolve(i, move) {
    const foe=this.s.f[1-i]; if (!this.falling(foe)) return super.resolve(i,move);
    foe.state='stagger'; const how=super.resolve(i,move); if (foe.state==='stagger') foe.state='attack'; else foe.prone=foe.fell; return how; }
  advance(f, foe, i, idle) {
    super.advance(f,foe,i,idle); if (!f.mob) return; const on=this.falling(f), was=f.fell; f.fell=on&&f.t>=FALL.slam&&f.t<FALL.up;
    if (f.fell&&!was) this.emit('slam',1,{ move:LAST }); }
}
// What the player set for the AI, for someone who only attacks: the difficulty makes him wait longer or shorter between two rushes.
export const depravedBot=set => ({ ...set, mode:set.mode==='idle'?'idle':'attack', attackChoice:'any', combo:DEPRAVED.damage.length, pause:set.pause*.45, reaction:set.reaction*.7, thrust:0, charge:0, parry:0, block:0, dodge:0, dash:0, jump:0, through:0, sprint:true, moving:0, throws:0, strike:1, aside:0 });
joins('depraved',{ name:'Depraved Scout', Sim:DepravedSim, bot:depravedBot, taste:{ hold:2, stays:.4, luck:2 } });
