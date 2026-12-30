// The Troll's charged throw, asked for by Clarence: his ordinary throw (javelin), held for longer. He leans far back behind the spear, stands there on his back leg while it glows yellow, and then puts his whole body behind it.
// A file of its own, because it is made from the ordinary throw. No drawing and no rules here, only numbers.
const HELD=.70; // how much longer he holds it than the ordinary one
const FROM=.56, ON=.68; // between these two moments of the ordinary throw he waits
export const heaving=T => ({ out:T.out+HELD, next:T.next+HELD });
// Leaning back, further with every moment: [how far on he is with waiting, the pose]. The spear trembles a little.
const DRAWN={
  hand:[[0,.38,.58,-.30],[.30,.40,.56,-.36],[.65,.40,.55,-.39],[1,.39,.58,-.40]], spear:[[0,-1,8,90],[.25,-2,9,90],[.45,0,8,90],[.62,-2,9,90],[.78,0,8,90],[.92,-2,8,90],[1,-1,7,90]], hold:[[0,.30,.36,0],[1,.30,.36,0]], off:[[0,-.10,.50,.64],[.4,-.06,.54,.64],[1,-.08,.54,.64]],
  body:[[0,2,-62,8],[.35,-5,-68,11],[.75,-8,-71,12],[1,-7,-70,12]], hips:[[0,.03,-.12,-.14],[.35,.04,-.18,-.20],[1,.05,-.21,-.22]], head:[[0,-4,-7,.3],[.5,-2,-8,.5],[1,-2,-8,.8]] };
export function heaved(javelin, T, hurt) {
  const { out }=heaving(T), late=k => (javelin.tracks[k]||[]).filter(r => r[0]>ON).map(r => [r[0]+HELD,...r.slice(1)]), early=k => (javelin.tracks[k]||[]).filter(r => r[0]<FROM-.03);
  const tracks=Object.fromEntries(Object.entries(DRAWN).map(([k,rows]) => [k,[...early(k),...rows.map(([u,...v]) => [FROM+u*(HELD+ON-FROM-.06),...v]),...late(k)]]));
  // He lifts his front foot while he leans back, and stamps it down as he throws.
  return { ...javelin, name:'Charged throw', calls:true, heavy:true, ...hurt, total:javelin.total+HELD+.25, hits:[{ at:out, end:out+.02, by:'none' }], go:[[T.out-.24+HELD,0],[out+.04,.75]],
    tracks:{ ...tracks, left:[[.90,out-.02,-.16,.46,.24],[1.42+HELD,1.66+HELD,-.14,.19]], right:[[.10,.34,.22,-.34],[out+.06,out+.32,.19,-.10],[1.66+HELD,1.88+HELD,.17,-.17]] } }; }
