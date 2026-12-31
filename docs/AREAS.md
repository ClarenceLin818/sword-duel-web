# Maps made of areas

An area is a piece of a map that is made once and can stand anywhere: turned, flipped, with other values, on another map. **What counts as an area, what may change about it and what never does is Clarence's decision, map by map.** Don't classify places yourself. Orc Canyon (`canyon-places.js`) and Kingsbell Road (`kingdom-places.js`) are made this way; Scout Island and the samurai level aren't yet.

| File | What it does |
| --- | --- |
| `js/area.js` | `made(id, {...})` describes a kind of area; `mapOf({...})` joins areas and roads into a map. All fields are explained at its top |
| `js/area-land.js` | The ground, where one can walk, fences, caves, platforms, from a list. Gives the same names as a `<level>-map.js` file |
| `js/area-props.js` | Tools for scenery. What stands in the way (`SOLID`) and hides a player (`objects`) comes out of the same words that draw it, so there is no `-objects.js` file to make |
| `js/orc-props.js` | The orcs' things: huts, fires, palisades, gates, platforms. Another look gets a file like it |
| `js/town-land.js`, `js/town-props.js`, `js/town-build.js`, `js/town-world.js` | The same for a look with meadows, streets, houses, brooks and a tower: Kingsbell Road's. Its look names it as `land` |
| `js/area-tower.js` | A round tower with 2 to 5 floors above each other: steps, storeys, where one can stand |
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

## Which kinds go with which look

A look says in `lacks` what its land can't do, and a kind says in `needs` what it can't do without. `mapOf` refuses a kind that doesn't fit. Today `town-land.js` has no caves and no rock to climb (`caves`, `rocks`), and `area-land.js` has no floors above each other (`storeys`). So the lair and the gorge don't stand in Kingsbell Road's look yet, and the wizards' tower not in Orc Canyon's.

## The way back

Every map has a way back to the section before the boss, open only once he is beaten (Clarence, 31 Dec 2026). The area that holds it says `back:true`, and `faults` says when there is none, when it leads nowhere, or when one can reach the boss along it before.

- Orc Canyon: `bridge:{ from, to, w }` on the area of the boss, with the totem that falls as one of its `moves`. Until `WAY` seconds after his fall nobody can get on to it.
- Kingsbell Road: the drawbridge, with rules of its own in `kingdom.js`.

## Limits of the engine

- Three chests per map (Clarence, 30 Dec 2026): one hidden or behind a group of mobs, one guarded by the mini-boss (both `tier:1`), and one in the Endzone (`tier:2, after:true`). What is in a chest is drawn anew for each game from what its tier can hold (`LOOT` in `js/chests.js`; Clarence, 30 Dec 2026: "All chests should have randomized contents"), so a place only says the tier. `faults` says when that isn't so. One lever per map; it opens all gates, and a gate may not be a shortcut.
- **Endzone**: what lies behind the boss. An area with `beyond:true`, behind the arena, with the third chest and the `portal`. The way there opens by itself once the boss is beaten. Each map has its own; Orc Canyon's is the fortress in `canyon-places.js`.
- Wherever there are heights, a player should be able to jump attack somebody below from a ledge (last tests in `test/canyon.test.mjs`).
- The boss's ground lies past `far` in x, and what throws one there throws along x, so that area can't be turned.
- One tower per map. It can be turned, but not flipped (`sided`), because its stairs go one way round. A place that only a leap or a ledge leads to is marked `high:true`.
- The purple lines of God mode still come from `tools/barriers.mjs`, before release.

## Rebuilding a map that exists

Compare a rebuilt map with the old one: ground, places, chests, enemies. Clarence approves it from pictures of both.
