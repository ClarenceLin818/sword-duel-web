// Lets the player choose one attack in the menu, which the boss then repeats until they choose another. Only when they fight him alone, because online every browser would have to agree.
// The list is made from the boss's kit (boss.js): every move that has a name, then every string of several moves. A move, or a string, that only one half of the fight has is marked: hot for the second phase, cold for the first. A boss with one phase has no marks.
// A kit can say more in drills, all of it optional: skip: moves that are no attacks to choose, such as what follows a grab. far: how near the player has to be for a move that is in none of his strings, or for one that should start from elsewhere. hot, cold: moves of one phase that the strings don't show. names: names that say more than the move's own.
const FAR=5; // when nothing else says how near
const phase=(all, kit) => !kit.spec.hot?{ hot:false, cold:false }:({ hot:all.length>0&&all.every(o => !o.w), cold:all.length>0&&all.every(o => !o.hot) });

export function drills(kit) {
  if (kit.drilled) return kit.drilled; const { skip=[], far={}, hot=[], cold=[], names={} }=kit.drills||{}, name=k => names[k]||kit.M[k].name, seen=new Set(), out=[];
  for (const k in kit.M) { const n=name(k); if (skip.includes(k)||kit.M[k].wards||kit.M[k].warded||!n||seen.has(n)) continue; seen.add(n); // a move drawn twice, for his left and his right, is one attack
    const all=kit.strings.filter(o => o.moves.includes(k)), first=all.filter(o => o.moves[0]===k), p=phase(all,kit); out.push({ id:k, name:n, moves:[k], far:far[k]??(Math.max(0,...(first.length?first:all).map(o => o.far))||FAR), hot:p.hot||hot.includes(k), cold:p.cold||cold.includes(k), back:k==='behind' }); }
  for (const o of kit.strings) if (o.moves.length>1) out.push({ id:o.moves.join('+'), name:o.moves.map(name).join(', '), moves:o.moves, far:o.far, ...phase([o],kit), back:false });
  return kit.drilled=out; }
export const drill=(kit, id) => id&&drills(kit).find(o => o.id===id)||null;
