// What a player can use besides the weapon in the hand, each on a button of its own: the shotgun, the spin attack, and whatever comes later. This file has the part they share; a tool itself is one entry in TOOL.
// All of them: a press is remembered for a moment, so that it also counts just before one can. They come in the middle of a combo or out of a block, but not in the air. After use they take a while to be ready again, and say so with a click if asked too early. In God mode they are always ready. Whatever stops the player before it worked leaves it ready.
// There are two kinds:
//   arm   the free arm does it while the player goes on walking: it comes up, does its work after at seconds, and is down again (trigger, fires)
//   blow  an attack with the whole body: the move of that name in moves.js (blows)
import { STEP } from './sim.js';
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a));

// has: the player's field for having it. button: the number for the map that means its button. New ones have a slot instead, a number in the input's own field for tools (see pack in sim.js).
// load: seconds until it is ready again. wait: how long a press is remembered. says: what its events carry. state: its place in the player's state: when it was asked for, whether the button is down, and when it is ready again.
export const TOOL={
  // The shotgun, asked for by Clarence, after the prosthetic tools in Sekiro: it goes off from the left hand, also in the middle of a combo, and never runs out. It hits everyone in a cone in front of the player, far metres long and arc to each side, whether they block or not. damage is enough for the Scout Sergeant in one shot.
  // at: seconds from the button to the shot. free: when the player can do something else. total: when the arm is down again. pace: how fast the player walks until free. turn: how fast they come round to where it points, radians a second. kick: metres a second backwards. throws: how far a mob is thrown. does: what happens then, a method of the fight.
  gun:{ kind:'arm', has:'gun', button:1, damage:50, posture:40, far:7, arc:28/3*Math.PI/180, load:10, at:.16, free:.42, total:.70, pace:.35, wait:.3, turn:24, kick:2.6, throws:.8, does:'blast', state:{ asked:'itch', down:'pulls', ready:'ready' } },
  // The spin attack, asked for by Clarence in place of the shotgun in the chests: whoever has it can spin round three times with their weapon, see SPIN in sim.js. The time until it is ready again counts from the first time round. armed: only with the weapon in the hand.
  spin:{ kind:'blow', has:'spin', button:9, move:'spinAttack', armed:true, load:10, wait:.3, says:{ what:'spin' }, state:{ asked:'spinItch', down:'spins', ready:'spinReady' } } };
const LIST=Object.entries(TOOL), ARMS=LIST.filter(([,T]) => T.kind==='arm'), BLOWS=LIST.filter(([,T]) => T.kind==='blow');

// All of these ready to use and nobody using them. now: the fight's clock. which: only some of them.
export const rested=(now, which=Object.keys(TOOL)) => Object.assign({ fired:false, spun:true },...which.map(id => { const { asked, down, ready }=TOOL[id].state; return { [asked]:-9, [down]:false, [ready]:now }; }));
// What a player remembers of them. trig: seconds since the arm began to come up, or -1. using: which tool is in it. point: where it points. turned: how far the player has come round to that. fired: it has worked. spun: the blow has been far enough to count.
export const toolkit=(now, which) => ({ trig:-1, using:'gun', turned:0, point:0, ...rested(now,which) });
// The names of those fields, for what comes over the network.
export const TOOL_NUMBERS=['trig','turned','point',...LIST.flatMap(([,T]) => [T.state.asked,T.state.ready])], TOOL_FLAGS=['fired','spun',...LIST.flatMap(([,T]) => [T.has,T.state.down])];
// He has just been given one: it is ready.
export const given=(p, id, now) => { p[TOOL[id].has]=true; p[TOOL[id].state.ready]=now; };
const pressed=(i, T) => T.button?i.map===T.button:i.tool===T.slot;
// Is the arm still busy? No attack comes out before.
export const busy=f => f.trig>=0&&f.trig<TOOL[f.using].free-1e-6;

// For a fight, which has p (the player in question), god, handy (can they use anything now), say, set, points (where they point) and judge. Borrowed by the levels, the boss fights and the fight for the throne.
export const using={
  // Seconds until it is ready again.
  loads(p, id) { return this.god?0:Math.max(0,p[TOOL[id].state.ready]-this.s.now); },
  // The buttons, before the fight sees them, and what the player can do meanwhile.
  wields(i) { for (const [id] of ARMS) i=this.trigger(i,id); for (const [id] of BLOWS) this.blows(i,id); return i; },
  // The button alone. True while they want to use it and it is ready.
  asks(i, id) {
    const p=this.p, now=this.s.now, T=TOOL[id], S=T.state, left=this.loads(p,id), press=pressed(i,T);
    if (press&&!p[S.down]&&p[T.has]) { p[S.asked]=now; if (left>T.wait||T.armed&&!p.armed) { p[S.asked]=-9; this.say('click',T.says); } } p[S.down]=press; return now-p[S.asked]<=T.wait&&left<=1e-6&&(!T.armed||p.armed)&&!(p.sip>=0); },
  // In God mode the next use can follow while the arm is still up.
  trigger(i, id) {
    const p=this.p, T=TOOL[id]; if (p[T.state.ready]===undefined) return i; const wants=this.asks(i,id), mine=p.trig>=0&&p.using===id;
    if (p.trig>=0?mine&&this.god&&p.trig>=T.free&&p.state==='free'&&this.s.now-p[T.state.asked]<=T.wait:true) {
      if (!wants||!this.handy()) return i;
      const up=p.trig>=0; p[T.state.asked]=-9; p.trig=up?T.at*.85:0; p.using=id; p.fired=false; p.turned=p.face;
      this.set(p,'free',{ queued:-9, want:'', clip:'', sprint:false, block:false, guardUntil:-9 }); if (!up) this.say('raise',T.says); }
    else if (!mine) return i;
    if (p.state!=='free') { p.trig=-1; return i; }
    if (!p.held_) p.trig+=STEP;
    if (p.trig<T.free-1e-6) return { ...i, attack:false, block:false, dash:false, roll:false, jump:false, sprint:false, forward:i.forward*T.pace, side:i.side*T.pace };
    if (p.trig>=T.total||i.block||i.sprint||i.attack) p.trig=-1; return i; },
  // Turns the player to where the arm points and lets it work. After everyone has moved, like the blades.
  fires(i) {
    const s=this.s, p=this.p; if (p.trig<0||p.state!=='free') return; const T=TOOL[p.using];
    if (p.trig<T.free) {
      if (!p.fired) p.point=this.points(i);
      const most=T.turn*STEP; p.turned+=Math.max(-most,Math.min(most,wrap(p.point-p.turned))); p.face=p.turned; }
    if (p.fired||p.trig<T.at-1e-6) return; p.face=p.turned=p.point; p.fired=true; p[T.state.ready]=s.now+T.load; p.vx-=Math.sin(p.face)*T.kick; p.vz-=Math.cos(p.face)*T.kick; this[T.does](T); },
  blows(i, id) {
    const s=this.s, p=this.p, T=TOOL[id]; if (p[T.state.ready]===undefined) return; const wants=this.asks(i,id), m=p.state==='attack'&&p.move===T.move&&this.judge(p.mark).move(p);
    if (m&&!p.spun&&p.t>=m.hit) { p.spun=true; p[T.state.ready]=s.now+T.load; return; }
    if (p.held_||!wants||p.trig>=0||m&&p.t<m.guard||!this.handy()) return;
    this.bound=-1; this.judge(p.mark).start(p,T.move); Object.assign(p,{ struck:0, [T.state.asked]:-9, spun:false, low:false, sprint:false });
    if (this.rival(p.mark)) this.say('swing',{ move:T.move, since:0 }); },
  rival(i) { return false; } }; // is fighter i a friend one is fighting against, see kingdom.js
