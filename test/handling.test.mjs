// How everybody's arms and fists are placed (handling.js), step 2c-2 of the plan for weapon handling, approved by Clarence, 31 Dec 2026: one place for all, and its rules, which are switched on one by one (2c-3).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(name,context,next) => name==='three'?{ url:${JSON.stringify(new URL('../vendor/three.min.js',import.meta.url).href)}, shortCircuit:true }:next(name,context);`));
import { HANDLING, clear, stretch } from '../js/handling.js'; import { needAll } from '../js/catalog.js'; import { ARMS, loadWeapons } from '../js/sim.js'; import { samplePose, EXTRA } from '../js/moves.js';
const { solve, NECK, WRIST }=await import('../js/pose.js'), { Vector3 }=await import('three'); loadWeapons(); await needAll();
const BIG=['boss','orc','paladin','shogun','bullhorn','mounted','sumo','scoutmaster','witch','archer','wizard','troll','chieftain','grandwizard'], len=(a, b) => Math.hypot(...a.map((v,i) => v-b[i]));

test('handling: the rule for the neck is on, the others wait until Clarence has seen their clips', () => { assert.equal(HANDLING.neck.on,true); assert.equal(HANDLING.arm.on,false); assert.equal(stretch(1,.99),.99); const v=[0,0,.01]; assert.equal(clear(v,[0,0,0],1,0),v); });
test('handling: a fist is led round the neck gently: never nearer than the rule says, and no jump anywhere on the way', () => { const { near, soft }=HANDLING.neck; let was=near;
  for (let d=0;d<=.7;d+=.001) { const to=len(clear([0,0,d],[0,0,0],1),[0,0,0]); assert.ok(to>=near-1e-9,d); assert.ok(to>=was-1e-9&&to-was<=.0011,`${d}: ${was} to ${to}`); was=to; if (d>near+soft) assert.ok(Math.abs(to-d)<1e-9); } });
test('handling: the arms of every big enemy go through the shared function', () => { for (const f of fs.readdirSync(new URL('../js/',import.meta.url)).filter(f => /-moves\.js$/.test(f))) { const code=fs.readFileSync(new URL('../js/'+f,import.meta.url),'utf8'); assert.ok(!/L\['(arm|fore)_'\+s\]=/.test(code),`${f} places an arm by itself: use arm in body.js`); } });
// A pose is by the rules in full where its `led` is 1: away from every blow.
test('handling: no big enemy brings a hand near his neck, and none lets go of his weapon', async () => {
  for (const id of BIG) { const M=await import(`../js/${id}-moves.js`), S=M.BODY, fore=S.fore+(S.fist||0), arm=(S.upper?.length?S.arm:S.upper)+fore, all=M[Object.keys(M).find(k => /_MOVES$/.test(k))]; let n=0;
    for (const [k,m] of Object.entries(all)) for (let i=0;i<=15;i++) { const q=M.bossPose(m,m.total*i/15), L=M.bossBones(q); n++; if (m.hits?.length) assert.ok(q.led>=0&&q.led<=1,`${id} ${k}: a pose without led`); if ((q.led??1)===1) for (const s of ['r','l']) { if (s==='l'&&((q.hold?.[2]??1)<1||(q.two??1)<1||(q.g??1)<1)) continue; // this hand is free
        const f=L['fore_'+s]; assert.ok(len(f.at.map((v,j) => v+f.y[j]*fore),L.head.at)>=(HANDLING.neck.near-.02)*arm,`${id} ${k} ${s}`); }
      if (M.bossStretch&&!['boss','sumo','witch','scoutmaster'].includes(id)) assert.ok(M.bossStretch(q)<.03,`${id} ${k}: a fist ${M.bossStretch(q)} m off his weapon`); } assert.ok(n>=40,id); } });
const small=(clip, t) => { const q=samplePose(clip,t), r=q.root||0; q.fr[2]-=r; q.fl[2]-=r; q.root=0; if (q.go) q.go=[0,0,0]; return q; };
test('handling: the same rule holds for every small fighter', () => { let n=0; for (const id in ARMS) for (const [k,m] of Object.entries(ARMS[id].M)) { const c=EXTRA[m.clip]; if (!c?.total||m.punch) continue;
  for (let i=0;i<=12;i++) { const q=small(m.clip,c.total*i/12); if (q.led<1) continue; const B=solve(q), at=(p, b) => new Vector3(...p).applyMatrix4(b).toArray(); n++; assert.ok(len(at(WRIST,B.hand_r),at(NECK,B.neck_01))>=(HANDLING.neck.near-.02)*59.4,`${id} ${k}`); } } assert.ok(n>500); });
test('handling: no rule moves a weapon while a blow lands: when it hits, and where, is as it is drawn', async () => { const off=run => { const { neck }=HANDLING; neck.on=false; try { return run(); } finally { neck.on=true; } }; let n=0;
  for (const id in ARMS) for (const [k,m] of Object.entries(ARMS[id].M)) { if (!EXTRA[m.clip]) continue; for (const t of [m.hit,(m.hit+m.end)/2,m.end]) { const w=() => solve(small(m.clip,t*m.speed)).w.elements; assert.deepEqual([...w()],[...off(w)],`${id} ${k}`); n++; } }
  for (const id of BIG) { const M=await import(`../js/${id}-moves.js`), all=M[Object.keys(M).find(k => /_MOVES$/.test(k))]; for (const [k,m] of Object.entries(all)) for (const h of m.hits||[]) for (const t of [h.at,h.end??h.at]) { const w=() => M.bossSticks(M.bossPose(m,t)); assert.deepEqual(w(),off(w),`${id} ${k}`); n++; } }
  assert.ok(n>500); });
