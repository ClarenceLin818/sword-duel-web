// Reads keyboard, mouse, controller and touch as one set of game buttons. Buttons are known by the names the menu shows.
export const PAD=['A','B','X','Y','LB','RB','LT','RT','View','Menu','Left stick press','Right stick press'], MOUSE=['Left mouse','Middle mouse','Right mouse','Mouse 4','Mouse 5'];
export const nice=e => e.code.startsWith('Key')?e.code.slice(3):e.code.startsWith('Digit')?e.code.slice(5):{ Space:'Space', ShiftLeft:'Left Shift', ShiftRight:'Right Shift', ControlLeft:'Left Ctrl', AltLeft:'Left Alt', AltRight:'Right Alt', Tab:'Tab', ArrowUp:'Up arrow', ArrowDown:'Down arrow', ArrowLeft:'Left arrow', ArrowRight:'Right arrow' }[e.code]||e.key;
export const DEFAULT_KEYS={ Attack:['Left mouse','RB'], Block:['Right mouse','LB'], Forward:['W','Left stick'], Back:['S','Left stick'], Left:['A','Left stick'], Right:['D','Left stick'], Dash:['Left Alt','B'], Roll:['Left Shift','X'], Jump:['Space','A'] };
const ALSO={ J:'Attack', K:'Block', E:'Dash', Q:'Roll', 'Up arrow':'Forward', 'Down arrow':'Back', 'Left arrow':'Left', 'Right arrow':'Right' }; // spare keys, unless rebound to something else
export class Input {
  constructor(keys) { this.keys=keys; this.down=new Set(); this.tapped=new Set(); this.stick={ x:0, y:0 }; this.touch=new Set(); this.hush=new Set(); }
  press(name) { this.down.add(name); this.tapped.add(name); }
  release(name) { this.down.delete(name); }
  clear() { this.down.clear(); this.tapped.clear(); this.touch.clear(); this.stick.x=this.stick.y=0; this.pad()?.buttons.forEach((b,i) => { if (b.pressed) this.hush.add(i); }); } // a button still held from the menu counts only once it is let go
  pad() { try { return [...navigator.getGamepads()].find(g => g&&g.connected); } catch { return null; } }
  // Called once per tick. A press shorter than a tick still counts for one.
  read() {
    const pads=this.pad(); for (const i of this.hush) if (!pads?.buttons[i]?.pressed) this.hush.delete(i);
    const K=this.keys(), used=new Set(Object.values(K).map(k => k[0])), g=pads, on=a => { const names=[K[a][0],...Object.keys(ALSO).filter(n => ALSO[n]===a&&!used.has(n)),'touch '+a]; if (names.some(n => this.down.has(n)||this.tapped.has(n))) return true; const i=PAD.indexOf(K[a][1]); return !!(g&&g.buttons[i]?.pressed&&!this.hush.has(i)); };
    const ax=g?g.axes.map(v => Math.abs(v)<.18?0:v):[0,0], o={ attack:on('Attack'), block:on('Block'), dash:on('Dash'), roll:on('Roll'), jump:on('Jump'), forward:on('Forward')-on('Back')+this.stick.y-(ax[1]||0), side:on('Right')-on('Left')+this.stick.x+(ax[0]||0) };
    this.tapped.clear(); return o;
  }
}
