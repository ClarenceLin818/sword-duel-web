# Adding a mob

Read [MOB_RULES.md](MOB_RULES.md) for the rules of his role and of each type of attack. Don't read other mobs' files to learn the pattern: it is all here. Open only the one example named for your kind of mob.

## 1. Pick the kind

| Kind | When | Copy from | What you write |
| --- | --- | --- | --- |
| Scout-like | A fighter of about the player's size with a combo, and maybe block and parry | `peasant.js` (1 KB), `peasant-moves.js`, `peasant-model.js` | A spec that spreads `SCOUT` and changes numbers; clips for each blow, block and parry; a look |
| Scout-like with one extra move | As above plus a charged attack or a grab that ends in a throw | `hatamoto.js` | The spec with `charge` and/or `grab`, `class X extends Tosses(ScoutSim)` for the grab, and a bot wrapper like `hatamotoBot` |
| Big or unusual | Larger than a player, ranged, mounted, grabs, teleports | the example in the table of parts below | A spec that starts with `built('<id>')`, moves with `hits`, and a kit made with `enlist` from `boss.js`; it thinks for itself |

Every attack gets a type: `attacks:{ combo:'stab sweep', shot:'javelin' }` in the kit of a big one, and `red:'…'` names those that flash red where the type leaves that open. `body:'ram'` names those in which a big enemy hits with his whole body: always red. A move without a type stops the game with an error. The blows, charged attacks and grab of a Scout-like one get theirs by themselves. With the type comes everything its attacks have in common, such as the red flash of a grab for as long as it can catch somebody.

Every big enemy, mob or boss, has `BossSim` below him, and with it grabs: `grabs` and `holds` in the kit, explained at the top of `js/grabs.js`. His bones and the way they are posed come from `js/body.js`. Never place an arm yourself: `arm` draws it, and `heaved` (axe, log), `shafted` (spear, staff) or `hilted` (hammer, sword, one hand or two) say where both fists are on the weapon. So the rules for hands in `js/handling.js` reach him by themselves (`test/handling.test.mjs`).

Deaths and critical strikes: `felled`, `slain`, `defeat`, and if you like one per cause, such as `defeat_poison`. The names and what they fall back to: `js/ends.js`. A status effect: `gives:{ poison:35 }` on the attack, see `js/effects.js`. A mob with `side:0` in his level's places is on the players' side: nobody there hurts the other; he doesn't fight for them yet.

A Scout-like mob gets block, parry, posture, the rules of the red and yellow flash, backstab, critical strike, target choice in levels, sight and hearing for free.

### Parts for a big or unusual mob (`js/blocks.js`)

Take what he needs: `class SumoSim extends Charges(MobSim) { get kit() { return PALMS; } }`. What each part reads from the kit and the spec is written above it.

| Part | Gives | Settings | Example |
| --- | --- | --- | --- |
| `MobSim` | Combos (`strings`), rounds, backstabs, giving way when hit | `strings`, `basic`, `dent`, `flinch`, `bare` | `bullhorn.js` |
| `Charges` | Runs at somebody and through them, then skids | `kit.charge` | `sumo.js` |
| `Throws` | A spear, arrow, fire bolt or anything else that flies | `kit.shot`, the flight's numbers | `wizard.js` |
| `Shots` | The same with an ordinary and a charged one | `kit.shots`, `spBig:0` in `own` | `troll.js`, `archer.js` |
| `Blinks` | Vanishes and stands somewhere else | `kit.blink`, `spec.blink` | `grandwizard.js` |

Block and parry come with the Scout-like kind. Only something no other enemy does needs rules of its own.

## 2. Fill in the card first (ask Clarence for what is missing, once)

- Name, size against the player, weapon, one line on the look.
- Health and posture, as "like the Scout", "2x the Knight" or numbers. Damage per blow.
- Attacks: how many in the combo; any special one and whether it flashes red (it can't be blocked or parried) or yellow (a charged attack: it can only be parried).
- Blocks? Parries? Runs or only walks?
- The one thing this enemy teaches the player.
- Where it goes: Practice only, or which level and where.

## 3. Files to add

- `js/numbers.js`: his entry: health, posture, damage, rests, Souls. The head of the file explains every field. Balance numbers only there.
- `js/<id>.js`: the spec (reach, look, sounds) and the Sim class.
- `js/<id>-moves.js`: clips. A big mob's moves take their damage from `blows('<id>')`. Poses are keyframes in metres, seconds and degrees, `[right, up, forward]`.
  With a sword, axe, spear or club he gets a variant from `js/weapon-classes.js` (an old one, or a new line there) and no times of his own: `carrying` in his spec and `wield` in his moves, as in `js/samurai.js` and `js/samurai-moves.js`; a big one gives his kit `variant` and his moves `shares`, as the Troll.
- `js/<id>-model.js`: `PARTS`, `PAINT`, the weapon's shape, moods.
- A line for him in `SAID` in `test/mobs.test.mjs`: how many basic hits, parries and blocked blows beat or break him. That file then checks him by itself, whatever he is: hits with every weapon, parries and blocks, that he does only what is his, his first blow after a parry, whole clips, names of moves, that he stays on every map and uses all his moves, and that a fight log plays back. His row in `ROLES` in `test/roles.test.mjs` says whether he blocks or parries.
- `test/<id>.test.mjs` **only for what nobody else does**, such as a grab that ends in a charge. Never copy a check there that `mobs`, `types`, `roles`, `kits`, `fair` or `weapon-classes` already makes. No such thing, no file.

## 4. Places to wire it in

1. A card for him in `enemies` of his map's card (`js/<map>-card.js`; the fields are explained in `js/catalog.js`), with the functions that fetch his `rules` and `look`. Standing in a level, his id also goes into `cast` of that level's card.
2. At the end of `js/<id>.js`: `joins('<id>',{ name, Sim, bot })`. At the end of `js/<id>-look.js`: `wears('<id>',{ ... })`, or `appears(...)` for a big one, and `GRIPS` if he holds somebody. Copy the three lines of `js/peasant-look.js`; a big one: `js/troll-look.js`. The spec's `look` is that name, not a number.
3. `node tools/files.mjs`, which lists the new files in `index.html`.
4. `js/backstab.js`: how he falls to a backstab and to a critical strike from in front, if not as usual.
5. `tools/blades.mjs`, for a mob with a weapon of his own: add its shape and spec, then run `node tools/blades.mjs` to rewrite `js/blades.js`.
6. `test/leap.test.mjs`: add the id to the lists of mobs a jump attack is tested against.

## 5. Check and hand over

- `npm run roster` (he appears in `docs/ROSTER.md`), `npm run test:quick`, `node tools/smoke.mjs <id>` (he is drawn without errors), `node tools/balance.mjs 30 <id>`.
- **The census.** `node tools/census.mjs <id>` (how he holds his weapon, whether it lands with edge or point, and for a big one how it moves) must name nothing: a new enemy has no limit in `test/census.test.mjs`, so he starts at 0. Never add him there. No blow with a weapon carries `front`, `near` or `ring`: the game stops on load.
- Make a preview for Clarence before it goes live.
- Hand over a branch. The releaser raises the version.
