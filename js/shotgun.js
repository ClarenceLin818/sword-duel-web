// The shotgun on Scout Island: how it looks, the arm that fires it, the shot itself, and the chest it lies in. Our own design. The rules are in island.js.
import * as T from 'three';
import { ISLAND } from './island.js';
import { FLASK } from './flask.js';
import { kit } from './scout-model.js';
const { part, loft, limb, disc, drawn }=kit, N=ISLAND.gun;
const PAINT={ steel:'#5A566B', dark:'#3E3B4C', bore:'#17141E', brass:'#E9B44C', wood:'#9A5B31', wood2:'#7A4426', band:'#D8483A' };

// ---------- the model ----------
// Centimetres, as the weapons have it: y runs from the hand to the muzzle, x is up, and z to the side. Two short fat barrels, sawn off at both ends.
const MUZZLE=47, HIGH=7, START=.85; // START: metres from the middle of the player to the muzzle
const [GUN]=drawn(() => {
  part('gun'); const slab=(rows, col) => loft(rows.map(([y,x0,x1,w]) => [[x0,-w],[x1,-w*.8],[x1,w*.8],[x0,w]].map(([x,z]) => [x,y,z])),col);
  slab([[4,-5,4,3.4],[-5,-9,0,3.8],[-17,-15,-6,3.6]],'wood2'); slab([[-16.5,-15.5,-5.5,4.1],[-19.5,-17,-7.5,3.6]],'brass'); // the grip, bent down
  slab([[1,-1,11,5.4],[15,-1,12,6.4]],'dark'); slab([[14,-2.5,4,5.8],[33,-1,4,5]],'wood'); // where it breaks open, and the fore-end
  for (const s of [-1,1]) { limb([HIGH,13,s*4.4],[HIGH,MUZZLE,s*4.4],[[0,4.9],[1,4.7]],'steel',8); limb([HIGH,MUZZLE-6,s*4.4],[HIGH,MUZZLE,s*4.4],[[0,5.6],[1,5.9]],'brass',8); limb([HIGH,MUZZLE-.5,s*4.4],[HIGH,MUZZLE+.4,s*4.4],[[0,3.7],[1,3.7]],'bore',8); }
  slab([[24,1.5,12.6,10],[27.5,1.5,12.6,10]],'band'); limb([13,42,0],[15.5,42,0],[[0,1.5],[1,1]],'brass',6); for (const s of [-1.6,1.8]) limb([11,3,s],[15,.5,s],[[0,1.5],[1,1.7]],'brass',6); // a red band, the bead and the hammers
  limb([-2.5,3,0],[-2.5,9,0],[[0,1.1],[1,1.1]],'brass',5); });
const make=view => { const pal={}; return view.mesh(GUN.v,GUN.c.map(c => pal[c]??=new T.Color(PAINT[c])),null,view.toon({ vertexColors:true }),1); };

// Any convex piece from its rings of points, flat shaded. round: a ring about the y axis.
const piece=rings => { const [P]=drawn(() => { part('piece'); loft(rings,''); }), g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P.v,3)); g.computeVertexNormals(); return g; };
const round=(r, y, n) => Array.from({ length:n },(_,i) => [Math.cos((i+.5)/n*2*Math.PI)*r,y,Math.sin((i+.5)/n*2*Math.PI)*r]);

// ---------- the arm ----------
const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, mid=(a,b,k) => a.map((x,j) => x+(b[j]-x)*k);
// How far the arm is up t seconds after the button, from 0 to 1, and how hard it is thrown up by the shot.
export const levelled=t => ease(t/(N.at*.85))*(1-ease((t-N.free-.02)/(N.total-N.free-.02)));
const kicked=t => { const u=t-N.at; return u<0?0:u<.045?u/.045:Math.exp(-(u-.045)/.11); };
// The pose q with the shotgun in the left hand, stretched out in front, the left shoulder forwards. The other weapon stays in the right hand, held out of the way.
export const levelling=(q, t) => {
  const k=levelled(t), u=kicked(t), free=q.l&&(q.lw??1)<.5, d=q.d||[0,1,0], n=Math.hypot(...d), span=q.hs??.18, from=free?q.l:q.g.map((x,j) => x-d[j]/n*span), away=from[0]>.05?mid(from,[-.2,.9,.2],ease(k*1.6)):from;
  return { ...q, l:mid(away,[-.10,1.12+.13*u,.60-.12*u],k), lw:q.lw??1, ld:mid([-.2,-.75,.6],[.10,.02+.55*u,1],k), le:mid([0,.6,.8],[0,1,-.02-.55*u],k), p:[q.p[0],q.p[1]-.05*k,q.p[2]-.05*u*k], c:[q.c[0]+(5-15*u)*k,q.c[1]-(q.c[1]+34)*k,q.c[2]*(1-k)], g:mid(q.g,[.40,.84,.02],k*.85), d:mid(d.map(x => x/n),[.30,.52,-.55],k*.85) }; };

// ---------- in the hand, on the back, and the shot ----------
export class Shotgun {
  constructor(view) { this.view=view; this.hand=new T.Group(); this.hand.matrixAutoUpdate=false; this.gun=make(view); this.hand.add(this.gun); this.back=make(view); this.shots=[]; this.tip=new T.Vector3();
    // On the back it hangs across, muzzle down to the right.
    this.back.matrixAutoUpdate=false; this.back.matrix.makeBasis(new T.Vector3(.64,0,.77),new T.Vector3(-.77,0,.64),new T.Vector3(0,-1,0)).setPosition(12,21,97); this.build(); }
  // v: the player's figure, B: his bones now, t: seconds since the button, or less than 0. has: the shotgun is his.
  hold(v, B, t, has) {
    if (this.worn!==v) { this.worn=v; v.up.add(this.hand); v.bones.spine_03.add(this.back); }
    const out=has&&t>=0&&!!B.w2&&levelled(t)>.02; this.hand.visible=out; this.back.visible=has&&!out; if (out) this.hand.matrix.copy(B.w2); }
  build() {
    const S=this.view.S, flat=o => new T.MeshBasicMaterial({ transparent:true, depthWrite:false, ...o }); this.fx=new T.Group(); this.fx.visible=false; S.add(this.fx);
    // the flash: a star of long spikes, pale inside
    this.flash=new T.Group(); for (const [m,k] of [['#ff8a1f',1],['#ffe27a',.72],['#ffffff',.42]]) { const mat=flat({ color:m }); for (let i=0;i<9;i++) { const a=i*2.4, w=i?.32+.12*(i%3):0, c=new T.Mesh(piece([round(.02*k,0,4),round(.13*k,.12*k,4),round(.004,(i?.75+.25*(i%2):1.35)*k,4)]),mat); c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sin(a)*w*1.8,Math.cos(a)*w*1.8,1).normalize()); c.renderOrder=3-k; this.flash.add(c); } } this.fx.add(this.flash);
    this.shotMat=flat({ color:'#ffd76a' }); this.pellets=[...Array(16)].map((_,i) => { const r=Math.sqrt((i+.5)/16), a=i*2.39996, m=new T.Mesh(new T.OctahedronGeometry(1,0),this.shotMat); m.userData={ side:Math.sin(a)*r*N.arc, up:Math.cos(a)*r*N.arc*.62, far:N.far*(.86+.14*((i*.618)%1)) }; this.fx.add(m); return m; });
    // what the shot covers: a cone of light as long and as wide as the rules count. Only in God mode, asked for by Clarence
    this.sprayMat=flat({ color:'#ffb52e', side:T.DoubleSide }); this.rimMat=flat({ color:'#fff1b0', side:T.DoubleSide }); const w=Math.tan(N.arc), F=N.far-START, tall=.62, oval=(d,k=1) => Array.from({ length:12 },(_,i) => { const a=i*Math.PI/6, r=(d+START)*w*k; return [Math.cos(a)*r,Math.sin(a)*r*tall,d]; });
    const skin=(rows) => { const v=[]; for (let j=0;j+1<rows.length;j++) for (let i=0;i<12;i++) { const k=(i+1)%12, [a,b,c,d]=[rows[j][i],rows[j][k],rows[j+1][k],rows[j+1][i]]; v.push(...a,...b,...c,...a,...c,...d); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(v,3)); return g; };
    this.spray=new T.Group(); this.spray.add(new T.Mesh(skin([oval(0,.4),oval(F)]),this.sprayMat),new T.Mesh(skin([oval(F-.10),oval(F)]),this.rimMat)); for (let i=0;i<8;i++) { const a=(i+.5)*Math.PI/4, r=N.far*w, m=new T.Mesh(new T.OctahedronGeometry(1,0),this.rimMat); m.position.set(Math.cos(a)*r*.55,Math.sin(a)*r*.55*tall,F*.55); m.lookAt(Math.cos(a)*r,Math.sin(a)*r*tall,F); m.scale.set(.018,.018,F*.42); this.spray.add(m); } for (const m of this.spray.children) m.renderOrder=1; this.fx.add(this.spray);
    this.smoke=[...Array(12)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(1,0),this.view.toon({ color:i%3?'#efe9e0':'#cfc6c0' })); m.userData={ side:((i*.618)%1-.5)*.75, up:((i*.382)%1-.3)*.4, far:.5+1.5*((i*.754)%1), size:.13+.13*((i*.29)%1) }; this.fx.add(m); return m; }); this.t=9; }
  fire(face, cone) { this.t=0; this.cone=cone; this.face=face; this.fresh=true; }
  frame(dt) {
    if (this.fresh) { this.fresh=false; if (this.hand.visible) this.tip.set(HIGH,MUZZLE,0).applyMatrix4(this.gun.matrixWorld); else this.tip.copy(this.worn.root.position).add(new T.Vector3(Math.sin(this.face)*.8,1.2,Math.cos(this.face)*.8)); this.fx.position.copy(this.tip); this.fx.rotation.y=this.face; } else this.t+=dt;
    const t=this.t; this.fx.visible=t<.8; if (t>=.8) return; const f=t/.085; this.flash.visible=f<1; this.flash.scale.setScalar(Math.max(.01,.7+.6*Math.sin(Math.min(1,f)*Math.PI*.6))*(f>.6?1-(f-.6)*1.6:1));
    // The cone shoots out to its full length, stays for a moment and fades.
    const c=Math.min(1,t/.07), on=1-ease((t-.16)/.34); this.spray.visible=!!this.cone&&on>0; this.spray.scale.set(c,c,c); this.sprayMat.opacity=.34*on; this.rimMat.opacity=.85*on;
    // The pellets fly out along it.
    const p=Math.min(1,t/.13); this.shotMat.opacity=1-Math.max(0,(p-.6)/.4); for (const m of this.pellets) { const u=m.userData, d=.35+(u.far-.35)*p; m.visible=p<1; m.position.set(Math.sin(u.side)*d,Math.sin(u.up)*d,Math.cos(u.side)*d); m.rotation.set(-u.up,u.side,0,'YXZ'); m.scale.set(.045,.045,.55); }
    const q=t/.8, o=1-(1-q)**3; for (const m of this.smoke) { const u=m.userData; m.position.set(Math.sin(u.side)*u.far*o*1.3,u.up*o+.55*q*q,Math.cos(u.side)*u.far*o); m.scale.setScalar(Math.max(.001,u.size*(.5+1.2*o)*(1-q)**.7)); m.rotation.set(q*3+u.side*9,u.far*5,0); } }
}

// ---------- the Gods' gift ----------
// The shotgun as it waits to be picked up, see gift.js: it drops out of the sky, then turns slowly in a pillar of light. Everyone sees only their own.
export class Boon {
  constructor(view) {
    const light=(r,h,o) => { const m=new T.Mesh(piece([round(r,0,10),round(r*.8,h,10)]),new T.MeshBasicMaterial({ color:'#ffe08a', transparent:true, opacity:o, depthWrite:false, side:T.DoubleSide })); this.root.add(m); return m; };
    this.t=0; this.root=new T.Group(); this.gun=make(view); this.gun.scale.setScalar(.018); this.spin=new T.Group(); this.spin.add(this.gun); this.root.add(this.spin); this.gun.rotation.set(0,0,1.25); this.gun.position.set(.25,-.1,0); this.rays=[light(.5,7,.16),light(.24,7,.26)]; this.ring=light(.62,.05,.7); view.S.add(this.root); }
  frame(on, x, y, z, dt) {
    if (!on) { this.root.visible=false; this.t=0; return; } this.t=(this.root.visible?this.t:0)+dt; this.root.visible=true; this.root.position.set(x,y,z);
    const u=Math.min(1,this.t/.45); this.spin.position.y=.75+6*(1-u*u)+.06*Math.sin(this.t*2.4)*u; this.spin.rotation.y=this.t*1.5; for (const [k,m] of this.rays.entries()) m.material.opacity=(k?.26:.16)*(1+.25*Math.sin(this.t*3+k)); }
}

// ---------- the chest ----------
// It faces its front to z, in metres. The lid turns about its back edge, and what is in it comes up out of it and goes to the player.
// land: where it stands. spot: { at, face, size, holds }, see boxes in island.js.
// Whatever is in it stands for the spin attack: three curved blades round a golden core. It turns flat, a little tilted, the way the attack goes.
const PINWHEEL=view => { const g=new T.Group(), mats=['#FFE9A8','#E9B44C','#D8483A'].map(c => view.toon({ color:c, side:T.DoubleSide })), core=new T.Mesh(new T.OctahedronGeometry(.10,0),mats[1]); core.castShadow=true; g.add(core);
  for (let k=0;k<3;k++) { const arm=new T.Group(), n=7, rings=[...Array(n)].map((_,i) => { const u=i/(n-1), a=u*1.75, r=.10+.33*u, w=.085*Math.sin(Math.PI*Math.min(1,.18+u*.82))+.004, h=.030*(1-u)+.004, x=Math.cos(a), z=-Math.sin(a); return [[r-w,0],[r,h],[r+w,0],[r,-h]].map(([q,y]) => [x*q,y,z*q]); });
    const m=new T.Mesh(piece(rings),mats[k?0:2]); m.castShadow=true; arm.add(m); arm.rotation.y=k*2*Math.PI/3; g.add(arm); } return g; };
const TREASURE={ spin:PINWHEEL, gun:view => { const g=make(view); g.scale.setScalar(.0135); g.position.y=-.2; return g; }, pot:view => { const m=view.mesh(FLASK.tris,FLASK.cols,null,view.toon({ vertexColors:true })); m.scale.setScalar(.022); m.rotation.x=-Math.PI/2; return m; },
  souls:view => { const g=new T.Group(); [[0,0,1],[.16,-.14,.7],[-.15,-.12,.75],[.04,.2,.6]].forEach(([x,y,k],i) => { const m=new T.Mesh(new T.OctahedronGeometry(.13*k,0),view.toon({ color:i%2?'#fff1c2':'#ffc93c' })); m.position.set(x,y,(i%2)*.06); m.castShadow=true; g.add(m); }); return g; } };
// Every chest on every map pulses slightly golden for as long as something in it waits for this player, asked for by Clarence. every: seconds from one pulse to the next. from, to: how strong it is.
const GLOW={ color:'#ffb52e', every:2.2, from:.05, to:.34 };
export class Chest {
  constructor(view, group, land, spot) {
    this.view=view; const root=this.root=new T.Group(), mats={}, box=(to, w, h, d, x, y, z, hex) => { const m=new T.Mesh(new T.BoxGeometry(w,h,d),mats[hex]??=view.toon({ color:hex })); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; to.add(m); return m; };
    const W=1.25, D=.78, H=.52, wood='#9A5B31', wood2='#7F4727', iron='#4A4658', brass='#E9B44C';
    box(root,W,.09,D,0,.045,0,wood2); for (const s of [-1,1]) { box(root,W,H,.09,0,H/2,s*(D/2-.045),s>0?wood:wood2); box(root,.09,H,D-.18,s*(W/2-.045),H/2,0,wood2); }
    for (const x of [-.44,.44]) { box(root,.13,H+.02,D+.05,x,H/2,0,iron).scale.z=1; } box(root,W-.2,.02,D-.2,0,.40,0,'#2b2030'); // iron bands, and the dark inside
    box(root,W+.04,.07,.05,0,H-.03,D/2+.01,iron); box(root,W+.04,.07,.05,0,H-.03,-D/2-.01,iron);
    const lid=this.lid=new T.Group(); lid.position.set(0,H,-D/2); root.add(lid); // half of an eight-cornered barrel
    const arch=(w, r, hex, x=0) => { const m=new T.Mesh(piece([-w/2,w/2].map(x => [0,1,2,3,4].map(i => [x,Math.sin(i*Math.PI/4)*r*.86,-Math.cos(i*Math.PI/4)*r]))),mats[hex]??=view.toon({ color:hex })); m.position.set(x,0,D/2); m.castShadow=m.receiveShadow=true; lid.add(m); };
    arch(W,D/2,wood); for (const x of [-.44,.44]) arch(.13,D/2+.035,iron,x); box(lid,.24,.26,.09,0,-.02,D+.02,brass); box(lid,.07,.1,.03,0,-.03,D+.07,'#2b2636');
    const gold=this.gold=new T.Mesh(piece([round(.18,-.55,8),round(.42,.55,8)]),new T.MeshBasicMaterial({ color:'#ffe08a', transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide })); gold.position.set(0,1.0,0); root.add(gold);
    this.gun=new T.Group(); this.gun.add(this.own=TREASURE[spot.holds](view)); this.gun.visible=false; root.add(this.gun);
    const [x,z]=land.at(...spot.at), [fx,fz]=land.at(...spot.face); root.scale.setScalar(spot.size[0]/W); this.upright=spot.holds!=='gun'; this.flat=spot.holds==='spin'; this.wood=Object.values(mats); for (const m of this.wood) m.emissive?.set(GLOW.color); root.position.set(x,land.ground(x,z,spot.up||0),z); root.rotation.y=Math.atan2(fx-x,fz-z); group.add(root); }
  // t: seconds since it was opened, or -1. near: is it worth drawing. waits: what is in it is still there for this player. take: seconds since somebody picked it up, or -1. you: where they stand.
  // souls: it holds Souls for this player, because they have what is in it already, see twice in island.js.
  frame(t, near, waits, take, you, dt, souls=false) {
    this.root.visible=near; if (!near) return; if (souls&&!this.coins) this.gun.add(this.coins=TREASURE.souls(this.view)); this.own.visible=!souls; if (this.coins) this.coins.visible=souls; for (const m of this.wood) m.emissiveIntensity=waits?GLOW.from+(GLOW.to-GLOW.from)*(.5+.5*Math.sin((this.clock||0)*2*Math.PI/GLOW.every)):0; const o=t<0?0:ease(t/.45), over=t<0?0:Math.sin(Math.min(1,Math.max(0,(t-.35)/.35))*Math.PI)*.10, N=ISLAND.box; this.lid.rotation.x=-(1.95*o-over);
    // It comes up out of the chest and hovers there in a faint light until it is picked up. Then it goes to whoever did that.
    const up=t<0?0:ease((t-.12)/(N.shows-.12)), here=t>.12&&(waits||take>=0)&&take<N.gives; this.gold.material.opacity=Math.max(t<0||t>1.6?0:.3*ease((t-.1)/.3)*(1-ease((t-1.0)/.6)),here&&take<0?.11*up:0); this.gold.rotation.y=this.clock=(this.clock||0)+dt;
    const g=this.gun; g.visible=here; if (!here) return; const go=take<0?0:ease(take/N.gives), c=this.root.worldToLocal(new T.Vector3(you.x,you.y+1.1,you.z)); g.position.set(c.x*go,.35+up*(.85+.04*Math.sin(this.clock*2.4))+(c.y-1.2)*go,c.z*go); g.rotation.set(this.flat?.55:0,this.clock*(this.flat?4:1.6),this.upright?0:-Math.PI/2+.35); g.scale.setScalar(1-.6*go); }
}
