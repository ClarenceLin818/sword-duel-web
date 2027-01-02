// Finds every line on the way to a boss that stops the player though nothing stands there, and writes <level>-barriers.js, which God mode draws. Run it again after changing the land: node tools/barriers.mjs, or for some levels only: node tools/barriers.mjs kingdom
// It walks over the whole level from where one begins, half a metre at a time, by the same rules as keep in js/engines/island.js. Trees, rocks and huts are left out, because everyone sees those. So are ledges, because a player walks off them.
import fs from 'node:fs';
import * as ISLE from '../js/content/isle/island-map.js';
import { CANYON as CANYON_MAP } from '../js/content/canyon/canyon-map.js';
import { LAND as KINGDOM } from '../js/content/kingdom/kingdom-map.js';
import * as CASTLE from '../js/content/castle/samurai-map.js';
import { over, rimmed } from '../js/rules/edges.js'; import { urlOf } from './scripts.mjs';
const CANYON=CANYON_MAP.land, H=.5, LEAST=6, PIECE=1.5, NEAR=.07; // H: between two places, in metres. LEAST: smaller steep patches are left out, in places. PIECE: the longest straight piece, so that a line follows the ground. NEAR: how far a line may be from what was found
const LANDS={ isle:{ land:ISLE, bars:ISLE.bars, ground:ISLE.ground, open:(x,z) => ISLE.open(x,z,true), from:ISLE.at(...ISLE.SPAWN.at), x:[-12,204], z:[-24,97] }, canyon:{ land:CANYON, bars:(x,z,y) => CANYON.bars(x,z,y,true), ground:CANYON.ground, open:(x,z) => CANYON.open(x,z,true,true), from:CANYON.at(...CANYON.SPAWN.at), x:[-8,228], z:[-52,40] },
  kingdom:{ land:KINGDOM, walled:true, bars:(x,z,y) => KINGDOM.bars(x,z,y,true), ground:KINGDOM.ground, open:(x,z) => KINGDOM.open(x,z,true,true), from:KINGDOM.at(...KINGDOM.SPAWN.at), x:[-8,264], z:[-32,50] },
  castle:{ land:CASTLE, bars:(x,z,y) => CASTLE.bars(x,z,y,true,99), ground:CASTLE.ground, open:(x,z) => CASTLE.open(x,z,true,true,99), from:CASTLE.at(...CASTLE.SPAWN.at), x:[-16,350], z:[-130,40] } }; // walled: a wall stands along every way, so nobody falls off one

export function trace({ land, walled, bars, ground, open:bare, from, x:[X0,X1], z:[Z0,Z1] }) {
  const open=(x,z) => bare(x,z)||!walled&&rimmed(land,bare,bars,x,z,2), W=(X1-X0)/H+1, D=(Z1-Z0)/H+1, N=W*D, px=i => X0+i*H, pz=j => Z0+j*H, rises=(x,z,a) => Math.abs(ground(x+Math.sin(a)*.45,z+Math.cos(a)*.45)-ground(x,z))>.75, steep=(x,z) => [...Array(8)].some((_,k) => rises(x,z,k*Math.PI/4));
  // How far one gets from x, z towards a, up to d metres.
  const walk=(x, z, a, d) => { const n=Math.ceil(d/.05-1e-9), s=Math.sin(a), c=Math.cos(a); let y=ground(x,z); for (let m=1;m<=n;m++) { const X=x+s*d*m/n, Z=z+c*d*m/n; if (!open(X,Z)||rises(X,Z,a)||Math.abs(ground(X,Z)-y)>=.4) return d*(m-.5)/n; y=ground(X,Z); } return d; };
  const been=new Uint8Array(N), hill=new Uint8Array(N), start=[Math.round((from[0]-X0)/H),Math.round((from[1]-Z0)/H)], todo=[start]; been[start[1]*W+start[0]]=1;
  while (todo.length) { const [i,j]=todo.pop(); for (let k=0;k<8;k++) { const a=k*Math.PI/4, u=i+Math.round(Math.sin(a)), v=j+Math.round(Math.cos(a)); if (u<1||v<1||u>=W-1||v>=D-1||been[v*W+u]) continue; const d=H*(k%2?Math.SQRT2:1); if (walk(px(i),pz(j),a,d)===d) { been[v*W+u]=1; todo.push([u,v]); } } }
  for (let j=0;j<D;j++) for (let i=0;i<W;i++) if (been[j*W+i]&&steep(px(i),pz(j))) hill[j*W+i]=1;
  const known=new Uint8Array(N); for (let s=0;s<N;s++) if (hill[s]&&!known[s]) { const all=[s]; known[s]=1; for (const p of all) for (const q of [p-1,p+1,p-W,p+W]) if (hill[q]&&!known[q]) { known[q]=1; all.push(q); } if (all.length<LEAST) for (const p of all) hill[p]=0; }
  // The line around every place where is says yes. cross: how far from the place inside it lies, on the way to the one outside.
  const outline=(is, cross) => {
    const at=new Map(), link=new Map(), key=(p,q) => p<q?p+'_'+q:q+'_'+p, point=(p,q) => { const k=key(p,q); if (!at.has(k)) { const [a,b]=is(p)?[p,q]:[q,p], i=a%W, j=(a-i)/W, u=b%W-i, v=(b-b%W)/W-j, d=cross(px(i),pz(j),Math.atan2(u,v)); at.set(k,[px(i)+u*d,pz(j)+v*d]); } return k; };
    const join=(a,b) => { for (const [p,q] of [[a,b],[b,a]]) link.has(p)?link.get(p).push(q):link.set(p,[q]); };
    for (let j=0;j<D-1;j++) for (let i=0;i<W-1;i++) { const c=[j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i], on=c.map(is), cut=[0,1,2,3].filter(k => on[k]!==on[(k+1)%4]).map(k => point(c[k],c[(k+1)%4])); if (cut.length===2) join(...cut); else if (cut.length===4) { on[0]?(join(cut[0],cut[1]),join(cut[2],cut[3])):(join(cut[3],cut[0]),join(cut[1],cut[2])); } }
    const lines=[], cutOff=(a,b) => { link.set(a,link.get(a).filter(q => q!==b)); link.set(b,link.get(b).filter(q => q!==a)); };
    for (const s of link.keys()) while (link.get(s).length) { const line=[at.get(s)]; let p=s; while (link.get(p).length) { const q=link.get(p)[0]; cutOff(p,q); line.push(at.get(q)); p=q; } lines.push(line); }
    return lines; };
  // Leaves out every point that the line hardly needs.
  const thin=l => { if (l.length<3) return l; const [a,b]=[l[0],l.at(-1)], dx=b[0]-a[0], dz=b[1]-a[1], n=Math.hypot(dx,dz); let far=0, at=0; l.forEach(([x,z],i) => { const d=n<1e-6?Math.hypot(x-a[0],z-a[1]):Math.abs((x-a[0])*dz-(z-a[1])*dx)/n; if (d>far) { far=d; at=i; } }); return far<NEAR&&n<PIECE?[a,b]:at?[...thin(l.slice(0,at+1)),...thin(l.slice(at)).slice(1)]:[...thin(l.slice(0,(l.length>>1)+1)),...thin(l.slice(l.length>>1)).slice(1)]; };
  const done=lines => lines.map(l => thin(l).flatMap(([x,z]) => [x,ground(x,z),z].map(v => +v.toFixed(2))));
  // Only where nobody falls: where one step more from x, z, d metres towards a, goes over a ledge, the line has a gap.
  const ledges=new Set(), stops=(x,z,a) => { const d=walk(x,z,a,H), s=Math.sin(a), c=Math.cos(a), at=r => [x+s*r,z+c*r], y=ground(...at(Math.max(0,d-.03))); if (!walled&&[.03,.08].some(e => over(land,bars,...at(d+e),a,y))) ledges.add((x+s*d)+'_'+(z+c*d)); return d; };
  const parts=lines => lines.flatMap(l => { const all=[]; let now=[]; const falls=([x,z]) => ledges.has(x+'_'+z); l.forEach((p,i) => { if (i&&falls(p)&&falls(l[i-1])) { if (now.length>1) all.push(now); now=[]; } now.push(p); }); if (now.length>1) all.push(now); return all; });
  const half=(x, z, a) => { let lo=0, hi=H; for (let n=0;n<6;n++) { const m=(lo+hi)/2; if (steep(x+Math.sin(a)*m,z+Math.cos(a)*m)) lo=m; else hi=m; } const s=Math.sin(a), c=Math.cos(a); if (ground(x+s*(hi-.3),z+c*(hi-.3))<ground(x+s*(hi+.1),z+c*(hi+.1))-.1) ledges.add((x+s*hi)+'_'+(z+c*hi)); return hi; }; // from above one slides down it
  return { edge:done(parts(outline(p => !!been[p],stops))), hill:done(parts(outline(p => !!hill[p],half))) }; }

// only: which levels, if not all.
export const found=(...only) => Object.fromEntries(Object.entries(LANDS).filter(([id]) => !only.length||only.includes(id)).map(([id,L]) => [id,trace(L)]));
if (import.meta.url===`file://${process.argv[1]}`) {
  const all=found(...process.argv.slice(2)), rows=l => `[\n${l.map(x => JSON.stringify(x)).join(',\n')}]`, FILES={ isle:'island', canyon:'canyon', kingdom:'kingdom', castle:'samurai' }; // the first word of each level's files
  for (const [id,{ edge, hill }] of Object.entries(all)) { const file=urlOf(FILES[id]+'-barriers'), where=/stopped (?:in|on|along) (.*?) though/; const name=fs.existsSync(file)?where.exec(fs.readFileSync(file,'utf8'))?.[0]||`stopped in ${id} though`:`stopped in ${id} though`;
    fs.writeFileSync(file,`// Where the player is ${name} nothing stands there. Made by tools/barriers.mjs from the land, so change it there.\n// Lines of points, x, y and z in metres one after another. edge: nobody gets past it. hill: too steep to walk up, only at a slant. Whoever walks down it slides.\nimport { LINES } from '../../definitions/registry.js';\nLINES.${id}={ edge:${rows(edge)},\nhill:${rows(hill)} };\n`); }
  for (const [id,l] of Object.entries(all)) console.log(id,Object.entries(l).map(([k,v]) => `${k}: ${v.length} lines, ${v.reduce((n,x) => n+x.length/3,0)} points`).join('; ')); }
