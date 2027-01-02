# Building a level

Build it from areas, as in `js/content/canyon/`. Its rules file is 14 lines. New enemies come first, each in a round of their own.

## Steps
1. A folder in `js/content/` with the files that `js/content/CONTEXT.md` lists for a map. An area map needs no objects file.
2. `<map>-places.js`: areas, roads and who stands on which spot. The kinds are in `js/engines/areas/area-kinds.js`, and `js/engines/areas/area.js` explains every field.
3. `<map>-look.js`: what the words of the areas look like here. The list of words is at the top of `area-kinds.js`.
4. `<map>.js`: `makeLevel` with the arena, the boss and the tier, and an import for everybody who stands there.
5. `<map>-card.js`, and one line for it in `js/definitions/catalog.js`. The fields are explained at the top of the catalog.
6. The boss's arena: its model in `data/arenas/<id>/`, and its entry on the card. Its `place` is the highest so far, because fights store arenas by number.
7. Add the level to `tools/barriers.mjs` and run it. Add it to the list in `tools/same-drawing.mjs` too.
8. Pictures: `img/level-<id>.jpg` from `tools/level-maps.html`.

## Keep true
- Three chests, and a way back from the boss to the section before him
- The player can walk every way in both directions
- On tier 1 to 3 a Run can draw the level at once, so release it only when it is finished

## Check
`node tools/test-quick.mjs maps area tiers chests run level-map level-sound`, then play it from start to end
