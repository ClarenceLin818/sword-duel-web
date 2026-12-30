# Rules for enemies

One place for what Clarence decides about kinds of enemies and kinds of attacks. Whoever builds or changes an enemy reads this first. Which enemy has which types of attack today: the last table in [ROSTER.md](ROSTER.md), written by a tool.

## By role

An enemy's health, posture and Souls follow from his role, the map's tier and the number of players (`TYPES` in `js/numbers.js`). The empty cells are for Clarence. **Don't fill them in without asking.** Once a cell has a rule, add a test for it to `test/types.test.mjs`, so that every enemy of the role is checked.

| Role | Enemies | In numbers.js | Hits to beat him, tier 1 / 2 / 3 | Parries to break his posture | May block or parry | Charged attacks (yellow) | Red attacks | What it teaches | How the player beats it |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | Peasant | `weak` | 3 / 4 / 5 | 1 |  | none |  |  |  |
| Basic Melee | Scout, Depraved Scout, Orc with a club, Orc with an axe, Knight, Samurai, Troll | `basic` | 4 / 6 / 9 | 1, the Samurai 2 |  | none |  |  |  |
| Basic Ranged | Wizard, Archer | `basic` | 4 / 6 / 9 | 1 |  | Archer: charged arrow |  |  |  |
| Intermediary | Scout Sergeant, Hatamoto | `inter` | 8 / 12 / 18 | 2 |  | Hatamoto: charged sweep, out of each of his three cuts |  |  |  |
| Tank | Bullhorn, Mounted Knight, Sumo | `tank` | 10 / 15 / 23 | 3 |  | none |  |  |  |
| Mini-boss | Scoutmaster, Grand Wizard, Mountain Witch | `mini` | 20 / 30 / 45 | 4, the Scoutmaster 3 |  | none |  |  |  |
| Boss | Big Toast, Sir Brightmane, Big Chop, The Shogun | `boss` | 50 / 75 / 112 | 6, Big Toast 5 |  | The Shogun: charged draw, held cut |  |  |  |

The players' own charged attack, by holding the attack button, follows the same rule as everybody's.

## By type of attack

Every attack of everybody is of one of these types (`js/attack-types.js`). What stands here holds for all of them, and `test/types.test.mjs` checks every enemy, also one that is added later.

| Type | What it is | Flashes | Least time to see it coming | More |
| --- | --- | --- | --- | --- |
| `combo` | A blow of a combo | never | 0.15 s | |
| `charged` | A regular attack that is held for longer | always yellow | 0.50 s | see below |
| `heavy` | A heavy blow | never | 0.50 s | |
| `jump` | He leaps and comes down on somebody | red, if he says so | 0.75 s | |
| `charge` | He runs or dashes at somebody | red, if he says so | 0.70 s | may end in a `skid` |
| `whirl` | He spins and hits all round | red, if he says so | 0.80 s | |
| `shot` | Thrown, shot or sent out | red, if he says so | 0.35 s | |
| `area` | Strikes a piece of the ground | always red | 0.75 s | |
| `shockwave` | A ring that runs outwards | always red | | the second phase of the bosses |
| `grab` | Whoever it catches is held | always red, for as long as it can catch | 0.70 s | see below |
| `hold` | What he does to somebody in his hands | | | only after a `grab` |
| `teleport`, `step` | He moves and hurts nobody | never | | |

**The two colours.** Red: neither a block nor a parry helps, only a dodge. Yellow: a block doesn't help, a parry or a dodge does. No flash: a block and a parry both help.

**Charged attacks**, Clarence, 30 Dec 2026: "make charged attacks flash yellow, these can be parried but not blocked", and "charged attacks refer to regular attacks that are held for longer". So a blow that is only heavy is not one. "The Shogun's Held Cut should be a yellow attack": it is his straight cut, held over his head. Who has them stands in the table by role.

**Whole-body attacks**, Clarence, 30 Dec 2026: "Attacks such as the Bullhorn's ram where a big enemy uses their whole body should be a red attack, it should not be possible to block or parry these, these should be dodged". They are named in `body` in the enemy's kit and flash red whatever their type. Where a weapon or a hand does the hitting it is not one, also when he runs up to it, like Big Chop's and Sir Brightmane's running blows. Every one of them has to leave time to roll away more than a quarter of a second after the flash begins, which the test checks from four distances.

| Enemy | Whole-body attacks | Before 30 Dec 2026 |
| --- | --- | --- |
| Bullhorn | ram | could be blocked and parried |
| Mounted Knight | the horse's hooves; riding somebody down | the hooves could be blocked and parried; the ride was red |
| Sumo | charge | red |
| Big Toast | cannonball | red |
| Big Chop | leap that cracks the ground; shoulder charge | red |

**Grabs**, Clarence, 30 Dec 2026: common to all, whoever does it, are "a wind up, flashing red to communicate cannot be blocked or parried, grabbing the player causing a camera change and the player being unable to move and higher damage than a regular attack". All of it is in `js/grabs.js` and the view, and comes with the type; the test checks each point for every grab. An enemy only brings his numbers (reach, damage, how long) and his clips.

## Changing something

- For all attacks of a type: `ATTACK_TYPES` in `js/attack-types.js`.
- For one enemy: `attacks`, `red` and `body` in his kit (a Scout-like one gets his types by himself, `armWith` in `js/scout.js`), his numbers in `js/numbers.js`.
- To give an enemy a type he doesn't have yet: a clip, its name under the type in `attacks`, and for a grab the entries `grabs` and `holds`. Nothing else in the code names enemies.
- Status effects (`js/effects.js`): `gives:{ poison:35 }` on any attack, of an enemy or a player.
