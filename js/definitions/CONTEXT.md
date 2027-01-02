# definitions/ - numbers, words and lists

One job: say what exists and how strong, fast or long it is. Nothing here plays a fight.

## Uses
No other folder. The one exception is the catalog, which imports the map cards.

## Open first
- Health, damage, rests of an enemy: `numbers.js`. Health and posture follow from his type (`ENEMY_TYPES`) and the map's tier
- A player's weapon: `weapons.js`. Its speed and the timing of its blows: `weapon-classes.js`
- What holds for every fighter, such as health or the parry window: `fight-rules.js`
- Poses and clips of the players: `moves.js`. Attacks out of a sprint, roll or jump: `special-attacks.js`. Throws: `throw-rules.js`
- What is in the game, and what a card contains: `catalog.js`
- What an enemy, level or look adds when it is loaded: `registry.js`
- What enemies in levels see and hear: `senses.js`
- Items: `items.js`. Souls and levelling: `souls-levels.js`

## Keep true
- A number has one home. Never copy it into an enemy's own file
- `blades.js` is written by a tool. After changing a clip, a weapon's time or its `hitLine`: `node tools/blades.mjs`
- An `id` goes into fight logs and invites, so it never changes

## Check
`npm run roster` prints all numbers side by side. `npm run balance` fights everybody.
