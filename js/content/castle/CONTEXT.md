# castle/ - Road to the Shogun

Tier 3, the last map of a Run. From a village through the castle town to the Shogun, past the Mountain Witch. The player walks into the boss's arena through a great gate pushed open by hand.

## Who is here
- `peasant/`, `samurai/`, `hatamoto/`: a player's size. `samurai/samurai-armor.js` is the armour, which the Archer wears too
- `archer/`: his bow and arrows are in `archer/archer-bow.js`
- `sumo/`: bare hands, and he grabs
- `witch/`: mini-boss in two shapes, with poison
- `shogun/`: the boss. The red sky and his blood are in `shogun/shogun-blood.js`

## Open first
- Who and what stands where: `castle-places.js`, in metres
- `castle.js`: this level's own rules: the great gate, the gate behind the witch's hut, the witch as a second boss
- The land: `castle-map.js`. What is drawn: `castle-world.js`

## Keep true
- This map is not made of areas
- After moving anything that stands in the way: `node tools/castle-objects.mjs`, then `node tools/barriers.mjs castle`
- `node tools/castle-clips.mjs` finds things that hang in the air or reach into each other

## Check
`node tools/test-quick.mjs castle maps`
