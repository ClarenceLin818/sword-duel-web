// covers: js/rules/ledges.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { due } from './due.js';
import { loadWeapons } from '../js/rules/sim.js';
import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
import { BARRIER_LINES as BARRIERS } from '../js/definitions/registry.js'; for (const id of ['isle','canyon','kingdom','castle']) await import(urlOf(id+'-barriers'));
import { found } from '../tools/barriers.mjs';
import { urlOf } from '../tools/scripts.mjs'; import { fetchAllScripts, LEVELS } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const game=Sim => { const g=new Sim({ seed:4, god:true }); g.begin([0]); if (g.state.leverTime!==undefined) g.state.leverTime=9; return g; };
const pieces=lines => lines.flatMap(l => { const all=[]; for (let i=3;i<l.length;i+=3) all.push([l[i-3],l[i-1],l[i],l[i+2]]); return all; });
const crosses=([ax,az,bx,bz], x, z, X, Z) => { const s=(px,pz,qx,qz,rx,rz) => (qx-px)*(rz-pz)-(qz-pz)*(rx-px); return s(ax,az,bx,bz,x,z)*s(ax,az,bx,bz,X,Z)<0&&s(x,z,X,Z,ax,az)*s(x,z,X,Z,bx,bz)<0; };
const away=([ax,az,bx,bz], x, z) => { const dx=bx-ax, dz=bz-az, t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))); return Math.hypot(x-ax-dx*t,z-az-dz*t); };
// One step of the player, as the rules move them.
const step=(g, a, d, own=false) => { const p=g.p; p.holdsDirection=own; p.velocityX=own?Math.sin(a)*5:0; p.velocityZ=own?Math.cos(a)*5:0; p.x+=Math.sin(a)*d; p.z+=Math.cos(a)*d; g.keep(p); };

for (const id of LEVELS.map(l => l.id)) test(`barriers, ${id}: the drawn lines are those of the land as it is now`,due(id,'barriers','edges'),() => { const now=found(id)[id]; assert.ok(now.edge.length); assert.equal(JSON.stringify(now),JSON.stringify(BARRIERS[id])); });
for (const [id,Sim] of [['isle',IslandSim],['canyon',CanyonSim],['kingdom',KingdomSim],['castle',CastleSim]]) test(`barriers, ${id}: nobody gets past a purple wall, and there is a wall wherever someone is stopped and nothing stands there`,due(id,'barrier-lines','edges'),() => {
  const g=game(Sim), p=g.p, edge=pieces(BARRIERS[id].edge), hill=pieces(BARRIERS[id].hill), gaps=BARRIERS[id].edge.filter(l => Math.hypot(l[0]-l.at(-3),l[2]-l.at(-1))>.01).flatMap(l => [[l[0],l[2]],[l.at(-3),l.at(-1)]]), // where a ledge begins, a line ends
     from=g.land.MOBS.slice(0,-1).map(m => g.land.at(...m.at)), open=(x,z,bare) => id==='isle'?g.land.open(x,z,bare):g.land.open(x,z,true,bare); let seed=7, met=0, past=0; const rnd=() => (seed=(seed*16807)%2147483647)/2147483647, none=[];
  for (let n=0;n<(id==='isle'?400:160);n++) { const [x,z]=from[n%from.length]; Object.assign(p,{ x, z, lastX:x, lastZ:z }); const a=rnd()*2*Math.PI, near=l => l.filter(w => away(w,x,z)<32), E=near(edge), all=[...E,...near(hill)]; let out=false;
    for (let k=0;k<200;k++) { const X=p.x, Z=p.z; step(g,a,.15,true); if (p.overLedges) { Object.assign(p,{ state:'free', overLedges:false, walkedOff:false, airTime:-1, diveStart:-1 }); break; } // off a ledge
      if (E.filter(w => crosses(w,X,Z,p.x,p.z)).length%2) out=!out; if (gaps.some(([u,v]) => Math.hypot(u-p.x,v-p.z)<1.5)) out=false; if (out) past=Math.max(past,Math.min(...E.map(w => away(w,p.x,p.z))));
      if (p.x===X&&p.z===Z) { met++; const u=X+Math.sin(a)*.15, v=Z+Math.cos(a)*.15, thing=!open(u,v)&&open(u,v,true), gap=Math.min(...all.map(w => away(w,X,Z))); if (!thing&&gap>.9) none.push([X.toFixed(1),Z.toFixed(1),gap.toFixed(2)].join()); break; } } }
  assert.ok(met>40,`only ${met} stopped`); assert.ok(past<1.3,`${past} m past a wall`); assert.ok(none.length<=met*.02,`no wall at ${none.join(' ')}`); });

test('barriers: at the top of Scout Island’s cliffs whoever is pushed stays at the top, whichever way', () => {
  const g=game(IslandSim), { ground, open, at, CANNON }=g.land, p=g.p, [cx,cz]=at(...CANNON.at), put=(x,z) => Object.assign(p,{ x, z, lastX:x, lastZ:z });
  for (let n=0;n<96;n++) { const a=n*Math.PI/48; if (Math.sin(a)<.2) continue; put(cx,cz+8); for (let k=0;k<260;k++) step(g,a,.1); assert.ok(ground(p.x,p.z)>20,`${a}: down to ${ground(p.x,p.z)} at ${p.x}, ${p.z}`); const x=p.x, z=p.z; let most=0; for (let e=0;e<8&&most<1;e++) { put(x,z); for (let k=0;k<20&&!p.overLedges;k++) step(g,a+Math.PI+e*Math.PI/4,.1,true); most=p.overLedges?9:Math.hypot(p.x-x,p.z-z); Object.assign(p,{ state:'free', overLedges:false, walkedOff:false, airTime:-1, diveStart:-1 }); } assert.ok(most>1,`stuck at ${x}, ${z}`); }
  assert.ok(!open(198.6,31)); assert.ok(open(197.2,31)); });
test('barriers: in Orc Canyon nothing but the rock, a fence or a drop stops the player beside the ways', () => {
  const g=game(CanyonSim), { ground, open, PADS, WAYS }=g.land; for (const [x,z] of [[78.6,4.5],[78.4,9],[163.5,-11],[167,-11.8],[176,-12]]) assert.ok(open(x,z,true),`${x}, ${z}`);
  let far=0, all=0; for (const W of WAYS) for (let i=1;i<W.p.length;i++) { const [ax,az]=W.p[i-1], [bx,bz]=W.p[i], l=Math.hypot(bx-ax,bz-az), nx=-(bz-az)/l, nz=(bx-ax)/l; for (let u=.5;u<l;u+=.5) for (const e of [1,-1]) { let d=0; const at=q => [ax+(bx-ax)*u/l+nx*e*q,az+(bz-az)*u/l+nz*e*q]; while (d<9&&open(...at(d),true,true)) d+=.05; if (d<W.w-.4||d>=9) continue; all++; const y=ground(...at(d-.05)), rise=Math.max(...[.4,.8,1.2].map(q => Math.abs(ground(...at(d-.05+q))-y))); if (rise<.35&&open(...at(d+1.4),true,true)===false) far++; } }
  assert.ok(all>300); assert.ok(far<all*.1,`${far} of ${all} stopped on level ground`); });
test('barriers: while the gates are shut nobody gets round them into the shortcut', () => {
  const { ground, open }=game(CanyonSim).land, H=.25, seen=new Set(), key=(i,j) => i*1000+j, todo=[[24,0]]; while (todo.length) { const [i,j]=todo.pop(); for (let u=-1;u<2;u++) for (let v=-1;v<2;v++) { const k=key(i+u,j+v), x=(i+u)*H, z=(j+v)*H; if (seen.has(k)||!open(x,z,false,true)||Math.abs(ground(x,z)-ground(i*H,j*H))>.6) continue; seen.add(k); todo.push([i+u,j+v]); } }
  for (const [x,z] of [[95,-13.5],[118,-31],[205,0],[184,-20]]) assert.ok(seen.has(key(Math.round(x/H),Math.round(z/H))),`${x}, ${z}`); assert.ok(!seen.has(key(110/H,24.5/H))); assert.ok(!seen.has(key(140/H,26.5/H))); });
test('barriers: over the strips in front of the ledges nobody gets past the shut gates either',due('canyon'), () => {
  const g=new CanyonSim({ seed:4 }); g.begin([0]); const { ground }=g.land, H=.5, seen=new Set(), key=(i,j) => i*1000+j, todo=[[12,0]]; while (todo.length) { const [i,j]=todo.pop(); for (let u=-1;u<2;u++) for (let v=-1;v<2;v++) { const k=key(i+u,j+v), x=(i+u)*H, z=(j+v)*H; if (seen.has(k)||x>228||!g.bears(x,z)||!g.bears(x-u*H/2,z-v*H/2)||Math.abs(ground(x,z)-ground(i*H,j*H))>1) continue; seen.add(k); todo.push([i+u,j+v]); } }
  assert.ok(seen.has(key(410,0)),'the way itself is open'); assert.ok(!seen.has(key(220,49))); assert.ok(!seen.has(key(280,53))); });
