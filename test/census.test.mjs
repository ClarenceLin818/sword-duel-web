import test from 'node:test'; import assert from 'node:assert/strict';
import { census, counts } from '../tools/census.mjs'; import { seen, STRIPS } from '../js/attack-types.js';
// The census of weapon handling and hits (step 2c-1, approved by Clarence, 31 Dec 2026): for each rule and each character, how many of his attacks miss it today. A limit may only ever go down.
// Who isn't listed has 0, so a new character starts clean. `npm run census` says which attacks they are, `node tools/census.mjs --limits` prints this table. Floor hits have their limits in fair.test.mjs.
// npm run test:quick picks this file when one of these changes: js/handling.js js/pose.js js/moves.js js/body.js js/sim.js js/boss.js js/weapon-classes.js js/weapons.js js/boss-moves.js js/paladin-moves.js js/orc-moves.js js/shogun-moves.js
// js/witch-moves.js js/scoutmaster-moves.js js/chieftain-moves.js js/troll-moves.js js/hunter-moves.js js/bullhorn-moves.js js/wizard-moves.js js/grandwizard-moves.js js/mounted-moves.js js/archer-moves.js js/sumo-moves.js
const LIMITS={
  // 20, was 53: the rule for the neck is on since 31 Dec 2026 (handling.js). These hands are near the neck at the blow itself, where no rule may move a weapon: to be drawn anew by hand.
  neck:{depraved:2,longbill:2,broadwing:1,troll:3,chieftain:4,hatamoto:3,orcaxe:1,peasant:2,sergeant:2},
  bent:{chieftain:7,grandwizard:3,archer:3,mounted:4,troll:3,scoutmaster:1,longbill:1,toast:5,broadwing:1,paladin:4,depraved:2,witch:4,wizard:2,sumo:1,orcaxe:1,sergeant:4,quillblade:1,knight:1,orc:1},
  locked:{sumo:2,chieftain:5,troll:2,archer:2,grandwizard:2,wizard:1,scoutmaster:3,witch:6,paladin:6,shogun:19},
  // chieftain 3, was 2, while the Troll went from 4 to 2: in his Crash the fist is led round lower than his shoulder and the elbow stays up. For the rule for elbows, which comes later.
  elbow:{troll:2,chieftain:3,witch:5,longbill:6,wizard:1,grandwizard:1},
  wrist:{broadwing:11,hatamoto:6,quillblade:12,sergeant:3,samurai:3,longbill:11,orc:3,orcaxe:2,knight:4,wizard:1,grandwizard:1,orcclub:3,scout:3,peasant:3,shogun:7,bullhorn:6,depraved:7,chieftain:3,troll:1,paladin:2,mounted:1},
  edge:{grandwizard:1,archer:1,witch:2,wizard:1,scoutmaster:1,shogun:8,sumo:3,longbill:10,orc:6,toast:5,chieftain:4,paladin:3,broadwing:6,troll:1},
  // orc 11, was 10: his Wide chop has the axe class's shorter recovery since 31 Dec 2026, so the axe turns over a little quicker in his hands as he heaves it up again (263 degrees a second, the guide says 240)
  heavy:{shogun:24,chieftain:12,witch:14,toast:9,orc:11,scoutmaster:5,mounted:4,archer:4,sumo:7,paladin:12,troll:5,wizard:2,grandwizard:3,bullhorn:4}, };
const found=counts(await census());
for (const [rule,c] of Object.entries(found)) test(`census, ${rule}: nobody has more attacks that miss it than before`, () => {
  for (const [who,n] of Object.entries(c)) assert.ok(n<=(LIMITS[rule]?.[who]||0),`${who}: ${n} attacks miss "${rule}", his limit is ${LIMITS[rule]?.[who]||0}. See: node tools/census.mjs ${who}`); });

test('a new weapon blow cannot hit where nothing is seen', () => {
  const blow=k => ({ hits:[{ by:'r', [k]:2 }] });
  for (const k of ['front','near','ring']) assert.throws(() => seen('nobody','swing','combo',blow(k)),/nothing is seen/);
  assert.throws(() => seen('shogun','new','combo',blow('front')),/nothing is seen/);
  seen('nobody','quake','area',blow('ring')); seen('nobody','ram','heavy',blow('front'),{ body:true }); seen('nobody','stomp','jump',{ hits:[{ by:'body', ring:4 }] }); seen('shogun',STRIPS.shogun.split(' ')[0],'combo',blow('front'));
});
