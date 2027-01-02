// Which clip a critical strike and a death are shown with. Every enemy, small or large, may bring clips of its own under these names, and
// whatever is missing falls back to a more general one, down to the one everybody has.
// The rules only remember in cause what hurt a fighter last (infects in sim.js): the type of the attack, as in attack-types.js, or the name
// of a status effect. So a new death is one more clip in the enemy's moves file, and no code.
//
//   when                                   names, the first that is there counts. by: sword, axe or spear
//   dies of a critical strike from behind  felled_<by>, felled
//   dies of one in front                   slain_<by>, slain
//   dies of anything else, or without      defeat_<cause>, such as defeat_poison, defeat_shot, defeat_grab or defeat_jump; then defeat
//   the player's strike on a big enemy     <clip>_<id of his kit>, such as critical_orc; then <clip>Big
export const DEATH_CAUSES = (types, effects) => [
  ...Object.keys(types).filter(type => types[type].hurts !== false),
  ...Object.keys(effects),
];
// has: is there a clip of this name? behind: struck from behind. by: the weapon of a critical strike, or '' if it was none. Gives back a
// name, or 'defeat'.
export const deathClipFor = ({ behind, by, cause }, has) =>
  [...(behind ? [by && 'felled_' + by, 'felled'] : by ? ['slain_' + by, 'slain'] : []), cause && 'defeat_' + cause].find(
    name => name && has(name),
  ) || 'defeat';
export const criticalClipFor = (clip, foe, has) => (!foe.giant ? clip : [`${clip}_${foe.id}`].find(has) || clip + 'Big');
// Is this one of the clips of a critical strike that kills, in which the weapon drags him along? And is it any death?
export const isKillingStrike = id => /^(felled|slain)/.test(id),
  isDyingClip = id => isKillingStrike(id) || /^defeat/.test(id);
