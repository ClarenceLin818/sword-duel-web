// Jump Testing, in the menu of the levels while God mode is on, asked for by Clarence: places to try the jump, and how the level is made ready for one.
// land: which level it is in, by its number in lands.js. from: x, z and the way the player looks. up: which storey of a tower. mob: the one enemy who is there, by his fighter's number. chases: he is after the player from the start.
export const SPOTS=[
  { name:'The cliff by the cannon', hint:'sprint and jump into the sea', land:0, from:[191,37.1,1.5] },
  { name:'A high terrace', hint:'jump down to the path', land:0, from:[172.3,34.2,5.5] },
  { name:'Attack from above', hint:'sprint, jump and attack on the way down', land:0, from:[172.3,34.2,5.5], mob:{ who:4, at:[159.3,47.2], face:5.5 } },
  { name:'The beach', hint:'jump standing, running and sprinting', land:0, from:[15,32,1.57] },
  { name:'A canyon ledge', hint:'jump down to the canyon floor', land:1, from:[158.6,3.6,3.93] },
  { name:'Escape from an Orc', hint:'jump off the ledge ahead', land:1, from:[158.1,-7.6,5.5], mob:{ who:1, at:[162.8,-12.4], face:5.5, chases:true } },
  { name:'The wizards’ tower', hint:'walk or jump off the roof, over its low wall', land:2, from:[126,21,Math.PI], up:3 },
  { name:'The Shogun’s terrace', hint:'sprint and jump down into the courtyard', land:3, from:[244,10,-1.57] },
];
// Puts the player there in a level that has just begun. Everyone else on the way is gone, except the boss, who is the last one, and whoever belongs to the place.
export function place(sim, { from:[x,z,face], up=0, mob }) {
  const f=sim.s.f; f.forEach((m,i) => { if (i===sim.me||i===f.length-1||i===mob?.who) return; const far=-70-3*i; Object.assign(m,{ state:'dead', health:0, t:9, x:far, z:-70, lx:far, lz:-70 }); });
  Object.assign(sim.p,{ x, z, lx:x, lz:z, sx:x, sz:z, face, ...(up&&{ up, su:up }) }); if (!mob) return;
  const m=f[mob.who], [a,b]=mob.at; Object.assign(m,{ x:a, z:b, lx:a, lz:b, home:[a,b], face:mob.face, eyes:mob.face }); if (mob.chases) sim.wake(mob.who-1); }
