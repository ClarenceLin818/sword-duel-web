// Where the land of a level ends in a ledge, by its ground and what stands on it. For the rules in level-rules.js, and for tools/barriers.mjs.
// down: the ground lies this much lower one step on. steep: or it falls by this much within ahead metres. rim: how wide the strip of level ground in front of a ledge can be on which open says no, metres. dry: a ledge is at least this high over DEEP, so that nobody walks off a beach.
export const LEDGE={ down:.4, steep:.75, ahead:.45, rim:3, dry:.9 };
// Does a step to x, z towards a leave ground as high as y? What stands there, or rises, still stops everyone.
export const over=({ ground, DEEP }, bars, x, z, a, y) => { const h=ground(x,z); if (h>y+LEDGE.down||y<DEEP+LEDGE.dry||bars(x,z,y)) return false; return h<=y-LEDGE.down||h-ground(x+Math.sin(a)*LEDGE.ahead,z+Math.cos(a)*LEDGE.ahead)>LEDGE.steep; };
// Is this the level strip in front of a ledge, with nothing between it and the drop on one side, and nothing between it and open ground on another? One can walk on it.
const rim=({ ground, DEEP }, open, bars, x, z) => {
  const h=ground(x,z), D=.25, most=D*LEDGE.steep/LEDGE.ahead; let drop=false, way=false; if (h<DEEP+LEDGE.dry||bars(x,z,h)) return false;
  for (let k=0;k<8;k++) { const u=Math.sin(k*Math.PI/4), w=Math.cos(k*Math.PI/4); let y=h; for (let r=D;r<=LEDGE.rim;r+=D) { const X=x+u*r, Z=z+w*r; if (bars(X,Z,y)) break; const q=ground(X,Z); if (q>y+most) break; if (y-q>most) { drop=true; break; } if (open(X,Z)) { way=true; break; } y=q; } if (drop&&way) return true; } return false; };
// The same for a square of 0.2 metres, worked out once, because looking all round takes a while. which: whatever open and bars depend on besides the place, such as an open gate.
const seen=new Map(), CELL=.2;
export const rimmed=(land, open, bars, x, z, which=0) => { let all=seen.get(land); if (!all) seen.set(land,all=new Map()); const i=Math.round(x/CELL), j=Math.round(z/CELL), key=((i+2048)*4096+j+2048)*4+which; let is=all.get(key); if (is===undefined) all.set(key,is=rim(land,open,bars,i*CELL,j*CELL)); return is&&!bars(x,z,land.ground(x,z)); };
