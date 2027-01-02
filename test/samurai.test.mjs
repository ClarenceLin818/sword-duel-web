// The Samurai: a step above the Scout, three cuts, a block and a parry, and a sword that goes in and out of its scabbard.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons } from '../js/rules/sim.js';
import { SCOUT } from '../js/content/isle/scout/scout.js'; import { SAMURAI } from '../js/content/castle/samurai/samurai.js'; import { guardPose, sheathedPose } from '../js/content/castle/samurai/samurai-moves.js'; import { mobById } from '../js/engines/mobs.js'; import { MOVE_SETS } from '../js/definitions/moves.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();

test('he has more health, posture and damage than the Scout', () => { for (const k of ['health','posture']) assert.ok(SAMURAI[k]>SCOUT[k]); SAMURAI.damage.forEach((d,i) => assert.ok(d>SCOUT.damage[i])); });
test('at ease the sword is in its scabbard, on guard it is not, and it gets there without a jump', () => {
  const W=MOVE_SETS.samurai, rest=W.walkPose(.2,0,1.3,1), S=sheathedPose(rest); for (const c of ['g','d']) rest[c].forEach((v,i) => assert.ok(Math.abs(v-S[c][i])<1e-9)); W.walkPose(0,0,0,0).g.forEach((v,i) => assert.ok(Math.abs(v-guardPose.g[i])<1e-9));
  let was=null; for (let r=0;r<=1.0001;r+=.005) { const q=W.walkPose(0,0,0,Math.min(1,r)); if (was) assert.ok(Math.hypot(...q.g.map((v,i) => v-was.g[i]))<.02,`${r}`); assert.ok(Math.hypot(...q.d)>.3); was=q; } });
