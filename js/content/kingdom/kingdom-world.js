// Draws Kingsbell Road: town-world.js does it, from the areas and the look of the map. Here is what only this map has: Kingsbell Square, and what moves in its Endzone: the drawbridge, the wickets and the doors of the castle.
import * as T from 'three';
import { KINGDOM_MAP, LAND as L } from './kingdom-map.js';
import { drawTown, bodies, flat } from './town-world.js';
import { castle } from './kingdom-endzone-look.js';
import { TRIM } from './town-props.js';
import { FORGET, WORLDS } from '../../definitions/registry.js';
import './kingdom-barriers.js';
import './kingdom-sound.js';
import { Court } from './throne/throne-view.js';
const { ground }=L, D=Math.PI/180, lerp=(a,b,k) => a+(b-a)*k, ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };

// square: the layout of Kingsbell Square.
export function buildKingdom(square, ramp) {
  const W=drawTown(KINGDOM_MAP,square,ramp), { group:G, moving, toon }=W, { add, thing, bell }=W.t, [bx,bz]=L.BOSS.at;
  { const m=flat(castle(W.use('castle'),L),toon({ side:T.DoubleSide })); m.castShadow=true; G.add(m); }
  // ---------- what moves: the drawbridge with its lever and gratings, and the doors ----------
  const B=L.BRIDGE, long=Math.hypot(B.hinge[0]-B.from,B.top-B.hinge[1]), low=-Math.atan2(B.top-B.hinge[1],B.hinge[0]-B.from), leaf=moving([B.hinge[0],B.hinge[1],B.z],() => { for (let i=0;i<12;i++) add('box',[-(i+.5)*long/12,-.16,0],[0,0,0],[long/12-.05,2*B.w+.3,.3],i%2?'plank':'plank2'); for (const e of [-1,1]) { add('box',[-long/2,-.36,e*1.4],[0,0,0],[long,.4,.3],'plank2'); add('box',[-long/2,.95,e*(B.w+.12)],[0,0,0],[long,.14,.16],'plank2',TRIM); for (let i=0;i<7;i++) add('box',[-.3-i*(long-.6)/6,.45,e*(B.w+.12)],[0,0,0],[.18,.18,1.1],'plank2',TRIM); add('cylinder',[-long+.4,.05,e*(B.w+.12)],[0,0,0],[.5,.5,.4],'iron',{ sides:8, trim:true }); } for (const x of [.12,.88]) add('box',[-long*x,.01,0],[0,0,0],[.3,2*B.w+.32,.06],'iron',TRIM); });
  const chains=[-1,1].map(e => { const g=moving([276.4,26,B.z+e*(B.w+.3)],() => add('box',[.5,0,0],[0,0,0],[1,.13,.13],'iron')); return g; });
  const grating=(x, z, w, h, yaw=0) => moving([x,ground(x,z),z],() => { const t=thing([0,0,0],yaw), n=Math.round(w/.5); for (let i=0;i<=n;i++) t('box',[0,h/2,-w/2+i*w/n],[0,0,0],[.14,.14,h],'iron'); for (const u of [.15,.5,.88]) t('box',[0,h*u,0],[0,0,0],[.2,w,.14],'iron'); }), mouth=grating(B.mouth+.2,B.z,4.4,3.4), wickets=[308.1,333.9].map(x => { const g=grating(x,0,4.4,1.5); g.position.y=17; return g; });
  const lever2=moving([L.LEVER2.at[0],ground(...L.LEVER2.at)+.75,L.LEVER2.at[1]],() => { add('box',[0,.65,0],[0,0,0],[.12,.12,1.4],'iron'); add('box',[0,1.4,0],[0,0,0],[.26,.26,.3],'gold'); });
  // The castle's doors: each leaf turns about its outer side. In its own place it runs from there to the middle.
  const Q=L.DOOR, leaves=[-1,1].map(e => moving([Q.x,17,e*Q.half],() => { const t=thing([0,0,0],0), z=u => -e*u, w=Q.long; for (let i=0;i<6;i++) t('box',[0,Q.high/2,z((i+.5)*w/6)],[0,0,0],[Q.thick-.12,w/6-.03,Q.high],i%2?'plank2':'timber'); t('box',[0,Q.high/2,z((Q.half-.01)/2)],[0,0,0],[Q.thick-.2,Q.half-.01,Q.high],'dark'); if (e<0) t('box',[-.36,Q.high/2,z(Q.half)],[0,0,0],[.12,.36,Q.high],'iron'); for (const f of [-1,1]) { for (const u of [.8,3,5.6,7.9]) { t('box',[f*.32,u,z(w/2)],[0,0,0],[.12,w-.06,.42],'iron',TRIM); for (let i=0;i<5;i++) t('box',[f*.40,u,z(.4+i*.85)],[45,0,0],[.12,.2,.2],'gold',TRIM); } t('box',[f*.30,Q.high/2,z(w-.12)],[0,0,0],[.14,.24,Q.high-.1],'iron',TRIM); t('box',[f*.30,Q.high/2,z(.12)],[0,0,0],[.14,.24,Q.high-.1],'iron',TRIM); } const b=thing([0,0,0],180); b('cylinder',[.36,4.3,e*(w/2)],[90,0,0],[2.1,2.1,.1],'gold',{ sides:12, trim:true }); b('cylinder',[.40,4.3,e*(w/2)],[90,0,0],[1.8,1.8,.1],'banner',{ sides:12, trim:true }); bell(b,[.47,4.3,e*(w/2)],1); b('box',[.42,1.95,e*(w-.75)],[45,0,0],[.12,.62,.62],'gold',TRIM); b('box',[.45,1.95,e*(w-.75)],[45,0,0],[.12,.38,.38],'dark',TRIM); }));
  const glow=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({ color:'#FFD98A', transparent:true, opacity:.4, depthWrite:false, side:T.DoubleSide, vertexColors:true, blending:2 })); glow.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(18),3)); glow.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array([1,1,1,1,1,1,0,0,0,1,1,1,0,0,0,0,0,0]),3)); glow.frustumCulled=false; glow.visible=false; glow.userData.air=true; G.add(glow);
  const grit=[...Array(26)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(.025+.012*(i%4),0),new T.MeshBasicMaterial({ color:'#B9B2A4' })); m.visible=false; m.userData.air=true; G.add(m); return m; });

  // ---------- Kingsbell Square, turned so that the castle stands ahead ----------
  // Left out: the plain it had for itself, the two houses in the way of the road to the drawbridge, the two low walls where the wickets are, and the castle's old gate.
  const stays=p => { if (!p.visible||p.group==='field') return false; const x=bx+p.location.y/100, z=bz-p.location.x/100; if (['houses','props'].includes(p.group)&&(x<300.5&&Math.abs(z)<5.4||Math.hypot(x-288.4,z-7.5)<5.6)) return false; if (/LowWall/.test(p.name)&&Math.abs(z)<.5) return false; return !/_(Gate|GateDoor|Curtain)_/.test(p.name)&&!(/_Banner_/.test(p.name)&&p.group==='castle'&&x<370); };
  // The castle's front makes room for its great doors, and the keep and its tower for the hall.
  const fit=p => { if (p.group!=='castle') return p; const x=bx+p.location.y/100, z=p.location.x/100, q={ ...p, location:{ ...p.location }, size:{ ...p.size } }, lift=to => { const top=p.location.z+p.size.z/2; q.size.z=top-to; q.location.z=(top+to)/2; }; if (x<370.6&&x>367&&Math.abs(Math.abs(z)-4.6)<.1) q.location.x=Math.sign(z)*690; else if (x<370&&Math.abs(z)<6&&/Merlon/.test(p.name)) q.location.z+=250; else if (/Keep_/.test(p.name)||/CastleTower/.test(p.name)&&x>376&&Math.abs(z)<12) lift(1300); else if (/_Slit_/.test(p.name)&&x>374&&p.location.z<1400||/_Banner_|_Badge_/.test(p.name)) q.location.z+=x>374?260:0; return q; };
  const town=new T.Group(); town.add(...bodies({ ...square, pieces:square.pieces.filter(stays).map(fit) },ramp,{ uMid:{ value:new T.Vector3(bx,L.BOSS.up,bz) } })); town.position.set(bx,L.BOSS.up,bz); town.rotation.y=Math.PI/2; G.add(town);
  // dt, cam, fired, now: see drawTown. now.after: how far what lies behind the boss is open, see kingdom-endzone.js, or nothing.
  let sunk=0; const frame=(dt, cam, fired, now) => { W.frame(dt,cam,fired,now);
    const af=now.after, k=af?L.bridgeNow(af):0, a=lerp(-Math.PI/2+.05,low,k); leaf.rotation.z=a; lever2.rotation.x=.6-1.2*(af&&af.lift>=0?1-ease(af.lift/.4):af&&af.bridge>=0?ease(af.bridge/.4):0); mouth.position.y=22+3.3*ease((k-.6)/.4); mouth.visible=k<1; sunk+=((af?1:0)-sunk)*(1-Math.exp(-dt*2.5)); wickets.forEach(g => { g.position.y=17-sunk*1.75; g.visible=sunk<.98; });
    chains.forEach((g,i) => { const r=long-.4, tx=B.hinge[0]-Math.cos(a)*r, ty=B.hinge[1]-Math.sin(a)*r, dx=tx-g.position.x, dy=ty-g.position.y; g.rotation.z=Math.atan2(dy,dx); g.children.forEach(m => m.scale.set(Math.hypot(dx,dy),1,1)); });
    const dt_=af?af.doors:-1, w=L.doorAt(dt_), gap=Q.half-Q.long*Math.cos(w); leaves.forEach((g,i) => { g.rotation.y=(i?-1:1)*w; }); glow.visible=w>.012&&dt_<20; if (glow.visible) { const n=Math.min(gap,2.6), y=17.06, X=Q.x-.3, F=Math.min(11,2+gap*5), p=glow.geometry.attributes.position; [[X,y,-n],[X,y,n],[X-F,y,n*2.1],[X,y,-n],[X-F,y,n*2.1],[X-F,y,-n*2.1]].forEach((q,i) => p.setXYZ(i,...q)); p.needsUpdate=true; glow.material.opacity=.42*(1-ease((dt_-15)/5)); }
    grit.forEach((m,i) => { const s=dt_-.9-(i%13)*.55-(i%2)*.2, q=s%2.2; m.visible=dt_>.9&&dt_<13&&s>0&&q<1.3; if (m.visible) m.position.set(Q.x-.75-(i%5)*.12,17+Q.high-4.9*q*q,((i*37%80)/80-.5)*2*Q.half); }); };
  return { group:G, frame, haze:W.haze, floor:W.floor }; }

// For the view: how this level is drawn, out of the models of its arenas (by name, see data on its card). Its barriers and sounds come along with it. play: what is drawn of the scenes that only this level has, see throne-view.js.
FORGET.kingdom=L.forget;
WORLDS.kingdom=(M, ramp) => ({ ...buildKingdom(M.kingdom,ramp), play:Court });
