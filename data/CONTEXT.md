# data/ - models the browser fetches

One job: shapes and colours of arenas, fighters and the players' weapons. One file per concern.

- `data/arenas/<id>/scene.json`: look and pieces of an arena. `data/arenas/<id>/crowd.json`, where people watch
- `data/fighters/skeleton.json`: the bones. `data/fighters/body.json`: the shape on them
- `data/weapons/models.json`: the players' weapons
- `data/palette.json`: the colours of the two teams, and those they share

Don't read the files whole, some have megabytes. `test/data.test.mjs` lists every field and what it may hold.

## Who reads them
`js/drawing/arena-files.js` and `js/drawing/figure-files.js`. Arenas use centimetres with z up, and `js/definitions/arena-geometry.js` turns them into the game's metres with y up.

An arena's name, size and crowd are on its map's card in `js/content/`, not here. Enemies have their models in their own folders.

## Keep true
Code finds a piece by its tag, never by its name, size or order.

## Check
`node tools/test-quick.mjs data`, then `node tools/same-drawing.mjs ../before`
