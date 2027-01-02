import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { MAP_PICTURES, MINIMAP_RULES, namedPlaces, placeOfFighter, placeOnMinimap, mapLayout, moveMap, ZOOM_RULES } from '../js/drawing/level-map.js';
import { barrierLinesOf } from '../js/engines/barrier-lines.js';
import { PLAYABLE_LEVELS } from '../js/engines/boss-levels.js';
import { DEFAULT_KEYS } from '../js/app/input.js';
import { loadWeapons } from '../js/rules/sim.js';
import { urlOf } from '../tools/scripts.mjs'; import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts(); for (const id of ['isle','canyon','kingdom','castle']) await import(urlOf(id+'-barriers')); loadWeapons();
const near=(a, b) => assert.ok(Math.abs(a-b)<1e-9,`${a} is not ${b}`), sims=PLAYABLE_LEVELS.map(L => { const sim=new L.Sim({ seed:1, players:2 }); sim.begin([0,0]); return [L,sim]; });
test('every place and everybody at the start is on the picture of the level', () => { for (const [L,sim] of sims) {
  const P=MAP_PICTURES[L.id]; assert.ok(fs.existsSync(new URL(`../img/level-${L.id}.jpg`,import.meta.url))); assert.equal(namedPlaces(L,sim.land).length,3);
  for (const p of [...namedPlaces(L,sim.land),...sim.state.fighters]) assert.ok(p.x>P.x&&p.x<P.x+P.w&&p.z>P.z&&p.z<P.z+P.h,L.id); } });
test('what the player looks at is at the top of the minimap, and what is at their right hand is at the right', () => {
  const me={ x:5, z:7 }; for (const dir of [0,1,2.5,-2]) { const ahead=placeOnMinimap({ x:5+Math.sin(dir)*10, z:7+Math.cos(dir)*10 },me,dir); near(ahead.right,0); near(ahead.down,-10); assert.ok(!ahead.rim); }
  const right=placeOnMinimap({ x:15, z:7 },me,Math.PI); near(right.right,10); near(right.down,0); // looking towards smaller z, larger x is at the right
  const far=placeOnMinimap({ x:5, z:207 },me,0); near(far.down,-MINIMAP_RULES.sees); assert.ok(far.rim); });
test('the big map shows the whole level on a wide screen, and the player on a narrow one', () => { for (const P of Object.values(MAP_PICTURES)) {
  const a=mapLayout(P,1200,480,{ x:0, z:0 }); assert.ok(a.left>=0&&a.top>=0&&P.w*a.k<=1200.001&&P.h*a.k<=480.001); for (const x of [P.x,P.x+P.w/2,P.x+P.w]) { const b=mapLayout(P,350,600,{ x, z:P.z+9 }), X=b.left+(x-P.x)*b.k; assert.ok(b.k>350/P.w&&X>=-.001&&X<=350.001); } } });
test('zooming keeps the place under the mouse where it is, dragging moves it along, and neither leaves the picture', () => { for (const P of Object.values(MAP_PICTURES)) {
  const W=1200, H=480, me={ x:P.x+9, z:P.z+9 }, under=(look,x,y) => { const a=mapLayout(P,W,H,me,look); return [P.x+(x-a.left)/a.k,P.z+(y-a.top)/a.k]; }; let look=moveMap(P,W,H,me,{ zoom:1 },600,240,0,0,3); const was=under(look,500,200);
  const near2=(a,b) => a.forEach((v,i) => near(v,b[i])); look=moveMap(P,W,H,me,look,500,200,0,0,1.2); near2(under(look,500,200),was); look=moveMap(P,W,H,me,look,500,200,40,-30); near2(under(look,540,170),was);
  look=moveMap(P,W,H,me,look,0,0,1e5,1e5); const a=mapLayout(P,W,H,me,look); near(a.left,0); near(a.top,0); for (let n=0;n<20;n++) look=moveMap(P,W,H,me,look,9,9,0,0,2); assert.equal(look.zoom,ZOOM_RULES.most); for (let n=0;n<20;n++) look=moveMap(P,W,H,me,look,9,9,0,0,.5); assert.deepEqual(mapLayout(P,W,H,me,look),mapLayout(P,W,H,me)); } });
test('during the shot the map follows the flight to the boss', () => { for (const [,sim] of sims) { const land=sim.land, S=land.SHOT, f=t => placeOfFighter(land,{ x:1, z:2, facing:3, cannonTime:t }); assert.deepEqual(f(-1),{ x:1, z:2, face:3 }); if (!S) continue; // one walks in there
  assert.equal(f(S.load/2).x,1); near(f(S.load+S.fly).x,S.to[0]); near(f(S.load+S.fly).z,S.to[2]); } });
test('M and the controller’s View button are free for the map', () => { assert.deepEqual(DEFAULT_KEYS.Map,['M','View']); for (const k in DEFAULT_KEYS) if (k!=='Map') assert.ok(!DEFAULT_KEYS[k].includes('M')&&!DEFAULT_KEYS[k].includes('View')); });
test('the barriers that God mode shows are all on the picture', () => { for (const [L,sim] of sims) { const P=MAP_PICTURES[L.id], { edge, hill }=barrierLinesOf(L.id,sim.land); assert.ok(edge.length>1&&hill.length);
  for (const l of [...edge,...hill]) for (let i=0;i<l.length;i+=3) assert.ok(l[i]>P.x&&l[i]<P.x+P.w&&l[i+2]>P.z&&l[i+2]<P.z+P.h,`${L.id} ${l[i]} ${l[i+2]}`); } });
