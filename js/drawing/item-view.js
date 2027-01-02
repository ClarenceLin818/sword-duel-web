// How the items look (items.js) when they come up out of a chest: one entry for each that can be in one, under its name. Our own designs.
import * as T from 'three';
import { FLASK } from './flask-view.js';
import { make, piece } from './shotgun-view.js';

// What stands for the spin attack: three curved blades round a golden core. It turns flat, a little tilted, the way the attack goes.
const PINWHEEL=view => { const g=new T.Group(), mats=['#FFE9A8','#E9B44C','#D8483A'].map(c => view.toon({ color:c, side:T.DoubleSide })), core=new T.Mesh(new T.OctahedronGeometry(.10,0),mats[1]); core.castShadow=true; g.add(core);
  for (let k=0;k<3;k++) { const arm=new T.Group(), n=7, rings=[...Array(n)].map((_,i) => { const u=i/(n-1), a=u*1.75, r=.10+.33*u, w=.085*Math.sin(Math.PI*Math.min(1,.18+u*.82))+.004, h=.030*(1-u)+.004, x=Math.cos(a), z=-Math.sin(a); return [[r-w,0],[r,h],[r+w,0],[r,-h]].map(([q,y]) => [x*q,y,z*q]); });
    const m=new T.Mesh(piece(rings),mats[k?0:2]); m.castShadow=true; arm.add(m); arm.rotation.y=k*2*Math.PI/3; g.add(arm); } return g; };
// make: the model, in metres, its middle at the origin. While it hovers it turns about the upright. tilt: how far it leans, in radians. turns: how fast it goes round, radians a second. lies: it lies on its side.
export const MODEL={
  spin:{ make:PINWHEEL, tilt:.55, turns:4 },
  gun:{ lies:true, make:view => { const g=make(view); g.scale.setScalar(.0135); g.position.y=-.2; return g; } },
  morepots:{ make:view => { const m=view.mesh(FLASK.tris,FLASK.cols,null,view.toon({ vertexColors:true })); m.scale.setScalar(.022); m.rotation.x=-Math.PI/2; return m; } },
  souls:{ make:view => { const g=new T.Group(); [[0,0,1],[.16,-.14,.7],[-.15,-.12,.75],[.04,.2,.6]].forEach(([x,y,k],i) => { const m=new T.Mesh(new T.OctahedronGeometry(.13*k,0),view.toon({ color:i%2?'#fff1c2':'#ffc93c' })); m.position.set(x,y,(i%2)*.06); m.castShadow=true; g.add(m); }); return g; } } };
