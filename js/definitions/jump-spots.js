// Jump Testing, in the menu of the levels while God mode is on, asked for by Clarence: places to try the jump, and how the level is made ready for one.
// The places are on the levels' cards (jumps). from: x, z and the way the player looks. up: which storey of a tower. mob: the one enemy who is there, by his fighter's number. chases: he is after the player from the start. Here each also has land: the id of its level.
import { LEVELS } from './catalog.js';
export const SPOTS=LEVELS.flatMap(l => (l.jumps||[]).map(j => ({ ...j, land:l.id })));
// Puts the player there in a level that has just begun. Everyone else on the way is gone, except the boss, who is the last one, and whoever belongs to the place.
export function place(sim, { from:[x,z,face], up=0, mob }) {
  const f=sim.s.f; f.forEach((m,i) => { if (i===sim.me||i===f.length-1||i===mob?.who) return; const far=-70-3*i; Object.assign(m,{ state:'dead', health:0, t:9, x:far, z:-70, lx:far, lz:-70 }); });
  Object.assign(sim.p,{ x, z, lx:x, lz:z, sx:x, sz:z, face, ...(up&&{ up, su:up }) }); if (!mob) return;
  const m=f[mob.who], [a,b]=mob.at; Object.assign(m,{ x:a, z:b, lx:a, lz:b, home:[a,b], face:mob.face, eyes:mob.face }); if (mob.chases) sim.wake(mob.who-1); }
