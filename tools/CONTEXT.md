# tools/ - run by hand with `node tools/<name>.mjs`

The top of each file says how to call it. None of them is part of the game.

| You want to | Tool |
| --- | --- |
| Know whether the game still plays the same | `tools/same.mjs` |
| Know whether it still looks the same | `tools/same-drawing.mjs` |
| Show a change in motion, before and after | `tools/film.mjs` |
| See all numbers side by side | `tools/roster.mjs` |
| See how hard everybody is | `tools/balance.mjs` |
| Judge how weapons are held and hit | `tools/census.mjs`; in detail `hands.mjs`, `edge.mjs`, `heavy.mjs` |
| Start every way to play in a browser | `tools/smoke.mjs` |
| Find imports in the wrong direction | `tools/layers.mjs` |

## Tools that write files
| After changing | Run |
| --- | --- |
| which scripts there are | `tools/files.mjs`, for the list in `index.html` |
| clips, weapon times or a `hitLine` | `tools/blades.mjs` |
| the land of a map | `tools/barriers.mjs` |
| what stands on Scout Island or the Road to the Shogun | `tools/isle-objects.mjs` or `tools/castle-objects.mjs` |
| how a level looks from above | `tools/level-maps.html`, for its picture in `img/` |

## Keep true
To compare with the version before: `git worktree add ../before origin/main`. Tools ask `tools/scripts.mjs` where a script is, by its name.
