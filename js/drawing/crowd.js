// Moves the crowd in the vertex shader. Shared by the arena previews and made to be copied into the browser version as it is.
// Everything is cosmetic: nothing here may be read by the fight.
import { axesOfAngles } from '../definitions/arena-geometry.js';

// Three numbers per vertex: the bird's own phase 0..1 (plus 1 for those that duck out of the camera's way), how much a flap lifts this
// point (0 body, 1 wing tip), height above the seat in m.
export function crowdVertexData(piece, corner) {
  const upAxis = axesOfAngles(piece.rotation)[2],
    along =
      ((corner[0] - piece.location.x) * upAxis[0] +
        (corner[1] - piece.location.y) * upAxis[1] +
        (corner[2] - piece.location.z) * upAxis[2]) /
        piece.size.z +
      0.5;
  return [
    piece.crowd.phase + (piece.crowd.duck ? 1 : 0),
    piece.crowd.part === 'wing' ? along : piece.crowd.part === 'flag' ? 0.45 : 0,
    (corner[2] - piece.crowd.seat) / 100,
  ];
}

// uTime in seconds, uCheer 0..1. P is the position in metres with y up; the arena's middle is at 0.
export const CROWD_SHADER_HEAD = 'attribute vec3 aCrowd;uniform float uTime,uCheer;\n';
export const CROWD_SHADER_BODY = `{
  float ph=fract(aCrowd.x), turn=atan(transformed.z,transformed.x)/6.2831853+.5, on=step(fract(ph*13.7),mix(.6,1.,uCheer));
  float hop=abs(sin(3.1415927*(uTime*(1.1+.8*fract(ph*7.3))+ph*5.)))*mix(.12,.4,uCheer)*on;
  float lap=mod(uTime,15.)/5.*1.2-.1, wave=lap>1.1?0.:max(0.,1.-abs(lap-turn)/.08); wave=wave*wave*(3.-2.*wave);
  float flutter=smoothstep(.8,.95,sin(uTime*.7+ph*40.))*.5, beat=.5+.5*sin(6.2831853*(uTime*3.+ph*9.));
  float flap=max(wave,max(uCheer*on*(.45+.55*beat),flutter*beat));
  vec2 side=normalize(vec2(-transformed.z,transformed.x))*aCrowd.z*mix(.05,.1,uCheer)*sin(6.2831853*(uTime*(.35+.3*fract(ph*3.1))+ph));
  transformed+=vec3(side.x,max(hop,wave*.45)+aCrowd.y*flap*.8,side.y);
  if(aCrowd.x>=1.){ // sinks through its step while a low camera stands level with it or further out, so it never hides the fight
    float r=length(transformed.xz),
      duck=smoothstep(-1.4,-.8,dot(cameraPosition.xz,transformed.xz)/r-r)*(1.-smoothstep(5.5,8.,cameraPosition.y));
    transformed.y-=duck*(max(hop,wave*.45)+aCrowd.y*flap*.8+aCrowd.z+.06);
  }
}`;

// How loud the crowd is. Call cheer(CHEER_LEVELS.hit) when something happens and tick(dt) every frame, then hand level to uCheer.
export const CHEER_LEVELS = { start: 0.6, hit: 0.45, parry: 0.7, heavy: 0.8, break: 0.9, win: 1 };
export class CrowdMood {
  constructor() {
    this.level = 0;
    this.hold = 0;
  }
  cheer(strength) {
    if (strength >= this.level) {
      this.level = strength;
      this.hold = strength * 1.6;
    }
  }
  tick(deltaSeconds) {
    if (this.hold > 0) this.hold -= deltaSeconds;
    else this.level *= Math.exp(-deltaSeconds / 0.9);
    if (this.level < 0.01) this.level = 0;
    return this.level;
  }
}
