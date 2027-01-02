// Lets the player choose one attack in the menu, which the boss then repeats until they choose another. Only when they fight him alone,
// because online every browser would have to agree.
// The list is made from the boss's kit (boss.js): every move that has a name, then every string of several moves. A move, or a string, that
// only one half of the fight has is marked: hot for the second phase, cold for the first. A boss with one phase has no marks.
// A kit can say more in drills, all of it optional: skip: moves that are no attacks to choose, such as what follows a grab. far: how near
// the player has to be for a move that is in none of his strings, or for one that should start from elsewhere. hot, cold: moves of one
// phase that the strings don't show. names: names that say more than the move's own.
const FAR = 5; // when nothing else says how near
const phase = (all, kit) =>
  !kit.spec.hot
    ? { hot: false, cold: false }
    : { hot: all.length > 0 && all.every(string => !string.w), cold: all.length > 0 && all.every(string => !string.hot) };

export function drillsOf(kit) {
  if (kit.drilled) return kit.drilled;
  const { skip = [], far = {}, hot = [], cold = [], names = {} } = kit.drills || {},
    name = move => names[move] || kit.M[move].name,
    seen = new Set(),
    out = [];
  for (const move in kit.M) {
    const title = name(move);
    if (skip.includes(move) || kit.M[move].wards || kit.M[move].warded || !title || seen.has(title)) continue;
    seen.add(title); // a move drawn twice, for his left and his right, is one attack
    const all = kit.strings.filter(string => string.moves.includes(move)),
      first = all.filter(string => string.moves[0] === move),
      phases = phase(all, kit);
    out.push({
      id: move,
      name: title,
      moves: [move],
      far: far[move] ?? (Math.max(0, ...(first.length ? first : all).map(string => string.far)) || FAR),
      hot: phases.hot || hot.includes(move),
      cold: phases.cold || cold.includes(move),
      back: move === 'behind',
    });
  }
  for (const string of kit.strings)
    if (string.moves.length > 1)
      out.push({
        id: string.moves.join('+'),
        name: string.moves.map(name).join(', '),
        moves: string.moves,
        far: string.far,
        ...phase([string], kit),
        back: false,
      });
  return (kit.drilled = out);
}

export const drillCalled = (kit, id) => (id && drillsOf(kit).find(string => string.id === id)) || null;
