# Adding a boss

Copy from the boss nearest in kind and open only that one: `boss.js` (Big Toast, the base), `paladin.js` (area attacks, healing), `orc.js` (thrown weapon, charge), `shogun.js` (fast, grab, stances).

## Card to fill in first

Name, arena, size, weapon, look. Health and posture against one player (the others scale: see `pair.size` in the spec). Attack list with damage and posture, which flash red or yellow, what changes in phase two. Music brief. What the fight teaches.

## Files

- `js/numbers.js`: an entry with `size`, `parried`, `blows`, `pause`, `first`, `waits`, `firsts`; health, posture and Souls come from `lord(type, home)`: `boss` or `mini`, and the tier his numbers are for outside a map.
- `js/<id>.js`: a class that extends `BossSim`, its spec (`{ ...built('<id>'), name, map, ... }`) and its kit made with `enlist`. Every field of a kit is explained above `enlist` in `js/boss.js`.
- `js/<id>-moves.js` (damage comes from `blows('<id>')`), `js/<id>-model.js`; `js/<id>-look.js`, which ends with `appears(...)` (copy `js/orc-look.js`).
- A card for him in `bosses` of his map's card, with `place` one higher than the last (his place in the menu), his `tips`, and the functions that fetch his `rules` and `look`. Online and in fight logs he goes by his id.
- At the end of `js/<id>.js`: `joins('<id>',lord(KIT,Sim,{ ... }))`. A mini-boss in a level gets `mini:true` there: his name and bar then show while he is after somebody near, and the camera locks on to him like on a boss.
- `hot:0` in his spec for one phase only: no shockwave, no tip about it, no phases in the attack picker (`scoutmaster.js`).
- His arena: `data/<map>.json` and a line in `arenas` of a card (`place` one higher than the last, `floor`, `picture`), the radius in `test/camera.test.mjs`.
- `node tools/files.mjs`, which lists the new files in `index.html`.

## What he gets without any work

From `BossSim`, `enlist` and his card: the shockwave at the change of phase, the attack picker (from his moves), God mode, the Gods' offer and the shotgun, the lock-on, one to four players and whom he goes for, the posture bar with the knee and the critical strike, the pauses between attacks, name and bars, the tips about parrying and the shockwave, and his Souls. Grabs too, if his kit has `grabs`, and a random draw between kinds of a move with `variants`.

`node --test test/kits.test.mjs` checks all of that for every boss in the list and says what is missing.

## Still yours, tick each before handing over (Clarence's standing rules)

- [ ] Clips for walking, reeling, the critical strike (`struck`; one of the player's own on him: `critical_<id>` and the like, and deaths by cause, see `js/ends.js`), the rage (`ignite`, with `burst`: when the shockwave leaves) and his fall.
- [ ] Every attack has its type in the kit's `attacks`, and those that can't be blocked or parried are named in `red` (area attacks, shockwaves and grabs always are): that makes them flash red. Those in which a big enemy hits with his whole body go into `body` and flash red too. A regular attack that is held for longer is of the type `charged` and flashes yellow. The rules of each type: [MOB_RULES.md](MOB_RULES.md).
- [ ] A grab needs `grabs` and `holds` in the kit (top of `js/grabs.js`) and nothing else: red for as long as it can catch, the camera, holding and letting go come with it.
- [ ] Does he block or parry? Ask Clarence, boss by boss (`docs/MOB_RULES.md`). If so: `Wards` round his class, `wards` in his kit and in `js/numbers.js`, explained at the top of `js/wards.js`, and his row in `test/roles.test.mjs`.
- [ ] Phase two at half health (`hot`) changes something: `hot` weights in the strings, shorter rests.
- [ ] `drills`: from how far away the picked attack starts, if the usual distance doesn't suit it.
- [ ] The camera never clips in his arena (`lens.js`, `test/camera.test.mjs`).
- [ ] Music: his own piece in `PIECES` in `js/music.js` with a build-up into phase two, named in the kit's `music`, after Clarence has heard and approved it.
- [ ] One tip per special attack on his card (`tips`).

- [ ] The census names nothing: `node tools/census.mjs <id>` (hands, edge, heavy movement, floor). A new boss starts at 0 in `test/census.test.mjs`; never add him there. No blow with a weapon carries `front`, `near` or `ring`: the game stops on load.

Then: `npm run roster`, `npm run test:quick`, `node tools/smoke.mjs <id>`, `node tools/balance.mjs 30 "<name>"`, a preview for Clarence, and a branch for the releaser.
