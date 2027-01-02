// The shockwave of a boss's rage: a ring that runs outwards over the floor from his feet, with a flash where it starts and stones thrown up as it passes.
// Only for show. It is drawn from how far the wave has come by the rules (shocks in boss.js), so what is seen is what hurts.
import * as T from 'three';
import { shocks } from '../engines/boss.js';
const N=64, STONES=26, ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), rnd=n => { const x=Math.sin(n*127.1+3.7)*43758.5453; return x-Math.floor(x); };
export class Shock {
  // S: the numbers of the wave, from the boss's own (spec.shock)
  constructor(scene, view, S) {
    this.S=S; this.root=new T.Group(); this.root.visible=false; scene.add(this.root); const paint=(color, opacity) => { const m=new T.MeshBasicMaterial({ color, transparent:true, opacity, side:T.DoubleSide, depthWrite:false }); m.userData.a=opacity; return m; };
    // rings of a cross-section [how far behind the front, how high], in metres. The front keeps its thickness while the ring grows, so the corners are moved every frame.
    this.rings=[[[[.10,.03],[-.04,.03]],'#2b2636',.85],[[[-.04,.03],[-S.deep,.03]],S.color,.42],[[[0,.03],[-.22,.62]],S.color,.85],[[[-.22,.62],[-.42,.98]],'#fff4d6',.80]].map(([cut,color,a],n) => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*18),3)); const M=new T.Mesh(g,paint(color,a)); M.frustumCulled=false; M.renderOrder=n; this.root.add(M); return { M, cut }; });
    this.flash=new T.Mesh(new T.SphereGeometry(1,20,10,0,2*Math.PI,0,Math.PI/2),paint('#fff4d6',.55)); this.root.add(this.flash);
    const rock=view.toon({ color:new T.Color(S.color).lerp(new T.Color('#6b5a4c'),.65) }); this.stones=Array.from({ length:STONES },(_,i) => { const q=.10+.13*rnd(i), M=new T.Mesh(new T.BoxGeometry(q,q*.8,q),rock); M.castShadow=true; this.root.add(M); return { M, a:(i+rnd(i+50)*.8)/STONES*2*Math.PI, r:1.6+(S.reach-2.2)*rnd(i+100), up:.5+.9*rnd(i+150), spin:5+7*rnd(i+200) }; });
  }
  hide() { this.root.visible=false; }
  draw(f, at, t) {
    const S=this.S, way=shocks(f,t), start=f.state==='ignite'?way:-1; if (!(this.root.visible=start>=0)) return; this.root.position.set(at.x,0,at.z);
    const out=Math.min(1,way/S.reach), front=Math.min(way,S.reach), left=1-ease((way-S.reach*.72)/(S.reach*.28+S.deep)), tall=.75+.45*Math.sin(Math.PI*Math.min(1,out*1.1));
    for (const { M, cut } of this.rings) { const p=M.geometry.attributes.position.array, [[r0,y0],[r1,y1]]=cut.map(([r,y]) => [Math.max(.01,front+r),y>.1?y*tall:y]); let n=0; const put=(k,r,y) => { p[n++]=Math.sin(k*2*Math.PI/N)*r; p[n++]=y; p[n++]=Math.cos(k*2*Math.PI/N)*r; };
      for (let k=0;k<N;k++) { const j=y1>.1?1+.10*Math.sin(k*9.7):1, j2=y1>.1?1+.10*Math.sin((k+1)%N*9.7):1; put(k,r0,y0); put(k,r1,y1*j); put(k+1,r1,y1*j2); put(k,r0,y0); put(k+1,r1,y1*j2); put(k+1,r0,y0); } M.geometry.attributes.position.needsUpdate=true; M.material.opacity=M.material.userData.a*left; }
    const u=Math.min(1,out/.45); this.flash.visible=u<1; this.flash.scale.setScalar(1.2+2.6*ease(u)); this.flash.material.opacity=.55*(1-u);
    for (const o of this.stones) { const since=(way-o.r)/S.speed, v=since/.42; if (!(o.M.visible=v>0&&v<1)) continue; const r=o.r+since*2.5; o.M.position.set(Math.sin(o.a)*r,4*o.up*v*(1-v)+.05,Math.cos(o.a)*r); o.M.rotation.set(since*o.spin,o.a,since*o.spin*.7); o.M.scale.setScalar(v<.7?1:(1-v)/.3+.001); }
  }
}
