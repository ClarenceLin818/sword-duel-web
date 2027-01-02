# drawing/ - what one sees in a fight

One job: show one moment of the fight. It reads the state and never changes it.

## Uses
`js/definitions/`, and for reading only `js/rules/` and `js/engines/`.

## Open first
- Fighters, weapons, camera, building and freeing a map: `view.js`
- Everybody with a body of his own: `boss-view.js`. The comment at its top explains every field of a look
- One enemy or map: its own folder in `js/content/`
- Arenas: `arena.js`. Maps made of areas: `area-world.js`
- Camera and walls: `camera-walls.js`
- Flash before an attack that can't be blocked: `flash-view.js`
- Map and minimap: `level-map.js`
- Which files a fight needs, and fetching them: `file-loader.js`

## Keep true
- Never write to `sim.state`. `Math.random` and clocks are fine only for what the fight doesn't know
- What is made for a fight is given back when the next place is built, in `free()`
- Flashes are a warning to the player. Their time comes from the rules, never from here

## Check
- Nothing should look different: `node tools/same-drawing.mjs ../before`
- Something should: `tools/film.mjs` puts before and after on one page, for Clarence
- `npm run smoke` starts every way to play in a browser
