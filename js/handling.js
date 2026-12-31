// How a weapon may be held, for everybody: players, small enemies (solve in pose.js) and big ones (arm, heaved, shafted and hilted in body.js). One record, so that a rule about hands is written once and reaches the whole game.
// Asked for by Clarence, 31 Dec 2026 (steps 2c-2 and 2c-3 of the plan for weapon handling). All rules are still off: with `on:false` every pose is drawn exactly as it is written. They are switched on one after the other, each after its own clips.
// Lengths are shares of somebody's own arm, from the shoulder to the fist, so that they fit a Peasant and a Shogun alike. How the hands go in a player's swings, how far apart they are and how a weapon is held at rest is in its class (weapon-classes.js).
export const HANDLING={
  neck:{ on:false, near:.40, soft:.12 }, // no fist comes nearer to the base of the neck than this; from soft further out it is already led round, so that it never jumps
  arm:{ on:false, most:.95 } }; // no arm is straighter than this

const LEN=v => Math.hypot(...v);
// Where a fist goes that wants to be at v. neck: the base of the neck. long: his arm. Gives back v itself while the rule is off or the fist is far enough away.
// The push grows gently from nothing at the edge to all of it in the middle, and it depends on the pose alone: so the same pose always gives the same hands, online too.
export function clear(v, neck, long, rule=HANDLING.neck) {
  if (!rule.on) return v; const d=v.map((x,i) => x-neck[i]), n=LEN(d), a=rule.near*long, b=a+rule.soft*long; if (n>=b) return v;
  const to=a+(b-a)*(n/b)**(b/(b-a)), k=n>1e-6?d.map(x => x/n):[0,0,1]; return neck.map((x,i) => x+k[i]*to); }
// How far an arm of this length may reach. far: where it ends without the rule.
export const stretch=(long, far, rule=HANDLING.arm) => rule.on?Math.min(far,long*rule.most):far;
