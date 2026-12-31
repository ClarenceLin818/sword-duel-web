# Maps made of areas

An area is a piece of a map that is made once and can stand anywhere: turned, flipped, with other values, on another map. **What counts as an area, what may change about it and what never does is Clarence's decision, map by map.** Don't classify places yourself. No map in the game is made this way yet: Orc Canyon is first, once Clarence has marked its areas.

| File | What it does |
| --- | --- |
| `js/area.js` | `made(id, {...})` describes a kind of area; `mapOf({...})` joins areas and roads into a map. All fields are explained at its top |
| `js/area-land.js` | The ground, where one can walk, fences, caves, platforms, from a list. Gives the same names as a `<level>-map.js` file |
| `js/area-props.js` | Tools for scenery. What stands in the way (`SOLID`) and hides a player (`objects`) comes out of the same words that draw it, so there is no `-objects.js` file to make |
| `js/orc-props.js` | The orcs' things: huts, fires, palisades, gates, platforms. Another look gets a file like it |
| `js/area-level.js` | `levelOf(map, {...})`: the rules, on top of `island.js` |
| `js/area-world.js` | `drawMap(map, models, ramp)`: draws it in the colours of its look |
| `js/area-check.js` | `faults(map)` and `kindFaults(kind, look)`: what is wrong, in words. About 0.3 seconds a map. **This, and not tests per map, is what checks a generated variant** |

`test/sample/areas.js` has eight small kinds and two arrangements of them, only for tests. Copy its form, not its areas.

## Making a kind

1. Write it as if it stood at 0, 0 on the ground 0 and looked along x. `t` in `dress` turns everything along; use `t.thing(x, z, yaw)` for something that only this area has.
2. `may`: only what Clarence said may change, with `base` as it is on the approved map. `keeps`: what must always be true, each with a test.
3. Give every enemy's place a name (`spots`) and say in `fits` who belongs there. The map says who stands there in `who`.
4. Doors stand at the edge of a level place. A road starts a metre inside, so its height must be the area's there.
5. `kindFaults('<id>', LOOK)` must be empty: it tries both ends of everything in `may`, also flipped.

## Limits of the engine

- Three chests per map (Clarence, 30 Dec 2026): one hidden or behind a group of mobs, one guarded by the mini-boss (both `tier:1`), and one in the Endzone (`tier:2, after:true`). What is in a chest is drawn anew for each game from what its tier can hold (`LOOT` in `js/chests.js`; Clarence, 30 Dec 2026: "All chests should have randomized contents"), so a place only says the tier. `faults` says when that isn't so. One lever per map; it opens all gates, and a gate may not be a shortcut.
- **Endzone**: what lies behind the boss. An area with `beyond:true`, behind the arena, with the third chest and the `portal`. The way there opens by itself once the boss is beaten. Each map has its own; Orc Canyon's is the fortress in `canyon-places.js`.
- Wherever there are heights, a player should be able to jump attack somebody below from a ledge (last tests in `test/canyon.test.mjs`).
- The boss's ground lies past `far` in x, and what throws one there throws along x, so that area can't be turned.
- Floors above each other (the wizards' tower) aren't in `area-land.js` yet. Only platforms with a ramp are.
- The purple lines of God mode still come from `tools/barriers.mjs`, before release.

## Rebuilding a map that exists

Compare a rebuilt map with the old one: ground, places, chests, enemies. Clarence approves it from pictures of both.
