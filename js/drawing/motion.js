// Moves flames, sparks, palm leaves and the water's edge in the vertex shader. Shared by the arena previews and made to be
// copied into the browser version as it is. Everything is cosmetic: nothing here may be read by the fight.

// Two numbers per vertex: the thing's own phase 0..1, and 2 * kind + how strongly this point moves (0..1).
export const MOTION_KINDS = { flame: 0, spark: 1, sway: 2, tide: 3, pillar: 4, ember: 5, cloth: 6 };
export function motionVertexData(piece, corner) {
  const motion = piece.motion,
    reach = Math.min(
      1,
      Math.max(
        0,
        motion.kind === 'flame'
          ? (corner[2] - motion.base) / 100
          : motion.kind === 'sway'
            ? Math.hypot(corner[0] - motion.x, corner[1] - motion.y) / 400
            : motion.kind === 'cloth'
              ? (motion.top - corner[2]) / motion.len
              : 0,
      ),
    );
  return [motion.phase, 2 * MOTION_KINDS[motion.kind] + Math.min(0.999, reach)];
}

// uErupt 0..1 turns the campfires into pillars of flame, uSince is the seconds since that began. Pillars and embers are built at
// full size and shrink to nothing in the middle of their fire while uErupt is 0. fires are 1.761 m apart, three to each of 16
// sides, 13.28 m from the middle. A side that the camera is outside of keeps small fires, so none stands between camera and floor.
// uTime in seconds. The position is in metres with y up; the arena's middle is at 0.
export const MOTION_SHADER_HEAD = 'attribute vec2 aMotion;uniform float uTime,uErupt,uSince;\n';
export const MOTION_SHADER_BODY = `{
  float ph=aMotion.x, kind=floor(aMotion.y*.5+.0001), w=aMotion.y-2.*kind, big=0.; vec2 mid=vec2(0.);
  if(uErupt>0.&&(kind<1.5||kind>3.5&&kind<5.5)){
    float a=floor(atan(transformed.z,transformed.x)/.3926991+.5)*.3926991; vec2 n=vec2(cos(a),sin(a)), t=vec2(-n.y,n.x);
    float side=clamp(floor(dot(transformed.xz,t)/1.761+.5),-1.,1.); mid=n*13.28+t*side*1.761;
    big=uErupt*smoothstep(0.,.16,uSince-.12*fract(side*.37+a*3.1))*(1.-smoothstep(10.8,12.3,dot(cameraPosition.xz,n)));
  }
  if(kind<.5){ // flame: the tip licks and stretches, the foot stays
    float s=sin(uTime*9.+ph*40.)*.6+sin(uTime*14.3+ph*97.)*.4;
    transformed+=vec3(sin(uTime*6.1+ph*61.+w*4.)*.16*w,s*.17*w,cos(uTime*7.3+ph*53.+w*4.)*.16*w)*(1.+big);
    transformed.xz=mid*step(.0001,big)+(transformed.xz-mid*step(.0001,big))*(1.+.35*big); transformed.y*=1.+.5*big;
  }else if(kind<1.5){ // spark: rises out of the fire again and again
    float up=fract(uTime*(.45+.4*ph)+ph*7.);
    transformed+=vec3(sin(uTime*3.+ph*50.)*.12*up,up*(.5+3.*big),cos(uTime*2.6+ph*31.)*.12*up);
  }else if(kind<2.5){ // palm leaf: slow swing, more at the tip
    transformed+=vec3(sin(uTime*.9+ph*6.3)*.18,sin(uTime*1.7+ph*6.3)*.22,cos(uTime*.7+ph*6.3)*.12)*w;
  }else if(kind<3.5){ // water's edge: slides up the beach and back
    transformed.xz+=normalize(transformed.xz)*sin(uTime*.55+ph*6.3)*.55;
  }else if(kind<4.5){ // pillar: shoots up past its height and settles, bulges run up it, the top sways
    float y=transformed.y, tall=big*(1.+.35*exp(-uSince*2.4)+.07*sin(uTime*7.+ph*40.)), lean=y*y*.012;
    transformed.xz=mid+(transformed.xz-mid)*sqrt(big)*(1.+.24*sin(y*2.1-uTime*13.+ph*6.3)+.5*exp(-uSince*4.))
      +vec2(sin(uTime*4.3-y*.8+ph*50.),cos(uTime*3.7-y*.8+ph*31.))*lean*big;
    transformed.y=y*tall;
  }else if(kind>5.5){ // banner: hangs from its top and swings in towards the middle and out, a slow wave running down it
    vec2 n=normalize(transformed.xz); float s=sin(uTime*1.5+ph*6.3-w*2.4)*.16+sin(uTime*2.7+ph*17.-w*4.)*.05;
    transformed.xz+=(n*s+vec2(-n.y,n.x)*sin(uTime*1.1+ph*9.)*.05)*w;
  }else{ // ember: thrown up out of the pillar, drifting outwards
    float up=fract(uTime*(.5+.35*ph)+ph*7.), q=ph*50.+uTime*1.5;
    transformed.xz=mid+(transformed.xz-mid)*big*(1.-up)+vec2(sin(q),cos(q))*(.35+.8*up)*big;
    transformed.y=(transformed.y+1.+6.5*up)*big;
  }
}`;
