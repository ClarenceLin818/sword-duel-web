# content/ - enemies, bosses and maps

One folder per map, and in it one folder per enemy who comes from there.

| Folder | Map | Guide |
| --- | --- | --- |
| `isle/` | Scout Island | `js/content/isle/CONTEXT.md` |
| `canyon/` | Orc Canyon | `js/content/canyon/CONTEXT.md` |
| `kingdom/` | Kingsbell Road | `js/content/kingdom/CONTEXT.md` |
| `castle/` | Road to the Shogun | `js/content/castle/CONTEXT.md` |
| `duel/` | arenas that belong to no level | only `duel/duel-card.js` |

## The files of an enemy
- `<id>.js`: what he does, and his numbers out of `js/definitions/numbers.js`
- `<id>-moves.js`: his clips. `<id>-model.js`: his body. `<id>-look.js`: joins both for the drawing

## The files of a map
- `<map>-card.js`: everything the menus say, who comes from here, and which files to fetch
- `<map>-places.js`: who and what stands where. Open this one to add, move or remove somebody
- `<map>.js`: only the rules no other level has
- `<map>-map.js`: the land. `<map>-world.js`: draws it. `<map>-sound.js`: what one hears
- `<map>-barriers.js` and `<map>-objects.js`: written by tools, never by hand

## Uses
`js/definitions/`, `js/rules/`, `js/engines/`, `js/drawing/` and `js/sound/`. Never another map. What two maps need goes to `js/engines/`.

## Keep true
Files here are fetched when a fight starts. They add themselves to `js/definitions/registry.js`, and nobody else imports them.

Something new: `docs/new-content/CONTEXT.md`
