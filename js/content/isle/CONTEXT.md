# isle/ - Scout Island

The first and easiest level. Tier 0, not part of a Run. From the beach to the cannon, which shoots the player over to Big Toast on Ember Isle.

## Who is here
- `scout/`, `sergeant/`, `depraved/`: a player's size. `scout/scout.js` is the plainest small enemy and a good example
- `scoutmaster/`: mini-boss with long arms, in front of the chest with the spin attack
- `big-toast/`: the boss. `big-toast/big-toast.js` is the plainest boss and a good example

## Open first
- Who and what stands where: `isle-places.js`. Places are pixels of the drawn picture, one is 0.15 m
- The land: `isle-map.js`. What is drawn: `isle-world.js`
- `isle.js` only joins these. This level has no rules of its own

## Keep true
- Tier 0 has numbers of its own, easier than the other tiers', in `js/definitions/numbers.js`
- After moving anything that stands in the way: `node tools/isle-objects.mjs`, then `node tools/barriers.mjs isle`

## Check
`node tools/test-quick.mjs island maps`
