import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PICTURES, MINI, places, whereIs, turned, laid } from '../js/level-map.js';
import { LANDS } from '../js/lands.js';
import { DEFAULT_KEYS } from '../js/input.js';
import { loadWeapons } from '../js/sim.js'; loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const near=(a, b) => assert.ok(Math.abs(a-b)<1e-9,`${a} is not ${b}`), sims=LANDS.map(L => { const sim=new L.Sim({ seed:1, players:2 }); sim.begin([0,0]); return [L,sim]; });
test('every place and everybody at the start is on the picture of the level', () => { for (const [L,sim] of sims) {
  const P=PICTURES[L.id]; assert.ok(fs.existsSync(new URL(`../img/level-${L.id}.jpg`,import.meta.url))); assert.equal(places(L,sim.land).length,3+sim.land.FIRES.length);
  for (const p of [...places(L,sim.land),...sim.s.f]) assert.ok(p.x>P.x&&p.x<P.x+P.w&&p.z>P.z&&p.z<P.z+P.h,L.id); } });
test('what the player looks at is at the top of the minimap, and what is at their right hand is at the right', () => {
  const me={ x:5, z:7 }; for (const dir of [0,1,2.5,-2]) { const ahead=turned({ x:5+Math.sin(dir)*10, z:7+Math.cos(dir)*10 },me,dir); near(ahead.right,0); near(ahead.down,-10); assert.ok(!ahead.rim); }
  const right=turned({ x:15, z:7 },me,Math.PI); near(right.right,10); near(right.down,0); // looking towards smaller z, larger x is at the right
  const far=turned({ x:5, z:207 },me,0); near(far.down,-MINI.sees); assert.ok(far.rim); });
test('the big map shows the whole level on a wide screen, and the player on a narrow one', () => { for (const P of Object.values(PICTURES)) {
  const a=laid(P,1200,480,{ x:0, z:0 }); assert.ok(a.left>=0&&a.top>=0&&P.w*a.k<=1200.001&&P.h*a.k<=480.001); for (const x of [P.x,P.x+P.w/2,P.x+P.w]) { const b=laid(P,350,600,{ x, z:P.z+9 }), X=b.left+(x-P.x)*b.k; assert.ok(b.k>350/P.w&&X>=-.001&&X<=350.001); } } });
test('during the shot the map follows the flight to the boss', () => { for (const [,sim] of sims) { const land=sim.land, S=land.SHOT, f=t => whereIs(land,{ x:1, z:2, face:3, shot:t }); assert.deepEqual(f(-1),{ x:1, z:2, face:3 }); assert.equal(f(S.load/2).x,1); near(f(S.load+S.fly).x,S.to[0]); near(f(S.load+S.fly).z,S.to[2]); } });
test('M and the controller’s View button are free for the map', () => { assert.deepEqual(DEFAULT_KEYS.Map,['M','View']); for (const k in DEFAULT_KEYS) if (k!=='Map') assert.ok(!DEFAULT_KEYS[k].includes('M')&&!DEFAULT_KEYS[k].includes('View')); });
