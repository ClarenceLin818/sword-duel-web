// Keeps the camera out of everything that is drawn, in every arena and level: asked for by Clarence, "make it so the camera does not clip/see-through anything".
// It needs no list of walls. It takes the triangles of the scenery itself, so whatever is drawn stops the camera, and nothing has to be left out of the picture.
//
// A ball goes from the player's chest up to the head, from there to the shoulder and then back to where the camera wants to be, and stops at the first thing it touches.
// Where there is little room behind the player, the camera goes up and looks over them. Four kinds of scenery:
//   solid  everything that is at least LENS.thin wide: stops the ball.
//   thin   posts, ropes, wire, and things no bigger than LENS.small, such as crates and bushes: the camera may look past them, but is never inside one, and never where they hide the player.
//   moves  a THREE.Group with userData.moves: gates, doors, a bridge. It counts where it is now, and not at all while it is invisible.
//   air    userData.air, flames, water's edge, sky, and everything transparent: doesn't count.
import { Matrix4 } from 'three';
export const LENS={ ball:.2, thin:.45, small:2.3, post:.16, lift:.27, tilt:.26, out:5, body:.52, crowd:.35 }; // ball: metres; the corners of the picture's near plane are .14 from the camera. crowd: how high the crowd hops
const dot=(ax,ay,az,bx,by,bz) => ax*bx+ay*by+az*bz, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), ease=x => x*x*(3-2*x);

// How far along d (length 1) from o until it is r away from the segment a to b, or Infinity. From inside: Infinity.
export function toCapsule(ox,oy,oz, dx,dy,dz, ax,ay,az, bx,by,bz, r) {
  const ux=bx-ax, uy=by-ay, uz=bz-az, mx=ox-ax, my=oy-ay, mz=oz-az, uu=dot(ux,uy,uz,ux,uy,uz), ud=dot(ux,uy,uz,dx,dy,dz), um=dot(ux,uy,uz,mx,my,mz), md=dot(mx,my,mz,dx,dy,dz), mm=dot(mx,my,mz,mx,my,mz), a=uu-ud*ud, b=uu*md-um*ud, c=uu*mm-um*um-r*r*uu;
  if (a>1e-9*uu) { const h=b*b-a*c; if (h<0) return Infinity; const t=(-b-Math.sqrt(h))/a, y=um+t*ud; if (y>0&&y<uu) return t>=0?t:Infinity; }
  let best=Infinity; for (const e of [0,1]) { const px=mx-e*ux, py=my-e*uy, pz=mz-e*uz, k=dot(px,py,pz,dx,dy,dz), h=k*k-dot(px,py,pz,px,py,pz)+r*r; if (h>=0) { const t=-k-Math.sqrt(h); if (t>=0&&t<best) best=t; } } return best; }

const near=[0,0,0]; // the point of triangle P[i..i+8] nearest to x, y, z
function nearest(P, i, x, y, z) {
  const ax=P[i], ay=P[i+1], az=P[i+2], abx=P[i+3]-ax, aby=P[i+4]-ay, abz=P[i+5]-az, acx=P[i+6]-ax, acy=P[i+7]-ay, acz=P[i+8]-az, apx=x-ax, apy=y-ay, apz=z-az, put=(v,w) => { near[0]=ax+abx*v+acx*w; near[1]=ay+aby*v+acy*w; near[2]=az+abz*v+acz*w; };
  const d1=dot(abx,aby,abz,apx,apy,apz), d2=dot(acx,acy,acz,apx,apy,apz); if (d1<=0&&d2<=0) return put(0,0);
  const ab=dot(abx,aby,abz,abx,aby,abz), ac=dot(acx,acy,acz,acx,acy,acz), bc=dot(abx,aby,abz,acx,acy,acz), d3=d1-ab, d4=d2-bc; if (d3>=0&&d4<=d3) return put(1,0);
  const vc=d1*d4-d3*d2; if (vc<=0&&d1>=0&&d3<=0) return put(d1/(d1-d3||1),0);
  const d5=d1-bc, d6=d2-ac; if (d6>=0&&d5<=d6) return put(0,1);
  const vb=d5*d2-d1*d6; if (vb<=0&&d2>=0&&d6<=0) return put(0,d2/(d2-d6||1));
  const va=d3*d6-d5*d4; if (va<=0&&d4-d3>=0&&d5-d6>=0) { const w=(d4-d3)/((d4-d3)+(d5-d6)||1); return put(1-w,w); }
  const n=1/(va+vb+vc); put(vb*n,vc*n); }

// Triangles, nine numbers each, sorted into a tree of boxes.
export class Shell {
  constructor(P) {
    const n=P.length/9, id=new Uint32Array(n), mid=new Float32Array(n*3); for (let i=0;i<n;i++) { id[i]=i; for (let j=0;j<3;j++) mid[i*3+j]=(P[i*9+j]+P[i*9+j+3]+P[i*9+j+6])/3; }
    this.box=[]; this.kids=[]; this.size=n; // a box: six numbers. kids: [left, right] or [-1-first, how many]
    const make=(from,to) => { const at=this.kids.length/2, lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9], a=[1e9,1e9,1e9], b=[-1e9,-1e9,-1e9]; this.kids.push(0,0);
      for (let i=from;i<to;i++) { const k=id[i]; for (let j=0;j<3;j++) { for (let q=j;q<9;q+=3) { const v=P[k*9+q]; if (v<lo[j]) lo[j]=v; if (v>hi[j]) hi[j]=v; } const m=mid[k*3+j]; if (m<a[j]) a[j]=m; if (m>b[j]) b[j]=m; } } this.box.push(...lo,...hi);
      const j=[0,1,2].reduce((x,y) => b[y]-a[y]>b[x]-a[x]?y:x); if (to-from<=4||b[j]-a[j]<1e-6) { this.kids[at*2]=-1-from; this.kids[at*2+1]=to-from; return at; }
      const cut=(a[j]+b[j])/2; let i=from, e=to; while (i<e) if (mid[id[i]*3+j]<cut) i++; else { e--; const t=id[i]; id[i]=id[e]; id[e]=t; } if (i===from||i===to) i=(from+to)>>1;
      const l=make(from,i), r=make(i,to); this.kids[at*2]=l; this.kids[at*2+1]=r; return at; };
    if (n) make(0,n); this.box=new Float32Array(this.box); this.kids=new Int32Array(this.kids); this.P=new Float32Array(P.length); for (let i=0;i<n;i++) for (let j=0;j<9;j++) this.P[i*9+j]=P[id[i]*9+j]; this.stack=new Int32Array(128); }
  // How far a ball of radius r gets from o along d (length 1), at most len. Whatever it touches already only stops it from going further in.
  sweep(ox,oy,oz, dx,dy,dz, len, r) {
    if (!this.size) return len; const { box:B, kids:K, stack:S }=this; let n=1, best=len; S[0]=0;
    while (n) { const k=S[--n], b=k*6; let t0=0, t1=best;
      { const o=[ox,oy,oz], d=[dx,dy,dz]; for (let j=0;j<3&&t0<=t1;j++) { const lo=B[b+j]-r-1e-4, hi=B[b+j+3]+r+1e-4; if (Math.abs(d[j])<1e-9) { if (o[j]<lo||o[j]>hi) t1=-1; } else { const u=(lo-o[j])/d[j], v=(hi-o[j])/d[j]; t0=Math.max(t0,Math.min(u,v)); t1=Math.min(t1,Math.max(u,v)); } } } if (t0>t1) continue;
      const l=K[k*2]; if (l>=0) { S[n++]=l; S[n++]=K[k*2+1]; continue; }
      for (let i=-1-l, e=i+K[k*2+1];i<e;i++) { const t=this.tri(i*9,ox,oy,oz,dx,dy,dz,r); if (t<best) best=t; if (best<=0) return 0; } }
    return best; }
  tri(i, ox,oy,oz, dx,dy,dz, r) {
    const P=this.P, ax=P[i], ay=P[i+1], az=P[i+2], bx=P[i+3], by=P[i+4], bz=P[i+5], cx=P[i+6], cy=P[i+7], cz=P[i+8], ux=bx-ax, uy=by-ay, uz=bz-az, vx=cx-ax, vy=cy-ay, vz=cz-az; let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const l=Math.hypot(nx,ny,nz); if (l<1e-10) return Infinity; nx/=l; ny/=l; nz/=l;
    let off=dot(nx,ny,nz,ox-ax,oy-ay,oz-az); if (off<0) { off=-off; nx=-nx; ny=-ny; nz=-nz; } const v=dot(nx,ny,nz,dx,dy,dz);
    if (off<r) { nearest(P,i,ox,oy,oz); const x=ox-near[0], y=oy-near[1], z=oz-near[2]; if (x*x+y*y+z*z<r*r) return dot(x,y,z,dx,dy,dz)>=-1e-6?Infinity:0; } else { if (v>=-1e-9) return Infinity;
      const t=(r-off)/v, x=ox+dx*t-nx*r-ax, y=oy+dy*t-ny*r-ay, z=oz+dz*t-nz*r-az, uu=dot(ux,uy,uz,ux,uy,uz), uv=dot(ux,uy,uz,vx,vy,vz), vv=dot(vx,vy,vz,vx,vy,vz), pu=dot(x,y,z,ux,uy,uz), pv=dot(x,y,z,vx,vy,vz), D=uu*vv-uv*uv, p=(vv*pu-uv*pv)/D, q=(uu*pv-uv*pu)/D; if (p>=0&&q>=0&&p+q<=1) return t; if (!r) return Infinity; }
    return Math.min(toCapsule(ox,oy,oz,dx,dy,dz,ax,ay,az,bx,by,bz,r),toCapsule(ox,oy,oz,dx,dy,dz,bx,by,bz,cx,cy,cz,r),toCapsule(ox,oy,oz,dx,dy,dz,cx,cy,cz,ax,ay,az,r)); }
  // Is anything nearer than r? Then the nearest point of it is in at.
  touches(x, y, z, r, at) {
    let found=false; if (!this.size) return false; const { box:B, kids:K, stack:S, P }=this; let n=1; S[0]=0;
    while (n) { const k=S[--n], b=k*6; if (x<B[b]-r||y<B[b+1]-r||z<B[b+2]-r||x>B[b+3]+r||y>B[b+4]+r||z>B[b+5]+r) continue; const l=K[k*2]; if (l>=0) { S[n++]=l; S[n++]=K[k*2+1]; continue; }
      for (let i=-1-l, e=i+K[k*2+1];i<e;i++) { nearest(P,i*9,x,y,z); const q=(x-near[0])**2+(y-near[1])**2+(z-near[2])**2; if (q<r*r) { if (!at) return true; found=true; r=Math.sqrt(q); at[0]=near[0]; at[1]=near[1]; at[2]=near[2]; } } }
    return found; }
}

// A piece of an arena file: is it thin? By the middle one of its three sizes, or because it is small all round.
export const thinPiece=p => { if (p.motion?.kind==='sway') return true; if (p.crowd||!p.size) return false; const [,b,c]=[p.size.x,p.size.y,p.size.z].map(Math.abs).sort((x,y) => x-y); return b<LENS.thin*100||c<LENS.small*100; };

// The triangles of everything in a group that counts, as it stands now: [solid, thin]. moving: finds the groups with userData.moves, which are left out.
// A mesh can say which of its triangles are thin: userData.thin, true or one number per triangle.
function gather(root, moving, into) {
  const lists=[[],[]], M=new Matrix4(), v=[0,0,0];
  const walk=o => { if (o.userData.moves&&o!==root) return moving?.push(o); if (!o.visible||o.userData.air||o.renderOrder===-1) return;
    if (o.isMesh&&o.material.side!==1&&!o.material.transparent) { const g=o.geometry, A=g.attributes.position, I=g.index, t=o.userData.thin, hop=o.userData.hops||0, n=(I?I.count:A.count)/3, e=(into?M.multiplyMatrices(into,o.matrixWorld):o.matrixWorld).elements;
      const from=I?0:g.drawRange.start/3, to=Math.min(n,I?n:from+g.drawRange.count/3); for (let i=from;i<to;i++) { const L=lists[t===true||t?.[i]?1:0]; for (let j=0;j<3;j++) { const k=I?I.getX(i*3+j):i*3+j; v[0]=A.getX(k); v[1]=A.getY(k); v[2]=A.getZ(k); for (let q=0;q<3;q++) L.push(e[q]*v[0]+e[q+4]*v[1]+e[q+8]*v[2]+e[q+12]+(q===1?hop:0)); } } }
    for (const c of o.children) walk(c); };
  walk(root); return lists.map(l => new Shell(l)); }

export class Lens {
  // group: the whole scenery, as it is drawn.
  constructor(group) { group.updateMatrixWorld(true); const moving=[]; this.still=gather(group,moving); this.moving=[]; for (const g of moving) this.add(g); this.reset(); }
  // A thing that moves as a whole, without changing its size.
  add(g) { const shown=g.visible; g.visible=true; g.updateMatrixWorld(true); const M=g.matrixWorld.clone(); this.moving.push({ g, frame:M, shells:gather(g,null,this.rigid(M).invert()) }); g.visible=shown; }
  rigid(M) { const e=M.clone(), s=Math.hypot(e.elements[0],e.elements[1],e.elements[2])||1; for (const i of [0,1,2,4,5,6,8,9,10]) e.elements[i]/=s; return e; }
  reset() { this.f=this.g=1; this.s=1; this.up=0; this.fresh=true; }
  // Once for each frame, before place(): where the moving things are now.
  settle() { for (const m of this.moving) { m.on=true; for (let o=m.g;o;o=o.parent) if (!o.visible) m.on=false; if (m.on) { m.g.updateWorldMatrix(true,false); m.to=this.rigid(m.g.matrixWorld).invert().elements; } } }
  each(which, x,y,z, dx,dy,dz, f) { f(this.still[which],x,y,z,dx,dy,dz); for (const m of this.moving) if (m.on&&m.shells[which].size) { const e=m.to; f(m.shells[which],e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14],e[0]*dx+e[4]*dy+e[8]*dz,e[1]*dx+e[5]*dy+e[9]*dz,e[2]*dx+e[6]*dy+e[10]*dz); } }
  // How far a ball gets from p in the direction d (length 1). bodies: { x, y, z, r, tall, big }, upright, of which only the big ones stop it.
  reach(p, d, len, r=LENS.ball, bodies=[], which=0) { let to=len; this.each(which,...p,...d,(s,...a) => { to=s.sweep(...a,to,r); }); for (const b of bodies) if (b.big) to=Math.min(to,this.past(b,p,d,r)); return Math.max(0,to); }
  // The nearest place to p where the ball touches nothing solid: somebody close to a leaning post can have it at their head.
  clear(p) { p=[...p]; const at=[0,0,0]; for (let n=0;n<4;n++) { let hit=false; for (const [m,s] of [[null,this.still[0]],...this.moving.filter(m => m.on).map(m => [m,m.shells[0]])]) { let q=p; const e=m?.to; if (e) q=[0,1,2].map(i => e[i]*p[0]+e[i+4]*p[1]+e[i+8]*p[2]+e[i+12]); if (!s.touches(...q,LENS.ball,at)) continue;
      let d=q.map((v,i) => v-at[i]); const l=Math.hypot(...d); if (l<1e-4) continue; if (e) d=[0,1,2].map(i => e[i*4]*d[0]+e[i*4+1]*d[1]+e[i*4+2]*d[2]); p=p.map((v,i) => v+d[i]/l*(LENS.ball+.004-l)); hit=true; } if (!hit) break; } return p; }
  past(b, p, d, r) { const R=b.r+r, lo=b.y+b.r, hi=Math.max(lo+.01,b.y+b.tall-b.r), y=clamp(p[1],lo,hi); return Math.hypot(p[0]-b.x,p[1]-y,p[2]-b.z)<R?Infinity:toCapsule(...p,...d,b.x,lo,b.z,b.x,hi,b.z,R); }
  // Is the camera inside something thin here, or inside somebody?
  inside(p, bodies) { let yes=false; this.each(1,...p,0,0,0,(s,x,y,z) => { yes||=s.touches(x,y,z,LENS.post); }); return yes||bodies.some(b => Math.hypot(p[0]-b.x,p[1]-clamp(p[1],b.y+b.r,Math.max(b.y+b.r,b.y+b.tall-b.r)),p[2]-b.z)<b.r+LENS.post); }
  // Does one straight line lead from a to b? thin: through thin things too.
  sees(a, b, thin) { const d=b.map((v,i) => v-a[i]), l=Math.hypot(...d); if (l<.01) return true; d.forEach((v,i) => d[i]=v/l); return this.reach(a,d,l,0)>=l-.001&&(!thin||this.reach(a,d,l,0,[],1)>=l-.001); }
  // The camera of one frame. chest and head: points of the player that are always in the open. knees: down to there the player should be seen. look: the point the camera turns about, near the head. dir, pitch: which way it looks.
  // long, side: how far back and how far to the right of look it wants to be. bodies: everybody else who can be seen.
  // Comes back with at: [x, y, z], side: how much of the way to the right it got, 0 to 1, or less than 0 on the left, tilt: how much further down it looks, in radians.
  place({ chest, head, knees=chest, look, dir, pitch, long, side, bodies=[], dt=0, snap }) {
    this.settle(); if (snap) this.fresh=true; const fresh=this.fresh, b=LENS.ball, right=[-Math.cos(dir),0,Math.sin(dir)], back=[-Math.sin(dir)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(dir)*Math.cos(pitch)], go=(p,d,t) => [p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t];
    const way=(p,q,r=b) => { const d=q.map((v,i) => v-p[i]), l=Math.hypot(...d); if (l<1e-4) return p; d.forEach((v,i) => d[i]=v/l); return go(p,d,this.reach(p,d,l,r)); }, o=this.clear(way(way(this.clear(chest),head),look)), left=right.map(v => -v), S=side;
    // How far to the side leaves the most room behind? Less than all of it only where that is clearly better, as beside a wall or in a doorway, and the left side only where the right one has next to nothing.
    const most=[this.reach(o,right,S,b)]; let pick=0, room=0, score=-1, shown=true; for (const k of [1,.7,.4,.15,-.5,-1]) { if (k<0&&score>.45) break; if (k<0) most[1]??=this.reach(o,left,S,b); const s=k<0?-Math.min(most[1],-S*k):Math.min(most[0],S*k), p=go(o,right,s), a=this.reach(p,back,long,b,bodies), v=a/long*(this.sees(o,go(p,back,a))?1:.4)+.28*(S?Math.abs(s)/S:0)-(k<0?.1:0)+(Math.abs(s-this.s*S)<.3*S+.01?.04:0); if (v>score) { score=v; pick=s; room=a/long; shown=this.sees(knees,go(p,back,a)); } }
    const slow=k => fresh?1:1-Math.exp(-dt*k); this.s+=((S?pick/S:1)-this.s)*slow(7);
    // Little room, or a low wall in front of the player: over it. The higher point has a way back of its own.
    const want=shown?ease(clamp((.72-room)/.6,0,1)):1; this.up+=(want-this.up)*slow(6); const lift=long*LENS.lift*this.up, u=lift>.001?go(o,[0,1,0],this.reach(o,[0,1,0],lift,b)):o, aside=w => { const s=this.reach(u,w<0?left:right,Math.abs(w),b)*(w<0?-1:1), p=go(u,right,s); return { s, p, far:this.reach(p,back,long,b,bodies) }; };
    let { s, p, far }=aside(this.s*S); if (!this.sees(o,go(p,back,far))||pick/(S||1)-this.s&&far<.3*long&&room>.6) { const c=aside(pick); if (c.far>far&&this.sees(o,go(c.p,back,c.far))) ({ s, p, far }=c); } if (S) this.s=s/S; // at once to a better side, where the way there would lead behind a corner
    for (let i=0;i<14&&far>.02&&!this.sees(o,go(p,back,far));i++) far*=.8; // not round a corner
    let f=Math.min(far/long,this.f+(far/long-this.f)*slow(LENS.out)), at=f*long;
    // Past a post or a rope in one go, and never behind a fence that hides the player.
    if (this.inside(go(p,back,at),bodies)) { let i=at, e=at; while (i>0&&this.inside(go(p,back,i),bodies)) i-=.06; while (e<=far&&this.inside(go(p,back,e),bodies)) e+=.06; at=e<=far&&(e-at<at-i||far-at>.8)?e:Math.max(0,i); }
    if ([-.32,0,.32].every(k => !this.sees(go(go(p,back,at),right,k*.3),go(o,right,k),true))) { const c=go(p,back,at), d=c.map((v,i) => v-o[i]), l=Math.hypot(...d); if (l>.05) { const t=this.reach(o,d.map(v => v/l),l,b,[],1); at=Math.min(at,Math.max(0,at*(t-.05)/l)); while (at>0&&this.inside(go(p,back,at),bodies)) at=Math.max(0,at-.06); } }
    let eye=go(p,back,at); for (let q=s;at<=0&&Math.abs(q)>.05&&this.inside(eye,bodies);) { q*=.8; eye=go(u,right,q); }
    this.f=at/long; this.fresh=false; return { at:eye, side:S?s/S:1, tilt:-LENS.tilt*this.up*clamp(lift?(u[1]-o[1])/lift:1,0,1) }; }
  // Straight from the head to a place that somebody else has chosen, as while the player is held or flies. from: metres to leave out at first.
  straight(o, to, dt, snap, from=0) { this.settle(); const d=to.map((v,i) => v-o[i]), l=Math.hypot(...d)||1; d.forEach((v,i) => d[i]=v/l); const m=Math.min(from,l), a=(m+this.reach(o.map((v,i) => v+d[i]*m),d,l-m))/l; this.g=Math.min(a,snap?a:this.g+(a-this.g)*(1-Math.exp(-dt*LENS.out))); return o.map((v,i) => v+d[i]*l*this.g); }
}
