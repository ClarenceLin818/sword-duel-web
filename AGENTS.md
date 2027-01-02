# Sword Duel

A sword fighting game for the browser: plain ES modules and three.js, no build step, no server. `index.html` starts `js/app/main.js`.

This file only points the way. Find your task below, open that one guide, then the few files it names.

| Your task | Guide |
| --- | --- |
| Numbers of an enemy or weapon, the list of what is in the game | `js/definitions/CONTEXT.md` |
| Attack, block, parry, grabs, effects, AI duelist | `js/rules/CONTEXT.md` |
| What bosses, small enemies or levels have in common | `js/engines/CONTEXT.md` |
| One enemy, boss or map | `js/content/CONTEXT.md` |
| What is on screen in a fight | `js/drawing/CONTEXT.md` |
| Sounds and music | `js/sound/CONTEXT.md` |
| Online fights and fight logs | `js/online/CONTEXT.md` |
| Main loop, game modes, menus, buttons, tutorial | `js/app/CONTEXT.md` |
| Arenas, fighters and weapon models as data | `data/CONTEXT.md` |
| Reports, comparisons and generated files | `tools/CONTEXT.md` |
| Which test to run or change | `test/CONTEXT.md` |
| A new mob, boss or level | `docs/new-content/CONTEXT.md` |
| Releasing a version | `docs/rules/release.md` |

## Always true

- **Same buttons, same fight.** Online play and replays depend on it. Rules use no clock and no `Math.random`, and drawing never writes to `sim.state`.
- **Folders use each other one way only.** `tools/layers.mjs` says who may use whom, and a test holds the code to it. One map never uses another's files.
- **Shared code names no enemy or map.** It looks them up in `js/definitions/registry.js`.
- **Names are full words, lines are short.** `node tools/names.mjs` counts, and the count never goes up.
- **Everything is our own design.** No names, characters or assets of other games. The repo is public.

## Don't open

They are long and say nothing about how the game works: `vendor/`, `sounds/`, `img/`, the JSON in `data/`, `js/definitions/blades.js`, and every `*-objects.js`, `*-barriers.js` and `*-model.js` you aren't changing.

## Before you commit

1. `npm run test:quick` runs the tests for what you changed.
2. `npm run lint`
3. Changed a file in `js/`, `css/` or `data/`, or `index.html`? See `docs/rules/release.md`.

The comment at the top of each file says what it is for. When a guide and the code disagree, the code is right: correct the guide in the same change.
