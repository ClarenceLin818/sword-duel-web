# Rules for enemies

One place for what Clarence decides about kinds of enemies and kinds of attacks. Whoever builds or changes an enemy reads this first. Which enemy has which types of attack today: the last table in [ROSTER.md](ROSTER.md), written by a tool.

## By role

An enemy's health, posture and Souls follow from his role, the map's tier and the number of players (`TYPES` in `js/numbers.js`). The empty cells are for Clarence. **Don't fill them in without asking.** Once a cell has a rule, add a test for it to `test/types.test.mjs`, so that every enemy of the role is checked.

| Role | In numbers.js | Hits to beat him, tier 1 / 2 / 3 | Parries to break his posture | May block or parry | Red attacks | What it teaches | How the player beats it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | `weak` | 3 / 4 / 5 | 1 | | | | |
| Basic Melee | `basic` | 4 / 6 / 9 | 1 | | | | |
| Basic Ranged | `basic` | 4 / 6 / 9 | 1 | | | | |
| Intermediary | `inter` | 8 / 12 / 18 | 2 | | | | |
| Tank | `tank` | 10 / 15 / 23 | 3 | | | | |
| Mini-boss | `mini` | 20 / 30 / 45 | 4 | | | | |
| Boss | `boss` | 50 / 75 / 112 | 6 | | | | |

## By type of attack

Every attack of everybody is of one of these types (`js/attack-types.js`). What stands here holds for all of them, and `test/types.test.mjs` checks every enemy, also one that is added later.

| Type | What it is | Flashes red (no block, no parry) | Least time to see it coming | More |
| --- | --- | --- | --- | --- |
| `combo` | A blow of a combo | never | 0.15 s | |
| `heavy` | A charged or heavy blow | each says so itself | 0.50 s | |
| `jump` | He leaps and comes down on somebody | each says so itself | 0.75 s | |
| `charge` | He runs or dashes at somebody | each says so itself | 0.70 s | may end in a `skid` |
| `whirl` | He spins and hits all round | each says so itself | 0.80 s | |
| `shot` | Thrown, shot or sent out | each says so itself | 0.35 s | |
| `area` | Strikes a piece of the ground | always | 0.75 s | |
| `shockwave` | A ring that runs outwards | always | | the second phase of the bosses |
| `grab` | Whoever it catches is held | always, for as long as it can catch | 0.70 s | see below |
| `hold` | What he does to somebody in his hands | | | only after a `grab` |
| `teleport`, `step` | He moves and hurts nobody | never | | |

**Grabs**, Clarence, 30 Dec 2026: common to all, whoever does it, are "a wind up, flashing red to communicate cannot be blocked or parried, grabbing the player causing a camera change and the player being unable to move and higher damage than a regular attack". All of it is in `js/grabs.js` and the view, and comes with the type; the test checks each point for every grab. An enemy only brings his numbers (reach, damage, how long) and his clips.

## Changing something

- For all attacks of a type: `ATTACK_TYPES` in `js/attack-types.js`.
- For one enemy: `attacks` and `red` in his kit (a Scout-like one gets his types by himself, `armWith` in `js/scout.js`), his numbers in `js/numbers.js`.
- To give an enemy a type he doesn't have yet: a clip, its name under the type in `attacks`, and for a grab the entries `grabs` and `holds`. Nothing else in the code names enemies.
- Status effects (`js/effects.js`): `gives:{ poison:35 }` on any attack, of an enemy or a player.
