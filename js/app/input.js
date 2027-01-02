// Reads keyboard, mouse, controller and touch as one set of game buttons. Buttons are known by the names the menu shows.
export const PAD=['A','B','X','Y','LB','RB','LT','RT','View','Menu','Left stick press','Right stick press','D-pad up','D-pad down','D-pad left','D-pad right'], MOUSE=['Left mouse','Middle mouse','Right mouse','Mouse 4','Mouse 5'];
export const nice=e => e.code.startsWith('Key')?e.code.slice(3):e.code.startsWith('Digit')?e.code.slice(5):{ Space:'Space', ShiftLeft:'Left Shift', ShiftRight:'Right Shift', ControlLeft:'Left Ctrl', AltLeft:'Left Alt', AltRight:'Right Alt', Tab:'Tab', ArrowUp:'Up arrow', ArrowDown:'Down arrow', ArrowLeft:'Left arrow', ArrowRight:'Right arrow' }[e.code]||e.key;
export const DEFAULT_KEYS={ Attack:['Left mouse','RB'], Block:['Right mouse','LB'], Forward:['W','Left stick'], Back:['S','Left stick'], Left:['A','Left stick'], Right:['D','Left stick'], Dash:['V','B'], Roll:['Left Shift','X'], Jump:['Space','A'], Lock:['Middle mouse','Right stick press'], Switch:['Tab',''], Heal:['F','Y'], Shotgun:['R','RT'], Spin:['X','D-pad up'], Interact:['E','LT'], Crouch:['C','LT'], Map:['M','View'] }; // the right stick switches targets by a flick
const ALSO={ J:'Attack', K:'Block', E:'Dash', Q:'Roll', 'Up arrow':'Forward', 'Down arrow':'Back', 'Left arrow':'Left', 'Right arrow':'Right' }; // spare keys, unless rebound to something else. E dashes only where there is nothing to open, see read() in main.js
const STEER=['Forward','Back','Left','Right'], TWICE=250; // a second press or flick within this many milliseconds of the first starts a sprint
// A stick starts a sprint when it is flicked to its edge twice the same way, and keeps it until it comes back to the middle.
class Flick {
  constructor() { this.low=true; this.first=null; this.on=false; }
  move(x, y, now) { const r=Math.hypot(x,y); if (r<.3) { this.low=true; this.on=false; } if (r<=.8||!this.low) return false; this.low=false;
    const f=this.first, twice=f&&now-f.at<=TWICE&&(x*f.x+y*f.y)/(r*Math.hypot(f.x,f.y))>=Math.SQRT1_2; this.first=twice?null:{ x, y, at:now }; if (twice) this.on=true; return !!twice; }
}
export const LEVEL=-14*Math.PI/180; // the camera's usual tilt
// Aiming at another enemy with the mouse while locked on. off: how far the mouse has turned away from the current one, to the right if positive, in radians. It takes twice the mouse movement
// that turns the free camera as far, see effort, so that what the hand does in a fight keeps the target.
// It has to come past share of the angle to another enemy, but at least past least; past most is enough for anyone further round on that side.
// After rest seconds without mouse movement the turn is forgotten at back radians a second, so that small movements never add up.
const DEG=Math.PI/180;
export const AIM={ effort:2, share:.6, least:12*DEG, most:45*DEG, rest:.15, back:90*DEG };
// others: the angles from the current enemy to each other one, right positive. Returns { to, off }: the place in others of the one to switch to, or -1, and how far the aim is off from whoever is locked on to then.
export const aimed=(off, others) => {
  let to=-1, gap=Infinity; others.forEach((a,k) => { if (a*off<=0||Math.abs(off)<Math.min(AIM.most,Math.max(AIM.least,AIM.share*Math.abs(a)))) return; const g=Math.abs(a-off); if (g<gap) { gap=g; to=k; } });
  if (to<0) return { to, off }; const left=off-others[to]; return { to, off:Math.abs(left)<AIM.least?left:0 }; };
export class Input {
  constructor(keys) { this.keys=keys; this.down=new Set(); this.tapped=new Set(); this.stick={ x:0, y:0 }; this.touch=new Set(); this.hush=new Set(); this.locked=false; this.yaw=0; this.pitch=LEVEL; this.wasLock=false; this.pads=new Flick(); this.thumb=new Flick(); this.toss=null; this.foe=-1; this.hops=0; this.off=0; this.idle=0; this.edge=false; this.rest(); }
  rest() { this.last=null; this.toss=null; this.dart=''; this.anew=false; this.darting=false; this.pads.on=this.thumb.on=false; }
  // The names on the keyboard for an action: the player's own key, and the spare ones not bound to something else.
  names(a) { const K=this.keys(), used=new Set(Object.keys(K).filter(k => k!=='Interact').map(k => K[k][0])); return [K[a][0],...Object.keys(ALSO).filter(n => ALSO[n]===a&&!used.has(n))]; }
  press(name, now=performance.now()) {
    if (!this.down.has(name)) { const l=this.last, steers=STEER.some(a => this.names(a).includes(name)); if (steers&&l?.name===name&&now-l.at<=TWICE) { this.dart=name; this.anew=true; this.last=null; } else this.last=steers?{ name, at:now }:null; }
    this.down.add(name); this.tapped.add(name); }
  tilt(x, y, now=performance.now()) { this.stick.x=x; this.stick.y=y; if (this.thumb.move(x,y,now)) this.anew=true; } // the stick on a touch screen
  // The touch screen's Throw button: holds block until ready() says that attack would throw, then presses attack. Gives up after 1.5 s.
  throw(ready) { this.toss??={ ready, for:0, go:0 }; }
  release(name) { this.down.delete(name); if (this.dart===name) this.dart=''; }
  clear() { this.rest(); this.hops=this.off=0; this.down.clear(); this.tapped.clear(); this.touch.clear(); this.stick.x=this.stick.y=0; this.pad()?.buttons.forEach((b,i) => { if (b.pressed) this.hush.add(i); }); } // a button still held from the menu counts only once it is let go
  pad() { try { return [...navigator.getGamepads()].find(g => g&&g.connected); } catch { return null; } }
  // Turns the free camera, in radians: right and up are positive.
  look(right, up) { if (this.locked) return; this.yaw=(this.yaw-right)%(2*Math.PI); this.pitch=Math.max(-1.1,Math.min(.9,this.pitch+up)); }
  // Switching to another target while locked on, one to the right or, below 0, to the left. The wheel and a flick of the right stick come through here, a swipe on a touch screen too.
  hop(d) { if (this.locked) this.hops+=Math.sign(d); }
  // The mouse. Locked on it aims at other enemies, see AIM, and otherwise it turns the camera.
  mouse(right, up) { if (this.locked) { this.off=Math.max(-AIM.most,Math.min(AIM.most,this.off+right/AIM.effort)); this.idle=0; } else this.look(right,up); }
  // Lets go of an aim that has come to rest, dt seconds later.
  settle(dt) { if (!this.locked) this.off=0; this.idle+=dt; if (this.idle>AIM.rest) this.off=Math.sign(this.off)*Math.max(0,Math.abs(this.off)-AIM.back*dt); }
  // The right stick, dt seconds of it. Gentle near the middle.
  turn(dt, speed, tilt=1) { const a=this.pad()?.axes; if (!a||a.length<4) return; const far=Math.abs(a[2]); if (far>.7&&!this.edge) { this.edge=true; this.hop(a[2]); } else if (far<.3) this.edge=false; const f=v => Math.abs(v)<.15?0:Math.sign(v)*((Math.abs(v)-.15)/.85)**1.6; this.look(f(a[2])*3.4*speed*dt,-f(a[3])*2.2*speed*dt*tilt); }
  // What to send while the menu is open: nothing pressed, still looking the same way.
  still() { return { loose:!this.locked, yaw:this.yaw }; }
  // Called once per tick. A press shorter than a tick still counts for one.
  read() {
    const pads=this.pad(); for (const i of this.hush) if (!pads?.buttons[i]?.pressed) this.hush.delete(i);
    const K=this.keys(), g=pads, on=a => { const names=[...this.names(a),'touch '+a]; if (names.some(n => this.down.has(n)||this.tapped.has(n))) return true; const i=PAD.indexOf(K[a][1]); return !!(g&&g.buttons[i]?.pressed&&!this.hush.has(i)); };
    const ax=g?g.axes.map(v => Math.abs(v)<.18?0:v):[0,0], o={ attack:on('Attack'), block:on('Block'), dash:on('Dash'), roll:on('Roll'), jump:on('Jump'), heal:on('Heal'), shotgun:on('Shotgun'), spin:on('Spin'), interact:on('Interact'), crouch:on('Crouch'), forward:on('Forward')-on('Back')+this.stick.y-(ax[1]||0), side:on('Right')-on('Left')+this.stick.x+(ax[0]||0) };
    const push=!!g?.buttons[10]?.pressed, x=g?.axes[0]||0, y=g?.axes[1]||0; if (g&&this.pads.move(x,y,performance.now())) this.anew=true;
    if (push&&!this.pushed&&Math.hypot(x,y)>=.3) { this.pads.on=true; this.anew=true; } this.pushed=push;
    // A new double tap has to be seen as a new press, so if the last one never seemed to end there is one tick without it.
    o.sprint=!!(this.dart||this.pads.on||this.thumb.on)&&!(this.anew&&this.darting); this.darting=o.sprint; this.anew=false;
    const lock=on('Lock'); if (lock&&!this.wasLock) { this.locked=!this.locked; this.used=true; } this.wasLock=lock; const next=on('Switch'); if (next&&!this.wasNext) this.hop(1); this.wasNext=next; Object.assign(o,this.still());
    const T=this.toss; if (T) { if (o.attack||o.dash||o.roll||o.jump||++T.for>90||T.go>3) this.toss=null; else { o.block=true; if (T.go||T.ready()) o.attack=++T.go>0; } }
    this.tapped.clear(); return o;
  }
}
