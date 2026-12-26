// The AI opponent. It looks at the other fighter the way a person does (late, by its reaction time) and answers by
// holding and releasing the same buttons a person has. It never reads the other player's buttons.
import { ARMS, RULES } from './sim.js';
const arm = f => ARMS[f.w];
const PRESETS = {
  easy:  { reaction:.35, parry:.10, block:.50, pause:2.5, combo:1, thrust:0,   sharpen:0,   counter:0  },
  normal:{ reaction:.25, parry:.35, block:.75, pause:1.5, combo:2, thrust:.15, sharpen:.10, counter:.5 },
  hard:  { reaction:.18, parry:.70, block:.95, pause:.8,  combo:3, thrust:.30, sharpen:.15, counter:.9 },
};
// mode: idle | block | parry | attack | full
// attackChoice: any | 1 | 2 | 3 | thrust
class Bot {
  constructor(set={}, rnd=Math.random) { this.set={ mode:'full', attackChoice:'any', hold:false, ...PRESETS.normal, ...set }; this.rnd=rnd; this.reset(); }
  reset() { this.seen=null; this.plan=null; this.string=null; this.blocks=0; this.readyAt=1+this.rnd()*.5; this.side=1; this.sideAt=0; this.logAt=0; this.thought='Watching'; this.out={}; this.guarded=false; this.reply=false; this.staggerAt=null; }
  between(a,b) { return a+(b-a)*this.rnd(); }

  step(duel, me) {
    const s=this.set, foe=duel.s.f[0], now=duel.s.now, o=this.out={ attack:false, block:false, forward:0, side:0 };
    if (duel.s.phase!=='fight') return o;
    for (; this.logAt<duel.events.length; this.logAt++) this.notice(duel.events[this.logAt], me, foe, now);
    if (s.mode==='idle') { this.thought='Standing still'; return o; }
    if (s.mode==='block') { this.thought='Holding block'; o.block=true; return o; }
    if (s.mode!=='attack') this.defend(o, me, foe, now);
    if (s.mode==='attack'||s.mode==='full') this.attack(o, duel, me, foe, now);
    const off={ recoil:'Thrown back by the parry', stagger:'Staggered', hit:'Hit' }[me.state]; if (off) this.thought=off;
    return o;
  }
  // What happened since the last step. These are all things a player can see on screen.
  notice(e, me, foe, now) {
    const s=this.set; e={ ...e, t:now, by:e.by===1?me:foe };
    if (e.kind==='swing' && e.by===foe) {
      const next=e.move!=='slash1', r=s.reaction*this.between(.85,1.15)*(next?.5:1); // the next slash of a combo is expected
      this.seen={ start:e.t, move:e.move, at:e.t+r, r, roll:null };
    }
    // Every swing looks like a slash until the sword goes back for the thrust, so the thrust is noticed later.
    if (e.kind==='charge' && this.seen) this.seen.thrustAt=e.t+this.seen.r;
    if (e.by===me && e.kind==='block') this.blocks++;
    if (e.by===me && e.kind==='hit') { this.blocks=0; if (this.string) { this.string=null; this.wait(now); } } // an interrupted attack still costs the pause
    if (e.by===me && e.kind==='parry') { this.blocks=0; if (this.rnd()<s.counter) { this.readyAt=now+.05; this.reply=true; this.next=null; this.thought='Parried, so striking back'; } }
    if (e.by===foe && (e.kind==='block'||e.kind==='hit')) this.guarded=e.kind==='block';
    if (e.kind==='parry' && e.by===foe) { this.string=null; this.wait(now); }
    if (e.kind==='break' && e.by===foe) this.staggerAt=now+s.reaction;
    if (e.kind==='break' && e.by===me) this.string=null;
  }
  defend(o, me, foe, now) {
    const s=this.set, w=this.seen;
    const swinging=foe.state==='attack' && foe.t<arm(foe).M[foe.move].end+.05;
    if (!w || !swinging) { if (w && w.roll) this.seen=null; return; }
    if (now<w.at || this.string) return;
    if (!w.roll) { // one decision per swing, made when it is noticed
      const p=s.mode==='full' ? Math.max(s.parry, Math.min(.95, s.parry+s.sharpen*this.blocks)) : s.parry;
      w.roll = this.rnd()<p?'parry' : s.mode==='full'&&this.rnd()<s.block?'block' : 'miss';
      w.lead=this.rnd(); w.known=false;
      this.thought={ parry:'Going for the parry', block:'Blocking', miss:'Caught off guard' }[w.roll];
    }
    if (w.roll==='miss') return;
    if (w.roll==='block') { o.block=o.soft=true; return; }
    // Parry: press so the hit lands inside the window. The bot knows the timing of each attack, not its outcome.
    if (w.thrustAt && now>=w.thrustAt && !w.known) { w.known=true; w.pressAt=null; w.let=now+.03; this.thought='It is a thrust, so waiting'; }
    if (w.pressAt==null) { const hit=w.start+arm(foe).M[w.known?'thrust':w.move].hit;
      const mashed=(w.let??now)-me.lastBlockAt<RULES.mashGap && hit-me.lastBlockAt<RULES.mashGap+.1, win=mashed?RULES.mashedWindow:RULES.parryWindow;
      w.pressAt=hit-win*(.2+.6*w.lead); }
    if (w.let && now<w.let) return;
    o.block=now>=w.pressAt;
  }
  wait(now) { this.readyAt=now+this.set.pause*this.between(.7,1.3); }
  // Which attack next? A staggered opponent gets the longest combo allowed. Someone who keeps blocking gets more thrusts.
  pick(down,me) { const s=this.set, c=s.attackChoice, reply=this.reply; this.reply=false; const reach=arm(me).M.slash1.reach+this.between(-.04,.21);
    if (c==='thrust') return { thrust:true, reach:arm(me).M.thrust.reach+.58 };
    if (c!=='any') return { slashes:+c, reach };
    if (!down&&!reply&&this.rnd()<s.thrust*(this.guarded?2:1)) return { thrust:true, reach:arm(me).M.thrust.reach+.58 };
    return { slashes:down?s.combo:1+Math.floor(this.rnd()*s.combo), reach }; }
  attack(o, duel, me, foe, now) {
    const s=this.set, d=duel.dist(), down=foe.state==='stagger'&&this.staggerAt!=null&&now>=this.staggerAt;
    if (foe.state!=='stagger') this.staggerAt=null;
    if (this.string) { const g=this.string; // carry out the attack it chose
      if (me.state==='attack') g.begun=true;
      else if (g.begun||now>g.until) { this.string=null; this.wait(now); return; }
      if (g.thrust) { o.attack=me.state!=='attack'||me.t<.2; return; }
      if (me.state!=='attack') { o.attack=true; return; }
      const m=arm(me).M[me.move], n={slash1:1,slash2:2,slash3:3}[me.move];
      o.attack=n<g.slashes && m.next && me.t>m.chain-.06; return; }
    const threatened=this.seen&&now>=this.seen.at&&foe.state==='attack'&&s.mode==='full';
    if (!threatened && !o.block && (down||now>=this.readyAt) && duel.free(me) && me.state!=='attack') {
      if (down&&!this.next?.down) this.next={ ...this.pick(true,me), down:true };
      const next=this.next??=this.pick(false,me);
      // The thrust is slow, so it starts from beyond the reach of a slash.
      if (next.thrust&&s.attackChoice==='any'&&d<arm(me).M.thrust.reach+.28&&!s.hold) { o.forward=-.4; if (now>(next.giveUp??=now+1)) this.next=null; return; }
      if (arm(me).M.slash1.near>1 && d<arm(me).M.slash1.near+.45) { o.forward=-1; return; } // a spear steps back when crowded
      if (d<=next.reach) { this.next=null; this.string={ ...next, begun:false, until:now+.1 };
        this.thought=next.thrust?'Charging a thrust':`Attacking, ${next.slashes} slash${next.slashes>1?'es':''}`; o.attack=true; return; }
      if (!s.hold) { o.forward=d>3.5?1:.5; this.thought='Closing in'; } return; }
    if (s.hold||threatened) return;
    if (s.mode==='full'&&!o.block) { // keep just outside slash range and circle, until it is ready
      if (now>this.sideAt) { this.side=this.rnd()<.5?-1:1; this.sideAt=now+this.between(1.2,3); }
      const edge=Math.hypot(me.x,me.z)>RULES.arena-1.5;
      o.forward=d>arm(foe).M.slash1.reach+2.1?1:d>arm(foe).M.slash1.reach+1?.26:d<arm(foe).M.slash1.reach+.5&&!edge?-.2:0; o.side=d<4.5?.18*this.side:0;
      if (!this.seen) this.thought='Circling'; }
  }
}
export { Bot, PRESETS };
