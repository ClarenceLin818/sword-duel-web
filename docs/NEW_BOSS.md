# Adding a boss

Copy from the boss nearest in kind and open only that one: `boss.js` (Big Toast, the base), `paladin.js` (area attacks, healing), `orc.js` (thrown weapon, charge), `shogun.js` (fast, grab, stances).

## Card to fill in first

Name, arena, size, weapon, look. Health and posture against one player (the others scale: see `pair.size` in the spec). Attack list with damage, which flash red, what changes in phase two. Music brief. What the fight teaches.

## Files

- `js/<id>.js`: a class that extends `BossSim`, its spec (spread `BOSS`) and its kit made with `enlist`.
- `js/<id>-moves.js`, `js/<id>-model.js`; a look in `js/boss-view.js`.
- One line at the END of `BOSSES` in `js/bosses.js` (online and in logs a boss goes by his place), wrapped in `armed(...)`.
- His arena: `data/<map>.json`, `MAP_IDS` and `FLOORS` in `js/sim.js`, `MAPS` in `js/ui.js`, the load list in `js/main.js`, the radius in `test/camera.test.mjs`.
- `index.html` import map.

## Every boss must have (Clarence's standing rules) — tick each before handing over

- [ ] Phase two at half health, with a shockwave that knocks back and hurts (`shocks` in `boss.js`, drawn by `shock.js`). Mini-bosses too.
- [ ] Red flash on every attack that can't be blocked or parried; listed in the kit's `unparryable`.
- [ ] Posture bar: a full bar drops him to one knee and opens a critical strike, with his own reaction clip.
- [ ] Works for 1 to 4 players (`pair.size`, target choice).
- [ ] The attack picker in the menu lists his attacks (`drills`), so one attack can be repeated for practice.
- [ ] God mode: one hit beats him; a grab may still hold the player but costs nothing (`test/god.test.mjs`).
- [ ] The Gods' offer after five deaths to him (`gift.js`), and the shotgun works on him (`boss-gun.js`).
- [ ] The camera locks on to him by itself (bosses only), and never clips in his arena (`lens.js`, `test/camera.test.mjs`).
- [ ] Name and health bar at the bottom, stagger bar at the top.
- [ ] Music: his own piece in `PIECES` in `js/music.js` with a build-up into phase two, after Clarence has heard and approved it. Until then he is the silent one in `test/music.test.mjs`.
- [ ] Tips for the menu in his `BOSSES` line, one per special attack.
- [ ] Souls in `js/levels.js` `earns` if a level ends with him.

Then: `npm run roster`, `npm run test:quick`, `node tools/balance.mjs 30 "<name>"`, a preview for Clarence, and a branch for the releaser.
