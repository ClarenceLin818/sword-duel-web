import test from 'node:test'; import assert from 'node:assert/strict';
import { census, counts } from '../tools/census.mjs'; import { checkZoneIsVisible, FLOOR_STRIPS } from '../js/definitions/attack-types.js';
// The census of weapon handling and hits (step 2c-1, approved by Clarence, 31 Dec 2026): for each rule and each character, how many of his attacks miss it today. A limit may only ever go down.
// Who isn't listed has 0, so a new character starts clean. `npm run census` says which attacks they are, `node tools/census.mjs --limits` prints this table. Floor hits have their limits in fair.test.mjs.
// npm run test:quick picks this file when one of these changes: js/definitions/handling.js js/definitions/pose.js js/definitions/moves.js js/definitions/large-body.js js/rules/sim.js js/engines/boss.js js/definitions/weapon-classes.js js/definitions/weapons.js js/content/isle/big-toast/big-toast-moves.js js/content/kingdom/brightmane/brightmane-moves.js js/content/canyon/big-chop/big-chop-moves.js js/content/castle/shogun/shogun-moves.js
// js/content/castle/witch/witch-moves.js js/content/isle/scoutmaster/scoutmaster-moves.js js/content/canyon/chieftain/chieftain-moves.js js/content/canyon/troll/troll-moves.js js/content/canyon/troll/troll-shared-moves.js js/content/canyon/bullhorn/bullhorn-moves.js js/content/kingdom/wizard/wizard-moves.js js/content/kingdom/grand-wizard/grand-wizard-moves.js js/content/kingdom/mounted/mounted-moves.js js/content/castle/archer/archer-moves.js js/content/castle/sumo/sumo-moves.js
// Set anew on 2 Jan 2027, when Clarence asked for low stances, swings at the waist on long arms, elbows down, straight wrists and nothing through the own body, for everybody (handling.js). Nearly every count went down a lot. Higher than before, and why:
//   wrist, Troll and Chieftain: a spear drawn back for a throw lies along the forearm, as a javelin does. edge, Scoutmaster and Chieftain: an arm is never locked straight any more, so the last centimetres are missing. neck, Quillblade, Depraved and Chieftain: one attack each, at the blow itself.
const LIMITS={
  neck:{troll:2,chieftain:5,longbill:1,depraved:1,sergeant:2,quillblade:1},
  bent:{chieftain:7,grandwizard:2,archer:3,mounted:4,troll:3,scoutmaster:1,toast:5,paladin:2,witch:3,wizard:2,sumo:1,orc:1},
  locked:{sumo:2,shogun:4,witch:5,chieftain:2},
  elbow:{witch:5,wizard:1,grandwizard:1,chieftain:2,troll:1},
  body:{shogun:3,chieftain:1,troll:1},
  swing:{chieftain:2,longbill:1},
  past:{},
  wrist:{troll:2,orc:1,shogun:7,quillblade:3,bullhorn:3,peasant:1,scout:2,mounted:1,hatamoto:3,samurai:1,broadwing:2,chieftain:2,longbill:1},
  edge:{archer:1,witch:2,scoutmaster:3,shogun:7,sumo:3,orc:6,paladin:3,longbill:10,broadwing:5,toast:5,chieftain:5,troll:1},
  heavy:{shogun:24,witch:14,chieftain:12,wizard:2,grandwizard:3,toast:9,orc:10,scoutmaster:5,troll:5,mounted:4,archer:4,sumo:7,paladin:12,bullhorn:4} };
const found=counts(await census());
for (const [rule,c] of Object.entries(found)) test(`census, ${rule}: nobody has more attacks that miss it than before`, () => {
  for (const [who,n] of Object.entries(c)) assert.ok(n<=(LIMITS[rule]?.[who]||0),`${who}: ${n} attacks miss "${rule}", his limit is ${LIMITS[rule]?.[who]||0}. See: node tools/census.mjs ${who}`); });

test('a new weapon blow cannot hit where nothing is seen', () => {
  const blow=k => ({ hits:[{ by:'r', [k]:2 }] });
  for (const k of ['front','near','ring']) assert.throws(() => checkZoneIsVisible('nobody','swing','combo',blow(k)),/nothing is seen/);
  assert.throws(() => checkZoneIsVisible('shogun','new','combo',blow('front')),/nothing is seen/);
  checkZoneIsVisible('nobody','quake','area',blow('ring')); checkZoneIsVisible('nobody','ram','heavy',blow('front'),{ body:true }); checkZoneIsVisible('nobody','stomp','jump',{ hits:[{ by:'body', ring:4 }] }); checkZoneIsVisible('shogun',FLOOR_STRIPS.shogun.split(' ')[0],'combo',blow('front'));
});
