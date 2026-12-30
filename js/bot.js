// The AI opponent. It looks at the other fighter the way a person does (late, by its reaction time) and answers by
// holding and releasing the same buttons a person has. It never reads the other player's buttons.
import { ASIDE } from './scout-moves.js';
import { ARMS, rate, tempo, ATTACKS, RULES, RIPOSTE, SPRINT, SPECIAL, THROW, DASH, ROLL, JUMP, MOBILE, JUMP_CLEARS, SPIN, dives, tipOf } from './sim.js';
import { flightTime, CRITICAL } from './moves.js';
const arm = f => ARMS[f.w];
// When an attack reaches someone straight ahead. A wide sweep starts to hit at the side first, and gives this as ahead.
const contact = m => m.ahead ?? m.hit;
// The thrown weapon is still in the air. flyFor keeps its last value while the weapon lies on the floor.
const flying = f => f.flyFor>=0 && f.restAt<0;
const STRIKE = CRITICAL; // from how far away a critical strike can start, in metres, and how far into the stagger, in seconds
// No block helps against an attack that flashes, so part of its skill at blocking goes into getting out of the way. So does all of its skill at parrying if the flash is red; a yellow one it parries as often as any other blow.
const GUARD = .6;
const PAST = .6; // how often it dashes through an attack instead of rolling past it, when it means to hit back
const AGAIN = .15, WARIEST = .75; // see aside
const HOP = 20; // seconds it remembers that someone jumped over its slash
const JAB = .6; // how much of its counter chance it strikes into the wind-up of a charged attack
const PRESETS = {
  easy:  { reaction:.35, parry:.10, block:.50, pause:2.5, combo:1, thrust:0,   sharpen:0,   counter:0,  dodge:.10, dash:0,   jump:0,   through:0, sprint:false, moving:0,   throws:0,   draws:0,   wary:0,   strike:.40, charge:0, learn:.10, aside:.20 },
  normal:{ reaction:.25, parry:.35, block:.75, pause:1.5, combo:2, thrust:.15, sharpen:.20, counter:.5, dodge:.30, dash:.30, jump:.20, through:.05, sprint:true, moving:.50, throws:.25, draws:.35, wary:.40, strike:.85, charge:.15, learn:.40, aside:.40 },
  hard:  { reaction:.18, parry:.70, block:.95, pause:.8,  combo:3, thrust:.30, sharpen:.15, counter:.9, dodge:.45, dash:.60, jump:.35, through:.20, sprint:true, moving:.70, throws:.40, draws:.60, wary:0,   strike:1, charge:.25, learn:.25, aside:.60 },
};
// dodge: chance to roll or jump away from a red attack it has recognised, raised by parry and block, see evades. 0 means never. jump and through: how many of those are
// jumps, or a dash straight through at the last moment. The rest are rolls.
// dash: chance to dash in when a gap is too long to walk, and to dash back after its own attack.
// sprint: whether it sprints to close a long gap.
// moving: chance to attack out of its sprint, dash, roll or jump instead of ending that move first.
// throws: chance to throw its weapon when a good moment comes up, at most once a round.
// draws: chance that it draws such a throw back first, which makes it faster and lets it fly further.
// wary: added to its parry chance once its posture is at 60 or more.
// learn: how much of the remaining chance to be hit it takes away for each earlier red attack of the same kind in the last 10 s, by dodging the next.
// aside: only for a mob, who can't dodge. Chance to step aside from a jump attack, more by AGAIN for every other one in the last 10 s, up to WARIEST.
// strike: chance to go for the critical strike when the opponent is on one knee. Otherwise it stands back.
// charge: chance to end a combo by holding its next attack, which turns it into the charged one.
// mode: idle | block | parry | dodge | attack | full
// attackChoice: any | 1 | 2 | 3 | thrust
class Bot {
  constructor(set={}, rnd=Math.random) { this.set={ mode:'full', attackChoice:'any', hold:false, ...PRESETS.normal, ...set }; this.rnd=rnd; this.reset(); }
  reset() { this.seen=null; this.plan=null; this.string=null; this.blocks=0; this.readyAt=1+this.rnd()*.5; this.side=1; this.sideAt=0; this.logAt=0; this.pounce=-9; this.thought='Watching'; this.out={}; this.guarded=false; this.reply=false; this.staggerAt=null; this.strikes=false; this.rolled=[]; this.hopped=-99; this.landing=null; this.lockedTill=-9; this.sure=-9; this.far=null; this.press=null; this.jumps=[]; this.charges=[]; this.rolls=0; this.rushed=-9; this.dashes=[]; this.toss=null; this.chance=false; this.mercy=0; this.last=null; this.going={ vx:0, vz:0 }; }
  between(a,b) { return a+(b-a)*this.rnd(); }

  step(duel, me) {
    const s=this.set, foe=duel.s.f[0], now=duel.s.now, o=this.out={ attack:false, block:false, dash:false, roll:false, jump:false, sprint:false, forward:0, side:0 };
    if (duel.s.phase!=='fight') return o;
    this.watch(foe, now);
    for (; this.logAt<duel.events.length; this.logAt++) this.notice(duel.events[this.logAt], me, foe, now);
    if (s.mode==='idle') { this.thought='Standing still'; return o; }
    if (s.mode==='block') { this.thought='Holding block'; o.block=true; return o; }
    if (s.mode!=='attack') this.defend(o, duel, me, foe, now);
    if (!me.armed) this.unarmed(o, duel, me, foe, now); else if (s.mode==='attack'||s.mode==='full') { if (!this.throwing(o, duel, me, foe, now)) this.attack(o, duel, me, foe, now); }
    this.sprint(o, duel, me, foe, now);
    const off={ recoil:'Thrown back by the parry', stagger:'Staggered', hit:'Hit' }[me.state]; if (off) this.thought=off;
    return o;
  }
  // Sprint to close a long gap, never to get away. It drops to a run just outside the range where the fight happens, or
  // follows further in when it is ready to attack someone who is running away from it.
  sprint(o, duel, me, foe, now) {
    const s=this.set, d=duel.dist(), brake=(SPRINT.forward**2-RULES.run**2)/(2*RULES.accel), edge=arm(foe).M.slash1.reach+1.6+brake; // so that it is down to a run where the fight happens
    if (s.mode!=='full'||!s.sprint||s.hold||o.attack||o.block||o.dash||o.roll||o.jump||o.forward<=0) { this.far=null; return; }
    const chase=now>=this.readyAt&&s.attackChoice==='any'&&(this.chaseReach(me,foe,d,SPRINT.forward)!=null||this.next?.run||(!!this.next?.moving&&d>arm(me).M.slash1.reach+1.2));
    if (d>edge+.5||(chase&&d>edge-1)) this.far??=now+s.reaction; else if (d<=edge&&!chase) this.far=null;
    if (this.far!=null&&now>=this.far) { o.sprint=true; o.forward=1; this.thought='Sprinting in'; }
  }
  // How fast the opponent really moves. Someone running into a wall still has their running speed, but gets nowhere.
  watch(foe, now) {
    const L=this.last, dt=L?now-L.now:0; if (L&&dt<=0) return;
    const x=L?(foe.x-L.x)/dt:0, z=L?(foe.z-L.z)/dt:0; this.last={ x:foe.x, z:foe.z, now }; this.going=L&&Math.hypot(x,z)<.7*Math.hypot(foe.vx,foe.vz) ? { vx:x, vz:z } : { vx:foe.vx, vz:foe.vz };
  }
  // How close it must be for a slash to land on someone running away, or null if they are not, or can't be caught that way.
  // The speed it has when it swings carries it on for a moment. The fighters can't get closer than two radii.
  chaseReach(me, foe, d, speed) {
    const m=arm(me).M.slash1, along=f=>((foe.x-me.x)*f.vx+(foe.z-me.z)*f.vz)/(d||1), away=along(this.going), mine=speed??Math.max(0,along(me));
    const reach=m.travel-.15+mine*mine/(2*RULES.accel)-away*m.hit;
    return away>2&&reach>=2*RULES.radius ? reach : null;
  }
  // What happened since the last step. These are all things a player can see on screen.
  notice(e, me, foe, now) {
    const s=this.set; e={ ...e, t:now, by:e.by===1?me:foe };
    if (e.kind==='swing' && e.by===foe) {
      const next=e.move!=='slash1'&&e.move!=='sprintAttack', full=s.reaction*this.between(.85,1.15), r=e.move==='jumpAttack'?Math.max(full*.5,full-(e.since??0)):full*(next?.5:1); // the jump itself is the warning for the attack out of it; the next slash of a combo is expected, and so is an attack out of a dash or roll
      this.landing=null; if (e.move==='jumpAttack') this.jumps.unshift(now); if (e.move==='rollAttack') this.rolls++; if (e.move==='sprintAttack') this.rushed=now; if (e.move==='dashAttack') this.dashes=[now,...this.dashes].slice(0,2); this.seen={ start:e.move==='jumpAttack'?e.t-foe.t:e.t, // the jump attack runs on the jump's own clock
        move:e.move, at:e.t+r, full, roll:null };
    }
    // Every swing looks like a slash until the sword goes back for the thrust, so the thrust is noticed later.
    if (e.kind==='charge' && e.by===foe) this.charges.unshift(now);
    if (e.kind==='charge' && this.seen) this.seen.thrustAt=e.t+this.seen.full; // nobody expects the change, so this takes the full reaction time
    if (e.by===me && e.kind==='block') { this.blocks++;
      // A blocked sprint attack leaves them open for a moment.
      if (!e.broke&&e.move==='sprintAttack'&&s.mode==='full'&&this.rnd()<s.counter) { this.readyAt=now+.05; this.reply=true; this.next=null; } }
    if (e.by===me && e.kind==='hit') { this.blocks=0; if (this.string) { this.string=null; this.wait(now); } } // an interrupted attack still costs the pause
    if (e.by===me && e.kind==='parry') { this.blocks=0; this.lockedTill=-9; if (this.rnd()<s.counter) { this.readyAt=now+.05; this.reply=true; this.next=null; this.sure=e.broke||e.move==='throw'?-9:now+RIPOSTE.window-.05; this.thought='Parried, so striking back'; } }
    if (e.by===foe && (e.kind==='block'||e.kind==='hit')) this.guarded=e.kind==='block';
    // Not against someone who attacks from the air: its own swing would run into that.
    // They jump over its slash. An attack out of a dash comes too fast for that, so for a while it opens with one.
    if (e.kind==='jump' && e.by===foe && s.mode==='full' && me.state==='attack' && me.move.startsWith('slash') && me.t<arm(me).M[me.move].hit) this.hopped=now;
    // Nobody can block between landing from a jump and JUMP.block, so a jump can be answered with a slash timed for the landing. A mob waits to see whether they attack out of it, or he could never step aside from the first one.
    if (e.kind==='jump' && e.by===foe && s.mode==='full' && !(me.mob&&s.aside) && !this.jumps.length && me.armed && this.rnd()<s.counter) this.landing={ seen:e.t+s.reaction*this.between(.85,1.15), from:e.t+JUMP.land+.05-arm(me).M.slash1.hit, last:e.t+JUMP.block-.02-arm(me).M.slash1.hit };
    // The end of a roll can be blocked in time, so this only keeps up the pressure. Not against someone who attacks out of rolls.
    if (e.kind==='roll' && e.by===foe) this.rolled=[now,...this.rolled].slice(0,2);
    if (e.kind==='roll' && e.by===foe && s.mode==='full' && !this.rolls && this.rnd()<s.counter) this.readyAt=Math.min(this.readyAt, e.t+Math.max(s.reaction,.35));
    if (e.kind==='parry' && e.by===foe) { this.string=null; this.wait(now); // locked until the winner's first attack has had time to land
      if (!e.broke&&e.move!=='throw') { this.lockedTill=now+arm(foe).M.slash1.hit+RIPOSTE.window; this.readyAt=Math.max(this.readyAt,this.lockedTill+.02); } }
    if (e.kind==='break' && e.by===foe) { this.staggerAt=now+s.reaction*this.between(.85,1.15); this.strikes=this.rnd()<s.strike; }
    if (e.kind==='break' && e.by===me) this.string=null;
  }
  // Is there floor left to travel this far? turn is measured from the direction of the opponent, in radians.
  room(duel, me, foe, turn, far) { const a=Math.atan2(foe.x-me.x,foe.z-me.z)+turn; return duel.open(me.x+Math.sin(a)*far,me.z+Math.cos(a)*far)>.5; }
  // When a thrown weapon gets here, with the gap closing as fast as it does now.
  arrival(duel, me, foe, now, w) {
    const d=duel.dist(), touch=THROW.size+THROW.body, close=-((foe.x-me.x)*(foe.vx-me.vx)+(foe.z-me.z)*(foe.vz-me.vz))/(d||1);
    const own=((foe.x-me.x)*me.vx+(foe.z-me.z)*me.vz)/(d||1); // how fast this fighter walks into it
    if (flying(foe)) return now+Math.max(0,this.flies(foe.w,Math.hypot(me.x-foe.flyX,me.z-foe.flyZ)-THROW.ahead-touch+own*foe.flyFor,own,foe.flyK)-foe.flyFor);
    const wait=Math.max(0,THROW.release-foe.t); return now+wait+this.flies(foe.w,d-close*wait-THROW.ahead-touch,own,foe.draw); // while they hold it drawn back, foe.t stands still and it could come any moment
  }
  // Seconds a thrown weapon needs for this gap when its target walks towards it. It slows down on the way, so the walk is worked in step by step.
  flies(w, gap, own, power=0) { let t=0; for (let i=0; i<4; i++) t=flightTime(w,Math.max(0,gap-own*t),power); return t; }
  // Decide how and when to dodge the attack that lands at hit, or return null when it is too late.
  planDodge(duel, me, foe, now, hit, move) {
    if (move==='throw') return hit-now<.10||me.coolAt>hit-.15 ? null : { key:'roll', at:Math.max(now,hit-.15), forward:0, side:this.rnd()<.5?-1:1, reply:false, thrown:true };
    const s=this.set, clear=JUMP_CLEARS[foe.w][ATTACKS.indexOf(move)], late=Math.max(now,this.lockedTill)+.02;
    // From far enough away it walks out of reach of a charged attack.
    if (move==='thrust'&&me.state==='free'&&duel.dist()+RULES.run*Math.max(0,hit-late-.15)>=arm(foe).M.thrust.travel+.25&&this.room(duel,me,foe,Math.PI,Math.max(.3,RULES.run*(hit-late)))) return { key:'walk' };
    if (clear && this.rnd()<s.jump && late<=hit-clear[0]-.02) return { key:'jump', at:Math.max(late, hit-this.between(clear[0]+.02,clear[1]-.02)), forward:0, side:0 };
    if (me.coolAt>hit-.12) return null; // still waiting from the last dash or roll
    // The hit has to fall inside the safe time for as long as the weapon can hit, 0.10 s. That leaves 0.05 to 0.25 s before
    // the hit for the roll, and 0.04 to 0.10 s for the dash, so a dash straight through is a last resort or a flourish.
    if (late>hit-.07 || this.rnd()<s.through*(move==='jumpAttack'?3:1)) return late>hit-.045 ? null : { key:'dash', at:Math.max(late, hit-this.between(.05,.09)), forward:1, side:this.rnd()<.5?-1:1, reply:true };
    const back=this.rnd()>s.counter, side=this.rnd()<.5?-1:1; // half forward and past them to strike back, or half back to get away
    const forward=back&&this.room(duel,me,foe,Math.PI*.75*side,ROLL.distance)?-1:1;
    // A roll ends too far away to hit back from, so when it wants to, it often dashes through instead.
    if (!back&&this.rnd()<PAST) return { key:'dash', at:Math.max(late, hit-this.between(.05,.09)), forward:1, side, reply:true };
    return { key:'roll', at:Math.max(late, hit-this.between(.10,.22)), forward, side, reply:forward>0 };
  }
  // To one side, wherever there is room. As often as it strikes back otherwise, it swings straight out of the step, while they are still down from the landing.
  stepAside(o, duel, me, foe, now) {
    if (!duel.canMove(me,'dash')) return; const first=this.rnd()<.5?-1:1, side=[first,-first].find(k => this.room(duel,me,foe,-k*Math.PI/2,ASIDE)); if (!side) return;
    o.dash=true; o.side=side; this.next=null; this.wait(now); this.pounce=this.rnd()<this.set.counter?now+.5:-9; this.thought='Stepping aside'; }
  dodge(o, duel, me, now, g) {
    if (g.key==='walk') { o.forward=-1; this.thought=g.late?'Too late to dodge, so backing off':'Stepping back'; return; }
    if (g.done||now<g.at) return; if (!duel.canMove(me,g.key)) return;
    o[g.key]=true; o.forward=g.forward; o.side=g.side; g.done=true; this.thought={ jump:'Jumping over it', roll:'Rolling through it', dash:'Dashing through it' }[g.key];
    if (g.reply||g.key==='jump') { this.readyAt=now; this.reply=true; this.next=null; if (g.leap||this.rnd()<this.set.moving) this.press={ from:g.key, at:now+(g.key==='jump'?.3:SPECIAL.from[g.key]-.06) }; }
  }
  // Its chance to get out of the way of an attack that flashes. yellow: it has just decided not to parry it, so that chance is used up.
  evades(me, leap, now, yellow=false) { const s=this.set; return s.dodge>0 ? 1-(1-s.dodge)*(yellow?1:1-this.parries(me))*(1-s.block*GUARD)*(1-s.learn)**this.habit(leap?this.jumps:this.charges,now) : 0; }
  // Its parry chance right now: higher after hits it has just blocked, and for a wary one when its posture is high.
  parries(me) { const s=this.set, high=me.posture>=60;
    return s.mode==='full' ? Math.max(s.parry, Math.min(.95, s.parry+s.sharpen*this.blocks+(high?s.wary:0))) : s.parry; }
  defend(o, duel, me, foe, now) {
    const s=this.set, w=this.seen;
    const w0=this.seen, thrown=w0?.move==='throw', far=thrown&&flying(foe);
    const swinging=far || (foe.state==='attack' && foe.t<arm(foe).M[foe.move].end+.05);
    if (!w || !swinging) { if (w && (w.roll||w.dodge)) this.seen=null; return; }
    const lands=move=>move==='throw'?this.arrival(duel,me,foe,now,w):w.start+contact(arm(foe).M[move])/rate(foe,move);
    if (now<w.at) return;
    if (this.string) { if (me.state!=='attack'||!duel.free(me)) return; this.string=null; this.wait(now); } // from here its own attack can be left for a block
    const leap=w.move==='jumpAttack', spin=w.move===SPIN.move, heavy=leap||spin||(w.thrustAt && now>=w.thrustAt), known=thrown||heavy, only=s.mode==='dodge', move=heavy&&!leap&&!spin?'thrust':w.move, yellow=heavy&&!!arm(foe).M[move].yellow;
    if (heavy) this.lockedTill=Math.min(this.lockedTill,leap?w.start:lands(move)-SPECIAL.unparryable.flash.before); // whoever was parried is free again once the winner's weapon flashes
    // A charged attack is only answered as one once it has recognised it. Dodge only tries it on every swing.
    // The wind-up of a charged attack is slow enough to be hit out of it, up close. Nothing stops a spin attack.
    if (heavy&&!leap&&!spin&&!w.asked&&!w.jabbed) { w.jabbed=true; const m=arm(me).M.slash1; if (s.mode==='full'&&me.armed&&duel.free(me)&&me.state!=='attack'&&duel.dist()<=m.travel-.15&&now+m.hit+.05<lands('thrust')&&this.rnd()<s.counter*JAB) {
      this.next=null; this.reply=false; this.string={ slashes:1, begun:false, until:now+.1 }; w.asked=true; w.roll='miss'; this.thought='Striking into the wind-up'; return; } }
    if (leap&&me.mob&&!w.asked) { w.asked=true; if (s.mode==='full'&&this.rnd()<Math.min(WARIEST,s.aside+AGAIN*this.habit(this.jumps,now))) this.stepAside(o,duel,me,foe,now); if (o.dash) { w.stepped=true; return; } }
    if (w.stepped) return;
    if (yellow&&!w.asked&&s.mode==='full') { w.roll=me.armed&&this.rnd()<this.parries(me)?'parry':'miss'; w.lead=this.rnd(); if (w.roll==='parry') { w.asked=true; this.thought='Going for the parry'; } }
    if ((known&&!w.asked)||((only||!me.armed)&&!w.dodge&&!w.tried)) { if (known) w.asked=true; else w.tried=true;
      if (only||(s.mode==='full'&&s.dodge>0&&this.rnd()<(heavy?this.evades(me,leap,now,yellow):me.armed?s.dodge:Math.max(s.dodge,s.parry)))) { w.dodge=this.planDodge(duel,me,foe,now,lands(move),move); if (w.dodge&&leap) w.dodge.leap=true; if (!w.dodge&&heavy&&!only) w.dodge={ key:'walk', late:true }; } }
    // A throw drawn far back comes faster. It sees the arm go back, and then rather gets out of the way, with the same chance as from a red attack. It can only react to the letting go once it has seen that.
    if (thrown&&!far&&foe.t<=THROW.draw.at+1e-6) w.loose=now+s.reaction*.5; const eyes=foe.draw>0?w.loose??now:now;
    if (thrown&&!far&&foe.draw>=.5&&!w.drawn) { w.drawn=true; if (!w.dodge&&s.mode==='full'&&s.dodge>0&&this.rnd()<this.evades(me,false,now)) w.dodge=this.planDodge(duel,me,foe,now,lands('throw'),'throw'); }
    if (w.dodge?.thrown&&!w.dodge.done) w.dodge.at=Math.max(eyes,lands('throw')-.15);
    if (w.dodge) { this.dodge(o,duel,me,now,w.dodge); return; }
    if (only||!me.armed) { this.thought='Too late to dodge'; return; }
    if (!w.roll) { // one decision per swing, made when it is noticed
      const p=this.parries(me);
      w.roll = this.rnd()<p?'parry' : s.mode==='full'&&this.rnd()<s.block?'block' : 'miss';
      w.lead=this.rnd();
      this.thought={ parry:'Going for the parry', block:'Blocking', miss:'Caught off guard' }[w.roll];
    }
    // No guard helps against a red attack, and only a parry against a yellow one. The setting that does nothing but parry tries it with all of them.
    if (heavy&&s.mode==='full'&&!(yellow&&w.roll==='parry')) { if (w.roll!=='miss') this.thought='Caught off guard'; w.roll='miss'; }
    if (heavy&&!w.late) { w.late=true; w.pressAt=null; }
    if (w.roll==='miss') return;
    if (w.roll==='block') { o.block=o.soft=true; return; }
    // Parry: press so the hit lands inside the window. The bot knows the timing of each attack, not its outcome.
    if (w.pressAt==null) { const hit=lands(move);
      const mashed=now-me.lastBlockAt<RULES.mashGap && hit-me.lastBlockAt<RULES.mashGap+.1, win=mashed?RULES.mashedWindow:RULES.parryWindow;
      w.pressAt=hit-win*(.2+.6*w.lead); }
    if (thrown&&now<w.pressAt) { const hit=lands('throw'); w.pressAt=Math.max(eyes,hit-RULES.parryWindow*(.2+.6*w.lead)); } // the gap may have changed
    o.block=now>=w.pressAt;
  }
  // Easy lets you fetch your weapon, for up to 4 s. Hard attacks at once.
  sparing(foe, now) {
    if (foe.armed||flying(foe)) { this.mercy=0; return false; }
    if (!this.mercy) { this.mercy=now; if (this.set.counter>=.9) this.readyAt=Math.min(this.readyAt,now+this.set.reaction); }
    if (this.set.counter>0||now-this.mercy>4) return false; this.thought='Letting you fetch your weapon'; return true;
  }
  // Block held for a while and then attack: the throw. It only does this with some room between them.
  throwing(o, duel, me, foe, now) {
    const s=this.set, T=this.toss; if (s.mode!=='full'||s.hold||s.throws<=0) return false;
    // Drawing it back: until it has had enough, or they come too near to wait any longer.
    if (T?.draw&&me.state==='attack'&&me.move==='throw'&&me.armed) { o.attack=me.drawFor<T.draw&&duel.dist()>2.5; this.thought='Drawing back its throw'; if (o.attack) return true; }
    if (T) { if (me.state==='attack'||now>T.at+.1||this.seen&&foe.state==='attack'&&foe.move!=='throw') { this.toss=null; if (me.state==='attack') this.wait(now); return me.state==='attack'; }
      o.block=o.soft=true; o.attack=now>=T.at; this.thought='About to throw'; return true; }
    const d=duel.dist(), away=((foe.x-me.x)*foe.vx+(foe.z-me.z)*foe.vz)/(d||1), open=foe.armed&&!this.reds(now)&&d>=3.5&&d<=7&&!(foe.state==='attack'&&foe.t<=arm(foe).M[foe.move].end)&&!MOBILE[foe.state];
    if (!open) { this.chance=false; return false; }
    if (this.chance||me.thrown||me.state!=='free'||o.block||this.string) return false;
    // Twice as likely when they can't answer at once, or are running away.
    this.chance=true; if (this.rnd()>=s.throws*(away>2||foe.state!=='free'?1:.5)) return false; // one decision each time such a moment starts
    this.toss={ at:now+THROW.held+.03, draw:s.draws>0&&d>=4&&this.rnd()<s.draws?this.between(.5,1.1)*THROW.draw.full:0 }; o.block=o.soft=true; return true;
  }
  // Without a weapon: fetch it, around the opponent if they stand in the way. Punch only when they block the path.
  unarmed(o, duel, me, foe, now) {
    this.string=null; this.toss=null; if (o.dash||o.roll||o.jump) return; const s=this.set; o.block=o.soft=false;
    if (s.mode==='idle'||s.mode==='block'||s.mode==='parry'||me.restAt<0) { this.thought='Waiting for its weapon to land'; if (me.restAt<0) return; }
    const d=duel.dist(), tx=me.restX-me.x, tz=me.restZ-me.z, far=Math.hypot(tx,tz)||1, a=Math.atan2(foe.x-me.x,foe.z-me.z); let dx=tx/far, dz=tz/far;
    const along=(foe.x-me.x)*dx+(foe.z-me.z)*dz, off=(foe.x-me.x)*dz-(foe.z-me.z)*dx, between=along>0&&along<far-.3&&Math.abs(off)<1.2&&far>THROW.pick;
    if (between&&d<3) { const turn=(off>0?-1:1)*Math.min(1.3,1.6/Math.max(.9,d)), c=Math.cos(turn), n=Math.sin(turn), x=dx*c+dz*n; dz=dz*c-dx*n; dx=x; }
    if (between&&d<1.35&&foe.state!=='attack'&&duel.free(me)) { o.attack=Math.floor(now*6)%2===0; this.thought='Punching its way through'; if (me.state==='attack') return; }
    o.forward=dx*Math.sin(a)+dz*Math.cos(a); o.side=-(dx*Math.cos(a)-dz*Math.sin(a)); o.sprint=s.sprint&&far>3; this.thought='Fetching its weapon';
  }
  wait(now) { this.readyAt=now+this.set.pause*this.between(.7,1.3); }
  // Which attack next? A staggered or just parried opponent gets the longest combo allowed. Someone who keeps blocking gets more thrusts.
  pick(down,me) { const s=this.set, c=s.attackChoice, reply=this.reply; this.reply=false; const reach=arm(me).M.slash1.reach+this.between(-.04,.21);
    if (c==='thrust') return { thrust:true, reach:arm(me).M.thrust.travel-.37 };
    if (c!=='any') return { slashes:+c, reach };
    if (!down&&!reply&&this.rnd()<s.thrust*(this.guarded?2:1)) return { thrust:true, reach:arm(me).M.thrust.travel-.37 };
    const slashes=down||reply?s.combo:1+Math.floor(this.rnd()*s.combo);
    return !down&&slashes<3&&s.combo>1&&this.rnd()<s.charge ? { slashes:slashes+1, charge:true, reach } : { slashes, reach }; }
  // They have rolled twice in the last 8 s, and are in a roll or moving away.
  slips(me, foe, d, now) { return this.rolled.length>1&&now-this.rolled[1]<8&&(foe.state==='roll'||(foe.x-me.x)*this.going.vx+(foe.z-me.z)*this.going.vz>2*d); }
  // How many red attacks of this kind before this one it has seen in the last 10 s, up to 4.
  habit(seen, now) { return Math.max(0,Math.min(4,seen.filter(t=>now-t<10).length-1)); }
  // They have attacked out of a jump, or out of two dashes, in the last 6 s. Such a move avoids a slash and hits right after it.
  jumped(now) { return this.jumps.length>0&&now-this.jumps[0]<6; }
  // They have used an attack that flashes in the last 6 s. No block helps against the next one, so it doesn't waste its dash or throw its weapon.
  reds(now) { return this.jumped(now)||(this.charges.length>0&&now-this.charges[0]<6); }
  evasive(now) { return this.jumped(now)||(this.dashes.length>1&&now-this.dashes[1]<6); }
  // Someone who keeps jumping or dashing can't do it again before a slash started now has landed.
  grounded(foe, M, now) {
    if (foe.state==='recoil'||now<foe.lockUntil||!foe.armed) return true;
    if (foe.state!=='attack') return false;
    const m=arm(foe).M[foe.move]; return foe.t>m.hit+(foe.move==='jumpAttack'?.04:0)&&foe.t+M.slash1.hit*tempo(foe)<(foe.move==='dashAttack'?m.guard+.04:foe.move==='jumpAttack'?m.total+.02:m.total+.10);
  }
  attack(o, duel, me, foe, now) {
    const s=this.set, d=duel.dist(), M=arm(me).M, down=foe.state==='stagger'&&this.staggerAt!=null&&now>=this.staggerAt;
    if (foe.state!=='stagger') this.staggerAt=null;
    if (now<this.lockedTill) return; // just parried
    if (now<this.pounce) { if (o.dash||me.state==='dash'&&me.t<DASH.act||me.state!=='dash'&&me.state!=='free') return; this.pounce=-9; if (d<=M.slash1.travel) { this.string={ slashes:s.combo, begun:false, until:now+.1 }; o.attack=true; this.thought='Catching your landing'; return; } }
    if (this.string) { const g=this.string; // carry out the attack it chose
      if (me.state==='attack') g.begun=true;
      else if (g.begun||now>g.until) { this.string=null; this.wait(now); return; }
      // After its last swing it may dash back out, as soon as the attack lets it move.
      const last=g.thrust||/^(thrust|charge)/.test(me.move)||me.move==='slash'+g.slashes||(g.move&&g.move!=='rollAttack');
      if (me.state==='attack'&&last&&me.t>=M[me.move].guard&&g.back==null) { g.back=s.mode==='full'&&!s.hold&&foe.state!=='stagger'&&!this.slips(me,foe,d,now)&&s.dash>0&&!this.reds(now)&&this.rnd()<s.dash&&this.room(duel,me,foe,Math.PI,DASH.distance)&&duel.canMove(me,'dash');
        if (g.back) { o.dash=true; o.forward=-1; this.string=null; this.wait(now); this.thought='Dashing back out'; return; } }
      if (g.move&&me.state!=='attack') return; // already pressed
      if (g.thrust) { o.attack=me.state!=='attack'||me.t<.2; return; }
      if (me.state!=='attack') { o.attack=true; return; }
      if (g.charge&&me.move==='slash'+g.slashes&&me.t<.2&&foe.state!=='stagger') { o.attack=true; return; } // still held, so it becomes the charged attack
      const m=arm(me).M[me.move], n=me.move==='rollAttack'?2:+/^slash(\d)$/.exec(me.move)?.[1]||3;
      // The third slash is slow. Someone who has just attacked out of a sprint is back with the next one before it is over.
      if ((n===2&&now-this.rushed<6&&foe.state!=='stagger')||(foe.state==='stagger'&&!this.strikes)||((foe.state==='jump'||foe.move==='jumpAttack')&&foe.t>=s.reaction*.5)||(this.evasive(now)&&foe.state!=='stagger')||(foe.state==='roll'&&this.rolls>0&&foe.t>=s.reaction*.5)||(foe.move==='throw'&&foe.t>=s.reaction*.5&&d>M.slash1.travel)) g.slashes=n; // the rest would miss, or be a strike it doesn't go for
      o.attack=n<g.slashes && m.next && me.t>m.chain-.06; return; }
    const p=this.press; if (p) { // attack out of the dash, roll or jump it is in
      if (me.state===p.from) { if (now>=p.at) { this.press=null; if (d<=(p.from==='jump'?dives(me)+tipOf(me)+.25:p.from==='roll'?M.rollAttack.travel-.3:9)) { // a roll past them may end too far away
        this.string={ slashes:p.from==='roll'?3:1, move:p.from+'Attack', begun:false, until:now+.6 }; o.attack=true; this.thought='Attacking out of the '+p.from; } } return; }
      if (now>p.at+.3) this.press=null; }
    if (MOBILE[me.state]&&me.t<MOBILE[me.state].block) return;
    const j=this.landing; if (j) { if (now>j.last||d>M.slash1.reach+1.5) this.landing=null; else if (now>=j.seen&&duel.free(me)&&me.state!=='attack'&&!o.block) {
      if (now<j.from||d>M.slash1.travel-.05) { if (!s.hold&&d>M.slash1.near+.5) o.forward=1; return; }
      this.landing=null; this.string={ slashes:s.combo, begun:false, until:now+.1 }; o.attack=true; this.thought='Catching your landing'; return; } }
    // Someone in the air can come down on its swing, so it waits for the landing once it has seen that they do that.
    // While they are evasive it also swings only when they can't be back in the air before the slash lands, one slash at a time.
    if (this.evasive(now)&&s.mode==='full'&&!down&&me.state!=='attack'&&!this.grounded(foe,M,now)) return;
    const above=((foe.state==='jump'||foe.move==='jumpAttack')&&this.jumps.length>0||(foe.state==='roll'||foe.move==='rollAttack')&&this.rolls>0||(foe.state==='dash'||foe.move==='dashAttack')&&this.evasive(now))&&(foe.state==='attack'?foe.t<=arm(foe).M[foe.move].end:foe.t>=s.reaction*.5), threatened=s.mode==='full'&&(above||flying(foe)||(this.seen&&now>=this.seen.at&&foe.state==='attack'));
    if (!threatened && !o.block && (down||now>=this.readyAt) && !this.sparing(foe,now) && duel.free(me) && me.state!=='attack') {
      if (down&&!this.next?.down) this.next={ ...this.pick(true,me), down:true };
      // A staggered opponent can be struck down: run in and press attack as soon as the strike can start.
      if (foe.state==='stagger'&&STRIKE.from[me.w]&&s.attackChoice==='any'&&foe.t<=STRIKE.until+(this.strikes?-.05:.05)) {
        if (!down) return; // hasn't noticed yet, and any attack now would be a strike
        if (!this.strikes) { this.thought='Letting you get up'; return; }
        if (d<=STRIKE.from[me.w]-.05) { this.next=null; this.string={ slashes:1, begun:false, until:now+.1 }; this.thought='Critical strike'; o.attack=true; }
        else if (!s.hold) { o.forward=1; this.thought='Running in for the strike'; }
        return; }
      const next=this.next??=this.pick(false,me);
      // Right after its own parry the first slash is sure to land from any distance, so it doesn't step in or out first.
      if (now<this.sure&&!next.thrust) { this.sure=-9; this.next=null; this.string={ ...next, begun:false, until:now+.1 }; this.thought='Striking back'; o.attack=true; return; }
      // Someone who rolls away again and again can only be hit between two rolls, and every miss lets them get further away.
      // So it runs after them, and swings only when the blow lands before they can roll again.
      if (s.mode==='full'&&s.sprint&&!s.hold&&s.attackChoice==='any'&&!down&&this.slips(me,foe,d,now)) {
        const S=M.sprintAttack, speed=((foe.x-me.x)*me.vx+(foe.z-me.z)*me.vz)/(d||1), rolls=foe.state==='roll', away=rolls?ROLL.distance/ROLL.total:((foe.x-me.x)*this.going.vx+(foe.z-me.z)*this.going.vz)/(d||1);
        o.forward=1; next.run=true; next.thrust=false; next.slashes??=1; this.thought='Chasing';
        if (speed>SPECIAL.sprintSpeed&&(!rolls||foe.t+S.hit>ROLL.safe[1]+.02)&&now+S.hit+.05<=this.rolled[0]+ROLL.total+RULES.coolDown&&d-S.travel+Math.max(0,away)*S.hit<=-.1) { this.next=null; this.thought='Attacking out of the sprint'; o.sprint=true; o.attack=true; this.string={ slashes:1, move:'sprintAttack', begun:false, until:now+.1 }; }
        return; }
      // On its way in from a sprint it may attack straight out of it, or jump and attack from above.
      if (s.mode==='full'&&s.sprint&&!s.hold&&s.attackChoice==='any'&&s.moving>0&&!down) {
        next.moving??=this.rnd()<s.moving?(this.rnd()<.7?'sprint':'jump'):'';
        // A slow weapon can only catch someone running away with the sprint attack.
        const flee=((foe.x-me.x)*this.going.vx+(foe.z-me.z)*this.going.vz)/(d||1), S=M.sprintAttack;
        next.run=flee>2&&this.chaseReach(me,foe,d,SPRINT.forward)==null&&S.travel-.2-flee*S.hit>=2*RULES.radius; if (next.run) next.moving='sprint';
        const speed=((foe.x-me.x)*me.vx+(foe.z-me.z)*me.vz)/(d||1), m=M[next.moving+'Attack']; if (next.run) { o.forward=1; next.thrust=false; next.slashes??=1; }
        if (m&&speed>SPECIAL.sprintSpeed) { const gain=next.moving==='sprint'?m.travel-m.reach:speed*(m.hit-.10), land=d-gain+Math.max(0,flee)*m.hit; // the gap when it hits
          if (land<=m.reach-.2) { const k=next.moving; this.next=null; this.thought=k==='sprint'?'Attacking out of the sprint':'Jumping in';
            if (k==='jump') { o.jump=true; o.forward=1; this.press={ from:'jump', at:now+.3 }; } else { o.sprint=true; o.forward=1; o.attack=true; this.string={ slashes:1, move:'sprintAttack', begun:false, until:now+.1 }; } return; } }
        if (next.run) { this.thought='Chasing'; return; } }
      // Someone running away is followed right up close, and then slashed at the speed it has.
      const chase=s.mode==='full'&&s.sprint&&!s.hold&&s.attackChoice==='any'&&this.chaseReach(me,foe,d,SPRINT.forward)!=null;
      const lead=chase?this.chaseReach(me,foe,d)??0:null; if (chase&&next.thrust) { delete next.thrust; next.slashes=1; }
      // The thrust is slow, so it starts from beyond the reach of a slash, and up to 0.37 m inside its own full travel.
      if (next.thrust&&s.attackChoice==='any'&&d<arm(me).M.thrust.reach+.28&&!s.hold) { o.forward=-.4; if (now>(next.giveUp??=now+1)) this.next=null; return; }
      // Someone who jumped over its slash gets the attack out of a dash, from as far away as that needs, unless it can't step back.
      if (now-this.hopped<HOP&&s.attackChoice==='any'&&!s.hold&&s.dash>0&&!down&&!chase) {
        const end=d-DASH.distance; next.thrust=false; next.slashes??=1; this.thought='Dashing in';
        if (end>=1&&end<=M.slash1.reach) { if (duel.canMove(me,'dash')) { this.next=null; o.dash=true; o.forward=1; this.press={ from:'dash', at:now+.05 }; } return; }
        if (end>1) { o.forward=1; return; }
        if (this.room(duel,me,foe,Math.PI,1)&&now<(next.back??=now+2)) { o.forward=-1; return; } }
      // A spear steps back when crowded. Someone who keeps running after it is hit with the shaft instead.
      if (chase||M.slash1.near<=1||d>=M.slash1.near+.45) next.crowded=null; else if (now-(next.crowded??=now)<.6) { o.forward=-1; return; }
      if (d<=(lead??next.reach)) { this.next=null; this.string={ ...next, begun:false, until:now+.1 };
        this.thought=next.thrust?'Charging a thrust':`Attacking, ${next.slashes} slash${next.slashes>1?'es':''}`; o.attack=true; return; }
      // Too far to walk in quickly: a dash ends inside its reach, but not on top of the opponent.
      const end=d-DASH.distance; next.dash??=s.mode==='full'&&s.dash>0&&this.rnd()<s.dash;
      if (next.dash&&!next.thrust&&!s.hold&&end>=Math.max(1,M.slash1.near+.1)&&end<=M.slash1.reach&&duel.canMove(me,'dash')) { next.dash=false; o.dash=true; o.forward=1; this.thought='Dashing in'; if (this.rnd()<s.moving) this.press={ from:'dash', at:now+.05 }; return; }
      if (!s.hold) { o.forward=d>3.5?1:.5; this.thought='Closing in'; } return; }
    if (s.hold||threatened) return;
    if (s.mode==='full'&&!o.block) { // keep just outside slash range and circle, until it is ready
      if (now>this.sideAt) { this.side=this.rnd()<.5?-1:1; this.sideAt=now+this.between(1.2,3); }
      const edge=duel.open(me.x,me.z)<1.5;
      o.forward=d>arm(foe).M.slash1.reach+2.1?1:d>arm(foe).M.slash1.reach+1?.26:d<arm(foe).M.slash1.reach+.5&&!edge?-.2:0; o.side=d<4.5?.18*this.side:0;
      if (!this.seen) this.thought='Circling'; }
  }
}
export { Bot, PRESETS };
