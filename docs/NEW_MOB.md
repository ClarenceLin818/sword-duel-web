# Adding a mob

Don't read other mobs' files to learn the pattern: it is all here. Open only the one example named for your kind of mob.

## 1. Pick the kind

| Kind | When | Copy from | What you write |
| --- | --- | --- | --- |
| Scout-like | A fighter of about the player's size with a combo, and maybe block and parry | `peasant.js` (1 KB), `peasant-moves.js`, `peasant-model.js` | A spec that spreads `SCOUT` and changes numbers; clips for each blow, block and parry; a look |
| Scout-like with one extra move | As above plus a charge, grab or similar | `hatamoto.js` | The spec, the extra move's rules in a class that extends `ScoutSim`, and a bot wrapper like `hatamotoBot` |
| Big or unusual | Larger than a player, ranged, mounted, grabs, teleports | `troll.js` (ranged), `bullhorn.js` (unblockable slam), `sumo.js` (grab and charge), `grandwizard.js` (teleport) | A spec that spreads `BOSS`, moves with `hits`, and a kit made with `enlist` from `boss.js`; it thinks for itself (`bot:false`) |

A Scout-like mob gets block, parry, posture, the red flash rule, backstab, critical strike, target choice in levels, sight and hearing for free.

## 2. Fill in the card first (ask Clarence for what is missing, once)

- Name, size against the player, weapon, one line on the look.
- Health and posture, as "like the Scout", "2x the Knight" or numbers. Damage per blow.
- Attacks: how many in the combo; any special one and whether it flashes red (then it can't be blocked or parried).
- Blocks? Parries? Runs or only walks?
- The one thing this enemy teaches the player.
- Where it goes: Practice only, or which level and where.

## 3. Files to add

- `js/<id>.js`: the spec and the Sim class. Numbers only here.
- `js/<id>-moves.js`: clips. Poses are keyframes in metres, seconds and degrees, `[right, up, forward]`.
- `js/<id>-model.js`: `PARTS`, `PAINT`, the weapon's shape, moods.
- `test/<id>.test.mjs` for anything the shared tests don't cover. Scout-like mobs with the Scout's numbers join the list in `test/orcmob.test.mjs`.

## 4. Places to wire it in

Find them all with `grep -il peasant js/*.js index.html tools/*.mjs test/*.mjs`. They are:

1. `js/mobs.js`: import the Sim and add a line to `MOBS` (at the end: fight logs go by id, the menu by order).
2. `js/view.js`: import the model and add the next free `LOOKS[n]`; the spec's `look` is that number.
3. `index.html`: the three new files in the import map with the current `?v=`.
4. `js/backstab.js`: how he falls to a backstab and to a critical strike from in front.
5. `tools/blades.mjs`, for a mob with a weapon of his own: add its shape and spec, then run `node tools/blades.mjs` to rewrite `js/blades.js`.
6. `js/levels.js` `earns`, if he appears in a level: the Souls he gives.
7. `test/leap.test.mjs`: add the id to the lists of mobs a jump attack is tested against.

## 5. Check and hand over

- `npm run roster` (he appears in `docs/ROSTER.md`), `npm run test:quick`, `node tools/balance.mjs 30 <id>`.
- Make a preview for Clarence before it goes live.
- Hand over a branch. The releaser raises the version.
