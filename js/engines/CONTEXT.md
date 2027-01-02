# engines/ - what all bosses, mobs or levels share

One job: the rules a new enemy or map gets without writing them.

## Uses
`js/definitions/` and `js/rules/`. Never one enemy or map by name.

## Open first
- Bosses: `boss.js`. `BossSim` is their class, and the comment above `registerKit` explains every field of a kit
- Big mobs and ready-made abilities (charge, throw, vanish): `mob-abilities.js`
- Mobs of a player's size: `small-enemies/small-enemy.js`. Their clips and body parts are beside it
- Levels: `level-rules.js` has the steps, `level/` one file per part: senses, searching, patrol, falling, chests, cannon
- Maps joined from areas: `areas/area.js`, the kinds of area in `areas/area-kinds.js`
- Healing pots and the shotgun outside a duel: `pots-and-shotgun.js`

## Keep true
- In a level every enemy brings his own fight along, and `level/enemy-link.js` replaces some of his methods. That is why he can behave differently there than in practice. `REPLACED` is the whole list
- What only one enemy or map does belongs in its folder in `js/content/`
- `bosses.js`, `mobs.js` and `boss-levels.js` only read the cards. Nobody is added there

## Check
`node tools/test-quick.mjs kits mobs maps enemy-link`, then `node tools/same.mjs ../before`
