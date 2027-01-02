# kingdom/ - Kingsbell Road

Tier 2. From the fields through the town to Sir Brightmane on Kingsbell Square. Behind him a drawbridge leads to the castle, its king and the throne.

## Who is here
- `knight/`, `wizard/`: a player's size
- `mounted/`: horse and rider as one body
- `grand-wizard/`: mini-boss on the roof of the tower, built on `wizard/`
- `brightmane/`: the boss
- `throne/`: the king, the scene on the throne, and the friends' fight for it

## Open first
- `kingdom-places.js`: which areas there are, where, and who stands in them
- `kingdom.js`: this level's own rules, among them the doors of the castle and the throne
- Square and castle: `kingdom-endzone.js`, drawn by `kingdom-endzone-look.js`
- Looks: `kingdom-look.js`, made of `town-props.js` and `town-walls.js`

## Keep true
- It stands on the land of a town, `js/engines/areas/town-land.js`, not on the canyon's
- A change of an area's kind reaches Orc Canyon too
- After changing the land: `node tools/barriers.mjs kingdom`, and `node tools/kingdom-clips.mjs` finds things that reach into each other

## Check
`node tools/test-quick.mjs kingdom area maps`
