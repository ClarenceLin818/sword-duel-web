# Building a mob

## Which kind
| He is | Copy | His class comes from |
| --- | --- | --- |
| a player's size, with combo, block and parry | `js/content/isle/scout/` | `js/engines/small-enemies/small-enemy.js` |
| big, or built differently | `js/content/canyon/bullhorn/` | `js/engines/mob-abilities.js`, which also has throwing, charging and vanishing |

## Steps
1. `js/definitions/numbers.js`: his entry in `ENEMY_NUMBERS`, with his type and the tier he is at home in.
2. `js/definitions/weapon-classes.js`: his weapon in `WEAPON_VARIANTS`, unless he uses one that is there.
3. In his map's folder, a folder with his four files: rules, moves, model, look. Rules end with `registerEnemy`. Looks end with `registerLook` for a player's size, or `registerLargeLook` for a body of his own.
4. The map's card: his entry in `enemies`, with `rules` and `look`.
5. For a player's size only: add his weapon's model to `tools/blades.mjs` and `tools/edge.mjs`, then run the first.
6. His own fall after a backstab, if he is a player's size: `js/rules/backstab.js`.
7. Tests: his line in `SAID` in `test/mobs.test.mjs` and in `ROLES` in `test/roles.test.mjs`, and a file of his own for what only he does.

He can now be fought in practice.

## Putting him into a level
Write where he stands in `<map>-places.js`, import his rules in `<map>.js`, and on the card add his id to `cast` and raise `others`, the number of enemies.

The boss stays last in both lists. Put a new enemy right before him, because tests and jump spots know the others by their number.

## Check
`node tools/test-quick.mjs mobs roles kits maps`, then `npm run census` and `npm run balance`
