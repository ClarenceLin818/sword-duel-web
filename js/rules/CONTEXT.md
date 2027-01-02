# rules/ - the fight itself

One job: turn the players' buttons into the next moment of a fight.

## Uses
`js/definitions/` only. Never an enemy, boss or level by name.

## Open first
- Attack, block, parry, posture, critical strike: `sim.js`. It is long and stays whole, because these change each other within one step. Search it for the state or move you need
- Backstab: `backstab.js`. Grabs: `grabs.js`, and the types of attack in `js/definitions/attack-types.js`
- Poison and the like: `effects.js`
- Shotgun and spin attack: `player-tools.js`. Chests: `chests.js`
- More than two players: `brawl.js`. Three maps in a row: `run.js`
- The AI duelist, who also moves the small enemies: `bot.js`
- Bosses who block or parry: `boss-blocking.js`

## Keep true
- All that matters is in `sim.state`, as plain values, so it can be copied, sent and replayed
- Anything new a player can do goes through the packed buttons, see `packInput` in `sim.js`
- Time runs in steps of `STEP_SECONDS`. No clock, no `Math.random`

## Check
- Nothing should play differently: `node tools/same.mjs ../before`, where `../before` is a worktree of `main`
- Something should: a test that plays it, beside the others in `test/sim.test.mjs`
