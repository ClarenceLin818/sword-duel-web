# Adding a level

`js/island.js` is the engine for every level: mobs who see, hear, chase and weigh their targets, healing pots, chests, the cannon or catapult, Souls, up to four players. A new level only says where things stand and what is different. Copy from `kingdom.js` (the fullest); don't read the other levels. **A new map is put together from areas: read `docs/AREAS.md` first**; such a map needs no `-objects.js` file and no tool for one. Every map has a way back after the boss, see there.

New maps will be put together from areas: see `docs/AREAS.md`. What follows is how the four maps of today are made.

## Card to fill in first

Theme and look. Start, way and end on a sketch or a list. Mobs and where each stands, patrols or faces. Mini-boss and boss. Chests. Clarence approves a map preview before the level is built.

## Files

- `js/<name>-places.js`: where everybody and everything stands: start, mobs (`kind` is an id from the cards), chests and their tier, fires, the lever and gates of a shortcut, the boss's ground. In a map made of areas it says which areas stand where, as in `js/kingdom-places.js`.
- `js/<name>-map.js`: the land's height and ways; it passes the places on (`export * from`).
- `js/<name>.js`: `trail({ land, objects, map, far, boss })` and only the rules no other level has. Chests, levers, gates, pots, prompts, throwers on ledges and Souls are in the engine.
- `tools/<name>-objects.mjs` writes `js/<name>-objects.js` (trees, rocks, props). `js/<name>-world.js` draws it, imports the two files below and ends with `WORLDS.<id>=(models, ramp) => ...` and `FORGET.<id>=L.forget`.
- `js/<name>-barriers.js` (add the land to `tools/barriers.mjs`, then run it) and `js/<name>-sound.js` (`PLANS.<id>=...`).
- `js/<name>-card.js`: what the menus say, `tier`, `cast`, the picture's place, the arena at the end, the enemies and bosses who are new, and the functions that fetch the files. Copy `js/canyon-card.js`; the fields are explained at the top of `js/catalog.js`.
- Wire in: import the card in `js/catalog.js` and add it to `CARDS`, then `node tools/files.mjs`. Nothing else: menus, invites, sound, map and network go by the card.
- `img/level-<id>.jpg`: open `tools/level-maps.html`.
- Tests: `test/maps.test.mjs` covers the new map by itself (everybody on open ground, everything reachable, card and files agree, works without the other maps). To extend: `barriers`, `fall`, `respawn`, `sight`, `levels`, `level-map`, `camera`, plus `test/<name>.test.mjs`. A test of one map that takes more than about three seconds gets `due('<id>')` after its name (`test/due.js`): then `test:quick` runs it only after a change to that map, and GitHub always.
- **A variant that is generated from a base map gets no tests of its own.** The area checker judges it (`faults` in `js/area-check.js`, 0.3 seconds a map, see [AREAS.md](AREAS.md)); tests per map are for the hand-made base maps. If a variant goes wrong in a way the checker didn't see, add that to the checker.

## Every level must have (Clarence's standing rules) — tick each before handing over

- [ ] Players can walk, dash and roll off every ledge and the open sides of stairs; falling brings them back to the start, and beaten enemies stay beaten.
- [ ] Invisible barriers only where needed; God mode shows them as purple walls, steep slopes as low orange ones, and the map shows the same lines.
- [ ] The camera never clips or sees through anything.
- [ ] Mobs notice a player only when they see them (cone, 10 m, anything in the way blocks sight) or hear footsteps within 5 m; crouching is silent. Each mob notices for himself.
- [ ] Lock-on works on enemies who haven't noticed the player, within 18 m, and doesn't alert them. No automatic lock-on except for bosses.
- [ ] Three healing pots (F), each half of full health.
- [ ] Three chests, all pulsing slightly golden: one hidden or behind a group of mobs, one guarded by the mini-boss, one in the Endzone behind the boss. What is in them is drawn for each game (`js/chests.js`). The first two (tier 1) hold Souls, a healing pot or a special attack such as the spin; the last (tier 2) a secondary weapon once there are any, Souls until then (`LOOT`). The shotgun is never in a chest. If the map's chests shall look their own way: a record in `LOOK` there, and its name as `chests:` on the map's card. No shortcuts. See [AREAS.md](AREAS.md).
- [ ] Map on M and the minimap.
- [ ] Works alone and for up to four online; mobs weigh whom to go for.
- [ ] God mode and Respawn in the menu when alone.
- [ ] The price of a level-up in `js/levels.js` (the Souls per enemy are in `js/numbers.js`).
- [ ] The boss starts when players land in his arena.

Then: `npm run test:quick`, `node tools/smoke.mjs <id>`, a play-through, a preview for Clarence, and a branch for the releaser.

## Its place in a Run

- `tier` on its card (1 to 3, or 0 for outside Runs) decides how strong everybody there is; there is one price list for level-ups, `LEVELS.costs`.
- A Run draws one map of each tier from all levels of that tier (`drawn` in `js/run.js`), so a new level is in the draw as soon as its card has a tier. **With a second map in a tier the Run changes for players: ask Clarence first.** `PORTAL` in `<name>-places.js` is where the way to the next map opens once the boss is beaten, unless the level ends with a scene of its own, as Kingsbell Road does (`closes` in `js/kingdom.js` calls `departs`).
- On tier 1 friends who fall are back at the start; on tier 2 and 3 only a friend's thrown weapon brings them back. `test/run.test.mjs` checks all of that for every map: add the new one to its lists.
- Started from the menu a map follows the same rules, and everybody begins with the levels that the Souls of the maps before it buy: when enemies or prices change, correct `AHEAD.earned` in `js/run.js` (a test adds them up).
