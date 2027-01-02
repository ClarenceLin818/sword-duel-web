# Building a boss or mini-boss

Copy `js/content/isle/big-toast/`, the plainest one. For a mini-boss with a single phase copy `js/content/isle/scoutmaster/`.

## Steps
1. `js/definitions/numbers.js`: his entry, with `blows` for every attack, `pause` and `waits`.
2. His folder in his map's folder, with rules, moves, model and look:
   - Rules: a spec from `bossSpec`, his kit through `registerKit`, a class that extends `BossSim`, and `registerEnemy` with `bossEntry`. The comments above `bossSpec` and `registerKit` in `js/engines/boss.js` explain every field.
   - Every move has a type in `attacks`, see `js/definitions/attack-types.js`. The type decides what the player can do against it.
   - Look: ends with `registerLargeLook`. The fields are explained at the top of `js/drawing/boss-view.js`.
3. The map's card: his entry in `bosses`, with one tip for each special attack. `calm` means no second phase.
4. Music, if he gets any: `MUSIC_PIECES` in `js/sound/music.js`, and `music` in his kit.
5. Tests: `ROLES` in `test/roles.test.mjs`, and a file of his own for what only he does.

Every boss gets these by himself: the shockwave at half health, strength for up to four players, the attack picker, God mode and the Gods' offer.

## Keep true
- An attack only hits where his weapon or a shock along the ground is seen
- Each attack can be answered, and its warning shows which answer

## Check
`node tools/test-quick.mjs kits drills fair census roles`, then `npm run balance`
