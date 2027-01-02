# Sword Duel, browser version: guide for Claude

Read this instead of exploring. It is the map of the code, the rules that must not be broken, and the cheapest way to do the common jobs. Keep it under 200 lines; put detail in `docs/`.

## Never open these (they cost tens of thousands of tokens and tell you nothing)

- `data/*.json`: models and arenas, up to 4.4 MB.
- `vendor/` (three.js, PeerJS), `js/blades.js` and `js/*-objects.js` (all written by tools), `sounds/`, `img/`.
- `README.md` is for players. `docs/ROSTER.md` has every number of every weapon, mob and boss: read that, not the mob files, to compare or look up numbers.
- A `*-model.js` or `*-moves.js` file of a mob you are not changing. Each is 10 to 50 KB of coordinates.

## What the game is

Plain ES modules and Three.js, no build step, no server. `index.html` loads `js/main.js`. Live at GitHub Pages from `main`: a push to `main` publishes within 1 to 5 minutes.

One rule shapes everything: **a fight is a pure function of the players' inputs.** `js/sim.js` steps the fight 60 times a second from packed inputs (one number per player per tick). Online play, rollback, fight logs and replays all depend on that. So:

- Anything that changes a fight goes through the packed input or the state `sim.s`. Drawing code (`view`, `*-view.js`, `*-world.js`, audio, UI) must never write to `sim.s`.
- No `Math.random()` or clocks in rules. Enemies use the seed in their state.
- New state is plain numbers on a fighter or on `sim.s`, so it copies and replays.

## What is in the game, and when it is loaded

`js/catalog.js` is the one list: levels, arenas, enemies, bosses, weapons, tools, items, by name (id). Each map has a card, `js/<map>-card.js` (words, numbers, and functions that fetch its files). The menus, the network, the tests and a Run's draw all go by it.

- Before the menu only the cards, the engine and one arena are loaded. The rules, looks and land of a fight come when it starts: `once(what, name, go)` in `main.js` (what: `{ level }`, `{ boss }`, `{ enemy, arena }`), through `stock.js` and `need` in `catalog.js`. So **never import a mob, boss or level by name from a shared file**; look it up in `js/registry.js`, where every fetched file puts itself (`joins` rules, `wears` looks, `appears` big bodies, `opens` levels, `GRIPS` holds, `WORLDS`, `LINES`, `PLANS`, `FORGET`).
- `view.setMap` frees a map's graphics when another place is built. What a view file makes for a fight it gives back in `free()`.
- Tests and tools that need content begin with `await needAll()` from `js/catalog.js`. `test/maps.test.mjs` checks every map by itself: a new one is covered as soon as its card is in the list.
- The packed input has two halves (see `pack` in `sim.js`): `tool`, `item` and `emote` (1 to 31 each) and up to 24 weapons have room. `tool` is the special attack or secondary weapon that is used, `item` a healing pot; `emote` is still free.

## Map of `js/`

| Area | Files |
| --- | --- |
| Balance numbers | **`numbers.js`: health, posture, damage and rests of every mob and boss, side by side.** Health, posture and Souls follow from the enemy's type (`TYPES`), the map's tier (`TIERS`, `ranked`) and the number of players (`COMPANY`). Look: `docs/ROSTER.md` |
| Rules of a fight | `sim.js` (RULES, fighters, attacks, block, parry, posture), `moves.js` (players' clips, joined by a tool from the animation files), `motion.js`, `push.js`, `backstab.js`, `landing.js`, `edges.js`, `sight.js`, `aim.js` (a free camera throw or jump attack goes to what is under the reticle) |
| A Run (three maps, tier 1 to 3) | `run.js` (`drawn` draws one map per tier from `poolOf(tier)` by a seed, what goes along, times of the teleport), `portal.js` and `bonk.js` (drawing). The rules are in `island.js`: `opts.run`, `finish`, `departs`, falling and being brought back (`returns`, `fallen`, `bonks`, `ISLAND.revive`). Online the host draws and sends the maps, which one it is, and the packs (`runCard`). A single map is a Run of one (`singleOf` in `lands.js`), on tier 2 and 3 with the levels one would have by then (`AHEAD`, `geared`); Scout Island isn't. Texts: the Run pages in `ui.js` |
| Players' numbers | **`weapons.js`: one record per weapon** (damage, posture, reach, throw and more; speed, weight and timings are in `weapon-classes.js`, the poses in `moves.js`), `RULES` in `sim.js`, `levels.js` (Souls, stats) |
| What all have in common | `attack-types.js` (every attack of everybody has a type, with its rules), **`weapon-classes.js` (Sword, Axe, Spear, Stick, Club, Hoe, Log, Hammer: the times of their basic blows, for players and enemies alike, and every weapon as a variant with one speed)**, `grabs.js` (every grab), `wards.js` (bosses who now and then block or parry), `body.js` (bones and poses of the big enemies; all their arms go through `arm`, `heaved`, `shafted` and `hilted`), `handling.js` (the rules for hands and arms of everybody, small ones through `solve` in `pose.js`; all are on; they may change where a blow travels, never when it hits), `effects.js` and `effects-view.js` (status effects such as poison, on any fighter), `tools.js` (what shotgun and spin attack do in a fight: wait, use), `ends.js` (which clip for a death or a critical strike). For people: `docs/MOB_RULES.md` |
| AI duelist | `bot.js` (also the brain of Scout-like mobs, through `scoutBot` and friends) |
| Mobs | On the cards; `mobs.js` joins them with their rules. Each mob: `<id>.js` (spec and rules), `<id>-moves.js` (clips), `<id>-model.js` and `<id>-look.js` (look). Scout-like mobs extend `ScoutSim` in `scout.js`; big ones extend `MobSim`. `blocks.js` has the ready-made parts: `MobSim`, `Charges`, `Throws`, `Shots`, `Blinks`, `Tosses` |
| Bosses | On the cards; `bosses.js` joins them with their rules, tips and the Gods' offer. `boss.js` (BossSim, Big Toast), `paladin.js`, `orc.js`, `shogun.js`, `witch.js` (mini-boss, with `effects.js`), `scoutmaster.js` and `chieftain.js` (mini-bosses, one phase, also mobs of the practice; the Chieftain shares `hunter-moves.js` and `troll-model.js` with the Troll), each with `-moves`, `-model` and `-look`; `boss-view.js` draws them; `boss-gun.js`, `gift.js` (Gods' offer), `shock.js` (phase two shockwave), `music.js` |
| Items and chests | `items.js` (**the item class**: one record per item, and what all items of a kind share: key, how long it lasts, how many; what a player has is `p.bag`), `item-view.js` (how each looks), `chests.js` (**the chest class**: what can be in one, `LOOT`; how one looks and sounds on each map, `LOOK`), `chest-view.js`, `shotgun.js` (its model and the arm that fires it) |
| Levels | `island.js` is the level engine (mobs who see, hear, chase; pots; chests; cannon). Per level: `<name>-places.js` **where everybody and everything stands**, `<name>.js` only the rules that no other level has, `<name>-map.js` land, `<name>-objects.js` (made by `tools/<name>-objects.mjs`), `<name>-world.js` drawing, `<name>-barriers.js` (made by `tools/barriers.mjs`), `<name>-sound.js`. Shared: `lands.js`, `barrier-view.js`, `level-map.js`, `jump-spots.js`, `levels.js`. Levels are `island`, `canyon`, `kingdom`, `castle` (the samurai level; its map, objects and world files start with `samurai-`, and `samurai.js` is the Samurai mob) |
| Maps made of areas | `area.js` and `area-*.js`: areas that are described once and joined into a map. `area-kinds.js` has the 13 kinds Clarence named. Orc Canyon is made of them: `canyon-places.js` says which stand where (also its boss arena and its Endzone, the fortress), `canyon-look.js` with `orc-props.js` and `fortress-props.js` how they look. Kingsbell Road too: `kingdom-places.js` (which stand where), `kingdom-look.js`, `kingdom-castle.js` (its Endzone), on `town-land.js`, `town-props.js`, `town-build.js`, `castle-build.js`, `town-world.js` and `area-tower.js` (towers with 2 to 5 floors). Neither has an `-objects.js`. **Read `docs/AREAS.md` first** |
| Arenas | `arena.js` draws from `data/<map>.json`; name, floor, picture and crowd are on a card; `crowd.js` |
| Screen | `view.js` (fighters, camera, building and freeing a map), `lens.js` (camera never clips), `pose.js`, `ui.js` (menus, HUD), `level-menu.js`, `inspect.js`, `audio.js` |
| Modes and online | `main.js` (the loop and every mode), `net.js` (PeerJS), `stock.js` (loading), `version.js`, `session.js` (up to 4), `brawl.js` (PvP for 4), `tutorial.js`, `drills.js`, `log.js` (fight logs), `input.js` |

To find where one thing is wired in, grep for an example's id instead of reading: `grep -il peasant js/*.js index.html tools/*.mjs test/*.mjs`.

## Common jobs

- **Change a number** (health, damage, posture, speed): edit `js/numbers.js` (an enemy) or `js/weapons.js` (a player's weapon), then `npm run roster`. Collect several tweaks into one change.
- **Make a blow or a whole weapon faster or slower**: `js/weapon-classes.js`, never in one enemy's clips; then `node tools/blades.mjs` and `npm run roster`.
- **Does a weapon hit with its edge or point, and not with its shaft or the air?** `node tools/edge.mjs` (everybody, 15 seconds) or `node tools/edge.mjs orcaxe`.
- **How is a weapon held, and does it move with weight?** `npm run census` (20 seconds; or `node tools/census.mjs troll`). Limits that only go down: `test/census.test.mjs`. After lowering a count, lower its limit: `node tools/census.mjs --limits`.
- **Show a change to an attack**: `node tools/film.mjs /tmp/film --before ../before orcaxe,slash1,1.6` makes before and after clips on one page (several minutes: give it a long timeout). `--close` shows only him, from near, before and after beside each other, for how he holds his weapon. `--stills` makes four pictures of each instead, in a tenth of the time.
- **Move, add or remove a mob, chest or fire in a level**: `js/<name>-places.js`, nothing else. What is in a chest is drawn from the seed: `js/chests.js`.
- **A new item**: a record in `ITEM` (`js/items.js`), its model (`js/item-view.js`), a line in `LOOT` (`js/chests.js`) if chests can hold it, and its rules in `js/tools.js` if it does something at a button. Inventory, prompts, Runs and the network follow the record. **A new look for chests**: a record in `LOOK` (`js/chests.js`), and `chests:` with its name on the map's card or `look:` on one chest.
- **Change shared code without changing how anything plays**: `git worktree add ../before origin/main`, then `node tools/same.mjs ../before` plays 308 fights in both and names every one that differs (40 seconds). `--but a,b` leaves out fields of the state that are new on purpose, `--why` tells the first difference. Then begin a line of the commit message with `Plays the same`: GitHub compares that commit with the one before it and fails if a fight differs. Never write it on a change that is meant to be felt.
- **Change something about all attacks of a kind, or give an enemy a kind of attack**: `docs/MOB_RULES.md`. Never write a rule for one enemy that a type already has. Who fights whom goes by `side` on the fighter (`hostile` in `sim.js`), never by his number.
- **New mob**: `docs/NEW_MOB.md`. A Scout-like mob is a 1 KB rules file plus a look and clips; a big one picks its rules from `js/blocks.js`.
- **New boss**: `docs/NEW_BOSS.md`, with the list of what every boss must have.
- **New level**: `docs/NEW_LEVEL.md`, with the rules Clarence set for all levels.
- **Is it too easy or too hard?** `npm run balance` plays scripted fights against every enemy in seconds, with no AI tokens. It also runs every night on GitHub; the report is `BALANCE.md` on the branch `balance`.
- **Anything bigger than a tweak**: fill in `docs/FEATURE_CARD.md` with Clarence before building. Check it against the pillars in `docs/DESIGN.md`.

## Tests

- **While building, only `npm run test:quick`** (or `node tools/test-quick.mjs --since main` on a branch with commits; `node tools/test-quick.mjs sumo boss` for named files). It runs the tests that read the files you changed and prints only failures. Slow tests of single maps run only if a file of that map changed (`test/due.js`; `node tools/changed-maps.mjs` lists each map's files), and it says how many were left out. **`NOT TESTED HERE` means what it says**: no test reads that file, and the green line above is about something else. A test that checks a file it doesn't import says so in a line of its own: `// covers: js/grabs.js`.
- `npm run lint` (8 seconds) finds names that don't exist, which no test sees in `main.js` or `ui.js`. Run it after any change to `js/`.
- **Don't run `npm test` in a thread that builds something.** GitHub runs every test and the browser check at each push to any branch (`.github/workflows/tests.yml`, about six minutes). Push, end the turn, and read the result later:
  `gh api repos/ClarenceLin818/sword-duel-web/commits/<full sha>/check-runs --jq '.check_runs[]|.name+": "+.status+" "+(.conclusion//"")'`. What failed is in the job's log: `gh api repos/ClarenceLin818/sword-duel-web/actions/jobs/<check run id>/logs | grep -A6 FAIL`.
- `npm test` runs everything here (about five minutes): only for the release thread, and only if GitHub can't be read.
- `npm run smoke` starts the game in a real browser and begins every way to play once: every level, a Run, the tutorial, every boss and every enemy (two minutes). It finds errors in drawing, menus (it opens every page) and the fight screen, which no test loads, and it fails if the screen changes the fight. It doesn't play online. `node tools/smoke.mjs sumo canyon` tries only those. Run that after changing `view.js`, `ui.js`, `main.js`, a `*-look.js` or a `*-world.js`.
- **No new test file per mob.** `test/mobs.test.mjs` checks every mob; a new one gets a line in its table. The same goes for attacks (`types`), roles, kits, weapon classes and maps: whoever is in the catalog is checked. A file of its own is only for what nobody else does.
- Never run `node --test` bare for a look: it prints about 200 KB. `npm run test:verbose` exists for the rare case you need it; pipe it to a file and grep.
- Don't re-run a suite that passed if nothing changed since.

## Publishing (one release at a time)

1. Work on a branch. Hand work to another thread as a branch name, not as a patch file.
2. `git fetch origin main` and rebase or merge right before. Never force push `main`. Never push a clone made before 27 Dec 2026 12:56 (history was rewritten then to remove a sound that must not return).
3. If any file under `js/`, `css/`, `data/` or `index.html` changed: raise `data-version` at the top of `index.html`, the only place where the number stands. After adding or removing a file in `js/`: `node tools/files.mjs` (`test/files.test.mjs` checks). Changes to `docs/`, `tools/`, `test/` and this file need no new version.
4. `npm run roster`, commit as `Version N: what changed for players`, and push that commit to a branch first. Both checks on GitHub, `tests` and `browser`, must pass for exactly this commit (see Tests).
5. Then push the same commit to `main`. If `main` has moved meanwhile, merge and check again.
6. Don't open the live page's js files with the new number before the Pages run is done: that browser keeps the old file under the new number for ten minutes.

All players in a fight need the same version.

## Which model does what (Clarence, 29 Dec 2026)

- Sonnet: releases, number changes, simple mobs built from the recipe.
- Opus: new bosses, levels, combat mechanics, animation.
- Fable: only when Clarence asks for it, or for research and bugs Opus can't solve.

## House rules

- Sounds are our own synthesised ones. Music only in boss fights, each piece after Clarence's OK.
- Original designs only: inspired by other games, never their names, characters or assets. This repo is public.
- New mobs, bosses and maps get a preview that Clarence approves before they go live.
- Comments say what and why in plain words, as the existing ones do. Match the style of the file you are in.
- Keep the game engine-neutral where it is cheap: numbers in `numbers.js` or in one spec object, behaviour in code. The game will be ported to an engine once it is complete.
