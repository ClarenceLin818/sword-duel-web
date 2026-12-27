// The tutorial: one lesson per control, against a dummy that does only what the lesson needs. No drawing and no sound here.
// After each success both fighters go back to their places at full health and the next lesson starts.
import { ARMS, CHARGES, TICK, STEP, RULES } from './sim.js';

const mine=e => e.by===0, onDummy=e => e.by===1; // hit, block, parry and break events name the fighter they happen to
// key: the actions of the Controls page a lesson is about. does: what the dummy does, stand (default), strike or charge.
// won(e): is this event the goal? watch(t, sim, look): the same for goals that are not one event, asked every tick.
export const LESSONS=[
  { id:'move', title:'Move', key:['Forward','Left','Back','Right'], text:k => `Walk around with ${k.join(', ')}.`, watch:(t,sim) => { const f=sim.s.f[0]; t.far+=Math.hypot(f.vx,f.vz)*TICK; return t.far>=4; } },
  { id:'lock', title:'Lock on', key:['Lock'], text:k => `Your camera is locked on to the enemy. Press ${k[0]} to look around freely, then press it again to lock back on.`, watch:(t,sim,look) => { if (!look.locked) t.freed=true; return t.freed&&look.locked; } },
  { id:'attack', title:'Attack', key:['Attack'], text:k => `Walk up to the dummy and tap ${k[0]} to hit it.`, won:e => e.kind==='hit'&&onDummy(e) },
  { id:'combo', title:'Three attacks in a row', key:['Attack'], text:k => `Tap ${k[0]} three times and land the third attack.`, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='slash3' },
  { id:'charge', title:'Charged attack', key:['Attack'], text:k => `Hold ${k[0]} to charge, and hit the dummy. It leaps forward, so start from a few steps away.`, won:e => e.kind==='hit'&&onDummy(e)&&CHARGES.includes(e.move) },
  { id:'block', title:'Block', key:['Block'], does:'strike', text:k => `Hold ${k[0]} until the dummy’s attack lands on your guard. Blocking fills your posture bar.`, won:e => e.kind==='block'&&mine(e) },
  { id:'parry', title:'Parry', key:['Block'], does:'strike', text:k => `Press ${k[0]} just before the dummy’s attack lands.`, won:e => e.kind==='parry'&&mine(e) },
  { id:'dash', title:'Dash', key:['Dash'], text:k => `Hold a direction and press ${k[0]}.`, won:e => e.kind==='dash'&&mine(e) },
  { id:'roll', title:'Roll', key:['Roll'], text:k => `Hold a direction and press ${k[0]}. For a moment nothing can hit you.`, won:e => e.kind==='roll'&&mine(e) },
  { id:'jump', title:'Jump', key:['Jump'], text:k => `Press ${k[0]} to jump.`, won:e => e.kind==='jump'&&mine(e) },
  { id:'sprint', title:'Sprint', key:['Forward'], text:k => `Tap ${k[0]} twice quickly and keep it held.`, watch:(t,sim) => { t.ran=sim.s.f[0].sprint?t.ran+TICK:0; return t.ran>=.5; } },
  { id:'jumpAttack', title:'Jump attack', key:['Jump','Attack'], text:k => `Press ${k[0]}, then ${k[1]} in the air, and land on the dummy. It can’t be parried.`, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='jumpAttack' },
  { id:'red', title:'Red flash', key:['Block','Roll'], does:'charge', text:k => `A weapon that flashes red can’t be parried. Hold ${k[0]} to block it, or use ${k[1]} to roll out of its way.`, won:e => mine(e)&&e.kind==='block'&&CHARGES.includes(e.move)||onDummy(e)&&e.kind==='miss'&&CHARGES.includes(e.move) },
  { id:'critical', title:'Critical strike', key:['Attack'], text:k => `The dummy’s posture is almost full. Hit it to drop it to one knee, then press ${k[0]} up close.`, begin:sim => { sim.s.f[1].posture=RULES.posture-1; }, keep:sim => { const f=sim.s.f[1]; if (f.state==='free') f.posture=Math.max(f.posture,RULES.posture-1); }, won:e => e.kind==='hit'&&onDummy(e)&&e.move==='critical' },
  { id:'throw', title:'Throw your weapon', touch:'Press the Throw button.', key:['Block','Attack'], text:k => `Hold ${k[0]}, then press ${k[1]} to throw your weapon.`, won:e => e.kind==='release'&&mine(e) },
  { id:'pickup', title:'Pick it up', key:['Block','Attack'], text:() => 'Throw your weapon again, then walk over it to pick it up. Without it you can only punch.', won:e => e.kind==='pickup'&&mine(e) },
];
export const PRAISE=1.4; // seconds between a success and the next lesson

export class Tutorial {
  constructor(at=0) { this.at=at; this.fresh(); }
  get lesson() { return LESSONS[this.at]; }
  get done() { return this.at>=LESSONS.length; }
  fresh() { this.far=0; this.ran=0; this.freed=false; this.passed=-1; this.wait=1; this.press=0; }
  // Puts both fighters back in their places. There is no countdown, and nobody can lose health.
  begin(sim, weapons, map) { sim.begin(weapons,map); sim.opts.endless=true; sim.s.phase='fight'; this.fresh(); this.lesson?.begin?.(sim); }
  // The dummy's buttons, asked every half tick.
  think(sim) {
    const [you,f]=sim.s.f, does=this.lesson?.does, idle={}; if (!does||this.passed>=0||sim.s.freeze>0) return idle;
    if (this.press>0) { this.press-=STEP; return { attack:true }; }
    if (f.state!=='free'||you.state==='stagger') return idle;
    const m=ARMS[f.w].M[does==='charge'?'thrust':'slash1'], near=Math.max(1.3,m.travel-.35); if (sim.dist()>near) return { forward:.6 };
    this.wait-=STEP; if (this.wait>0) return idle;
    this.wait=1.4; this.press=does==='charge'?RULES.tapHold+.15:STEP; return { attack:true };
  }
  // Called after every tick with that tick's events. Returns 'passed' at a success and 'next' when it is time to reset.
  tick(sim, events, look) {
    if (this.done) return ''; if (this.passed>=0) { this.passed+=TICK; if (this.passed<PRAISE) return ''; this.at++; return 'next'; }
    const L=this.lesson; L.keep?.(sim); if (!(L.watch?.(this,sim,look)||L.won&&events.some(L.won))) return '';
    this.passed=0; return 'passed';
  }
}
