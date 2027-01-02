// Geometry of the arena files in data/arenas/. Units cm, X forward, Y right, Z up (left-handed).
const D=Math.PI/180;
export function axes(r){ // pitch, yaw and roll in degrees -> the three directions of a turned piece
  const sp=Math.sin(r.pitch*D),cp=Math.cos(r.pitch*D),sy=Math.sin(r.yaw*D),cy=Math.cos(r.yaw*D),sr=Math.sin(r.roll*D),cr=Math.cos(r.roll*D);
  return [[cp*cy,cp*sy,sp],[sr*sp*cy-cr*sy,sr*sp*sy+cr*cy,-sr*cp],[-(cr*sp*cy+sr*sy),cy*sr-cr*sp*sy,cr*cp]];
}
export function polys(p){ // local convex polygons
  const [sx,sy,sz]=[p.size.x/2,p.size.y/2,p.size.z/2];
  if(p.shape==='box'){
    const v=(a,b,c)=>[a*sx,b*sy,c*sz],o=[];
    for(const s of[-1,1]){o.push([v(s,-1,-1),v(s,1,-1),v(s,1,1),v(s,-1,1)],[v(-1,s,-1),v(1,s,-1),v(1,s,1),v(-1,s,1)],[v(-1,-1,s),v(1,-1,s),v(1,1,s),v(-1,1,s)]);}
    return p.faces==='-x'?[o[0]]:o; // '-x' draws only the face on the piece's own -X side
  }
  const n=p.sides,ring=z=>Array.from({length:n},(_,k)=>[sx*Math.cos(2*Math.PI*k/n),sy*Math.sin(2*Math.PI*k/n),z]);
  const b=ring(-sz),o=[b];
  if(p.shape==='cone')for(let k=0;k<n;k++)o.push([b[k],b[(k+1)%n],[0,0,sz]]);
  else if(p.shape==='cylinder'){const k=p.top??1,t=ring(sz).map(([x,y,z])=>[x*k,y*k,z]);o.push(t);for(let k=0;k<n;k++)o.push([b[k],b[(k+1)%n],t[(k+1)%n],t[k]]);}
  else throw Error('unknown shape '+p.shape);
  return o;
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
export function worldPolys(p){
  if(p.own)return p.own;                        // a shape of its own, already in its place: [{ verts, normal, uv }]
  const A=axes(p.rotation),L=[p.location.x,p.location.y,p.location.z];
  const rot=v=>[0,1,2].map(i=>v[0]*A[0][i]+v[1]*A[1][i]+v[2]*A[2][i]);
  return polys(p).map(poly=>{
    let n=norm(cross(sub(poly[1],poly[0]),sub(poly[2],poly[0])));
    if(dot(n,poly[0])<0)n=n.map(x=>-x);           // outward (every primitive is convex about its origin)
    const horiz=Math.abs(n[2])>.9;
    const u=horiz?[1,0,0]:norm([-n[1],n[0],0]),w=horiz?[0,1,0]:cross(n,u);
    return {verts:poly.map(v=>rot(v).map((x,i)=>x+L[i])),normal:rot(n),uv:poly.map(v=>[dot(v,u),dot(v,w)])};
  });
}
