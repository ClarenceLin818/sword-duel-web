// Moves flames, sparks, palm leaves and the water's edge in the vertex shader. Shared by the arena previews and made to be
// copied into the browser version as it is. Everything is cosmetic: nothing here may be read by the fight.

// Two numbers per vertex: the thing's own phase 0..1, and 2 * kind + how strongly this point moves (0..1).
export const KINDS = { flame:0, spark:1, sway:2, tide:3 };
export function motionData(p, v) {
  const m=p.motion, reach=Math.min(1,Math.max(0,m.kind==='flame'?(v[2]-m.base)/100:m.kind==='sway'?Math.hypot(v[0]-m.x,v[1]-m.y)/400:0));
  return [m.phase, 2*KINDS[m.kind]+Math.min(.999,reach)];
}

// uTime in seconds. The position is in metres with y up; the arena's middle is at 0.
export const MOTION_HEAD='attribute vec2 aMotion;uniform float uTime;\n';
export const MOTION_BODY=`{
  float ph=aMotion.x, kind=floor(aMotion.y*.5+.0001), w=aMotion.y-2.*kind;
  if(kind<.5){ // flame: the tip licks and stretches, the foot stays
    float s=sin(uTime*9.+ph*40.)*.6+sin(uTime*14.3+ph*97.)*.4;
    transformed+=vec3(sin(uTime*6.1+ph*61.+w*4.)*.16*w,s*.17*w,cos(uTime*7.3+ph*53.+w*4.)*.16*w);
  }else if(kind<1.5){ // spark: rises out of the fire again and again
    float up=fract(uTime*(.45+.4*ph)+ph*7.);
    transformed+=vec3(sin(uTime*3.+ph*50.)*.12*up,up*.5,cos(uTime*2.6+ph*31.)*.12*up);
  }else if(kind<2.5){ // palm leaf: slow swing, more at the tip
    transformed+=vec3(sin(uTime*.9+ph*6.3)*.18,sin(uTime*1.7+ph*6.3)*.22,cos(uTime*.7+ph*6.3)*.12)*w;
  }else{ // water's edge: slides up the beach and back
    transformed.xz+=normalize(transformed.xz)*sin(uTime*.55+ph*6.3)*.55;
  }
}`;
