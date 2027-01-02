// The tutorial: one lesson per control, against a dummy that does only what the lesson needs. No drawing and no sound here.
// After each success both fighters go back to their places at full health and the next lesson starts.
// Lessons with isle are about what only the levels have. They take place on Scout Island (level-rules.js), with everybody out of the way whom the lesson doesn't need.
import { ARMS, CHARGES, TICK, STEP, RULES } from '../rules/sim.js';
import { ISLAND } from '../engines/level-rules.js';
import { gives } from '../definitions/items.js';
import { CHESTS, at } from '../content/isle/isle-map.js';

const mine=e => e.by===0, onDummy=e => e.by===1; // hit, block, parry and break events name the fighter they happen to
// ---------- setting up the island ----------
const AWAY=-400, SPOT=[57,34], ONE=5, TWO=6; // where those go whom a lesson doesn't need; flat, open ground by the first campfire; the two Scouts who stand in as dummies, by their fighter's number
const put=(f, x, z, face) => Object.assign(f,{ x, z, lx:x, lz:z, face });
// The player at x, z, and only the Scouts of the list still there, besides Big Toast on his own island far away, whose end would end the game: [number, how far to the side, how far ahead, facing the player]. They see and hear as always, but never do anything.
function stage(sim, scouts, [x,z]=SPOT, face=0) {
  sim.mobs.forEach(i => { const m=sim.s.f[i]; if (i!==sim.mobs.length&&!scouts.some(q => q[0]===i)) put(Object.assign(m,{ state:'dead', health:0, t:9 }),AWAY,AWAY,0); });
  put(sim.p,x,z,face); for (const [i,side,ahead,facing] of scouts) { const m=sim.s.f[i], X=x+side, Z=z+ahead; m.eyes=facing?Math.atan2(x-X,z-Z):face; put(m,X,Z,m.eyes); m.home=[X,Z]; sim.B[i-1].step=() => ({}); } }
const heal=sim => { for (const i of [ONE,TWO]) { const m=sim.s.f[i]; if (m.state!=='dead') m.health=m.most; } }; // so that a lesson can't run out of dummies
const apart=sim => { const f=sim.s.f[ONE]; return Math.hypot(f.x-sim.p.x,f.z-sim.p.z); };
const noticed=sim => sim.after(ONE)&&sim.p.move!=='critical'&&'He noticed you. Try again.';

// key: the actions of the Controls page a lesson is about. does: what the dummy does, stand (default), strike, charge or leap: a jump attack.
// text(k, dev): k are the player's own names for these actions, dev is key, pad or touch.
// won(e, look): is this event the goal? lost(sim): what to say if the lesson has to start again.
// locked: whether the lesson starts with the camera locked on; without it the lock stays as the player left it.
// watch(t, sim, look): the same for goals that are not one event, asked every tick. keep(sim): what is put right every tick.
const LEAPS=2.6; // from how far away the dummy leaps, in metres
export const LESSONS=[
  { id:'move', locked:false, title:'Move', key:['Forward','Left','Back','Right'], text:k => `Walk around with ${k.join(', ')}.`, watch:(t,sim) => { const f=sim.s.f[0]; t.far+=Math.hypot(f.vx,f.vz)*TICK; return t.far>=4; } },
  { id:'lock', locked:false, title:'Lock on', key:['Lock'], text:k => `Press ${k[0]} to lock your camera on to the enemy, so that you always face them. Press it again to let go. Only with bosses it locks on by itself.`, watch:(t,sim,look) => look.locked },
  { id:'attack', title:'Attack', key:['Attack'], text:k => `Walk up to the dummy and tap ${k[0]} to hit it.`, won:e => e.kind==='hit'&&onDummy(e) },
  { id:'aim', locked:true, title:'Aim freely', key:['Lock'], text:k => `Press ${k[0]} to let go of the lock. The ring in the middle of the screen is where your attacks go. Point it at the dummy and hit it.`, won:(e,look) => e.kind==='hit'&&onDummy(e)&&!look.locked },
  { id:'combo', title:'Three attacks in a row', key:['Attack'], text:k => `Tap ${k[0]} three times and land the third attack.`, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='slash3' },
  { id:'charge', title:'Charged attack', key:['Attack'], text:k => `Hold ${k[0]} to charge, and hit the dummy. It leaps forward, so start from a few steps away.`, won:e => e.kind==='hit'&&onDummy(e)&&CHARGES.includes(e.move) },
  { id:'block', title:'Block', key:['Block'], does:'strike', text:k => `Hold ${k[0]} until the dummy’s attack lands on your guard. Blocking fills your posture bar.`, won:e => e.kind==='block'&&mine(e) },
  { id:'parry', title:'Parry', key:['Block'], does:'strike', text:k => `Press ${k[0]} just before the dummy’s attack lands.`, won:e => e.kind==='parry'&&mine(e) },
  { id:'dash', title:'Dash', key:['Dash'], text:k => `Hold a direction and press ${k[0]}.`, won:e => e.kind==='dash'&&mine(e) },
  { id:'roll', title:'Roll', key:['Roll'], text:k => `Hold a direction and press ${k[0]}. For a moment nothing can hit you.`, won:e => e.kind==='roll'&&mine(e) },
  { id:'jump', title:'Jump', key:['Jump'], text:k => `Press ${k[0]} to jump.`, won:e => e.kind==='jump'&&mine(e) },
  { id:'sprint', title:'Sprint', key:['Forward'], text:k => `Tap ${k[0]} twice quickly and keep it held.`, watch:(t,sim) => { t.ran=sim.s.f[0].sprint?t.ran+TICK:0; return t.ran>=.5; } },
  { id:'jumpAttack', title:'Jump attack', key:['Jump','Attack'], text:k => `Press ${k[0]}, then ${k[1]} in the air, and land on the dummy. It can’t be blocked or parried.`, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='jumpAttack' },
  { id:'yellow', title:'Yellow flash', key:['Block'], does:'charge', text:k => `A weapon that flashes yellow is about to land a charged attack. It goes through a block, but you can parry it: press ${k[0]} just before it lands.`, won:e => mine(e)&&e.kind==='parry'&&CHARGES.includes(e.move) },
  { id:'red', title:'Red flash', key:['Roll'], does:'leap', text:k => `A weapon that flashes red can’t be blocked or parried. Press ${k[0]} to roll out of its way.`, won:e => onDummy(e)&&e.kind==='miss'&&e.move==='jumpAttack' },
  { id:'critical', title:'Critical strike', key:['Attack'], text:k => `The dummy’s posture is almost full. Hit it to drop it to one knee, then press ${k[0]} up close while the red circle shows. Nothing can hurt you during it.`, begin:sim => { sim.s.f[1].posture=RULES.posture-1; }, keep:sim => { const f=sim.s.f[1]; if (f.state==='free') f.posture=Math.max(f.posture,RULES.posture-1); }, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='critical' },
  { id:'throw', title:'Throw your weapon', touch:'Press the Throw button.', key:['Block','Attack'], text:k => `Hold ${k[0]}, then press ${k[1]} to throw your weapon. It flies where the ring points.`, won:e => e.kind==='release'&&mine(e) },
  { id:'pickup', title:'Pick it up', key:['Block','Attack'], text:() => 'Throw your weapon again, then walk over it to pick it up. Without it you can only punch.', won:e => e.kind==='pickup'&&mine(e) },
  { id:'switch', locked:true, title:'Switch the lock', isle:true, key:['Switch'], text:(k,dev) => `You’re locked on to one of two Scouts. ${dev==='touch'?'Swipe sideways':dev==='pad'?'Flick the right stick to the side':`Move the mouse towards the other one${k[0]?` or press ${k[0]}`:''}`} to lock on to ${dev==='key'?'him':'the other one'}.`, begin:sim => stage(sim,[[ONE,2.2,5,true],[TWO,-2.2,5,true]]), keep:heal, watch:(t,sim,look) => { if (!look.locked||!(look.foe>0)) return false; t.foe??=look.foe; return look.foe!==t.foe; } },
  { id:'crouch', title:'Crouch', isle:true, key:['Crouch'], text:k => `Enemies in the levels hear footsteps within ${ISLAND.ears.near} metres. Press ${k[0]} to crouch: you’re slow, but silent. Sneak up right behind the Scout.`, begin:sim => stage(sim,[[ONE,0,5.5,false]]), keep:heal, watch:(t,sim) => { t.near=sim.p.low&&apart(sim)<=1.7&&sim.s.f[ONE].ear<0?t.near+TICK:0; return t.near>=.3; }, lost:noticed },
  { id:'backstab', title:'Backstab', isle:true, key:['Attack','Crouch'], text:k => `Get close behind the Scout, crouching with ${k[1]} if you like. When a red circle shows on him, press ${k[0]}: an attack from behind is a critical strike.`, begin:sim => stage(sim,[[ONE,0,5.5,false]]), keep:heal, won:e => e.kind==='hit'&&e.by===ONE&&e.move==='critical', lost:noticed },
  { id:'heal', title:'Healing pot', isle:true, key:['Heal'], text:k => `In the levels you carry ${ISLAND.pot.begins} healing pots. Press ${k[0]} to drink one. Being hit or dodging before it’s empty stops you.`, begin:sim => { stage(sim,[]); sim.p.health=Math.round(sim.most(sim.p)*.4); }, won:e => e.kind==='healed' },
  { id:'chest', title:'Open a chest', isle:true, key:['Interact'], text:k => `Walk up to the chest and press ${k[0]} to open it. Press ${k[0]} again to pick up what’s in it.`, begin:sim => { const [x,z]=at(...CHESTS[0].at), [fx,fz]=at(...CHESTS[0].face), d=Math.hypot(fx-x,fz-z); stage(sim,[],[x+(fx-x)/d*4.5,z+(fz-z)/d*4.5],Math.atan2(x-fx,z-fz)); }, won:e => e.kind==='found' },
  { id:'spin', title:'Spin attack', isle:true, key:['Spin'], text:k => `You learn this one from a chest. Walk up to the Scouts and press ${k[0]}: you spin round three times and hit everyone near you. Nobody can block or parry it, and blows hurt you but don’t interrupt you. Only a grab does. The dot turns red when it would hit. It’s ready again after ${ISLAND.spin.load} seconds.`, begin:sim => { stage(sim,[[ONE,1.0,6,true],[TWO,-1.0,6,true]]); gives(sim.p,'spin'); }, keep:heal, won:e => e.kind==='hit'&&!mine(e)&&e.move==='spinAttack' },
];
export const PRAISE=1.4; // seconds between a success, or a failure, and the next try

export class Tutorial {
  constructor(at=0) { this.at=at; this.fresh(); }
  get lesson() { return LESSONS[this.at]; }
  get done() { return this.at>=LESSONS.length; }
  fresh() { this.far=0; this.ran=0; this.passed=-1; this.failed=-1; this.why=''; this.near=0; this.foe=undefined; this.wait=1; this.press=0; }
  // Puts both fighters back in their places. There is no countdown, and nobody can lose health.
  begin(sim, weapons, map) { sim.begin(weapons,map); sim.opts.endless=true; sim.s.phase='fight'; this.fresh(); this.lesson?.begin?.(sim); }
  // The dummy's buttons, asked every half tick.
  think(sim) {
    const [you,f]=sim.s.f, does=this.lesson?.does, idle={}; if (!does||this.passed>=0||sim.s.freeze>0) return idle;
    if (this.press>0) { this.press-=STEP; return { attack:true }; }
    if (does==='leap'&&f.state==='jump') return { forward:1, attack:f.t>.2 };
    if (f.state!=='free'||you.state==='stagger') return idle;
    const m=ARMS[f.w].M[does==='charge'?'thrust':'slash1'], near=does==='leap'?LEAPS:Math.max(1.3,m.travel-.35); if (sim.dist()>near) return { forward:.6 };
    this.wait-=STEP; if (this.wait>0) return idle;
    this.wait=1.4; if (does==='leap') return { forward:1, jump:true }; this.press=does==='charge'?RULES.tapHold+.15:STEP; return { attack:true };
  }
  // Called after every tick with that tick's events. Returns 'passed' at a success and 'next' when it is time to reset, for the next lesson or for the same one again.
  tick(sim, events, look) {
    if (this.done) return ''; if (this.passed>=0) { this.passed+=TICK; if (this.passed<PRAISE) return ''; this.at++; return 'next'; }
    if (this.failed>=0) { this.failed+=TICK; return this.failed<PRAISE?'':'next'; }
    const L=this.lesson; L.keep?.(sim); if (!(L.watch?.(this,sim,look)||L.won&&events.some(e => L.won(e,look)))) { if (this.why=L.lost?.(sim)||'') this.failed=0; return ''; }
    this.passed=0; return 'passed';
  }
}
