# app/ - the game around the fight

One job: read the buttons, move the fight on, draw it, and show the menus.

## Uses
Every other folder in `js/`. None of them uses this one.

## Open first
- The loop: `main.js`
- What differs between duel, free-for-all, boss fight and level: `modes/fight-mode.js` has what all share, and each mode has its file beside it
- A page of the menu: its file in `menu/`. The list of pages is `menu/menu-pages.js`, shared rows are in `menu/menu-parts.js`
- The fight screen, and how rows become buttons: `ui.js`
- Keys, controller, touch: `input.js` and `pointer.js`
- What a moment in a fight sounds like and how it shakes: `event-sounds.js`
- Settings: `settings.js`. Lock-on: `target-lock.js`. Tutorial: `tutorial.js`

## Keep true
- Shared files ask `game.fight` what is different and never which mode it is. `test/modes.test.mjs` checks it
- A member that one mode overrides with a getter is a getter in `FightMode` too
- Only what goes into the packed buttons reaches the fight

## Check
`npm run smoke` opens every page and starts every way to play. Few other tests see this folder, so try the change in the browser as well.
