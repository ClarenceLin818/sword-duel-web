// Reads keyboard, mouse, controller and touch as one set of game buttons. Buttons are known by the names the menu shows.
export const GAMEPAD_BUTTONS = [
    'A',
    'B',
    'X',
    'Y',
    'LB',
    'RB',
    'LT',
    'RT',
    'View',
    'Menu',
    'Left stick press',
    'Right stick press',
    'D-pad up',
    'D-pad down',
    'D-pad left',
    'D-pad right',
  ],
  MOUSE_BUTTONS = ['Left mouse', 'Middle mouse', 'Right mouse', 'Mouse 4', 'Mouse 5'];
export const keyName = event =>
  event.code.startsWith('Key')
    ? event.code.slice(3)
    : event.code.startsWith('Digit')
      ? event.code.slice(5)
      : {
          Space: 'Space',
          ShiftLeft: 'Left Shift',
          ShiftRight: 'Right Shift',
          ControlLeft: 'Left Ctrl',
          AltLeft: 'Left Alt',
          AltRight: 'Right Alt',
          Tab: 'Tab',
          ArrowUp: 'Up arrow',
          ArrowDown: 'Down arrow',
          ArrowLeft: 'Left arrow',
          ArrowRight: 'Right arrow',
        }[event.code] || event.key;
export const DEFAULT_KEYS = {
  Attack: ['Left mouse', 'RB'],
  Block: ['Right mouse', 'LB'],
  Forward: ['W', 'Left stick'],
  Back: ['S', 'Left stick'],
  Left: ['A', 'Left stick'],
  Right: ['D', 'Left stick'],
  Dash: ['V', 'B'],
  Roll: ['Left Shift', 'X'],
  Jump: ['Space', 'A'],
  Lock: ['Middle mouse', 'Right stick press'],
  Switch: ['Tab', ''],
  Heal: ['F', 'Y'],
  Shotgun: ['R', 'RT'],
  Spin: ['X', 'D-pad up'],
  Interact: ['E', 'LT'],
  Crouch: ['C', 'LT'],
  Map: ['M', 'View'],
}; // the right stick switches targets by a flick
const ALSO = {
  J: 'Attack',
  K: 'Block',
  E: 'Dash',
  Q: 'Roll',
  'Up arrow': 'Forward',
  'Down arrow': 'Back',
  'Left arrow': 'Left',
  'Right arrow': 'Right',
}; // spare keys, unless rebound to something else. E dashes only where there is nothing to open, see read() in main.js
const STEER = ['Forward', 'Back', 'Left', 'Right'],
  TWICE = 250; // a second press or flick within this many milliseconds of the first starts a sprint
// A stick starts a sprint when it is flicked to its edge twice the same way, and keeps it until it comes back to the middle.
class Flick {
  constructor() {
    this.low = true;
    this.first = null;
    this.on = false;
  }
  move(x, y, now) {
    const tilt = Math.hypot(x, y);
    if (tilt < 0.3) {
      this.low = true;
      this.on = false;
    }
    if (tilt <= 0.8 || !this.low) return false;
    this.low = false;
    const first = this.first,
      twice = first && now - first.at <= TWICE && (x * first.x + y * first.y) / (tilt * Math.hypot(first.x, first.y)) >= Math.SQRT1_2;
    this.first = twice ? null : { x, y, at: now };
    if (twice) this.on = true;
    return !!twice;
  }
}
export const USUAL_CAMERA_TILT = (-14 * Math.PI) / 180; // the camera's usual tilt
// Aiming at another enemy with the mouse while locked on. off: how far the mouse has turned away from the current one, to the right if
// positive, in radians. It takes twice the mouse movement
// that turns the free camera as far, see effort, so that what the hand does in a fight keeps the target.
// It has to come past share of the angle to another enemy, but at least past least; past most is enough for anyone further round on that
// side.
// After rest seconds without mouse movement the turn is forgotten at back radians a second, so that small movements never add up.
const DEG = Math.PI / 180;
export const TARGET_SWITCH_RULES = { effort: 2, share: 0.6, least: 12 * DEG, most: 45 * DEG, rest: 0.15, back: 90 * DEG };
// others: the angles from the current enemy to each other one, right positive. Returns { to, off }: the place in others of the one to
// switch to, or -1, and how far the aim is off from whoever is locked on to then.
export const chooseTarget = (off, others) => {
  let to = -1,
    gap = Infinity;
  others.forEach((angle, index) => {
    if (
      angle * off <= 0 ||
      Math.abs(off) < Math.min(TARGET_SWITCH_RULES.most, Math.max(TARGET_SWITCH_RULES.least, TARGET_SWITCH_RULES.share * Math.abs(angle)))
    )
      return;
    const distance = Math.abs(angle - off);
    if (distance < gap) {
      gap = distance;
      to = index;
    }
  });
  if (to < 0) return { to, off };
  const left = off - others[to];
  return { to, off: Math.abs(left) < TARGET_SWITCH_RULES.least ? left : 0 };
};
export class Input {
  constructor(keys) {
    this.keys = keys;
    this.down = new Set();
    this.tapped = new Set();
    this.stick = { x: 0, y: 0 };
    this.touch = new Set();
    this.hush = new Set();
    this.locked = false;
    this.yaw = 0;
    this.pitch = USUAL_CAMERA_TILT;
    this.wasLock = false;
    this.pads = new Flick();
    this.thumb = new Flick();
    this.toss = null;
    this.foe = -1;
    this.hops = 0;
    this.off = 0;
    this.idle = 0;
    this.edge = false;
    this.rest();
  }
  rest() {
    this.last = null;
    this.toss = null;
    this.dart = '';
    this.anew = false;
    this.darting = false;
    this.pads.on = this.thumb.on = false;
  }
  // The names on the keyboard for an action: the player's own key, and the spare ones not bound to something else.
  names(action) {
    const keys = this.keys(),
      used = new Set(
        Object.keys(keys)
          .filter(key => key !== 'Interact')
          .map(key => keys[key][0]),
      );
    return [keys[action][0], ...Object.keys(ALSO).filter(name => ALSO[name] === action && !used.has(name))];
  }
  press(name, now = performance.now()) {
    if (!this.down.has(name)) {
      const last = this.last,
        steers = STEER.some(action => this.names(action).includes(name));
      if (steers && last?.name === name && now - last.at <= TWICE) {
        this.dart = name;
        this.anew = true;
        this.last = null;
      } else this.last = steers ? { name, at: now } : null;
    }
    this.down.add(name);
    this.tapped.add(name);
  }
  tilt(x, y, now = performance.now()) {
    this.stick.x = x;
    this.stick.y = y;
    if (this.thumb.move(x, y, now)) this.anew = true;
  } // the stick on a touch screen
  // The touch screen's Throw button: holds block until isReady() says that attack would throw, then presses attack. Gives up after 1.5 s.
  throw(ready) {
    this.toss ??= { ready, for: 0, go: 0 };
  }
  release(name) {
    this.down.delete(name);
    if (this.dart === name) this.dart = '';
  }
  clear() {
    this.rest();
    this.hops = this.off = 0;
    this.down.clear();
    this.tapped.clear();
    this.touch.clear();
    this.stick.x = this.stick.y = 0;
    this.pad()?.buttons.forEach((button, i) => {
      if (button.pressed) this.hush.add(i);
    });
  } // a button still held from the menu counts only once it is let go
  pad() {
    try {
      return [...navigator.getGamepads()].find(pad => pad && pad.connected);
    } catch {
      return null;
    }
  }
  // Turns the free camera, in radians: right and up are positive.
  look(right, up) {
    if (this.locked) return;
    this.yaw = (this.yaw - right) % (2 * Math.PI);
    this.pitch = Math.max(-1.1, Math.min(0.9, this.pitch + up));
  }
  // Switching to another target while locked on, one to the right or, below 0, to the left. The wheel and a flick of the right stick come
  // through here, a swipe on a touch screen too.
  hop(direction) {
    if (this.locked) this.hops += Math.sign(direction);
  }
  // The mouse. Locked on it aims at other enemies, see TARGET_SWITCH_RULES, and otherwise it turns the camera.
  mouse(right, up) {
    if (this.locked) {
      this.off = Math.max(-TARGET_SWITCH_RULES.most, Math.min(TARGET_SWITCH_RULES.most, this.off + right / TARGET_SWITCH_RULES.effort));
      this.idle = 0;
    } else this.look(right, up);
  }
  // Lets go of an aim that has come to rest, dt seconds later.
  settle(dt) {
    if (!this.locked) this.off = 0;
    this.idle += dt;
    if (this.idle > TARGET_SWITCH_RULES.rest)
      this.off = Math.sign(this.off) * Math.max(0, Math.abs(this.off) - TARGET_SWITCH_RULES.back * dt);
  }
  // The right stick, dt seconds of it. Gentle near the middle.
  turn(dt, speed, tilt = 1) {
    const axes = this.pad()?.axes;
    if (!axes || axes.length < 4) return;
    const far = Math.abs(axes[2]);
    if (far > 0.7 && !this.edge) {
      this.edge = true;
      this.hop(axes[2]);
    } else if (far < 0.3) this.edge = false;
    const curve = tilt => (Math.abs(tilt) < 0.15 ? 0 : Math.sign(tilt) * ((Math.abs(tilt) - 0.15) / 0.85) ** 1.6);
    this.look(curve(axes[2]) * 3.4 * speed * dt, -curve(axes[3]) * 2.2 * speed * dt * tilt);
  }
  // What to send while the menu is open: nothing pressed, still looking the same way.
  still() {
    return { loose: !this.locked, yaw: this.yaw };
  }
  // Called once per tick. A press shorter than a tick still counts for one.
  read() {
    const pads = this.pad();
    for (const i of this.hush) if (!pads?.buttons[i]?.pressed) this.hush.delete(i);
    const keys = this.keys(),
      pad = pads,
      on = action => {
        const names = [...this.names(action), 'touch ' + action];
        if (names.some(name => this.down.has(name) || this.tapped.has(name))) return true;
        const i = GAMEPAD_BUTTONS.indexOf(keys[action][1]);
        return !!(pad && pad.buttons[i]?.pressed && !this.hush.has(i));
      };
    const ax = pad ? pad.axes.map(tilt => (Math.abs(tilt) < 0.18 ? 0 : tilt)) : [0, 0],
      buttons = {
        attack: on('Attack'),
        block: on('Block'),
        dash: on('Dash'),
        roll: on('Roll'),
        jump: on('Jump'),
        heal: on('Heal'),
        shotgun: on('Shotgun'),
        spin: on('Spin'),
        interact: on('Interact'),
        crouch: on('Crouch'),
        forward: on('Forward') - on('Back') + this.stick.y - (ax[1] || 0),
        side: on('Right') - on('Left') + this.stick.x + (ax[0] || 0),
      };
    const push = !!pad?.buttons[10]?.pressed,
      x = pad?.axes[0] || 0,
      y = pad?.axes[1] || 0;
    if (pad && this.pads.move(x, y, performance.now())) this.anew = true;
    if (push && !this.pushed && Math.hypot(x, y) >= 0.3) {
      this.pads.on = true;
      this.anew = true;
    }
    this.pushed = push;
    // A new double tap has to be seen as a new press, so if the last one never seemed to end there is one tick without it.
    buttons.sprint = !!(this.dart || this.pads.on || this.thumb.on) && !(this.anew && this.darting);
    this.darting = buttons.sprint;
    this.anew = false;
    const lock = on('Lock');
    if (lock && !this.wasLock) {
      this.locked = !this.locked;
      this.used = true;
    }
    this.wasLock = lock;
    const next = on('Switch');
    if (next && !this.wasNext) this.hop(1);
    this.wasNext = next;
    Object.assign(buttons, this.still());
    const toss = this.toss;
    if (toss) {
      if (buttons.attack || buttons.dash || buttons.roll || buttons.jump || ++toss.for > 90 || toss.go > 3) this.toss = null;
      else {
        buttons.block = true;
        if (toss.go || toss.ready()) buttons.attack = ++toss.go > 0;
      }
    }
    this.tapped.clear();
    return buttons;
  }
}
