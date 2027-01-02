# Rules for enemies

One place for what Clarence decides about kinds of enemies and kinds of attacks. Whoever builds or changes an enemy reads this first. Which enemy has which types of attack today: the last table in [ROSTER.md](ROSTER.md), written by a tool.

## By role

Clarence's table of 30 Dec 2026, in Clarence's words. The two columns of colours follow Clarence's later messages where those say more, see "By type of attack". Whoever changes a rule here changes its test in `test/roles.test.mjs` too: it checks every enemy of every role, also one that is added later.

| Role | Mobs | Charged attacks (yellow: parry only) | Red attacks (dodge only) | May block or parry | What it teaches | How to beat it |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | Peasant | None | None | No | Nothing, is meant to make the other mobs feel stronger and an easy target for the player to test moves on | Should be easy to beat regardless of strategy however still presents a threat if the player does not block, parry or dodge/dash |
| Basic Melee | Scout, Depraved Scout, Orc (club, axe), Knight, Samurai | None | None | Yes | Basic mechanics of the game: attack, block, parry, dodge/dash, good for practicing parrying/general gameplay | Reinforces parry is the best path |
| Basic Ranged | Troll, Wizard, Archer | Archer: charged arrow. Troll: charged throw | None | No | Should have a focus on teaching dodging/dashing to improve movement, they are weaker in melee range so it also teaches the player to play more aggressive and exploit enemy weaknesses | The best method is to dodge and close the gap, play aggressive to exploit ranged mobs' lower health and weaker melee attacks taking away their main strength. Parry is still a viable strategy as it allows staggering the enemy from a distance making closing the gap easier. |
| Intermediary Melee | Scout Sergeant, Hatamoto | Hatamoto: charged sweep | Hatamoto: grab | Yes | Stronger than Basic Melee mobs that challenges the player by being more punishing, introduces grab attacks | The player is required to make less mistakes than with a Basic Melee and learns they have to dodge grab attacks |
| Intermediary Ranged | None yet, "we will create this in future" | Same as basic ranged, will have a charged stronger basic attack | Will most likely introduce new attack patterns such as an Area of Effect (AoE) attack that cannot be parried or blocked and relies on dodging | No | Stronger than Basic Ranged, will be more punishing to bad movement and introduce AoE attacks | Same strategy as fighting a basic ranged however will be more punishing towards mistakes |
| Tank | Bullhorn, Mounted Knight, Sumo | None | Bullhorn: ram, Timber. Mounted Knight: hooves, ride down. Sumo: tackle, grab | No | Much larger health stats than previous enemies, teaches the player that not all fights can be settled quickly, able to absorb much more damage which will punish players for button mashing/getting greedy as they will be more likely to be caught mid attack. Tanks use tackling and grabbing attacks which cannot be interrupted which lays a trap and punishes players for getting greedy and not focusing on defence. | Parrying is still good as parrying Tank basic attacks open critical attacks, players will now need to focus on dodging tackle and grab attacks putting more focus on movement, playing defensively and avoiding getting greedy/button mashing |
| Mini-boss | Scoutmaster, Grand Wizard, Mountain Witch, Troll Chieftain | Scoutmaster: both arms down | Scoutmaster: grab. Grand Wizard: storm, stream. Witch: bite, pounce. Troll Chieftain: leap | Depends on the mini-boss, Scoutmaster will not block or parry, the Grand Wizard will also not block or parry, the Witch will not block but will parry in her first phase however, in her 2nd phase she will not block or parry as her new fighting style is much more wild and focuses more on offensive pressure. Like bosses, mini-bosses will be judged on a case by case basis for whether they can block or parry. Troll Chieftain: "He cannot block or parry" | An introduction to bosses who can absorb the player's offence easily due to their high health stats, deal much more damage punishing players lacking movement and defense, teaches patience as the player will not be able to instantly burst down this enemy, also teaches the player to adjust their playstyle to suit their enemy and look for weaknesses. | Players will need good offence and defence. Offence will work on identifying openings in the mini-bosses attack patterns to find windows to punish the enemy. Defence will work on consistency of recognising and answering certain attacks in certain ways. Players who are good at parrying will come to realise they can use the boss's attacks against them by changing the rhythm of just avoiding the boss's damage to using their parry as a way to create a new opening for critical strikes and more damage |
| Boss | Big Toast, Big Chop, Sir Brightmane, Shogun | Shogun: Charged draw, Held cut. Big Toast: Double smash | Grabs, ground strikes, shockwaves, most spins and leaps | Depends on the boss, Big Toast, Big Chop will not block or parry, Sir Brightmane will block but not parry, Shogun can do both. Bosses should focus on offense not defense, blocking or parrying should occur rarely and is meant to disturb the player's rhythm however the core pillar of the boss is to be able to put out much more offense and pressure due to being able to absorb damage with their high health stats. Whether the boss can parry will vary on the theme of their character and will be judged case by case. | The ultimate test, players will need to use all their lessons from previous mobs consistently to win, players should be able to identify weaknesses of certain bosses and exploit those | Consistent performance across both offence and defence |

Health, posture and Souls follow from the role, the map's tier and the number of players (`TYPES` in `js/numbers.js`):

| Role | In numbers.js | Hits to beat him, tier 1 / 2 / 3 | Parries to break his posture |
| --- | --- | --- | --- |
| Weak | `weak` | 3 / 4 / 5 | 1 |
| Basic Melee | `basic` | 4 / 6 / 9 | 1, the Samurai 2 |
| Basic Ranged | `ranged` | 3 / 5 / 7 | 1 |
| Intermediary Melee | `inter` | 8 / 12 / 18 | 2 |
| Intermediary Ranged | none yet | | |
| Tank | `tank` | 10 / 15 / 23 | 3 |
| Mini-boss | `mini` | 20 / 30 / 45 | 4, the Scoutmaster 3 |
| Boss | `boss` | 50 / 75 / 112 | 6, Big Toast 5 |

The Depraved Scout never blocks or parries, which Clarence asked for when he was made. "May" allows that.

The players' own charged attack, by holding the attack button, follows the same rule as everybody's.

## By type of attack

Every attack of everybody is of one of these types (`js/attack-types.js`). What stands here holds for all of them, and `test/types.test.mjs` checks every enemy, also one that is added later.

| Type | What it is | Flashes | Least time to see it coming | More |
| --- | --- | --- | --- | --- |
| `combo` | A blow of a combo | never | 0.15 s | |
| `charged` | A regular attack that is held for longer | always yellow, at least twice | 0.81 s | see below |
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
| `ward` | He holds his weapon in the way of a blow | never | | see below |

**The two colours.** Red: neither a block nor a parry helps, only a dodge. Yellow: a block doesn't help, a parry or a dodge does. No flash: a block and a parry both help.

**Charged attacks**, Clarence, 30 Dec 2026: "make charged attacks flash yellow, these can be parried but not blocked", and "charged attacks refer to regular attacks that are held for longer". So a blow that is only heavy is not one. "The Shogun's Held Cut should be a yellow attack": it is his straight cut, held over his head. Who has them stands in the table by role. They "should do more posture damage than basic attacks": at least one and a half times that of the hardest basic blow of the same fighter (`CHARGED` in `js/numbers.js`; the margin is ours). Before and after, 30 Dec 2026: Broadwing 30, now 38. Longbill 22, now 26. Hatamoto 20, now 27. The Shogun's Held cut 20, now 30. The Scoutmaster's third blow 18, now 24. Big Toast's Double smash 20, now 26. As before: Quillblade 24, Archer 24, the Shogun's Charged draw 30.

Which heavy blows count as charged, Clarence, 30 Dec 2026, from clips of ten: the Scoutmaster's third blow, held "for twice the time", and Big Toast's Double smash, held "for longer". Not the Sumo's third palm strike, the Witch's third claw, Big Toast's Sandwich, Big Chop's third blow, Sir Brightmane's third blow and Rising bell, or the Shogun's Crossed fall: a block stops those. Big Chop's and Sir Brightmane's third blows come faster instead (0.68 s, before 0.98).

**No attack in two lengths**, Clarence: "attacks should be unique, having the same attack combo but with the final strike delayed will make the game feel inconsistent and frustrating". So nobody has the same attack with different waits, and no combo that is another one with a delayed last blow. The Shogun's longer Crossed fall is gone, and his Held cut always waits equally long and comes on its own.

**How a yellow attack looks**, Clarence, 31 Dec 2026: "at least 2 flashes" for all of them, begun sooner, and a slight glow so that it can be seen from the player's side. The first flash begins 0.66 s before the blow and the second 0.32 s before it, so the second is the moment to get ready for the parry; the weapon glows from the first flash until the blow lands, but only round the figures: Clarence, 31 Dec 2026, "the character models should fully block the glow nothing should be translucent". `solid` marks every figure on the screen and the light keeps off those marks; from the front the weapon itself stays a little yellow between the flashes. An attack that is over sooner, such as a player's at a high attack speed, shows both in less time. It is one rhythm for everybody: the numbers are `YELLOW` in `js/attack-types.js`, the times come from `warning` and `gleam` (`js/sim.js`), the drawing from `js/flash-view.js`. No enemy has a flash or light of its own; one whose weapon isn't what should glow, such as the Archer with his arrow, names it in `gleams` in his look. The test checks two flashes for every yellow attack there is, at three speeds.

**Whole-body attacks**, Clarence, 30 Dec 2026: "Attacks such as the Bullhorn's ram where a big enemy uses their whole body should be a red attack, it should not be possible to block or parry these, these should be dodged". They are named in `body` in the enemy's kit and flash red whatever their type. What counts is what does the hitting. Where it is a weapon or a hand, the attack stays like a basic one, also when he runs up to it and his body ends up close. Clarence, about Big Chop's charging chop and dragging uppercut and Sir Brightmane's running blow: they "are both weapon attacks so they can remain similar to basic attacks, both blockable and parryable". Every one of them has to leave time to roll away more than a quarter of a second after the flash begins, which the test checks from four distances.

| Enemy | Whole-body attacks | Before 30 Dec 2026 |
| --- | --- | --- |
| Bullhorn | ram | could be blocked and parried |
| Mounted Knight | the horse's hooves; riding somebody down | the hooves could be blocked and parried; the ride was red |
| Sumo | charge | red |
| Big Toast | cannonball | red |
| Big Chop | leap that cracks the ground; shoulder charge | red |

**Blocking and parrying bosses**, Clarence, 30 Dec 2026: it "should occur rarely and is meant to disturb the player's rhythm". Only while he rests between two attacks can he answer the start of a swing by raising his weapon, about once or twice in a minute of steady attacking. Clarence, 31 Dec 2026: "block the full combo and not retaliate, he should block the combo then proceed with his next attack, retaliating immediately punishes the player for attempting to attack which is incorrect". So whoever blocks stays on guard until the player's combo is over, rests as after any attack of his own and goes on with whatever comes next, never with a counter. Parries are "meant to be a sudden shock": about one in seven of the Shogun's answers, and for the Witch about one every two minutes; after a parry he does strike at once. The Shogun does both only in his first phase, because the second is about "offensive pressure". For him holds what holds for the players: only from the front, a red attack goes through, a yellow one can only be parried, a block fills his posture, a parry fills yours. Rules: `js/wards.js`. How often: `wards` in `js/numbers.js`.

**Hits are fair**, from the plan "Fair hits for every attack" that Clarence approved on 31 Dec 2026: an attack hits with the weapon that is seen, or with a shock that is drawn on the ground, never with an invisible strip or circle. Only whole-body attacks and grabs have a rule of their own. He aims until the downswing starts and judges his distance, so that a player who stands still is hit from anywhere; whoever steps aside, rolls or runs in under him in time is not. What hits is worked out from the drawing by `shape` in `js/boss.js`; a kit names more parts of a weapon in `parts`. `test/fair.test.mjs` fails for a new attack that hits where nothing is seen, and `node tools/edge.mjs <id>` shows what a player feels. A blow with a weapon that carries `front`, `near` or `ring` stops the game on load (`seen` in `js/attack-types.js`); the few that had a narrow front strip before are listed there as `STRIPS`.

**The census**, step 2c-1 of the handling plan that Clarence approved on 31 Dec 2026: `npm run census` measures everybody's weapon hands (neck, arm, elbow, wrist, also standing and walking), edge and heavy movement, and lists the misses worst first. `test/census.test.mjs` holds today's count per character as his limit. A limit only goes down; a new enemy has none.

**The blade does the hitting**, Clarence, 31 Dec 2026, about Big Chop: "make it so all hits are aimed with the edge of his axe". A boss with a long weapon steps up, or back from somebody who stands under his arms, so that the edge or head of the weapon comes past where the player is. `blows` in his kit says how far each blow reaches (`blowsOf` in `js/body.js` works it out from the drawing), `backs` and `stretch` in his spec how far he steps. Big Chop and Sir Brightmane have it; `test/orc.test.mjs` checks every blow with the axe from five distances, and within combos. Big Toast does it in all his attacks (Clarence, 31 Dec 2026: "he should be aiming to hit the player with his marshmallows"): `BACKS` in his moves file for blows, `keeps` for a whirl that stays as far away as the head reaches, and a third number in `leap` for a leap whose weapon comes down that far in front of him. `full` on a hit: a very fast head counts only once it is on the player.

**Nothing interrupts a Tank**, Clarence: his "tackling and grabbing attacks … cannot be interrupted". From the start of a red attack until its last blow, and while he holds somebody, no hit, no full posture bar and no strike from behind stops him. Only death does.

**Grabs**, Clarence, 30 Dec 2026: common to all, whoever does it, are "a wind up, flashing red to communicate cannot be blocked or parried, grabbing the player causing a camera change and the player being unable to move and higher damage than a regular attack". All of it is in `js/grabs.js` and the view, and comes with the type; the test checks each point for every grab. An enemy only brings his numbers (reach, damage, how long) and his clips.

## Weapon classes

Clarence, 30 Dec 2026: "weapons should share similar classes and attributes … a Large Sword or Katana will be variants of a Sword … shared across all characters". There are the Sword, the Axe, the Spear and, since Clarence sorted the blunt weapons on 31 Dec 2026, the Stick, the Club, the Hoe, the Log and the Hammer, in `js/weapon-classes.js`. Who carries what, with the times: `docs/ROSTER.md`.

| Layer | What it says |
| --- | --- |
| Class | The basic moves: rhythm, side they are parried from, sound, how they hurt |
| Variant (a weapon) | How fast the whole weapon is, its weight, one hand or two, and at most one or two moves with a shape of their own, in the same time |
| Whoever carries it | Damage and posture, body, which moves in which strings, signature attacks |
| Look | A model, nothing else |

- **Timing is strict, for bosses too** (Clarence, 31 Dec 2026). Nobody gets a single blow that comes earlier or later than his weapon says: the same combo with a delayed last blow feels unfair. A variant has one speed for all its moves. Enemies may be slower than a player as a whole, by role: `TEMPO`. Whoever swings a weapon faster or slower than his role has a `pace` in `js/numbers.js`: the Depraved Scout 1.4, the Peasant .8, Sir Brightmane 1.15. It counts for all his basic blows at once.
- **Bosses' basic blows** go by the class too: Big Toast's two swats, Big Chop's two chops, Sir Brightmane's two swings, the Shogun's three cuts, the Mounted Knight's two and Bullhorn's two. The kit names the weapon (`variant`) and lists under `alone` every other blow of the type `combo` as his own; a test asks for one or the other. Heavy, charged and red attacks are always his own. In his moves file `share(…,'slash1')` gives a blow drawn in any time the class's times.
- **Weight** is light, medium or heavy (`LIGHT`, `MEDIUM`, `HEAVY`): how long both freeze when it hits or is blocked, and how far the one hit slides back. It is the variant's, so it is felt in bosses' basic blows too.
- The blunt ones:

| Class | Who | Weight | Speed | Damage |
| --- | --- | --- | --- | --- |
| Stick | Scout, Depraved Scout; two of them: Sergeant; two heavy ones with marshmallows: Big Toast | light, Big Toast's heavy | fast, Big Toast's medium | least, Big Toast's high |
| Club | Orc, and any mob to come | medium | medium | medium |
| Hoe | Peasant | medium | medium, slow in his hands | medium, but below the Samurai's |
| Log | Bullhorn | heavy | slow | high |
| Hammer | Sir Brightmane | heavy | slow, medium in a boss's hands | high |

- A heavy blow that comes sooner must not look light: `sharing(variant, who, swings)` keeps the last `swings` seconds before the hit at the pace they are drawn in, and shortens only the wind-up. Check with `npm run census` and `node tools/edge.mjs`.
- Whoever has more than three blows (`blows` of the variant) uses the class's follow-ups in between: the arm is already wound up, so they come sooner.
- A signature attack is its owner's alone and keeps its own times: the Troll Chieftain's backhand and Rain of spears, the Hatamoto's charged sweep and grab. The stabs in the Chieftain's Frenzy go by the class (Clarence, 31 Dec 2026).
- **He hits with the part that strikes** (Clarence, 31 Dec 2026, about the Orc with an axe: "too close to the player and the strikes not landing with the edge of the axe"). A class with `meets` says how far away the player should stand as the blow lands. An enemy of a player's size judges it while he winds up and steps up or back for it, and nobody can walk in under his weapon meanwhile; a dash, a roll or a jump still can (`SPACING` in `js/scout.js`). Every class has it. A player's lunge, dash or roll into a blow ends at that distance too, but nobody moves a player back: whoever starts too near still hits with the shaft. For big enemies it is `blows` and `backs`, see above; the Troll and the Chieftain have them from `hunter-moves.js`, and `Spaced` in `js/blocks.js` keeps people from walking in under the point.
- `node tools/edge.mjs` measures for everybody how often each attack lands with the right part of the weapon, worst first (15 seconds).
- No two enemies on one map have the same weapon and the same strings.
- A mob on the fighters' skeleton plays the class's own clips: `wield` in `js/scout-moves.js` draws them from his stance (`attuned` instead keeps blows drawn only for him, as the Sergeant's two sticks, and gives them the class's times), `carrying` in `js/scout.js` gives his spec reach, weight and sound. A big enemy keeps his own poses, and a move with `shares` takes its moments from the class (`sharing` in `js/body.js`).
- `test/weapon-classes.test.mjs` checks all of it for everybody, also for new ones.

## Hands and arms

- One record for everybody, `js/handling.js`, in shares of somebody's own size. Players and small enemies pass it in `solve` (`js/pose.js`), the big ones in `arm`, `heaved`, `shafted`, `hilted` and `elbow` (`js/body.js`). The whole weapon always moves along, so that no fist lets go.
- The rules, asked for by Clarence on 1 and 2 Jan 2027, all on:
  - `level`: a weapon that lies level is swung in front of the waist or the middle of the body, and on long arms while it strikes. Hands over the head, to draw back, stay there.
  - `line`: at the end of a chop, arms and weapon are one straight line. The weapon never points further down than the arms.
  - `body`: no fist, forearm or weapon goes through the own trunk or head. No exceptions, for no boss.
  - `hand`: the fist is straight in line with its forearm. The elbow hangs down and back (`hang`) and is carried along with the arm, so that it never spins round.
  - `neck`: no hand on a weapon near the neck. `arm`: no arm locked straight.
- The first three count in the blow too, so they change where a weapon travels, never when it hits. `neck` rests while a blow lands. Every pose out of a clip carries `led` (`ledAt`) and `low` (`lowOf`): a new `bossPose` has to set both. A throw, a jump attack and a critical strike go to a place of their own and have `low` 0.
- A rule pushes, it doesn't draw. A hand that is drawn right through the body comes out with a jerk: move its path in the clip to the outside first.
- After changing a number: `node tools/blades.mjs`, `node tools/edge.mjs`, `npm run census`. Quick pictures, before over after: `node tools/film.mjs <out> --stills --before ../before orcaxe,slash2,2`; clips for Clarence: `--close`.
- What belongs to a kind of weapon is in its class in `js/weapon-classes.js`: `rest` (standing ready, holding a block), `hold` (how the hands go in a player's blows), and for a variant `grip` (how far apart the hands are on a big enemy's weapon).

## Changing something

- For all attacks of a type: `ATTACK_TYPES` in `js/attack-types.js`.
- For a basic blow of a sword, axe, spear or club, such as the wide sweep of every spear (player, Troll, Troll Chieftain): its class in `js/weapon-classes.js` has its times once, and everybody's clip is fitted to them.
- To let an attack flash red from its first moment instead of just before the blow: `long:true, alarm:` in its clip, as the Chieftain's leap has.
- For one enemy: `attacks`, `red` and `body` in his kit (a Scout-like one gets his types by himself, `armWith` in `js/scout.js`), his numbers in `js/numbers.js`.
- To give an enemy a type he doesn't have yet: a clip, its name under the type in `attacks`, and for a grab the entries `grabs` and `holds`. Nothing else in the code names enemies.
- Status effects (`js/effects.js`): `gives:{ poison:35 }` on any attack, of an enemy or a player.
