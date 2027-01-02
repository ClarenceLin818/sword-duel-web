// What it looks like when a thrown weapon brings a fallen friend back, asked for by Clarence: a comic burst with BONK! at their head, and a few stars that circle it while they get up. Only the drawing; the rule is bonks in level-rules.js.
import * as T from 'three';
const clamp=(x, a, b) => Math.max(a,Math.min(b,x)), flat=color => new T.MeshBasicMaterial({ color, transparent:true, depthTest:false, depthWrite:false, fog:false, side:T.DoubleSide });
// t in seconds. pops: the burst has jumped to its largest. rests: it is as big as it stays. holds: until it begins to go. gone: it has. circles: how long the stars go round.
export const BONK={ pops:.07, rests:.20, holds:.95, gone:1.15, circles:2.1 };
export const burst=t => { const B=BONK; if (t<0||t>B.gone) return 0; if (t<B.pops) return .35+.95*t/B.pops; if (t<B.rests) return 1.3-.3*(t-B.pops)/(B.rests-B.pops); return t<B.holds?1+.02*Math.sin((t-B.rests)*16):Math.max(0,1-((t-B.holds)/(B.gone-B.holds))**2); };
const mesh=(p, mat, order) => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); const m=new T.Mesh(g,mat); m.renderOrder=order; m.frustumCulled=false; return m; };
// A jagged star of n points, wider than high; every point has its own length, always the same.
const spiky=(n, grow, wide=1.42) => { const at=i => { const a=i/(2*n)*2*Math.PI+.13, r=(i%2?.63:1+.16*Math.sin(i*4.7))+grow; return [Math.cos(a)*r*wide,Math.sin(a)*r,0]; }, p=[]; for (let i=0;i<2*n;i++) p.push(0,0,0,...at(i),...at((i+1)%(2*n))); return p; };
// The letters as strokes from place to place, in a box 1 wide and 1.5 high. at: where each one stands, up: how much higher, turn: how it leans.
const LETTERS={ B:[[0,0,0,1.5],[0,1.5,.72,1.42],[.72,1.42,.78,.84],[0,.78,.78,.80],[.80,.80,.88,.10],[0,0,.88,.06]], O:[[.08,.1,.08,1.4],[.08,1.4,.82,1.4],[.82,1.4,.82,.1],[.82,.1,.08,.1]], N:[[0,0,0,1.5],[0,1.5,.85,0],[.85,0,.85,1.5]], K:[[0,0,0,1.5],[.06,.70,.82,1.5],[.22,.86,.90,0]], '!':[[.2,.52,.2,1.6],[.2,.02,.2,.12]] };
const WORD=[['B',-2.55,.02,.10],['O',-1.35,.14,.04],['N',-.18,.02,-.03],['K',1.05,.12,-.07],['!',2.28,.06,-.13]], stroke=(p, [x,y,X,Y], w, put) => { const d=Math.hypot(X-x,Y-y)||1, u=(X-x)/d*w, v=(Y-y)/d*w, c=[[x-u-v,y-v+u],[X+u-v,Y+v+u],[X+u+v,Y+v-u],[x-u+v,y-v-u]].map(put); p.push(...c[0],...c[1],...c[2],...c[0],...c[2],...c[3]); };
const word=(w, dx=0, dy=0) => { const p=[], k=.40; for (const [l,x,up,lean] of WORD) for (const s of LETTERS[l]) stroke(p,s,w,([a,b]) => { const A=a-.42, B=b-.75, c=Math.cos(lean), n=Math.sin(lean); return [(x+.42+A*c-B*n+dx)*k,(up+A*n+B*c+dy)*k,0]; }); return p; };

export class Bonk {
  constructor(view) {
    this.t=-1; const g=this.g=new T.Group(), ink='#2a1330'; g.userData.air=true; g.visible=false;
    const big=this.big=new T.Group(); for (const [p,color] of [[spiky(11,.16),ink],[spiky(11,.03),'#ff7a1a'],[spiky(11,-.12),'#ffd83a'],[word(.27,.05,-.07),ink],[word(.14),'#ffffff']]) big.add(mesh(p,flat(color),60+big.children.length)); g.add(big);
    const star=k => { const p=[]; for (let i=0;i<10;i++) { const at=n => { const a=Math.PI/2+n*Math.PI/5, r=(n%2?.44:1)*k; return [Math.cos(a)*r,Math.sin(a)*r,0]; }; p.push(0,0,0,...at(i),...at((i+1)%10)); } return p; };
    this.stars=[...Array(4)].map((_,i) => { const s=new T.Group(); s.add(mesh(star(.115),flat(ink),56),mesh(star(.075),flat(i%2?'#ffffff':'#ffd83a'),57)); g.add(s); return s; }); view.S.add(g); }
  // head: where the head is now, cam: the camera. The burst stays as big on the screen as it is close by, up to a point. On a computer that draws fewer than ten pictures a second it goes by the clock, or it would hang there for long.
  frame(head, cam, dt) {
    const g=this.g, now=performance.now()/1000, real=now-(this.was??now); this.was=now; if (this.t<0) { this.was=undefined; return g.visible=false; } const t=this.t+=real>.1?real:dt; if (t>BONK.circles) { this.t=-1; return g.visible=false; } g.visible=true;
    const far=head.distanceTo(cam.position), size=clamp(far/6,.8,3.4), k=burst(t), b=this.big; b.visible=k>0; (this.at??=head.clone()).lerp(head,t<.02?1:.25); b.position.copy(this.at); b.position.y+=.30+.42*size; b.quaternion.copy(cam.quaternion); b.rotateZ(.14+.05*Math.sin(t*9)*Math.exp(-t*3)); b.scale.setScalar(Math.max(.001,.58*size*k));
    const out=clamp((t-.12)/.2,0,1)*clamp((BONK.circles-t)/.35,0,1); this.stars.forEach((s,i) => { const a=t*5.2+i*Math.PI/2; s.visible=out>0; s.position.set(head.x+Math.cos(a)*.42*out,head.y+.26+.05*Math.sin(t*8+i),head.z+Math.sin(a)*.42*out); s.quaternion.copy(cam.quaternion); s.rotateZ(t*4+i); s.scale.setScalar(Math.max(.001,out*Math.sqrt(size))); }); }
}
