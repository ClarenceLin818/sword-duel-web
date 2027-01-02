# test/ - what must stay true

- `npm run test:quick`: the tests for what you changed
- `node tools/test-quick.mjs sumo boss`: these two
- `npm test`: all, about five minutes. GitHub runs them at every push, so don't repeat them by hand

## Which test guards what
- Structure: `boundaries.test.mjs` (who uses whom), `names.test.mjs` (readable names), `files.test.mjs` (the list in `index.html`), `guides.test.mjs` (the guides name only what exists)
- Everybody, without naming anyone: `kits.test.mjs`, `mobs.test.mjs`, `maps.test.mjs`. New content is checked as soon as it is on a card
- Clarence's decisions as tables: `mobs.test.mjs` (`SAID`), `roles.test.mjs` (`ROLES`), `tiers.test.mjs`. A new enemy gets a line there
- Handling and fair hits: `census.test.mjs`, `fair.test.mjs`
- Online: `session.test.mjs`, `accepts.test.mjs`
- One enemy or map: the file with its name

## Keep true
- Never skip a test or raise a limit to get it green. Limits only go down
- A test that needs enemies or maps begins with `await fetchAllScripts()`
- A slow test of one map takes `due` from `due.js`
- If a test reaches a file only through others, name it in a comment that begins with `covers:`, or the quick run misses it
