// The chests are drawn from the seed of the game (js/rules/chests.js). A test that needs a certain thing in a certain chest asks for a seed that puts it there.
import { dealLoot } from '../../js/rules/chests.js';

// what: what the map's chests of tier 1 must hold, in the order of the map: seedFor('spin', 'pot')
export function seedFor(...what) { const chests=what.map(() => ({ tier:1 })); for (let seed=1;seed<9999;seed++) if (dealLoot(seed,chests,1).every((d,n) => d.holds===what[n])) return seed; throw new Error(`no draw gives ${what}`); }
