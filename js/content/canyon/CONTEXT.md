# canyon/ - Orc Canyon

Tier 1. From the dry ford up to the catapult, which throws the player into The Bonepit to Big Chop. Behind it lies the orc fortress with the best chest.

## Who is here
- `orcs/`: two orcs of a player's size, with club and axe
- `troll/`: throws spears. `chieftain/`: the mini-boss, a stronger Troll who shares `troll/troll-shared-moves.js` and `troll/troll-model.js`
- `bullhorn/`: twice a player's size, with a log
- `big-chop/`: the boss. `big-chop/big-chop-axe.js` draws his axe in flight

## Open first
- `canyon-places.js`: which areas there are, where, and who stands in them. At its end are the two areas only this map has
- The kinds of area: `js/engines/areas/area-kinds.js`
- Looks: `canyon-look.js`, made of `orc-props.js` and `fortress-props.js`
- `canyon.js` only joins these. This level has no rules of its own

## Keep true
- The land comes from the areas, so there is no objects file to write anew
- A change of an area's kind reaches Kingsbell Road too
- After changing the land: `node tools/barriers.mjs canyon`

## Check
`node tools/test-quick.mjs canyon area maps`
