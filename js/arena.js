// Draws an arena from its layout file, with the toon light, fog and sky the arena design asks for.
import * as T from 'three';
import { crowdData, CROWD_HEAD, CROWD_BODY } from './crowd.js';
import { motionData, MOTION_HEAD, MOTION_BODY } from './motion.js';
import { worldPolys } from './geom.js';
const S=.01, D=Math.PI/180;
// Unreal (left-handed, z up) to three.js (right-handed, y up): swap y and z.
const v3=([x,y,z]) => new T.Vector3(x*S,z*S,y*S), d3=([x,y,z]) => new T.Vector3(x,z,y);
const noise=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296));

export function lights(J) {
  const [lit,half,dark]=J.toon.bandsByNdotL, shade=dark.linearBrightness, mid=(half.linearBrightness-shade)/(1-shade), n=200, g=new Uint8Array(n*4);
  for (let i=0;i<n;i++) { const ndl=(i+.5)/n*2-1, f=ndl>lit.above?1:ndl>half.above?mid:0; g.set([f*255,f*255,f*255,255],i*4); }
  const ramp=new T.DataTexture(g,n,1); ramp.minFilter=ramp.magFilter=T.NearestFilter; ramp.needsUpdate=true;
  const r=J.sun.rotation, dir=d3([Math.cos(r.pitch*D)*Math.cos(r.yaw*D),Math.cos(r.pitch*D)*Math.sin(r.yaw*D),Math.sin(r.pitch*D)]), t=new T.Color(J.toon.shadeTint);
  const sun=new T.DirectionalLight('#fff',Math.PI); sun.position.copy(dir).multiplyScalar(-70); sun.color.setRGB(1-shade*t.r,1-shade*t.g,1-shade*t.b); sun.castShadow=true;
  Object.assign(sun.shadow.camera,{ left:-38, right:38, top:38, bottom:-38, near:1, far:150 }); sun.shadow.normalBias=.03; sun.shadow.bias=-.0005;
  return { ramp, sun, ambient:new T.AmbientLight(J.toon.shadeTint,shade*Math.PI) };
}
// The camera stands far back in a boss fight, so close to the edge a wall or a stand would hide the player. Whatever is nearer to the camera
// than they are, outside the fighting floor, is left out then. xy: where they are on the floor, zw: which way the camera is from there, all 0 for off.
export const clear={ uClear:{ value:new T.Vector4() } };
const CLEAR='{vec3 q=vW-uMid;if (q.y>.06&&dot(q.xz-uClear.xy,uClear.zw)>.35&&length(q.xz)>12.1) discard;if (uSee.w>0.) {vec3 a=uSee.xyz-cameraPosition,b=vW-cameraPosition;float t=dot(b,a)/dot(a,a);if (t<.8&&length(b-a*t)<uSee.w) discard;}}\n', HERE={ value:new T.Vector3() }, NOBODY={ value:new T.Vector4(0,0,0,0) };
const HEAD='uniform vec4 uClear;uniform vec3 uMid;uniform vec4 uSee;uniform vec3 fCol;uniform float fD,fH,fZ,fS,fM;varying vec3 vW;\n';
const BODY='{vec3 c=cameraPosition*100.,r=vW*100.-c;float L=length(r),e=max(L-fS,0.);float z0=c.y+r.y*min(fS/L,1.),dz=r.y*(e/L);float o=fD*exp2(-fH*(z0-fZ)),q=fH*dz;float I=abs(q)>.001?(1.-exp2(-q))/q:1.;float K=max(exp2(-o*I*e),1.-fM);gl_FragColor.rgb=mix(fCol,gl_FragColor.rgb,K);}';
function pattern(t) {
  const N=t.px, a=new Uint8Array(N*N*4), R=noise(N+t.cmPerTile), cell=Math.max(1,N/32), seen=new Map();
  const key=(x,y) => { const q=x+','+y; if (!seen.has(q)) seen.set(q,R()); return seen.get(q); };
  for (let y=0;y<N;y++) for (let x=0;x<N;x++) { let k=1;
    if (t.pattern==='speckle') { const r=key(x/cell|0,y/cell|0); k=r<.12?1-t.strength*1.6:r>.86?1+t.strength*.5:1; }
    if (t.pattern==='planks') k=x%16===0?1-t.strength*3:1-t.strength*key(x/16|0,0);
    if (t.pattern==='courses') { const c=y/16|0, xx=(x+(c%2)*16)%N; k=y%16===0||xx%32===0?1-t.strength*2.2:1-t.strength*key(xx/32|0,c); }
    if (t.pattern==='pixel') { const r=R(); k=1+t.strength*((r<.3?-1:r>.75?.55:0)+.5*(key(x/16|0,y/16|0)-.5)); }
    const v=Math.max(0,Math.min(255,k*242)); a.set([v,v,v,255],(y*N+x)*4); }
  const m=new T.DataTexture(a,N,N); m.wrapS=m.wrapT=T.RepeatWrapping; m.magFilter=T.NearestFilter; m.minFilter=T.LinearMipmapLinearFilter; m.generateMipmaps=true; m.anisotropy=4; m.colorSpace=T.SRGBColorSpace; m.needsUpdate=true; return m;
}
// The crowd's clock and mood, shared by every arena; flames, leaves and water use the clock too. The view moves them on each frame.
// uErupt 0 to 1 turns Ember Isle's campfires into pillars of flame, uSince is the seconds since that began.
export const crowd={ uTime:{value:0}, uCheer:{value:0}, uErupt:{value:0}, uSince:{value:99} };
const MOVES={ crowd:['aCrowd',3,crowdData,CROWD_HEAD,CROWD_BODY], motion:['aMotion',2,motionData,MOTION_HEAD,MOTION_BODY] };
// over: uniforms of its own in place of the shared ones. uEye, uMid: where the camera is and where the arena's middle is, for an arena that isn't in the middle of the world. uClear: one that stays off, for whatever isn't at the arena's edge. uSee: a point, and how wide the way from the camera to it is kept clear.
export function buildArena(J, ramp, over={}) {
  const group=new T.Group(), F=J.fog, bins={};
  const fog={ fCol:{value:new T.Color(F.color)}, fD:{value:F.fogDensity/1000}, fH:{value:F.fogHeightFalloff/1000}, fZ:{value:F.location.z}, fS:{value:F.startDistance}, fM:{value:F.fogMaxOpacity} };
  const toon=(hex,map,unlit,moves) => { const m=unlit?new T.MeshBasicMaterial({ color:hex }):new T.MeshToonMaterial({ color:hex, gradientMap:ramp, map }); if (map) m.color.multiplyScalar(1/Math.pow(242/255,2.2));
    if (moves) m.customProgramCacheKey=() => moves+(over.uEye?'eye':'');
    m.onBeforeCompile=s => { Object.assign(s.uniforms,fog,clear,{ uMid:over.uMid||HERE, uSee:over.uSee||NOBODY },over.uClear&&{ uClear:over.uClear }); if (moves) { Object.assign(s.uniforms,crowd,over); const move=MOVES[moves][4]; s.vertexShader=(over.uEye?'uniform vec3 uEye;\n':'')+MOVES[moves][3]+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(over.uEye?move.replaceAll('cameraPosition','uEye'):move)); } s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader=HEAD+s.fragmentShader.replace('void main() {','void main() {\n'+CLEAR).replace('#include <opaque_fragment>','#include <opaque_fragment>\n'+BODY); }; return m; };
  const kind=p => p.crowd?'crowd':p.motion?'motion':'';
  for (const p of J.pieces) if (p.visible) (bins[p.material+'|'+p.castShadow+'|'+kind(p)]??=[]).push(p);
  for (const ps of Object.values(bins)) { const pos=[], nor=[], uv=[], mv=[], moves=kind(ps[0]), mat=J.materials[ps[0].material], tile=mat.texture?.cmPerTile||100;
    for (const p of ps) for (const f of worldPolys(p)) { const n=d3(f.normal), v=f.verts.map(v3), w=f.normal;
      for (let i=1;i<v.length-1;i++) { const c=v[i].clone().sub(v[0]).cross(v[i+1].clone().sub(v[0]));
        for (const k of c.dot(n)<0?[0,i+1,i]:[0,i,i+1]) { pos.push(v[k].x,v[k].y,v[k].z); nor.push(n.x,n.y,n.z); const q=f.verts[k]; if (moves) mv.push(...MOVES[moves][2](p,q));
          if (mat.texture?.world) Math.abs(w[2])>.9?uv.push((q[0]+50)/tile,(q[1]+50)/tile):uv.push((Math.abs(w[0])>.5?q[1]+50:q[0]+50)/tile,q[2]/tile); else uv.push(f.uv[k][0]/tile,f.uv[k][1]/tile); } } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if (moves) g.setAttribute(MOVES[moves][0],new T.Float32BufferAttribute(mv,MOVES[moves][1]));
    const m=new T.Mesh(g,toon(mat.hex,mat.texture?pattern(mat.texture):null,mat.unlit,moves)); m.castShadow=ps[0].castShadow; m.receiveShadow=true; m.matrixAutoUpdate=false; group.add(m); }
  const K=J.sky, sky=new T.Mesh(new T.SphereGeometry(K.radius*S,32,24),new T.ShaderMaterial({ side:T.BackSide, depthWrite:false,
    uniforms:{ a:{value:new T.Color(K.horizonColor)}, b:{value:new T.Color(K.zenithColor)}, m:{value:new T.Color(K.midColor)}, e:{value:new T.Vector4(K.horizonElevation,K.midElevation,K.zenithElevation,K.steps)} },
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;uniform vec3 a,b,m;uniform vec4 e;void main(){float d=degrees(asin(normalize(p).y));float t=d<e.y?.5*clamp((d-e.x)/(e.y-e.x),0.,1.):.5+.5*clamp((d-e.y)/(e.z-e.y),0.,1.);t=floor(t*(e.w-1.)+.5)/(e.w-1.);gl_FragColor=vec4(t<.5?mix(a,m,t*2.):mix(m,b,t*2.-1.),1.);\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder=-1; group.add(sky); return group;
}
