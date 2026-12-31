// How a weapon may be held, for everybody: players, small enemies (solve in pose.js) and big ones (arm, heaved, shafted and hilted in body.js). One record, so that a rule about hands is written once and reaches the whole game.
// Asked for by Clarence, 31 Dec 2026 (steps 2c-2 and 2c-3 of the plan for weapon handling). The rules are switched on one after the other, each after Clarence has seen its clips; with `on:false` a rule changes nothing.
// None of them counts while a blow lands (ledAt below): when a weapon hits, and where, stays as it is drawn.
// Lengths are shares of somebody's own arm, from the shoulder to the fist, so that they fit a Peasant and a Shogun alike. How the hands go in a player's swings, how far apart they are and how a weapon is held at rest is in its class (weapon-classes.js).
export const HANDLING={
  neck:{ on:true, near:.40, soft:.12 }, // no hand on a weapon comes nearer to the base of the neck than this; from soft further out it is already led round, so that it never jumps
  arm:{ on:false, most:.95 } }; // no arm is straighter than this

const LEN=v => Math.hypot(...v);
// How far from the base of the neck a fist has to stay that is drawn at v, in the measure of `long`, his arm. 0 while the rule is off.
// It grows gently out of the distance that is drawn, and depends on the pose alone: so the same pose always gives the same hands, online too, and no fist jumps.
export function room(v, neck, long, rule=HANDLING.neck) {
  if (!rule.on) return 0; const n=LEN(v.map((x,i) => x-neck[i])), a=rule.near*long, b=a+rule.soft*long; return n>=b?b:a+(b-a)*(n/b)**(b/(b-a)); }
// The same for a hand that holds on only partly, on from 0 to 1, while it lets go or takes hold again: a hand that holds nothing may go where it likes, to a flask or to its own chin, and must not drag the weapon about.
export function counted(v, neck, long, on) { const far=room(v,neck,long), n=LEN(v.map((x,i) => x-neck[i])); return far>n?n+(far-n)*on:far*on; }
// A fist led out of the neck's zone, straight away from the neck, until it is so far from it. Gives back v itself if it is far enough away.
export function away(v, neck, far) { const d=v.map((x,i) => x-neck[i]), n=LEN(d); if (n>=far) return v; const k=n>1e-6?d.map(x => x/n):[0,0,1]; return neck.map((x,i) => x+k[i]*far); }
// Both for one fist on its own. led: how much of the rule counts now, see ledAt.
export function clear(v, neck, long, led=1, rule=HANDLING.neck) { if (!rule.on||led<=0) return v; const to=away(v,neck,room(v,neck,long,rule)); return to===v?v:v.map((x,i) => x+(to[i]-x)*led); }
// How much the rules count at time t of a clip: 1, and 0 while a blow lands, so that no rule ever moves where or when a weapon hits (Clarence approved both, 31 Dec 2026). From EASE seconds before a blow the weapon glides back to where it is drawn, and as long after it
// away again. Every pose out of a clip carries it as `led`; one without it goes by the rules in full. A blow is hit to end, one of hits, or the moment a weapon is let go of; after a critical strike the weapon stays in the body until free.
const EASE=.14;
export function ledAt(clip, t) { let k=1; const blow=(a, b) => { const x=Math.max(0,a-t,t-b)/EASE; if (x<1) k=Math.min(k,x*x*(3-2*x)); };
  if (clip.hits) for (const h of clip.hits) blow(h.at,h.end??h.at); else if (clip.hit!=null) blow(clip.hit,Math.max(clip.end??0,clip.free??0,clip.hit)); if (clip.release!=null) blow(clip.release,clip.release); return k; }
// Between two poses.
export const ledOf=(a, b, k) => { const x=a.led??1; return x+((b.led??1)-x)*k; };
// How far an arm of this length may reach. far: where it ends without the rule.
export const stretch=(long, far, rule=HANDLING.arm) => rule.on?Math.min(far,long*rule.most):far;
