// How a player pushes the great doors of the castle on Kingsbell Road and the great gate of the Shogun: they walk up, lay both hands on the leaves and strain, then drive them open step by step and give them a last shove. The rules are in kingdom.js and castle.js.
export const PUSH={ comes:.9, reach:.60 }; // comes: seconds until the hands are on the doors. reach: how far in front of them the player stands then, in metres

const clamp=(x, a, b) => Math.min(b,Math.max(a,x)), ease=x => { x=clamp(x,0,1); return x*x*(3-2*x); }, lerp=(a, b, k) => a+(b-a)*k;
// Both hands on the doors. phase: of the steps, 0 to 1. strain: 1 while they will not move yet. y, z: how high the hands lie and how far ahead, wide: how far from the middle, all in metres. k: 0 standing before them, 1 leaning in.
function lean(phase, strain, { y, z, wide }, k) {
  const S=Math.sin, W=phase*Math.PI*2, foot=off => { const u=((phase+off)%1+1)%1; return u<.72?[.17-.50*u/.72,0]:[-.33+.50*ease((u-.72)/.28),.085*S((u-.72)/.28*Math.PI)]; }, [ra,rh]=foot(0), [la,lh]=foot(.5), low=.05*S(W*2), hold=1-strain;
  return { root:0, p:[.02*S(W)*hold*k,-.02-.13*k-.012*low*hold,(-.06+.02*S(W*2)*hold)*k], c:[4+25*k+3*strain,4*S(W)*hold*k,2.5*S(W)*hold*k], look:-6*k+14*strain*k, g:[wide,y+.02*S(W)*hold,z], d:[-1,.08,0], e:[.05,1,.12], l:[-wide,y-.02*S(W)*hold,z], ld:[1,.08,0], le:[-.05,1,.12], lw:0, fr:[.13,rh*hold,lerp(.05,lerp(ra,.14,strain),k)], fl:[-.13,lh*hold,lerp(-.03,lerp(la,-.46,strain),k)] }; }
// t: seconds since they began. walk: how they look while they still walk up to the doors.
// land: whose doors they are, see DOOR in kingdom-castle.js and samurai-map.js.
export function pushPose(t, phase, walk, { DOOR, doorAt, handAt }) {
  t-=PUSH.comes; if (t<=0) return walk; const { strain:first, push, slip }=DOOR, strain=1-ease((t-first+.1)/.5), over=t-first-push, out=over>0?ease(over/.3):0;
  return lean(Math.max(0,t-first)*.72%1,strain,{ y:lerp(1.12,1.2,strain)+.012*Math.sin(t*31)*strain, z:PUSH.reach-.03+.12*out, wide:Math.min(handAt(Math.min(doorAt(t),slip))[1],.62) },ease(t/.7)*(1-.25*out)); }
