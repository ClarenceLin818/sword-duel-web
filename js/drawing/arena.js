// Draws an arena from its layout file, with the toon light, fog and sky the arena design asks for.
import * as THREE from 'three';
import { crowdVertexData, CROWD_SHADER_HEAD, CROWD_SHADER_BODY } from './crowd.js';
import { motionVertexData, MOTION_SHADER_HEAD, MOTION_SHADER_BODY } from './motion.js';
import { worldPolygons } from '../definitions/arena-geometry.js';
import { CAMERA_RULES, isThinPiece } from './camera-walls.js';
const SCALE = 0.01,
  DEGREE = Math.PI / 180;
// The arena files are in cm, left-handed with z up; three.js is in metres, right-handed with y up: swap y and z.
const point = ([x, y, z]) => new THREE.Vector3(x * SCALE, z * SCALE, y * SCALE),
  direction = ([x, y, z]) => new THREE.Vector3(x, z, y);
const randomFrom = state => () => (
  (state = (Math.imul(state ^ (state >>> 15), 1 | state) + 0x6d2b79f5) | 0),
  ((state ^ (state >>> 14)) >>> 0) / 4294967296
);

// The light is the same everywhere, that of The Saltworks: above which N dot L a surface is lit, half lit or in the shade, how bright that
// is, and which way the sun shines, in degrees.
export const ARENA_LIGHT = {
  toon: {
    bandsByNdotL: [
      { above: 0.35, linearBrightness: 1 },
      { above: -0.05, linearBrightness: 0.8 },
      { above: -1, linearBrightness: 0.58 },
    ],
    shadeTint: '#E3E6FF',
  },
  sun: { rotation: { pitch: -52, yaw: 90 } },
};

export function createLights(numbers = ARENA_LIGHT) {
  const [lit, half, dark] = numbers.toon.bandsByNdotL,
    shade = dark.linearBrightness,
    halfLit = (half.linearBrightness - shade) / (1 - shade),
    steps = 200,
    pixels = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const ndl = ((i + 0.5) / steps) * 2 - 1,
      brightness = ndl > lit.above ? 1 : ndl > half.above ? halfLit : 0;
    pixels.set([brightness * 255, brightness * 255, brightness * 255, 255], i * 4);
  }
  const ramp = new THREE.DataTexture(pixels, steps, 1);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  const rotation = numbers.sun.rotation,
    sunDirection = direction([
      Math.cos(rotation.pitch * DEGREE) * Math.cos(rotation.yaw * DEGREE),
      Math.cos(rotation.pitch * DEGREE) * Math.sin(rotation.yaw * DEGREE),
      Math.sin(rotation.pitch * DEGREE),
    ]),
    tint = new THREE.Color(numbers.toon.shadeTint);
  const sun = new THREE.DirectionalLight('#fff', Math.PI);
  sun.position.copy(sunDirection).multiplyScalar(-70);
  sun.color.setRGB(1 - shade * tint.r, 1 - shade * tint.g, 1 - shade * tint.b);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 150 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0005;
  return { ramp, sun, ambient: new THREE.AmbientLight(numbers.toon.shadeTint, shade * Math.PI) };
}

const HEAD = 'uniform vec3 fCol;uniform float fD,fH,fZ,fS,fM;varying vec3 vW;\n';
const BODY =
  '{vec3 c=cameraPosition*100.,r=vW*100.-c;float L=length(r),e=max(L-fS,0.);' +
  'float z0=c.y+r.y*min(fS/L,1.),dz=r.y*(e/L);float o=fD*exp2(-fH*(z0-fZ)),q=fH*dz;' +
  'float I=abs(q)>.001?(1.-exp2(-q))/q:1.;float K=max(exp2(-o*I*e),1.-fM);' +
  'gl_FragColor.rgb=mix(fCol,gl_FragColor.rgb,K);}';
function pattern(texture) {
  const size = texture.px,
    pixels = new Uint8Array(size * size * 4),
    random = randomFrom(size + texture.cmPerTile),
    cell = Math.max(1, size / 32),
    seen = new Map();
  const key = (x, y) => {
    const place = x + ',' + y;
    if (!seen.has(place)) seen.set(place, random());
    return seen.get(place);
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let brightness = 1;
      if (texture.pattern === 'speckle') {
        const tone = key((x / cell) | 0, (y / cell) | 0);
        brightness = tone < 0.12 ? 1 - texture.strength * 1.6 : tone > 0.86 ? 1 + texture.strength * 0.5 : 1;
      }
      if (texture.pattern === 'planks') brightness = x % 16 === 0 ? 1 - texture.strength * 3 : 1 - texture.strength * key((x / 16) | 0, 0);
      if (texture.pattern === 'courses') {
        const row = (y / 16) | 0,
          shiftedX = (x + (row % 2) * 16) % size;
        brightness =
          y % 16 === 0 || shiftedX % 32 === 0 ? 1 - texture.strength * 2.2 : 1 - texture.strength * key((shiftedX / 32) | 0, row);
      }
      if (texture.pattern === 'pixel') {
        const tone = random();
        brightness = 1 + texture.strength * ((tone < 0.3 ? -1 : tone > 0.75 ? 0.55 : 0) + 0.5 * (key((x / 16) | 0, (y / 16) | 0) - 0.5));
      }
      const value = Math.max(0, Math.min(255, brightness * 242));
      pixels.set([value, value, value, 255], (y * size + x) * 4);
    }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

// The crowd's clock and mood, shared by every arena; flames, leaves and water use the clock too. The view moves them on each frame.
// uErupt 0 to 1 turns Ember Isle's campfires into pillars of flame, uSince is the seconds since that began.
export const crowdUniforms = { uTime: { value: 0 }, uCheer: { value: 0 }, uErupt: { value: 0 }, uSince: { value: 99 } };
const MOVES = {
  crowd: ['aCrowd', 3, crowdVertexData, CROWD_SHADER_HEAD, CROWD_SHADER_BODY],
  motion: ['aMotion', 2, motionVertexData, MOTION_SHADER_HEAD, MOTION_SHADER_BODY],
};
// over: uniforms of its own in place of the shared ones. uEye: where the camera is, for an arena that isn't in the middle of the world.
// Every mesh says what it is for the camera, see camera-walls.js.
export function buildArena(model, ramp, over = {}) {
  const group = new THREE.Group(),
    fogNumbers = model.fog,
    groups = {};
  const fog = {
    fCol: { value: new THREE.Color(fogNumbers.color) },
    fD: { value: fogNumbers.fogDensity / 1000 },
    fH: { value: fogNumbers.fogHeightFalloff / 1000 },
    fZ: { value: fogNumbers.location.z },
    fS: { value: fogNumbers.startDistance },
    fM: { value: fogNumbers.fogMaxOpacity },
  };
  const toon = (hex, map, unlit, moves) => {
    const material = unlit
      ? new THREE.MeshBasicMaterial({ color: hex })
      : new THREE.MeshToonMaterial({ color: hex, gradientMap: ramp, map });
    if (map) material.color.multiplyScalar(1 / Math.pow(242 / 255, 2.2));
    if (moves) material.customProgramCacheKey = () => moves + (over.uEye ? 'eye' : '');
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, fog);
      if (moves) {
        Object.assign(shader.uniforms, crowdUniforms, over);
        const move = MOVES[moves][4];
        shader.vertexShader =
          (over.uEye ? 'uniform vec3 uEye;\n' : '') +
          MOVES[moves][3] +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n' + (over.uEye ? move.replaceAll('cameraPosition', 'uEye') : move),
          );
      }
      shader.vertexShader =
        'varying vec3 vW;\n' +
        shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader = HEAD + shader.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + BODY);
    };
    return material;
  };
  const kind = piece => (piece.crowd ? 'crowd' : piece.motion ? 'motion' : '');
  for (const piece of model.pieces)
    if (piece.visible !== false) (groups[piece.material + '|' + piece.castShadow + '|' + kind(piece)] ??= []).push(piece);
  for (const pieces of Object.values(groups)) {
    const positions = [],
      normals = [],
      uvs = [],
      movement = [],
      thin = [],
      moves = kind(pieces[0]),
      mat = model.materials[pieces[0].material],
      tile = mat.texture?.cmPerTile || 100;
    for (const piece of pieces)
      for (let isThin = +isThinPiece(piece), faces = worldPolygons(piece), i = 0; i < faces.length; i++) {
        const face = faces[i],
          normal = direction(face.normal),
          corners = face.verts.map(point),
          flatNormal = face.normal;
        for (let i = 1; i < corners.length - 1; i++) {
          const turn = corners[i]
            .clone()
            .sub(corners[0])
            .cross(corners[i + 1].clone().sub(corners[0]));
          for (const k of turn.dot(normal) < 0 ? [0, i + 1, i] : [0, i, i + 1]) {
            positions.push(corners[k].x, corners[k].y, corners[k].z);
            normals.push(normal.x, normal.y, normal.z);
            const place = face.verts[k];
            if (moves) movement.push(...MOVES[moves][2](piece, place));
            if (k === 0) thin.push(isThin);
            if (mat.texture?.world)
              Math.abs(flatNormal[2]) > 0.9
                ? uvs.push((place[0] + 50) / tile, (place[1] + 50) / tile)
                : uvs.push((Math.abs(flatNormal[0]) > 0.5 ? place[1] + 50 : place[0] + 50) / tile, place[2] / tile);
            else uvs.push(face.uv[k][0] / tile, face.uv[k][1] / tile);
          }
        }
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (moves) geometry.setAttribute(MOVES[moves][0], new THREE.Float32BufferAttribute(movement, MOVES[moves][1]));
    const mesh = new THREE.Mesh(geometry, toon(mat.hex, mat.texture ? pattern(mat.texture) : null, mat.unlit, moves));
    mesh.castShadow = pieces[0].castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    const motionKind = pieces[0].motion?.kind;
    Object.assign(mesh.userData, {
      thin: Uint8Array.from(thin),
      air: !!motionKind && motionKind !== 'sway' && motionKind !== 'cloth',
      hops: pieces[0].crowd ? CAMERA_RULES.crowd : 0,
    });
    group.add(mesh);
  }
  const skyNumbers = model.sky,
    sky = new THREE.Mesh(
      new THREE.SphereGeometry(skyNumbers.radius * SCALE, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          a: { value: new THREE.Color(skyNumbers.horizonColor) },
          b: { value: new THREE.Color(skyNumbers.zenithColor) },
          m: { value: new THREE.Color(skyNumbers.midColor) },
          e: {
            value: new THREE.Vector4(skyNumbers.horizonElevation, skyNumbers.midElevation, skyNumbers.zenithElevation, skyNumbers.steps),
          },
        },
        vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 p;uniform vec3 a,b,m;uniform vec4 e;void main(){float d=degrees(asin(normalize(p).y));' +
          'float t=d<e.y?.5*clamp((d-e.x)/(e.y-e.x),0.,1.):.5+.5*clamp((d-e.y)/(e.z-e.y),0.,1.);' +
          't=floor(t*(e.w-1.)+.5)/(e.w-1.);gl_FragColor=vec4(t<.5?mix(a,m,t*2.):mix(m,b,t*2.-1.),1.);' +
          '\n#include <colorspace_fragment>\n}',
      }),
    );
  sky.renderOrder = -1;
  group.add(sky);
  group.userData.mood = { sky: sky.material.uniforms, fog: fog.fCol };
  return group;
}
