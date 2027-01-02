// How a status effect looks on whoever has it, player, mob or boss: its colour comes over them and bubbles rise from them, so that friends see it too. What each looks like is written with the effect itself, in effects.js.
import * as T from 'three';
import { ailing } from '../rules/effects.js';
const ease=x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }, EACH=7;

// For the toon paint of a body (see toon in view.js): how strongly, 0 to 1, and in which colour.
export const tinted=() => ({ value:0, tint:{ value:new T.Color() } });
export function tints(ill, f, now, dt) { const E=f.state!=='dead'&&ailing(f); if (E) ill.tint.value.setRGB(...E.look.tint,T.LinearSRGBColorSpace); ill.value+=((E?.50+.10*Math.sin(now*5):0)-ill.value)*(1-Math.exp(-dt/.15)); }

// The bubbles. They are only made once somebody needs them.
export class Bubbles {
  constructor(scene) { this.S=scene; this.sets=[]; this.paints={}; }
  more() { const set=Array.from({ length:EACH },() => { const m=new T.Mesh(this.ball??=new T.SphereGeometry(.055,7,5),undefined); m.visible=false; this.S.add(m); return m; }); this.sets.push(set); return set; }
  paint(hex) { return this.paints[hex]??=new T.MeshBasicMaterial({ color:hex, transparent:true, opacity:.9 }); }
  // F: the fighters of the state, bodies: where each is drawn, as { root, giant } with the giant's own body if there is one.
  frame(F, body, now) {
    let n=0; F.forEach((f,i) => {
      const E=!f.gone&&f.state!=='dead'&&ailing(f), b=E&&body(i); if (!b) return; const set=this.sets[n++]||this.more(), at=b.root.position, big=b.giant?Math.max(1,(b.giant.head.y-at.y)/1.45):1, seen=(b.giant?.root||b.root).visible;
      set.forEach((m,j) => { const u=((now*.62+j/EACH)%1), a=j*2.39996+now*.8, r=(.30+.12*u)*big; m.material=this.paint(E.look.bubbles[j%2?0:1]); m.visible=seen; m.position.set(at.x+Math.sin(a)*r,at.y+(.85+1.05*u)*big,at.z+Math.cos(a)*r); m.scale.setScalar(ease(u/.15)*(1-ease((u-.75)/.25))*(.8+.5*((j*.61)%1))*Math.sqrt(big)); }); });
    for (;n<this.sets.length;n++) for (const m of this.sets[n]) m.visible=false; } }
