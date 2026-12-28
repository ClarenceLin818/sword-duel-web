# Adding a level

`js/island.js` is the engine for every level: mobs who see, hear, chase and weigh their targets, healing pots, chests, the cannon or catapult, Souls, up to four players. A new level only says where things stand and what is different. Copy from `kingdom.js` (the newest and fullest); don't read the other levels.

## Card to fill in first

Theme and look. Start, way and end on a sketch or a list. Mobs and where each stands, patrols or faces. Mini-boss and boss. Chests and what they hold. Shortcuts. What carries over from other levels (so far: nothing, stats start fresh). Clarence approves a map preview before the level is built.

## Files

- `js/<name>-places.js`: where everybody and everything stands: start, mobs (`kind` is a name from `js/cast.js`), chests and what they hold, fires, the lever and gates of a shortcut, the boss's ground. Copy the head of `js/kingdom-places.js`, which explains the fields.
- `js/<name>-map.js`: the land's height and ways; it passes the places on (`export * from`).
- `js/<name>.js`: `trail({ land, objects, map, far, boss })` and only the rules no other level has. Chests, levers, gates, pots, prompts, throwers on ledges and Souls are in the engine.
- `tools/<name>-objects.mjs` writes `js/<name>-objects.js` (trees, rocks, props). `js/<name>-world.js` draws it.
- Wire in: `js/lands.js`, `tools/barriers.mjs` (then run it to rewrite `js/barriers.js`), `js/level-map.js`, `js/levels.js` (`costs`), `js/net.js`, `js/main.js`, `js/ui.js`, `js/audio.js`, `index.html`. Find each place with `grep -il kingdom js/*.js tools/* test/*.mjs`.
- Tests to extend: `barriers`, `fall`, `respawn`, `sight`, `levels`, `level-map`, `camera`, plus `test/<name>.test.mjs`.

## Every level must have (Clarence's standing rules) — tick each before handing over

- [ ] Players can walk, dash and roll off every ledge and the open sides of stairs; falling brings them back to the start, and beaten enemies stay beaten.
- [ ] Invisible barriers only where needed; God mode shows them as purple walls, steep slopes as low orange ones, and the map shows the same lines.
- [ ] The camera never clips or sees through anything.
- [ ] Mobs notice a player only when they see them (cone, 10 m, anything in the way blocks sight) or hear footsteps within 2 m; crouching is silent. Each mob notices for himself.
- [ ] Lock-on works on enemies who haven't noticed the player, within 18 m, and doesn't alert them. No automatic lock-on except for bosses.
- [ ] Three healing pots (F), each half of full health.
- [ ] Chests open with E. The large chest holds the spin attack; the shotgun is not in chests (it comes from the Gods' offer). `holds` in the places file.
- [ ] Map on M and the minimap.
- [ ] Works alone and for up to four online; mobs weigh whom to go for.
- [ ] God mode and Respawn in the menu when alone.
- [ ] Two level-ups' worth of costs in `js/levels.js` (the Souls per enemy are in `js/numbers.js`).
- [ ] The boss starts when players land in his arena.

Then: `npm run test:quick`, a play-through, a preview for Clarence, and a branch for the releaser.
