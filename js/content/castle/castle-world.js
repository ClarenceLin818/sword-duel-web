// Draws the way to the Shogun: the land, the village, the town, the witch's mountain and the castle. The rules know nothing of this but
// what tools/castle-objects.mjs takes from it, so run that after changing what stands there.
// Pieces use the arenas' own format (centimetres, z up), so that an engine can get them the same way as the other maps.
import * as THREE from 'three';
import { buildArena } from '../../drawing/arena.js';
import { MOTION_KINDS } from '../../drawing/motion.js';
import * as map from './castle-map.js';
import { LAND_FORGETTERS, LEVEL_WORLDS } from '../../definitions/registry.js';
import './castle-barriers.js';
import './castle-sound.js';
const { ground, noise, floorAt } = map,
  DEGREE = Math.PI / 180,
  lerp = (from, to, share) => from + (to - from) * share;
let seed = 7;
const random = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5) | 0;
    return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
  },
  randomIn = (start, end) => start + (end - start) * random(),
  pick = list => list[(random() * list.length) | 0];
const tex = (strength, pattern = 'pixel', cmPerTile = 800) => ({ pattern, px: 128, cmPerTile, strength, world: true });
// The light and the sky of a late autumn afternoon.
export const LEVEL_LOOK = {
  sky: {
    radius: 30000,
    horizonColor: '#F3DBA8',
    midColor: '#C4C7B8',
    zenithColor: '#7D9BAE',
    horizonElevation: 0,
    midElevation: 13,
    zenithElevation: 46,
    steps: 9,
  },
  fog: { location: { x: 0, y: 0, z: 0 }, fogDensity: 0, fogHeightFalloff: 0.12, startDistance: 4500, fogMaxOpacity: 0.7, color: '#DCCDA6' },
  haze: ['#DCCFAE', 60, 560],
  materials: {
    plaster: { hex: '#EAE0CB', texture: tex(0.035) },
    wood: { hex: '#6B4A33', texture: tex(0.07) },
    wood2: { hex: '#513726' },
    beam: { hex: '#3E2B22' },
    plank: { hex: '#93694A' },
    plank2: { hex: '#7E583D' },
    tile: { hex: '#46505E', texture: tex(0.09) },
    tile2: { hex: '#343C49' },
    thatch: { hex: '#B08F56', texture: tex(0.11) },
    thatch2: { hex: '#94753F', texture: tex(0.1) },
    oldthatch: { hex: '#7A6A48', texture: tex(0.13) },
    ishi: { hex: '#958D7C', texture: tex(0.085, 'courses', 900) },
    ishi2: { hex: '#A19B8B' },
    bushA: { hex: '#5C8A3C', texture: tex(0.08) },
    bushB: { hex: '#4C7834', texture: tex(0.08) },
    bushC: { hex: '#6E9C46', texture: tex(0.08) },
    ishi3: { hex: '#6F6B63' },
    moss: { hex: '#76804F' },
    step: { hex: '#A8A190' },
    paper: { hex: '#FFE3A6', unlit: true },
    paper2: { hex: '#F2E7CF' },
    vermilion: { hex: '#C4452E' },
    vermilion2: { hex: '#9E3324' },
    dark: { hex: '#2B2730' },
    iron: { hex: '#474B55' },
    gold: { hex: '#D9A53A' },
    straw: { hex: '#D2B064' },
    straw2: { hex: '#BC9850' },
    rope: { hex: '#D9C48E' },
    bone: { hex: '#E6DCC6' },
    blood: { hex: '#A3161A' },
    navy: { hex: '#35476B' },
    clay: { hex: '#C49A63', texture: tex(0.05) },
    clay2: { hex: '#A97F4E' },
    trunk: { hex: '#5E4433' },
    trunk2: { hex: '#4B372B' },
    cedar: { hex: '#3F5C3E', texture: tex(0.09) },
    cedar2: { hex: '#4B6A45', texture: tex(0.09) },
    pine: { hex: '#4F6F42', texture: tex(0.08) },
    maple: { hex: '#C2482B', texture: tex(0.08) },
    maple2: { hex: '#D8762F', texture: tex(0.08) },
    maple3: { hex: '#A93526', texture: tex(0.08) },
    ginkgo: { hex: '#DDAA3C', texture: tex(0.08) },
    bamboo: { hex: '#8FA655' },
    bamboo2: { hex: '#768F45' },
    leaf: { hex: '#7C9A48' },
    reed: { hex: '#C9A968' },
    reed2: { hex: '#E3D2A2' },
    rice: { hex: '#B9A84C' },
    rockA: { hex: '#7D776C', texture: tex(0.07) },
    rockB: { hex: '#686258', texture: tex(0.07) },
    ash: { hex: '#4A4448' },
    flame: { hex: '#FF8A2B', unlit: true },
    flameCore: { hex: '#FFE27A', unlit: true },
    witch: { hex: '#9CE05A', unlit: true },
    purple: { hex: '#6B4A78' },
    bonewhite: { hex: '#DDD3BC' },
    far: { hex: '#A9B0A4', unlit: true },
    far2: { hex: '#BFC0AC', unlit: true },
    far3: { hex: '#D3CCB0', unlit: true },
    snow: { hex: '#F3EBD8', unlit: true },
    mist: { hex: '#E6DAB9', unlit: true },
    mist2: { hex: '#D9D2B8', unlit: true },
    valley: { hex: '#8F9468' },
  },
};
const COLOURS = {
  grass: ['#8E9150', '#99994F', '#7F8A4A'],
  gold: ['#B59F55', '#A9964F'],
  rock: ['#7D776C', '#8A8376', '#6C665D', '#77705F'],
  road: ['#B99C70', '#B2956A'],
  street: ['#A6957A', '#A39277'],
  court: ['#CABEA3', '#C7BBA0'],
  slab: ['#A8A294', '#A49E90'],
  sand: ['#D3B47C', '#CCAC74'],
  yard: ['#A98F65', '#A2885F'],
  stair: ['#8C8265', '#847A5E'],
  track: ['#9A8559', '#937E54'],
  mud: '#7B6B48',
  bed: '#6F6A5C',
  deep: '#8C8960',
};

function flat(tris, mat) {
  // [a, b, c, colour, how much lighter]
  const pos = [],
    col = [],
    colour = new THREE.Color(),
    cache = {};
  for (const [first, second, third, height, variation = 0] of tris) {
    pos.push(...first, ...second, ...third);
    colour.copy((cache[height] ??= new THREE.Color(height))).multiplyScalar(1 + variation);
    for (let i = 0; i < 3; i++) col.push(colour.r, colour.g, colour.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// arena: the file of the Shogun's arena. Without a ramp nothing is drawn, and what comes back is every piece, and solid: what nobody can
// walk through (see castle-map.js).
export function buildSamurai(ramp, arena) {
  map.survey();
  seed = 7;
  const nextGroup = new THREE.Group(),
    nextSky = LEVEL_LOOK,
    materials = LEVEL_LOOK.materials,
    solid = [],
    [endX, endZ] = map.BOSS.at;
  // ---------- the land ----------
  const land = [];
  for (const triangle of map.TRI) {
    const [first, second, third] = triangle.map(i => map.V[i]);
    if (Math.max(first[1], second[1], third[1]) <= map.LOW + 0.01) continue;
    const x = (first[0] + second[0] + third[0]) / 3,
      z = (first[2] + second[2] + third[2]) / 3,
      y = (first[1] + second[1] + third[1]) / 3;
    const alongX = second[0] - first[0],
      alongY = second[1] - first[1],
      alongZ = second[2] - first[2],
      acrossX = third[0] - first[0],
      acrossY = third[1] - first[1],
      acrossZ = third[2] - first[2],
      normalX = alongY * acrossZ - alongZ * acrossY,
      normalY = alongZ * acrossX - alongX * acrossZ,
      normalZ = alongX * acrossY - alongY * acrossX,
      up = Math.abs(normalY) / Math.hypot(normalX, normalY, normalZ),
      movedZ = map.zoneAt(x, z),
      floor = movedZ ? null : floorAt(x, z),
      noisy = noise(x / 7, z / 7);
    let col;
    if (movedZ) {
      if (movedZ.name === 'arena' && arena && Math.hypot(x - endX, z - endZ) < 13.2) continue;
      col = movedZ.name === 'court' ? pick(COLOURS.court) : movedZ.name === 'arena' ? COLOURS.court[0] : pick(COLOURS.slab);
    } else if (up < 0.7) col = COLOURS.rock[((Math.floor((y + noisy * 1.5) / 1.7) % 4) + 4) % 4];
    else if (map.gorge(x, z) < 3.6 && y < 0) col = COLOURS.bed;
    else if (floor.d < 0) {
      const paved = map.paving(x, z, floor);
      col = paved === 'mud' ? COLOURS.mud : pick(COLOURS[paved]);
    } else
      col =
        noisy > 0.66 && z > -24
          ? pick(COLOURS.gold)
          : COLOURS.grass[noise(x / 5 + 9, z / 5) > 0.55 ? 1 : noise(x / 4, z / 4 + 7) > 0.6 ? 2 : 0];
    land.push([first, second, third, col, (random() - 0.5) * (!floor || floor.d < 0 ? 0.03 : 0.055)]);
  }
  if (ramp) {
    const toon = options => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...options }),
      group = flat(land, toon({}));
    group.castShadow = true;
    nextGroup.add(group);
    // the valley far below, a river in it, and the water in the gorge and on the rice fields
    const place = [],
      front = [170, -20],
      y = map.LOW - 0.02,
      hue = ['#8E9566', '#99985F', '#A68D55', '#7F8C62', '#A8794A'];
    const patch = 26,
      count = 16,
      wild = scale => hue[(noise(scale * 1.7, scale * 0.37) * 4.9) | 0],
      cornerAt = (i, row) => [
        front[0] + (i + (noise(i * 3.1, row * 2.3) - 0.5) * 0.7) * patch,
        y,
        front[1] + (row + (noise(i * 2.7 + 40, row * 3.7) - 0.5) * 0.7) * patch,
      ]; // fields near by, wide land behind them
    for (let variation = -count; variation < count; variation++)
      for (let i = -count; i < count; i++) {
        const colourNoise = wild(i * 7 + variation * 13 + 900),
          dark = noise(i + 90, variation + 70) < 0.3 ? wild(i * 5 + variation * 11 + 700) : colourNoise;
        place.push(
          [cornerAt(i, variation), cornerAt(i + 1, variation + 1), cornerAt(i + 1, variation), colourNoise],
          [cornerAt(i, variation), cornerAt(i, variation + 1), cornerAt(i + 1, variation + 1), dark],
        );
      }
    const rim = [];
    for (const [spotX, spotZ, up, value] of [
      [-count, -count, 1, 0],
      [count, -count, 0, 1],
      [count, count, -1, 0],
      [-count, count, 0, -1],
    ])
      for (let scale = 0; scale < 2 * count; scale++) rim.push([spotX + up * scale, spotZ + value * scale]);
    const out = ([spotX, spotZ]) => {
      const distance = Math.hypot(spotX, spotZ);
      return [front[0] + (spotX / distance) * 1500, y, front[1] + (spotZ / distance) * 1500];
    };
    rim.forEach((start, index) => {
      const end = rim[(index + 1) % rim.length],
        colourNoise = wild(((index / 4) | 0) + 300);
      place.push([cornerAt(...start), cornerAt(...end), out(end), colourNoise], [cornerAt(...start), out(end), out(start), colourNoise]);
    });
    const river = (pts, width, height, cos) => {
      const at = i => {
        const [up, value] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
          distance = Math.hypot(value[0] - up[0], value[1] - up[1]);
        return [(-(value[1] - up[1]) / distance) * width, ((value[0] - up[0]) / distance) * width];
      };
      for (let i = 1; i < pts.length; i++) {
        const start = pts[i - 1],
          end = pts[i],
          fromSide = at(i - 1),
          point = at(i),
          quad = [
            [start[0] - fromSide[0], height, start[1] - fromSide[1]],
            [start[0] + fromSide[0], height, start[1] + fromSide[1]],
            [end[0] + point[0], height, end[1] + point[1]],
            [end[0] - point[0], height, end[1] - point[1]],
          ];
        place.push([quad[0], quad[1], quad[2], cos], [quad[0], quad[2], quad[3], cos]);
      }
    };
    river(
      [
        [-420, 120],
        [-150, 90],
        [-40, 60],
        [70, 56],
        [170, 70],
        [270, 64],
        [400, 90],
        [640, 60],
      ],
      12,
      map.LOW + 0.1,
      '#6E9CA6',
    );
    river(
      [
        [72, 56],
        [73, 36],
        [72, 24],
      ],
      5,
      map.LOW + 0.12,
      '#6E9CA6',
    );
    river(
      [
        [74, -24],
        [72, -60],
        [40, -130],
        [60, -330],
      ],
      7,
      map.LOW + 0.1,
      '#6E9CA6',
    );
    river(
      [...Array(28)].map((unused, i) => {
        const z = -26 + i * 2;
        return [72 + 1.5 * Math.sin(z / 8), z];
      }),
      4.4,
      map.BROOK,
      '#5F97A2',
    );
    nextGroup.add(flat(place, toon({ side: THREE.DoubleSide })));
    const entry = [];
    for (const [x, z, start, end, height] of map.FIELDS) {
      const cornerAt = (i, row) => [x + i * start, height + 0.05, z + row * end];
      entry.push(
        [cornerAt(-1, -1), cornerAt(1, 1), cornerAt(1, -1), '#A9BDB0'],
        [cornerAt(-1, -1), cornerAt(-1, 1), cornerAt(1, 1), '#9FB5AB'],
      );
    }
    nextGroup.add(flat(entry, toon({ side: THREE.DoubleSide })));
  }

  // ---------- pieces ----------
  let points = [],
    tag;
  const add = (shape, [x, y, z], [pitch, yaw, roll], [sizeX, sizeY, sizeZ], material, options = {}) =>
    points.push({
      shape,
      sides: 8,
      location: { x: x * 100, y: z * 100, z: y * 100 },
      rotation: { pitch, yaw, roll },
      size: { x: sizeX * 100, y: sizeY * 100, z: sizeZ * 100 },
      material,
      visible: true,
      castShadow: true,
      tag,
      ...options,
    }); // place and size in metres, y up
  const TRIM = { trim: true, castShadow: false },
    on = (x, z, offY = 0) => [x, ground(x, z) + offY, z];
  // A thing of its own: pieces and points given as [ahead, up, to the right], turned by yaw degrees.
  const place = ([x, y, z], yaw) => {
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    return (ahead, up, right) => [x + ahead * cos - right * sin, y + up, z + ahead * sin + right * cos];
  };
  const thing = (point, yaw) => {
    const at = place(point, yaw),
      addPart = (shape, [ahead, up, right], [pitch, width, length], size, mat, options) =>
        add(shape, at(ahead, up, right), [pitch, yaw + width, length], size, mat, options);
    addPart.at = at;
    return addPart;
  };
  // Faces of any shape, as corners in metres. They look away from `from`, or from their own middle.
  const shell = (faces, mat, options = {}) => {
    const all = faces.flat(),
      from = options.from || [0, 1, 2].map(i => all.reduce((sum, mesh) => sum + mesh[i], 0) / all.length),
      own = [];
    for (const face of faces)
      for (let i = 1; i < face.length - 1; i++) {
        const [first, second, third] = [face[0], face[i], face[i + 1]],
          toSecond = second.map((value, axis) => value - first[axis]),
          toThird = third.map((value, index) => value - first[index]),
          normal = [
            toSecond[1] * toThird[2] - toSecond[2] * toThird[1],
            toSecond[2] * toThird[0] - toSecond[0] * toThird[2],
            toSecond[0] * toThird[1] - toSecond[1] * toThird[0],
          ],
          length = Math.hypot(...normal);
        if (length < 1e-7) continue;
        const facing =
          (options.normal
            ? normal[0] * options.normal[0] + normal[1] * options.normal[1] + normal[2] * options.normal[2]
            : normal.reduce((sum, value, variation) => sum + value * (first[variation] - from[variation]), 0)) < 0
            ? -1 / length
            : 1 / length;
        own.push({
          verts: [first, second, third].map(([x, y, z]) => [x * 100, z * 100, y * 100]),
          normal: [normal[0] * facing, normal[2] * facing, normal[1] * facing],
          uv: [
            [0, 0],
            [1, 0],
            [0, 1],
          ],
        });
      }
    const big = options.thin ? 0.3 : 4;
    add('box', from, [0, 0, 0], [big, big, big], mat, { own, trim: true, ...options });
  };
  const block = (x, z, right, top) => {
      solid.push(top == null ? [x, z, right] : [x, z, right, null, 0, top]);
      tag = undefined;
    },
    wallOff = (x, z, halfWidth, halfDepth, yaw, top) => {
      solid.push(top == null ? [x, z, halfWidth, halfDepth, yaw] : [x, z, halfWidth, halfDepth, yaw, top]);
      tag = undefined;
    };
  let things = 0;
  const named = count => {
    tag = count + ' ' + ++things;
  };
  const beam = (start, end, width, mat, options = {}) => {
    const way = end.map((value, i) => value - start[i]),
      length = Math.hypot(...way);
    add(
      'box',
      start.map((value, i) => value + way[i] / 2),
      [Math.asin(way[1] / length) / DEGREE, Math.atan2(way[2], way[0]) / DEGREE, 0],
      [length, width, options.tall || width],
      mat,
      options,
    );
  };
  const flames = ([x, y, z], scale, material = 'flame') => {
    const chance = random(),
      moving = turn => ({ sides: 5, ...TRIM, motion: { kind: 'flame', phase: (chance + turn) % 1, base: y * 100 } });
    for (const [ahead, right, width, height, above, turn] of [
      [0, 0, 0.7, 1.35, material, 0],
      [-0.1, 0.12, 0.42, 0.95, 'flameCore', 0.3],
      [0.18, -0.2, 0.44, 0.9, material, 0.6],
    ])
      add(
        'cone',
        [x + ahead * scale, y + (height * scale) / 2, z + right * scale],
        [0, turn * 90, 0],
        [width * scale, width * scale, height * scale],
        above,
        moving(turn),
      );
  };
  function fire([x, y, z], scale) {
    named('fire');
    add('cylinder', [x, y + 0.04, z], [0, 0, 0], [1.7 * scale, 1.7 * scale, 0.12], 'ash', TRIM);
    for (let i = 0; i < 10; i++)
      add(
        'box',
        [x + Math.cos(i * 36 * DEGREE) * 0.85 * scale, y + 0.14 * scale, z + Math.sin(i * 36 * DEGREE) * 0.85 * scale],
        [0, i * 36, 0],
        [0.34 * scale, 0.44 * scale, 0.38 * scale],
        i % 3 ? 'ishi3' : 'ishi2',
        TRIM,
      );
    for (let i = 0; i < 6; i++)
      add(
        'box',
        [x + Math.cos(i * 60 * DEGREE) * 0.3 * scale, y + 0.34 * scale, z + Math.sin(i * 60 * DEGREE) * 0.3 * scale],
        [-50, i * 60, 0],
        [1.15 * scale, 0.2 * scale, 0.2 * scale],
        i % 2 ? 'plank' : 'trunk',
        TRIM,
      );
    flames([x, y + 0.2 * scale, z], 1.25 * scale);
    flames([x + 0.2 * scale, y + 0.15 * scale, z - 0.25 * scale], 0.8 * scale);
    block(x, z, 0.9 * scale);
  }

  // A band along a line of corners: walls, roofs of walls, castle stones. prof: its section as [metres out, metres up], in order. up: the
  // height at every corner. skip: sides that aren't drawn. At every bend both sides are cut to the same slant, so they meet without a gap.
  function band(line, closed, up, prof, mat, options = {}) {
    const count = line.length,
      lastSide = closed ? count : count - 1,
      skip = options.skip || (() => false),
      area = line.reduce((sum, [x, z], i) => {
        const [nextX, nextZ] = line[(i + 1) % count];
        return sum + x * nextZ - nextX * z;
      }, 0),
      outwards = closed ? Math.sign(area) : 1;
    const out = i => {
        const [startX, startZ] = line[i],
          [endX, endZ] = line[(i + 1) % count],
          distance = Math.hypot(endX - startX, endZ - startZ);
        return [((endZ - startZ) / distance) * outwards, (-(endX - startX) / distance) * outwards];
      },
      has = i => (closed || (i >= 0 && i < lastSide)) && !skip((i + lastSide) % lastSide),
      faces = [];
    const cut = (i, side) => {
      const before = out(side),
        variation = side === i ? i - 1 : i;
      if (!has(variation) || !(closed || (variation >= 0 && variation < lastSide))) return before;
      const after = out((variation + lastSide) % lastSide),
        along = before[0] * after[0] + before[1] * after[1];
      return along < -0.5 ? before : [(before[0] + after[0]) / (1 + along), (before[1] + after[1]) / (1 + along)];
    };
    for (let i = 0; i < lastSide; i++) {
      if (skip(i)) continue;
      const next = (i + 1) % count,
        cutA = cut(i, i),
        cutB = cut(next === 0 && closed ? count : i + 1, i),
        at = (far, [offset, y]) =>
          far
            ? [line[next][0] + cutB[0] * offset, up(next, i) + y, line[next][1] + cutB[1] * offset]
            : [line[i][0] + cutA[0] * offset, up(i, i) + y, line[i][1] + cutA[1] * offset],
        mid = [0, 1].map(far => prof.map(point => at(far, point))),
        from = [0, 1, 2].map(axis => mid.flat().reduce((sum, point) => sum + point[axis], 0) / (2 * prof.length)),
        front = prof.map((point, index) => {
          const next = prof[(index + 1) % prof.length];
          return [at(0, point), at(1, point), at(1, next), at(0, next)];
        });
      if (!has(i - 1) || options.ends) front.push(mid[0]);
      if (!has(i + 1) || options.ends) front.push(mid[1]);
      shell(front, typeof mat === 'function' ? mat(i) : mat, { ...options, from });
    }
  }
  // The box of side i of such a line for the rules: from o0 to o1 metres out, y0 to y1 high.
  const guard = (line, closed, i, innerOff, outerOff, low, high, options = {}) => {
    const count = line.length,
      [startX, startZ] = line[i],
      [endX, endZ] = line[(i + 1) % count],
      distance = Math.hypot(endX - startX, endZ - startZ),
      area = closed
        ? Math.sign(
            line.reduce((sum, [x, z], index) => {
              const [nextX, nextZ] = line[(index + 1) % count];
              return sum + x * nextZ - nextX * z;
            }, 0),
          )
        : 1,
      normalX = ((endZ - startZ) / distance) * area,
      normalZ = (-(endX - startX) / distance) * area,
      middle = (innerOff + outerOff) / 2,
      x = (startX + endX) / 2 + normalX * middle,
      z = (startZ + endZ) / 2 + normalZ * middle,
      yaw = Math.atan2(endZ - startZ, endX - startX) / DEGREE;
    add('box', [x, (low + high) / 2, z], [0, yaw, 0], [distance + (options.more ?? 0), outerOff - innerOff, high - low], 'ishi', {
      visible: false,
    });
    wallOff(x, z, distance / 2 + (options.more ?? 0) / 2, (outerOff - innerOff) / 2, yaw, options.top);
  };

  // A roof of tiles or straw over a rectangle: steeper towards the top, with corners that turn up. t: its frame. w: half its length to the
  // right, d: half its depth. over: how far it reaches out. gable: how long the ridge is, as a part of w.
  function roof(
    tools,
    [middleAhead, middleUp, middleRight],
    width,
    depth,
    rise,
    over,
    mat,
    { gable = 0.62, turn = 0.22, thick = 0.22, ridge = 'tile2', bend = 0.42 } = {},
  ) {
    const at = (ahead, up, right) => tools.at(middleAhead + ahead, middleUp + up, middleRight + right),
      eavesWide = width + over,
      eavesDeep = depth + over,
      ring = (start, end, up, above) => [
        [-end, up + above, -start],
        [-end, up, 0],
        [-end, up + above, start],
        [0, up, start],
        [end, up + above, start],
        [end, up, 0],
        [end, up + above, -start],
        [0, up, -start],
      ];
    const group = width * gable,
      low = ring(eavesWide, eavesDeep, 0, turn),
      under = ring(eavesWide - 0.05, eavesDeep - 0.05, -thick, turn),
      mid = ring(lerp(eavesWide, group, 0.52), eavesDeep * 0.5, rise * bend, 0),
      top = ring(group, 0.12, rise, 0),
      rows = [under, low, mid, top],
      front = [];
    for (let index = 0; index < 3; index++)
      for (let i = 0; i < 8; i++) {
        const next = (i + 1) % 8;
        front.push([rows[index][i], rows[index][next], rows[index + 1][next], rows[index + 1][i]].map(place => at(...place)));
      }
    shell(front, mat, { from: at(0, rise * 0.12, 0), trim: false, castShadow: true });
    shell([under.map(place => at(...place))], mat === 'tile' ? 'beam' : 'thatch2', { normal: [0, -1, 0], castShadow: false });
    shell([top.map(place => at(...place))], mat, { normal: [0, 1, 0], castShadow: false });
    tools('box', [middleAhead, middleUp + rise + 0.1, middleRight], [0, 0, 0], [0.34, 2 * group + 0.5, 0.34], ridge, TRIM);
    if (mat === 'tile') {
      for (const side of [-1, 1]) {
        tools('box', [middleAhead, middleUp + rise + 0.3, middleRight + side * (group + 0.18)], [0, 0, 0], [0.42, 0.26, 0.66], ridge, TRIM);
        for (const end of [-1, 1]) {
          const start = at(end * 0.1, rise - 0.02, side * group),
            roofBend = at(end * eavesDeep * 0.5, rise * bend + 0.05, side * lerp(eavesWide, group, 0.52)),
            ridgeEnd = at(end * eavesDeep, turn + 0.05, side * eavesWide);
          beam(start, roofBend, 0.2, ridge, TRIM);
          beam(roofBend, ridgeEnd, 0.2, ridge, TRIM);
        }
      }
    } else
      for (let i = -2; i <= 2; i++)
        for (const side of [-1, 1]) {
          const start = at(-side * 0.5, rise - 0.28, i * group * 0.42),
            end = at(side * 0.42, rise + 0.62, i * group * 0.42);
          beam(start, end, 0.13, 'wood2', TRIM);
        }
  }
  // The top of a wall that stands by itself: white, with a wooden foot and a small roof of tiles.
  const WHITE = height => [
      [
        [-0.24, -1.2],
        [-0.24, height],
        [0.24, height],
        [0.24, -1.2],
      ],
      'plaster',
    ],
    CAP = height => [
      [-0.62, height - 0.06],
      [-0.62, height + 0.05],
      [-0.1, height + 0.42],
      [0.1, height + 0.42],
      [0.62, height + 0.05],
      [0.62, height - 0.06],
    ],
    shift = (place, options) => place.map(([spotX, spotZ]) => [spotX + options, spotZ]);
  function whiteWall(line, closed, up, height, off = 0, skip) {
    const [place, colour] = WHITE(height);
    band(line, closed, up, shift(place, off), colour, { skip, castShadow: true });
    band(
      line,
      closed,
      up,
      shift(
        [
          [-0.3, -0.4],
          [-0.3, 0.5],
          [0.3, 0.5],
          [0.3, -0.4],
        ],
        off,
      ),
      'wood2',
      { skip, castShadow: false },
    );
    band(line, closed, up, shift(CAP(height), off), 'tile', { skip, castShadow: true });
    band(
      line,
      closed,
      up,
      shift(
        [
          [-0.13, height + 0.36],
          [-0.13, height + 0.55],
          [0.13, height + 0.55],
          [0.13, height + 0.36],
        ],
        off,
      ),
      'tile2',
      { skip, castShadow: false },
    );
  }

  // ---------- the emblem of the Shogun: one drop of blood ----------
  const drop = (list, [ahead, up, right], height, side = 1) => {
    const width = height / 3,
      folds = [];
    for (let i = 0; i <= 8; i++) {
      const angle = (-180 - 22 + i * 28) * DEGREE * 1;
      folds.push([Math.cos(angle) * width, -height / 2 + width + Math.sin(angle) * width]);
    }
    const pts = [
      [0, height / 2],
      ...[...Array(9)].map((unused, i) => {
        const angle = (28 - i * 29.5) * DEGREE;
        return [Math.cos(angle) * width, -height / 2 + width + Math.sin(angle) * width];
      }),
    ];
    const count = list.at(side, 0, 0).map((value, i) => value - list.at(0, 0, 0)[i]);
    shell([pts.map(([spotX, spotZ]) => list.at(ahead, up + spotZ, right + spotX))], 'blood', {
      normal: count,
      thin: true,
      castShadow: false,
    });
  };
  // A tall war banner on its pole. yaw: which way its cloth looks.
  // A war banner's cloth, as in the Shogun's arena: a black band, a white square with a small drop, three black stripes. top: its upper
  // edge.
  const warCloth = (tools, [ahead, top, right], width, height, sides = [-1, 1]) => {
    const border = height / 8,
      low = top - border - width,
      long = height - border - width;
    tools('box', [ahead, top - height / 2, right], [0, 0, 0], [0.05, width, height], 'bone', TRIM);
    tools('box', [ahead, top - border / 2, right], [0, 0, 0], [0.07, width + 0.01, border], 'dark', TRIM);
    for (const scale of [-1, 0, 1])
      tools('box', [ahead, low - long / 2, right + (scale * width * 2) / 7], [0, 0, 0], [0.07, width / 7, long], 'dark', TRIM);
    for (const side of sides) drop(tools, [ahead + side * 0.045, top - border - width / 2, right], 0.63 * width, side);
  };
  const nobori = (x, z, yaw, height = 5.4, stop = true) => {
    named('banner');
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, height / 2 - 0.3, 0], [0, 0, 0], [0.13, 0.13, height + 0.6], 'wood2', { sides: 6, ...TRIM });
    tools('box', [0, height - 0.1, 0.42], [0, 0, 0], [0.08, 1.1, 0.08], 'wood2', TRIM);
    warCloth(tools, [0, height - 0.15, 0.5], 0.86, 3.4);
    if (stop) block(x, z, 0.12);
  };
  const lantern = ([x, y, z], scale = 1, material = 'paper') => {
    add('cylinder', [x, y, z], [0, 0, 0], [0.36 * scale, 0.36 * scale, 0.5 * scale], material, { sides: 8, ...TRIM });
    for (const side of [-1, 1])
      add('cylinder', [x, y + side * 0.27 * scale, z], [0, 0, 0], [0.24 * scale, 0.24 * scale, 0.08 * scale], 'dark', {
        sides: 8,
        ...TRIM,
      });
  };
  // A lantern of stone
  const toro = (x, z, scale = 1) => {
    named('stone lantern');
    const place = on(x, z),
      up = (height, sides, width, material = 'ishi2', options = {}) =>
        add('cylinder', [x, place[1] + height * scale, z], [0, 30, 0], [width * scale, width * scale, sides * scale], material, {
          sides: 6,
          ...options,
        });
    up(0.08, 0.36, 0.9);
    up(0.6, 0.8, 0.34);
    up(1.06, 0.16, 0.7);
    up(1.32, 0.4, 0.44, 'paper', TRIM);
    for (let i = 0; i < 6; i++)
      add(
        'box',
        [x + Math.cos(i * 60 * DEGREE) * 0.23 * scale, place[1] + 1.32 * scale, z + Math.sin(i * 60 * DEGREE) * 0.23 * scale],
        [0, i * 60, 0],
        [0.09 * scale, 0.09 * scale, 0.4 * scale],
        'ishi2',
        TRIM,
      );
    add('cylinder', [x, place[1] + 1.66 * scale, z], [0, 30, 0], [1.06 * scale, 1.06 * scale, 0.3 * scale], 'ishi', {
      sides: 6,
      top: 0.35,
    });
    add('cone', [x, place[1] + 1.92 * scale, z], [0, 0, 0], [0.22 * scale, 0.22 * scale, 0.3 * scale], 'ishi2', { sides: 6, ...TRIM });
    block(x, z, 0.4 * scale);
  };
  // An iron fire basket on three legs
  const basket = (x, z, scale = 1) => {
    named('fire basket');
    const [, y] = on(x, z);
    for (let i = 0; i < 3; i++)
      beam(
        [x + Math.cos(i * 120 * DEGREE) * 0.5 * scale, y - 0.05, z + Math.sin(i * 120 * DEGREE) * 0.5 * scale],
        [x - Math.cos(i * 120 * DEGREE) * 0.16 * scale, y + 1.35 * scale, z - Math.sin(i * 120 * DEGREE) * 0.16 * scale],
        0.08 * scale,
        'iron',
        TRIM,
      );
    add('cylinder', [x, y + 1.3 * scale, z], [180, 0, 0], [0.8 * scale, 0.8 * scale, 0.42 * scale], 'iron', {
      sides: 8,
      top: 0.6,
      ...TRIM,
    });
    for (let i = 0; i < 4; i++)
      add(
        'box',
        [x + Math.cos(i * 90 * DEGREE) * 0.16 * scale, y + 1.5 * scale, z + Math.sin(i * 90 * DEGREE) * 0.16 * scale],
        [-20, i * 90, 0],
        [0.5 * scale, 0.12 * scale, 0.12 * scale],
        'trunk',
        TRIM,
      );
    flames([x, y + 1.46 * scale, z], 0.72 * scale);
    block(x, z, 0.42 * scale);
  };
  const torii = (x, z, yaw, width = 2.5, height = 4.6, material = 'vermilion', secondMaterial = 'dark') => {
    const y = ground(x, z),
      tools = thing([x, y, z], yaw);
    for (const side of [-1, 1]) {
      const post = tools.at(0, 0, side * width),
        low = ground(post[0], post[2]) - y;
      named('torii');
      beam(tools.at(0, low - 0.4, side * (width + 0.12)), tools.at(0, height, side * (width - 0.12)), 0.42, material);
      tools('box', [0, low + 0.2, side * (width + 0.1)], [0, 0, 0], [0.62, 0.62, 0.5], 'dark', TRIM);
      block(post[0], post[2], 0.3);
    }
    tools('box', [0, height * 0.76, 0], [0, 0, 0], [0.24, 2 * width + 1.1, 0.36], material, TRIM);
    tools('box', [0, height * 0.76 + 0.42, 0], [0, 0, 0], [0.2, 0.4, 0.6], secondMaterial, TRIM);
    tools('box', [0, height + 0.02, 0], [0, 0, 0], [0.42, 2 * width + 1.5, 0.34], material, TRIM);
    for (const side of [-1, 1])
      beam(tools.at(0, height + 0.3, 0), tools.at(0, height + 0.5, side * (width + 1.15)), 0.5, secondMaterial, { ...TRIM, tall: 0.24 });
    return tools;
  };
  // A sacred rope with paper strips, between two places
  const shime = (start, end, scale = 1) => {
    let last = start;
    for (let i = 1; i <= 6; i++) {
      const up = i / 6,
        place = start.map((value, axis) => lerp(value, end[axis], up));
      place[1] -= Math.sin(up * Math.PI) * 0.38 * scale;
      beam(last, place, 0.16 * scale, 'rope', TRIM);
      if (i < 6) {
        const yaw = Math.atan2(end[2] - start[2], end[0] - start[0]) / DEGREE;
        for (const end of [0, 1])
          add(
            'box',
            [place[0] + end * 0.05, place[1] - 0.26 * scale - end * 0.22 * scale, place[2] + end * 0.05],
            [0, yaw, end ? 14 : -14],
            [0.16 * scale, 0.02, 0.26 * scale],
            'paper2',
            TRIM,
          );
      }
      last = place;
    }
  };
  const crate = (x, z, width = 0.8, yaw = 0) => {
    named('crate');
    const tools = thing(on(x, z), yaw);
    tools('box', [0, width / 2, 0], [0, 0, 0], [width, width, width], 'plank');
    for (const up of [0.1, 0.9]) tools('box', [0, width * up, 0], [0, 0, 0], [width * 1.06, width * 1.06, width * 0.14], 'wood2', TRIM);
    wallOff(x, z, width / 2, width / 2, yaw);
  };
  // A barrel of rice wine wrapped in straw
  const sake = (x, z, count = 1) => {
    named('sake barrel');
    const [, y] = on(x, z);
    for (let i = 0; i < count; i++) {
      add('cylinder', [x, y + 0.45 + i * 0.92, z], [0, i * 20, 0], [0.86, 0.86, 0.9], 'paper2', { sides: 10 });
      add('cylinder', [x, y + 0.46 + i * 0.92, z], [0, i * 20, 0], [0.9, 0.9, 0.34], i % 2 ? 'navy' : 'blood', { sides: 10, ...TRIM });
      for (const up of [0.1, 0.8])
        add('cylinder', [x, y + up + i * 0.92, z], [0, 0, 0], [0.92, 0.92, 0.07], 'rope', { sides: 10, ...TRIM });
    }
    block(x, z, 0.45);
  };
  const bale = (x, z, yaw, rows = 2) => {
    named('rice bales');
    const tools = thing(on(x, z), yaw);
    for (let i = 0; i < rows; i++)
      for (let index = 0; index < rows - i; index++) {
        const right = (index - (rows - i - 1) / 2) * 0.78,
          up = 0.38 + i * 0.66;
        tools('cylinder', [0, up, right], [90, 0, 0], [0.78, 0.78, 1.25], 'straw', { sides: 8 });
        for (const edge of [-0.4, 0, 0.4])
          tools('cylinder', [edge, up, right], [90, 0, 0], [0.82, 0.82, 0.07], 'straw2', { sides: 8, ...TRIM });
      }
    wallOff(x, z, 0.62, rows * 0.39, yaw);
  };
  const cart = (x, z, yaw) => {
    named('cart');
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.78, 0], [0, 0, 0], [2.2, 1.2, 0.12], 'plank');
    for (const side of [-1, 1]) {
      tools('cylinder', [0.1, 0.6, side * 0.74], [0, 0, 90], [1.2, 1.2, 0.12], 'wood2', { sides: 10 });
      tools('cylinder', [0.1, 0.6, side * 0.82], [0, 0, 90], [0.3, 0.3, 0.08], 'iron', { sides: 8, ...TRIM });
      tools('box', [1.6, 0.72, side * 0.45], [-10, 0, 0], [1.5, 0.09, 0.09], 'wood2', TRIM);
    }
    for (const [ahead, right] of [
      [-0.6, -0.28],
      [-0.6, 0.28],
      [0.2, 0],
    ])
      tools('cylinder', [ahead, 1.14, right], [90, 90, 0], [0.56, 0.56, 0.9], 'straw', { sides: 8 });
    wallOff(...pickXZ(tools.at(0.4, 0, 0)), 1.5, 0.85, yaw);
  };
  const pickXZ = place => [place[0], place[2]];
  const rack = (x, z, yaw) => {
    named('weapon rack');
    const tools = thing(on(x, z), yaw);
    for (const side of [-1, 1]) {
      tools('box', [0, 0.7, side * 0.95], [0, 0, 0], [0.4, 0.12, 1.5], 'wood2');
      tools('box', [0, 0.05, side * 0.95], [0, 0, 0], [0.7, 0.16, 0.14], 'wood2', TRIM);
    }
    for (const up of [0.55, 1.2]) tools('box', [0, up, 0], [0, 0, 0], [0.12, 2, 0.12], 'plank', TRIM);
    for (let i = 0; i < 4; i++) {
      const right = -0.66 + i * 0.44;
      tools('box', [0.12, 1.35, right], [-5, 0, 0], [0.06, 0.06, 2.7], 'wood2', TRIM);
      tools('box', [0.02, 2.75, right], [-5, 0, 0], [0.03, 0.12, 0.42], 'paper2', TRIM);
    }
    wallOff(x, z, 0.32, 1.05, yaw);
  };
  const rock = (x, z, width, height = width * randomIn(0.5, 0.8), stop = true) => {
    named('rock');
    add(
      'cylinder',
      [x, ground(x, z) + height * 0.34, z],
      [randomIn(-6, 6), randomIn(0, 90), 0],
      [width * 1.2, width, height * 1.15],
      pick(['rockA', 'rockB']),
      { sides: 6, top: randomIn(0.5, 0.72) },
    );
    if (stop) block(x, z, width * 0.5);
  };
  const jizo = (x, z, yaw) => {
    named('statue');
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.12, 0], [0, 0, 0], [0.6, 0.6, 0.34], 'ishi3');
    tools('cylinder', [0, 0.62, 0], [0, 0, 0], [0.46, 0.46, 0.72], 'ishi2', { sides: 8, top: 0.75 });
    tools('cylinder', [0, 1.13, 0], [0, 0, 0], [0.36, 0.36, 0.36], 'ishi2', { sides: 8 });
    tools('box', [0.14, 0.78, 0], [-12, 0, 0], [0.14, 0.42, 0.3], 'vermilion', TRIM);
    block(x, z, 0.28);
  };
  const reeds = (x, z, scale = 1) => {
    const y = ground(x, z);
    for (let i = 0; i < 5; i++) {
      const angle = i * 72 + randomIn(0, 40),
        length = randomIn(0.9, 1.4) * scale,
        place = [x + Math.cos(angle * DEGREE) * 0.16, y - 0.05, z + Math.sin(angle * DEGREE) * 0.16],
        tip = [place[0] + Math.cos(angle * DEGREE) * 0.34 * scale, y + length, place[2] + Math.sin(angle * DEGREE) * 0.34 * scale];
      beam(place, tip, 0.05, 'reed', TRIM);
      add('cone', [tip[0], tip[1] + 0.14, tip[2]], [0, 0, 0], [0.15 * scale, 0.15 * scale, 0.5 * scale], 'reed2', { sides: 4, ...TRIM });
    }
  };
  const grass = (x, z) => {
    const y = ground(x, z);
    for (let i = 0; i < 3; i++)
      add(
        'cone',
        [x + randomIn(-0.2, 0.2), y + 0.16, z + randomIn(-0.2, 0.2)],
        [randomIn(-12, 12), 0, randomIn(-12, 12)],
        [0.14, 0.14, 0.46],
        pick(['reed', 'leaf']),
        { sides: 4, ...TRIM },
      );
  };

  // ---------- trees ----------
  const cedar = (x, z, scale = 1, bare = 5.2) => {
    named('cedar');
    const y = ground(x, z),
      lean = randomIn(0, 60);
    add('cylinder', [x, y + 4.4 * scale, z], [0, lean, 0], [0.95 * scale, 0.95 * scale, 9.6 * scale], 'trunk', { sides: 7, top: 0.6 });
    for (let i = 0; i < 4; i++)
      add(
        'cone',
        [x, y + (bare + 1.6 + i * 2) * scale, z],
        [0, lean + i * 31, 0],
        [(5 - i * 0.95) * scale, (5 - i * 0.95) * scale, 3.5 * scale],
        i % 2 ? 'cedar2' : 'cedar',
        { sides: 7, trim: true },
      );
    block(x, z, 0.45 * scale);
  };
  const small = (x, z, scale = 1) => {
    named('young cedar');
    const y = ground(x, z);
    add('cylinder', [x, y + 0.7 * scale, z], [0, 0, 0], [0.36 * scale, 0.36 * scale, 1.8 * scale], 'trunk2', { sides: 6 });
    for (const [up, width, height] of [
      [1.9, 2.6, 2.3],
      [3.1, 2, 2],
      [4.2, 1.3, 1.7],
    ])
      add(
        'cone',
        [x, y + up * scale, z],
        [0, randomIn(0, 60), 0],
        [width * scale, width * scale, height * scale],
        up < 3 ? 'cedar' : 'cedar2',
        { sides: 7 },
      );
    block(x, z, 0.3 * scale);
  };
  const maple = (x, z, scale = 1, material = pick(['maple', 'maple2', 'maple3', 'maple'])) => {
    named('maple');
    const y = ground(x, z),
      angle = randomIn(0, 360),
      top = [x + Math.cos(angle * DEGREE) * 0.5 * scale, y + 2.6 * scale, z + Math.sin(angle * DEGREE) * 0.5 * scale];
    beam([x, y - 0.2, z], top, 0.38 * scale, 'trunk2', { trim: false });
    for (let i = 0; i < 3; i++)
      beam(
        [top[0], top[1] - 0.5 * scale, top[2]],
        [
          top[0] + Math.cos((angle + i * 120) * DEGREE) * 1.2 * scale,
          y + 3.6 * scale,
          top[2] + Math.sin((angle + i * 120) * DEGREE) * 1.2 * scale,
        ],
        0.18 * scale,
        'trunk2',
        TRIM,
      );
    add('cylinder', [top[0], y + 3.9 * scale, top[2]], [0, angle, 0], [4.2 * scale, 3.8 * scale, 1.5 * scale], material, {
      sides: 8,
      top: 0.72,
    });
    for (let i = 0; i < 3; i++)
      add(
        'cylinder',
        [
          top[0] + Math.cos((angle + i * 120) * DEGREE) * 1.3 * scale,
          y + (3.5 + i * 0.35) * scale,
          top[2] + Math.sin((angle + i * 120) * DEGREE) * 1.3 * scale,
        ],
        [0, angle + i * 50, 0],
        [2.4 * scale, 2.2 * scale, 1.1 * scale],
        i === 1 && material === 'maple' ? 'maple2' : material,
        { sides: 7, top: 0.7 },
      );
    add('cylinder', [top[0], y + 5 * scale, top[2]], [0, angle + 20, 0], [2.6 * scale, 2.4 * scale, 1.1 * scale], material, {
      sides: 7,
      top: 0.6,
    });
    block(x, z, 0.3 * scale);
  };
  const pine = (x, z, scale = 1, angle = randomIn(0, 360)) => {
    named('pine');
    const y = ground(x, z),
      at = (options, up, bearing = 0) => [
        x + Math.cos((angle + bearing) * DEGREE) * options * scale,
        y + up * scale,
        z + Math.sin((angle + bearing) * DEGREE) * options * scale,
      ],
      boughs = [at(0, -0.2), at(0.5, 1.5), at(0.2, 2.9), at(0.9, 4.3)];
    for (let i = 1; i < 4; i++) beam(boughs[i - 1], boughs[i], (0.46 - i * 0.07) * scale, 'trunk', { trim: i > 1 });
    for (const [options, up, width, sin, share] of [
      [1.6, 2.5, 40, 2.4, 2],
      [1.7, 3.4, 190, 2.6, 2.1],
      [1.5, 4, 300, 2, 1.7],
      [0.9, 4.8, 0, 2.8, 2.3],
    ]) {
      beam(at(0.4, up - 0.5), at(options, up - 0.12, width), 0.14 * scale, 'trunk', TRIM);
      add('cylinder', at(options, up + 0.1, width), [0, angle + width, 0], [sin * scale, share * scale, 0.66 * scale], 'pine', {
        sides: 7,
        top: 0.55,
      });
    }
    block(x, z, 0.34 * scale);
  };
  const bamboo = (x, z, scale = 1) => {
    named('bamboo');
    const y = ground(x, z),
      height = randomIn(6, 8.5) * scale,
      angle = randomIn(0, 360),
      foot = [x + Math.cos(angle * DEGREE) * 0.5, y + height, z + Math.sin(angle * DEGREE) * 0.5],
      material = random() < 0.6 ? 'bamboo' : 'bamboo2';
    beam([x, y - 0.2, z], foot, 0.16 * scale, material, TRIM);
    for (let i = 1; i < 6; i++) {
      const up = i / 6;
      add(
        'cylinder',
        [lerp(x, foot[0], up), lerp(y, foot[1], up), lerp(z, foot[2], up)],
        [0, 0, 0],
        [0.22 * scale, 0.22 * scale, 0.06],
        'bamboo2',
        { sides: 6, ...TRIM },
      );
    }
    for (let i = 0; i < 4; i++) {
      const up = 0.62 + i * 0.12;
      add(
        'cone',
        [lerp(x, foot[0], up) + randomIn(-0.4, 0.4), lerp(y, foot[1], up) + 0.2, lerp(z, foot[2], up) + randomIn(-0.4, 0.4)],
        [randomIn(-25, 25), randomIn(0, 360), randomIn(-25, 25)],
        [1.3 * scale, 1.3 * scale, 1 * scale],
        'leaf',
        { sides: 5, trim: true },
      );
    }
    block(x, z, 0.1 * scale);
  };
  const dead = (x, z, scale = 1) => {
    named('dead tree');
    const y = ground(x, z);
    let place = [x, y - 0.2, z],
      angle = randomIn(0, 360);
    for (let i = 0; i < 4; i++) {
      const nextPoint = [
        place[0] + Math.cos(angle * DEGREE) * randomIn(0.2, 0.6) * scale,
        place[1] + randomIn(1, 1.5) * scale,
        place[2] + Math.sin(angle * DEGREE) * randomIn(0.2, 0.6) * scale,
      ];
      beam(place, nextPoint, (0.42 - i * 0.09) * scale, 'trunk2', { trim: i > 1 });
      if (i)
        for (const side of [-1, 1])
          beam(
            nextPoint,
            [
              nextPoint[0] + Math.cos((angle + side * 80) * DEGREE) * randomIn(0.7, 1.4) * scale,
              nextPoint[1] + randomIn(0.4, 1) * scale,
              nextPoint[2] + Math.sin((angle + side * 80) * DEGREE) * randomIn(0.7, 1.4) * scale,
            ],
            0.11 * scale,
            'trunk2',
            TRIM,
          );
      place = nextPoint;
      angle += randomIn(60, 170);
    }
    block(x, z, 0.28 * scale);
  };

  // ---------- houses ----------
  const KIND = {
    farm(tools, width, depth) {
      tools('box', [0, 1.15, 0], [0, 0, 0], [2 * depth, 2 * width, 3.3], 'wood');
      tools('box', [0, 1.55, 0], [0, 0, 0], [2 * depth + 0.04, 2 * width - 0.5, 1.5], 'plaster', TRIM);
      for (const side of [-1, 1])
        for (const end of [-1, 1]) tools('box', [end * depth, 1.3, side * width], [0, 0, 0], [0.26, 0.26, 3.4], 'wood2', TRIM);
      tools('box', [0, 0.05, 0], [0, 0, 0], [2 * depth + 1.1, 2 * width + 0.5, 0.5], 'ishi3', TRIM);
      tools('box', [depth + 0.03, 1.35, 0], [0, 0, 0], [0.1, 1.7, 2.1], 'paper2', TRIM);
      for (const right of [-0.85, 0, 0.85]) tools('box', [depth + 0.08, 1.35, right], [0, 0, 0], [0.1, 0.1, 2.2], 'wood2', TRIM);
      for (const up of [0.7, 1.35, 2]) tools('box', [depth + 0.07, up, 0], [0, 0, 0], [0.08, 1.7, 0.06], 'wood2', TRIM);
      for (const side of [-1, 1]) {
        tools('box', [depth + 0.03, 1.6, side * width * 0.62], [0, 0, 0], [0.1, 0.9, 0.8], 'dark', TRIM);
        for (let i = -1; i < 2; i++)
          tools('box', [depth + 0.09, 1.6, side * width * 0.62 + i * 0.26], [0, 0, 0], [0.06, 0.07, 0.8], 'wood2', TRIM);
      }
      roof(tools, [0, 2.7, 0], width, depth, 2.9, 0.8, 'thatch', { gable: 0.5, turn: 0.05, thick: 0.42, ridge: 'thatch2', bend: 0.5 });
    },
    shop(tools, width, depth, count) {
      tools('box', [0, 1.5, 0], [0, 0, 0], [2 * depth, 2 * width, 4], 'wood');
      tools('box', [0, 4.1, 0], [0, 0, 0], [2 * depth - 0.5, 2 * width - 0.1, 1.9], 'plaster');
      tools('box', [0, 0.02, 0], [0, 0, 0], [2 * depth + 0.35, 2 * width + 0.35, 0.44], 'ishi3', TRIM);
      for (const side of [-1, -0.34, 0.34, 1])
        tools('box', [depth + 0.02, 1.5, side * (width - 0.1)], [0, 0, 0], [0.2, 0.2, 3], 'beam', TRIM);
      tools('box', [depth + 0.03, 1.35, 0], [0, 0, 0], [0.1, width * 0.58, 2.2], 'dark', TRIM);
      tools('box', [depth + 0.16, 2.15, 0], [0, 0, 0], [0.05, width * 0.62, 0.7], count % 2 ? 'navy' : 'vermilion2', TRIM);
      for (const side of [-1, 1]) {
        tools('box', [depth + 0.03, 1.4, side * width * 0.66], [0, 0, 0], [0.08, width * 0.55, 1.7], 'paper', TRIM);
        for (let i = -3; i < 4; i++)
          tools('box', [depth + 0.09, 1.4, side * width * 0.66 + i * width * 0.08], [0, 0, 0], [0.07, 0.08, 1.8], 'beam', TRIM);
      }
      tools('box', [depth - 0.2, 4.2, 0], [0, 0, 0], [0.12, width * 1.3, 1], 'dark', TRIM);
      for (let i = -6; i < 7; i++) tools('box', [depth - 0.13, 4.2, i * width * 0.1], [0, 0, 0], [0.08, 0.09, 1.05], 'plank2', TRIM);
      {
        const partAt = (ahead, up, right) => tools.at(ahead, up, right),
          wide = width + 0.35;
        for (const side of [1, -1])
          shell(
            [
              [
                partAt(side * (depth - 0.4), 3.55, -wide),
                partAt(side * (depth - 0.4), 3.55, wide),
                partAt(side * (depth + 1), 2.95, wide),
                partAt(side * (depth + 1), 2.95, -wide),
              ],
              [
                partAt(side * (depth - 0.4), 3.2, -wide),
                partAt(side * (depth - 0.4), 3.2, wide),
                partAt(side * (depth + 1), 2.75, wide),
                partAt(side * (depth + 1), 2.75, -wide),
              ],
              [
                partAt(side * (depth + 1), 2.95, -wide),
                partAt(side * (depth + 1), 2.95, wide),
                partAt(side * (depth + 1), 2.75, wide),
                partAt(side * (depth + 1), 2.75, -wide),
              ],
              ...[-wide, wide].map(right => [
                partAt(side * (depth - 0.4), 3.55, right),
                partAt(side * (depth + 1), 2.95, right),
                partAt(side * (depth + 1), 2.75, right),
                partAt(side * (depth - 0.4), 3.2, right),
              ]),
            ],
            'tile',
            { castShadow: true },
          );
      }
      roof(tools, [0, 5.05, 0], width, depth - 0.2, 1.9, 0.6, 'tile');
      for (const side of [-1, 1]) {
        const place = tools.at(depth + 0.85, 2.35, side * width * 0.55);
        lantern(place, 1, (count + (side > 0)) % 2 ? 'paper' : 'vermilion');
      }
    },
  };
  map.HOUSES.forEach(([x, z, width, depth, yaw, y, kind], i) => {
    named('house');
    const piece = thing([x, y, z], yaw);
    KIND[kind](piece, width, depth, i);
    wallOff(x, z, depth + (kind === 'farm' ? 0.3 : 0.12), width + 0.1, yaw, y + 7);
  });

  // ---------- 1 the landing by the lake ----------
  torii(14.2, 0.05, 0, 2.9, 5);
  toro(10.6, -4.4);
  toro(10.6, 4.4);
  {
    named('boat');
    const tools = thing([-1.6, 0.98, -5.2], 70);
    for (const side of [-1, 1]) tools('box', [0, 0.32, side * 0.5], [0, 0, side * 22], [3.6, 0.1, 0.62], 'wood');
    tools('box', [0, 0.1, 0], [0, 0, 0], [3.4, 0.9, 0.12], 'wood2');
    tools('box', [1.95, 0.42, 0], [-28, 0, 0], [0.9, 0.8, 0.1], 'wood');
    tools('box', [-1.75, 0.36, 0], [0, 0, 0], [0.12, 1.1, 0.5], 'wood2');
    tools('box', [0.3, 0.42, 0], [0, 0, 0], [0.3, 1, 0.08], 'plank', TRIM);
    wallOff(-1.6, -5.2, 1.9, 0.7, 70);
  }
  crate(0.6, 5.8, 0.8, 20);
  bale(3.2, 7.2, 80, 2);
  jizo(15.5, -6.1, 60);
  jizo(16.4, -6.6, 60);
  jizo(17.3, -7, 60);
  nobori(18.6, 4.2, 200);
  // ---------- 2 the rice fields and the village ----------
  for (const [x, z, start, end, height] of map.FIELDS) {
    for (const [water, width, up, value] of map.BANKS.filter(
      bank => Math.abs(bank[0] - x) < start + 0.2 && Math.abs(bank[1] - z) < end + 0.2 && Math.abs(bank[5] - height - 0.14) < 0.01,
    ))
      add('box', [water, height - 0.18, width], [0, 0, 0], [2 * up, 2 * value, 0.64], 'moss', { ...TRIM, floor: true });
    const ripe = height > 1.1;
    for (let i = 0; i * 1.05 < 2 * start - 1.4; i++)
      for (let scale = 0; scale * 1.05 < 2 * end - 1.4; scale++) {
        if (random() < 0.16) continue;
        const movedX = x - start + 0.75 + i * 1.05,
          movedZ = z - end + 0.75 + scale * 1.05;
        for (let index = 0; index < 2; index++)
          add(
            'cone',
            [movedX + randomIn(-0.12, 0.12), height + 0.3, movedZ + randomIn(-0.12, 0.12)],
            [randomIn(-10, 10), 0, randomIn(-10, 10)],
            [0.2, 0.2, randomIn(0.5, 0.75)],
            ripe ? 'rice' : 'leaf',
            { sides: 4, ...TRIM },
          );
      }
  }
  {
    named('scarecrow');
    const place = on(33.5, 14.9),
      tools = thing(place, -60);
    tools('box', [0, 1, 0], [0, 0, 0], [0.12, 0.12, 2.3], 'wood2', TRIM);
    tools('box', [0, 1.45, 0], [0, 0, 0], [0.12, 1.7, 0.12], 'wood2', TRIM);
    tools('box', [0.02, 1.2, 0], [0, 0, 0], [0.26, 0.6, 0.8], 'navy', TRIM);
    tools('cylinder', [0, 1.95, 0], [0, 0, 0], [0.36, 0.36, 0.36], 'straw', { sides: 7, ...TRIM });
    tools('cone', [0, 2.2, 0], [0, 0, 0], [0.95, 0.95, 0.34], 'straw2', { sides: 9, ...TRIM });
    block(33.5, 14.9, 0.15);
  }
  fire(on(52, 3), 1);
  {
    named('well');
    const x = 47.4,
      z = -3.6,
      place = on(x, z);
    add('cylinder', [x, place[1] + 0.4, z], [0, 0, 0], [1.7, 1.7, 1], 'ishi2', { sides: 8 });
    add('cylinder', [x, place[1] + 0.92, z], [0, 0, 0], [1.25, 1.25, 0.04], 'dark', { sides: 8, ...TRIM });
    for (const side of [-1, 1]) add('box', [x, place[1] + 1.3, z + side * 0.72], [0, 0, 0], [0.14, 0.14, 2.2], 'wood2', TRIM);
    roof(thing([x, place[1] + 2.35, z], 0), [0, 0, 0], 0.75, 0.4, 0.6, 0.35, 'thatch', {
      gable: 0.7,
      turn: 0,
      thick: 0.14,
      ridge: 'thatch2',
    });
    add('box', [x, place[1] + 1.95, z], [0, 0, 0], [0.1, 1.4, 0.1], 'wood2', TRIM);
    add('cylinder', [x, place[1] + 1.5, z + 0.1], [0, 0, 0], [0.3, 0.3, 0.3], 'plank', { sides: 8, ...TRIM });
    block(x, z, 0.87);
  }
  bale(57.6, -2.6, 10, 3);
  cart(44.2, 7.6, 200);
  crate(59, 6.8, 0.8, 10);
  crate(59.9, 6.4, 0.6, 40); // straw drying on racks: to hide behind
  for (const [x, z, yaw] of [
    [35.4, -4.6, 90],
    [27.2, 6.4, 80],
    [62.8, -4.2, 20],
  ]) {
    named('drying rack');
    const tools = thing(on(x, z), yaw);
    for (const side of [-1, 1])
      for (const end of [-1, 1]) beam(tools.at(end * 0.45, -0.1, side * 1.3), tools.at(-end * 0.08, 2.1, side * 1.3), 0.1, 'wood2', TRIM);
    for (const up of [1.2, 2]) tools('box', [0, up, 0], [0, 0, 0], [0.1, 3, 0.1], 'wood2', TRIM);
    tools('box', [0, 1.35, 0], [0, 0, 0], [0.5, 2.5, 1.7], 'straw');
    tools('box', [0, 2.1, 0], [0, 0, 0], [0.62, 2.55, 0.24], 'straw2', TRIM);
    wallOff(x, z, 0.4, 1.4, yaw);
  }
  toro(62.4, 3.7);
  nobori(63.2, -3.4, 200);
  nobori(24.2, 3.4, 190);
  // ---------- 3 the bridge ----------
  {
    const bridge = map.BRIDGE,
      parts = map.SLABS.slice(0, bridge.parts);
    for (const [x, , up, width, , pitch, lean] of parts) {
      const tilt = Math.atan2(lean - pitch, 2 * up) / DEGREE,
        y = (pitch + lean) / 2;
      add('box', [x, y - 0.1, 0], [tilt, 0, 0], [(2 * up) / Math.cos(tilt * DEGREE) + 0.05, 2 * width + 0.3, 0.2], 'plank', {
        floor: true,
      });
      for (const side of [-1, 1]) {
        add('box', [x, y - 0.42, side * 1.7], [tilt, 0, 0], [(2 * up) / Math.cos(tilt * DEGREE) + 0.1, 0.36, 0.5], 'vermilion2', TRIM);
        add(
          'box',
          [x, y + 0.98, side * (width + 0.03)],
          [tilt, 0, 0],
          [(2 * up) / Math.cos(tilt * DEGREE) + 0.06, 0.16, 0.16],
          'vermilion',
          TRIM,
        );
        add(
          'box',
          [x, y + 0.52, side * (width + 0.03)],
          [tilt, 0, 0],
          [(2 * up) / Math.cos(tilt * DEGREE) + 0.06, 0.1, 0.12],
          'vermilion',
          TRIM,
        );
      }
    }
    for (let i = 0; i <= bridge.parts; i += 2) {
      const x = lerp(bridge.from, bridge.to, i / bridge.parts),
        y = i < bridge.parts ? parts[i][5] : bridge.y[1];
      for (const side of [-1, 1]) {
        const end = i === 0 || i === bridge.parts;
        add(
          'box',
          [x, y + 0.42, side * (bridge.w + 0.03)],
          [0, 0, 0],
          [end ? 0.36 : 0.22, end ? 0.36 : 0.22, end ? 1.9 : 1.5],
          'vermilion',
          TRIM,
        );
        add(
          'cone',
          [x, y + (end ? 1.62 : 1.32), side * (bridge.w + 0.03)],
          [0, 0, 0],
          [end ? 0.42 : 0.3, end ? 0.42 : 0.3, end ? 0.5 : 0.34],
          'gold',
          { sides: 8, ...TRIM },
        );
        if (end) block(x, side * (bridge.w + 0.03), 0.18);
      }
    }
    for (const side of [-1, 1]) {
      for (const x of [68.6, 75.4])
        beam([x, map.BROOK - 1, side * 1.5], [x, x < 72 ? 4.4 : 4.9, side * 1.5], 0.4, 'vermilion2', { trim: false });
      wallOff((bridge.from + bridge.to) / 2, side * (bridge.w + 0.03), (bridge.to - bridge.from) / 2, 0.08, 0, 5.6);
    }
  }
  // ---------- 4 the fork ----------
  toro(88.6, 3.9);
  jizo(88.4, -4.4, 40);
  {
    named('sign');
    const [, y] = on(96.2, -4.2),
      x = 96.2,
      z = -4.2;
    add('box', [x, y + 1.1, z], [0, 0, 0], [0.16, 0.16, 2.6], 'wood2', TRIM);
    for (const [yaw, up] of [
      [0, 2.1],
      [-93, 1.7],
    ])
      add(
        'box',
        [x + Math.cos(yaw * DEGREE) * 0.5, y + up, z + Math.sin(yaw * DEGREE) * 0.5],
        [0, yaw, 0],
        [1.15, 0.08, 0.32],
        'plank',
        TRIM,
      );
    block(x, z, 0.12);
  }
  nobori(97.2, 4.4, 190);
  rock(86.8, -5.6, 1.4);
  maple(84.6, 6.4, 1.05, 'maple');
  // ---------- 5 the cedar avenue up the witch's mountain ----------
  torii(92, -8.2, -90, 2.7, 4.7, 'trunk', 'trunk2');
  {
    const y = ground(92, -8.2);
    shime([89.4, y + 3.3, -8.2], [94.6, y + 3.3, -8.2], 1.2);
  }
  {
    const waterway = map.WAYS.find(way => way.kind === 'steps').p;
    let left = 2;
    for (let i = 1; i < waterway.length; i++) {
      const [start, end] = [waterway[i - 1], waterway[i]],
        distance = Math.hypot(end[0] - start[0], end[1] - start[1]),
        offX = (end[0] - start[0]) / distance,
        offZ = (end[1] - start[1]) / distance,
        yaw = Math.atan2(offZ, offX) / DEGREE;
      for (let up = 0.4; up < distance; up += 0.92) {
        const x = start[0] + offX * up,
          z = start[1] + offZ * up;
        if (z > -3.4 || z < -79.5) continue;
        add(
          'box',
          [x, ground(x, z) - 0.08, z],
          [0, yaw + randomIn(-3, 3), 0],
          [0.62, randomIn(3.1, 3.7), 0.3],
          pick(['step', 'ishi2', 'step']),
          { ...TRIM, floor: true },
        );
      }
    }
    let run = 0;
    for (let i = 1; i < waterway.length; i++) {
      const [start, end] = [waterway[i - 1], waterway[i]],
        distance = Math.hypot(end[0] - start[0], end[1] - start[1]),
        offX = (end[0] - start[0]) / distance,
        offZ = (end[1] - start[1]) / distance;
      for (let up = 0; up < distance; up += 0.25, run += 0.25) {
        if (run % 4.5 > 0.2) continue;
        const x = start[0] + offX * up,
          z = start[1] + offZ * up;
        if (z > -12.5 || z < -73) continue;
        for (const side of [-1, 1]) {
          const movedX = x - offZ * side * 3.7 + randomIn(-0.25, 0.25),
            movedZ = z + offX * side * 3.7 + randomIn(-0.25, 0.25);
          if (map.edge(movedX, movedZ) > 3.4) cedar(movedX, movedZ, randomIn(0.95, 1.15));
        }
        if (Math.round(run / 4.5) % 4 === 2)
          for (const side of [-1, 1]) toro(x - offZ * side * 2.75 + offX * 2.2, z + offX * side * 2.75 + offZ * 2.2, 0.85);
      }
    }
  }
  for (const [x, z] of [
    [91, -24],
    [90.4, -47.5],
  ]) {
    const y = ground(x, z);
    shime([x - 3.6, y + 4.6, z - 0.6], [x + 3.6, y + 4.6, z - 0.6], 1.5);
  }
  // ---------- 6 the witch's hut ----------
  {
    const [handX, handZ] = map.HUT.at,
      [spotX, spotZ] = map.HUT.half,
      floor = map.HUT.floor,
      high = map.HUT.high,
      wall = map.HUT.wall,
      door = map.HUT.door,
      piece = thing([handX, floor, handZ], 90); // ahead is south
    add('box', [handX, floor - 0.45, handZ], [0, 0, 0], [2 * spotX + 0.02, 2 * spotZ + 0.02, 0.9], 'plank2', { floor: true });
    for (let i = 0; i < 9; i++)
      add('box', [handX - spotX + 0.7 + i * 1.48, floor + 0.004, handZ], [0, 0, 0], [0.06, 2 * spotZ, 0.012], 'wood2', {
        ...TRIM,
        floor: true,
      });
    named('hut wall');
    const part = (x, z, up, value) => {
      add('box', [x, floor + high / 2 - 0.5, z], [0, 0, 0], [2 * up, 2 * value, high + 1], 'wood');
      wallOff(x, z, up, value, 0, floor + 9);
      named('hut wall');
    };
    part(handX, handZ - spotZ + wall / 2, spotX, wall / 2);
    for (const side of [-1, 1]) {
      part(handX + side * (spotX - wall / 2), handZ, wall / 2, spotZ - wall);
      part(handX + (side * (spotX + door)) / 2, handZ + spotZ - wall / 2, (spotX - door) / 2, wall / 2);
    }
    tag = undefined;
    for (const side of [-1, 1]) {
      for (const end of [-1, 1])
        add('box', [handX + side * spotX, floor + high / 2 - 0.4, handZ + end * spotZ], [0, 0, 0], [0.5, 0.5, high + 1.2], 'wood2', TRIM);
      add('box', [handX + side * (door + 0.12), floor + 1.5, handZ + spotZ + 0.02], [0, 0, 0], [0.3, 0.5, 3.2], 'wood2', TRIM);
      add('box', [handX + side * 4.2, floor + 1.7, handZ + spotZ + 0.03], [0, 0, 0], [1.5, 0.1, 1.1], 'dark', TRIM);
      for (let i = -2; i < 3; i++)
        add('box', [handX + side * 4.2 + i * 0.3, floor + 1.7, handZ + spotZ + 0.1], [0, 0, 0], [0.09, 0.08, 1.2], 'wood2', TRIM);
    }
    add('box', [handX, floor + 2.95, handZ + spotZ - wall / 2], [0, 0, 0], [2 * door + 0.5, wall + 0.12, high - 2.55], 'wood2');
    roof(piece, [0, high - 0.15, 0], spotX, spotZ, 6.2, 1.5, 'oldthatch', {
      gable: 0.5,
      turn: 0,
      thick: 0.6,
      ridge: 'thatch2',
      bend: 0.52,
    }); // beams inside, and what hangs from them
    for (const x of [-3.6, 0, 3.6])
      add('box', [handX + x, floor + high - 0.45, handZ], [0, 0, 0], [0.24, 2 * spotZ - 0.6, 0.28], 'beam', TRIM);
    for (let i = 0; i < 9; i++) {
      const x = handX - 5 + i * 1.25,
        z = handZ - 2.8 + (i % 3) * 2.2;
      if (i === 4) continue;
      add('box', [x, floor + high - 0.95, z], [0, 0, 0], [0.03, 0.03, 0.8], 'rope', TRIM);
      add('cone', [x, floor + high - 1.5, z], [180, 0, 0], [0.3, 0.3, 0.5], pick(['leaf', 'purple', 'straw2']), { sides: 5, ...TRIM });
    }
    named('cauldron');
    {
      const x = handX + 3.4,
        z = handZ - 1.2;
      add('cylinder', [x, floor + 0.12, z], [0, 0, 0], [1.9, 1.9, 0.24], 'ishi3', { sides: 8, ...TRIM });
      add('cylinder', [x, floor + 0.62, z], [0, 0, 0], [1.3, 1.3, 0.8], 'iron', { sides: 9, top: 1.15 });
      add('cylinder', [x, floor + 1.03, z], [0, 0, 0], [1.28, 1.28, 0.05], 'witch', { sides: 9, ...TRIM });
      flames([x, floor + 0.1, z + 0.75], 0.4);
      block(x, z, 0.95, floor + 4);
    }
    named('shelf');
    {
      const x = handX - 5.7,
        z = handZ - 1;
      add('box', [x, floor + 0.95, z], [0, 0, 0], [0.7, 3, 1.9], 'wood2');
      for (let i = 0; i < 7; i++)
        add(
          'cylinder',
          [x + 0.05, floor + 2.05, z - 1.2 + i * 0.4],
          [0, 0, 0],
          [0.26, 0.26, 0.36],
          pick(['witch', 'purple', 'vermilion', 'paper2']),
          { sides: 7, ...TRIM },
        );
      wallOff(x, z, 0.36, 1.5, 0);
    }
    // in front of it
    for (const [x, z, yaw] of [
      [101.4, -97.6, 40],
      [120.8, -98.2, 140],
      [99.6, -88.5, 0],
      [104.6, -79.4, -50],
      [118.6, -80.6, -120],
    ]) {
      named('straw effigy');
      const piece = thing(on(x, z), yaw);
      piece('box', [0, 1.1, 0], [0, 0, 0], [0.16, 0.16, 2.6], 'trunk2', TRIM);
      piece('box', [0, 1.65, 0], [0, 0, 0], [0.12, 1.3, 0.12], 'trunk2', TRIM);
      piece('cylinder', [0, 1.35, 0], [0, 0, 0], [0.5, 0.5, 1], 'straw', { sides: 7 });
      piece('cylinder', [0, 2.1, 0], [0, 0, 0], [0.42, 0.42, 0.42], 'straw2', { sides: 7 });
      piece('box', [0.24, 1.5, 0], [0, 0, 0], [0.04, 0.2, 0.5], 'paper2', TRIM);
      for (const side of [-1, 1]) piece('box', [0.2, 2.14, side * 0.09], [0, 0, 0], [0.05, 0.06, 0.08], 'dark', TRIM);
      piece('box', [0, 1.62, 0], [0, 0, 0], [0.56, 0.56, 0.09], 'vermilion2', TRIM);
      block(x, z, 0.26);
    }
    for (const [x, z] of [
      [105.6, -97.6],
      [116.4, -97.6],
    ]) {
      named('witch fire');
      const [, y] = on(x, z);
      add('cylinder', [x, y + 0.5, z], [0, 0, 0], [0.9, 0.9, 1.1], 'ishi3', { sides: 7, top: 1.2 });
      flames([x, y + 1, z], 0.85, 'witch');
      block(x, z, 0.5);
    }
    dead(98.6, -93.6, 1.25);
    dead(123.2, -83.5, 1.2);
    dead(101.2, -83.8, 1.05);
    dead(121.6, -101.6, 1.1);
    for (const [x, z, width] of [
      [101.2, -109.6, 2.4],
      [120.6, -109.4, 2.6],
      [99.4, -101.8, 2],
    ])
      rock(x, z, width);
  }
  // ---------- 7 the way behind the hut, down to the castle ----------
  for (const [x, z, scale] of [
    [138, -88.5, 1],
    [151, -82.2, 1.1],
    [149.5, -73, 1],
    [165, -72.5, 1],
    [167.6, -57.2, 1.05],
    [181, -55.5, 1],
    [186.5, -49.5, 0.9],
    [193.5, -45.4, 0.8],
  ])
    (x < 152 ? small : pine)(x, z, scale);
  toro(144.4, -86, 0.9);
  toro(174, -50.6, 0.9);
  rock(160.2, -74.4, 1.5);
  jizo(190.4, -46.1, 120);
  // ---------- 8 the town ----------
  const gatehouse = (x, z, yaw, half, height, { roofed = 2.1, deep = 1.5, wide = 1.1, post = 0.7, name = 'gate', stop = true } = {}) => {
    const y = ground(x, z),
      tools = thing([x, y, z], yaw);
    for (const side of [-1, 1]) {
      const place = tools.at(0, 0, side * (half + post / 2));
      named(name);
      tools('box', [0, height / 2 - 0.5, side * (half + post / 2)], [0, 0, 0], [post, post, height + 1], 'beam');
      tools('box', [0, 0.2, side * (half + post / 2)], [0, 0, 0], [post + 0.24, post + 0.24, 0.6], 'ishi2', TRIM);
      if (stop) wallOff(place[0], place[2], post / 2 + 0.05, post / 2 + 0.05, yaw, y + height + 3);
    }
    tag = undefined;
    tools('box', [0, height - 0.35, 0], [0, 0, 0], [post * 0.9, 2 * half + 2 * post + 0.9, 0.55], 'beam');
    tools('box', [0, height + 0.22, 0], [0, 0, 0], [deep * 1.6, 2 * half + 2 * post, 0.5], 'wood');
    roof(tools, [0, height + 0.6, 0], half + post + 0.2, deep, roofed, wide, 'tile');
    return tools;
  };
  {
    const gate = gatehouse(103, 0, 0, 3.55, 4.3);
    for (const side of [-1, 1]) lantern(gate.at(-0.8, 3.3, side * 2.4), 1.5, 'vermilion');
  }
  // Rows of sharpened logs, with a rail
  const palisade = ([start, end], height) => {
    const distance = Math.hypot(end[0] - start[0], end[1] - start[1]),
      count = Math.round(distance / 0.42),
      yaw = Math.atan2(end[1] - start[1], end[0] - start[0]) / DEGREE;
    for (let i = 0; i <= count; i++) {
      const x = lerp(start[0], end[0], i / count),
        z = lerp(start[1], end[1], i / count),
        y = map.land(x, z),
        top = height + (i % 3) * 0.08;
      add('cylinder', [x, y + top / 2 - 1, z], [0, i * 17, 0], [0.44, 0.44, top + 2], i % 4 ? 'wood' : 'plank2', {
        sides: 6,
        trim: true,
        castShadow: true,
      });
      add('cone', [x, y + top + 0.17, z], [0, i * 17, 0], [0.44, 0.44, 0.36], 'plank', { sides: 6, ...TRIM });
    }
    for (let i = 0; i < distance; i += 2) {
      const planksTo = Math.min(1, (i + 2) / distance),
        deckAt = share => [
          lerp(start[0], end[0], share),
          map.land(lerp(start[0], end[0], share), lerp(start[1], end[1], share)) + height * 0.7,
          lerp(start[1], end[1], share),
        ];
      beam(deckAt(i / distance), deckAt(planksTo), 0.56, 'wood2', { ...TRIM, tall: 0.16 });
      const middle = deckAt((i / distance + planksTo) / 2),
        len = distance * (planksTo - i / distance);
      add('box', [middle[0], middle[1] - height * 0.2, middle[2]], [0, yaw, 0], [len + 0.05, 0.42, height], 'wood', { visible: false });
      wallOff(middle[0], middle[2], len / 2 + 0.03, 0.21, yaw);
    }
  };
  for (const fence of map.FENCES)
    if (fence.style === 'palisade') palisade(fence.p, fence.h);
    else {
      const [start, end] = fence.p,
        y = ground((start[0] + end[0]) / 2, (start[1] + end[1]) / 2);
      whiteWall(fence.p, false, () => y, fence.h);
      guard(fence.p, false, 0, -0.3, 0.3, y - 0.5, y + fence.h + 0.3);
    }
  {
    named('tea stall');
    const x = 114.9,
      z = -3.9,
      tools = thing(on(x, z), 90);
    for (const right of [-0.9, 0.9]) tools('box', [0, 0.42, right], [0, 0, 0], [0.7, 1.3, 0.1], 'vermilion', TRIM);
    for (const right of [-1.4, -0.4, 0.4, 1.4]) tools('box', [0, 0.2, right], [0, 0, 0], [0.5, 0.09, 0.42], 'wood2', TRIM);
    wallOff(x, z, 0.36, 1.6, 90);
    named('umbrella');
    const [, y] = on(118.6, -3.5);
    add('box', [118.6, y + 1.3, -3.5], [0, 0, 0], [0.1, 0.1, 2.8], 'wood2', TRIM);
    add('cone', [118.6, y + 2.85, -3.5], [0, 0, 0], [3, 3, 0.75], 'vermilion', { sides: 12, trim: true });
    block(118.6, -3.5, 0.1);
  }
  sake(106.2, -4.4, 2);
  sake(112.6, 4.6, 1);
  crate(121.6, 4.7, 0.8, 10);
  crate(122.5, 4.8, 0.6, 40);
  cart(129.4, 4.2, 180);
  bale(121.6, -4.4, 90, 2);
  {
    for (const x of [110, 117, 124]) {
      const y = ground(x, 0);
      let last = [x, y + 4.6, -5.1];
      beam([x, y + 2.7, -5.15], [x, y + 4.7, -5.15], 0.1, 'wood2', TRIM);
      beam([x, y + 2.7, 5.15], [x, y + 4.7, 5.15], 0.1, 'wood2', TRIM);
      for (let i = 1; i <= 6; i++) {
        const up = i / 6,
          place = [x, y + 4.6 - Math.sin(up * Math.PI) * 0.5, lerp(-5.1, 5.1, up)];
        beam(last, place, 0.04, 'dark', TRIM);
        if (i < 6) lantern([x, place[1] - 0.36, place[2]], 0.85, i % 2 ? 'paper' : 'vermilion');
        last = place;
      }
    }
  }
  // The archers' platforms: a solid stack of logs with stairs on the far side, and a rail one can shoot over
  for (const {
    at: [x, z],
    y,
    up,
    half,
    ramp,
  } of map.TOWERS) {
    named('platform');
    const top = y + up;
    for (let i = 0; i < 6; i++)
      for (const side of [-1, 1]) {
        const up = y + 0.21 + i * 0.42;
        add('cylinder', [x, up, z + side * (half - 0.22)], [90, 0, 0], [0.42, 0.42, 2 * half + 0.3], i % 2 ? 'wood' : 'plank2', {
          sides: 6,
        });
        add('cylinder', [x + side * (half - 0.22), up + 0.1, z], [90, 90, 0], [0.42, 0.42, 2 * half + 0.3], i % 2 ? 'plank2' : 'wood', {
          sides: 6,
          trim: true,
        });
      }
    add('box', [x, y + up / 2 - 0.1, z], [0, 0, 0], [2 * half - 0.5, 2 * half - 0.5, up - 0.2], 'beam');
    add('box', [x, top - 0.08, z], [0, 0, 0], [2 * half + 0.02, 2 * half + 0.02, 0.16], 'plank', { floor: true });
    const count = Math.round(up / 0.26);
    for (let i = 0; i < count; i++) {
      const width = ramp / count,
        height = up * (1 - (i + 0.5) / count);
      add(
        'box',
        [x + half + (i + 0.5) * width, y + height / 2 - 0.15, z],
        [0, 0, 0],
        [width + 0.01, 2.2, height + 0.3],
        i % 2 ? 'plank' : 'plank2',
        { floor: true },
      );
    }
    for (const [start, end] of [
      [
        [-half, -half],
        [-half, half],
      ],
      [
        [-half, -half],
        [half, -half],
      ],
      [
        [-half, half],
        [half, half],
      ],
    ]) {
      const middle = [((start[0] + end[0]) / 2) * 0.96, ((start[1] + end[1]) / 2) * 0.96],
        along = start[0] === end[0];
      for (const up of [0.5, 0.95])
        add('box', [x + middle[0], top + up, z + middle[1]], [0, along ? 90 : 0, 0], [2 * half, 0.1, 0.1], 'wood2', TRIM);
      for (const edge of [start, end])
        add('box', [x + edge[0] * 0.96, top + 0.45, z + edge[1] * 0.96], [0, 0, 0], [0.16, 0.16, 1.1], 'wood2', TRIM);
      wallOff(x + middle[0], z + middle[1], half, 0.06, along ? 90 : 0, top + 1);
    }
  }
  // ---------- 9 the bamboo grove ----------
  {
    const waterway = map.WAYS.find(way => way.kind === 'track');
    for (let index = 0; index < 1500; index++) {
      const x = randomIn(95, 143),
        z = randomIn(8, 31),
        entry = floorAt(x, z);
      if (
        entry.d < 0.55 ||
        map.edge(x, z) < 3.2 ||
        map.HOUSES.some(house => Math.abs(house[0] - x) < 5 && Math.abs(house[1] - z) < 4.6) ||
        (Math.abs(x - 103) < 0.7 && z < 16) ||
        solid.some(stone => Math.hypot(stone[0] - x, stone[1] - z) < (stone[3] == null ? stone[2] : 0) + 0.75)
      )
        continue;
      if (index % 2 && entry.d > 3.5) continue;
      bamboo(x, z, randomIn(0.9, 1.15));
    }
  }
  for (const [x, z] of [
    [96.4, 8.4],
    [110.4, 24.6],
    [127.2, 20.4],
  ])
    toro(x, z, 0.8);
  // ---------- 10 the sumo ring ----------
  {
    const [x, z] = map.RING.at,
      right = map.RING.r,
      y = 10,
      up = map.RING.up;
    add('cylinder', [x, y + up / 2 - 0.1, z], [0, 0, 0], [2 * right, 2 * right, up + 0.2], 'clay', { sides: 32, floor: true, top: 0.985 });
    for (let i = 0; i < 20; i++) {
      const angle = i * 18;
      add(
        'cylinder',
        [x + Math.cos(angle * DEGREE) * (right - 0.5), y + up + 0.05, z + Math.sin(angle * DEGREE) * (right - 0.5)],
        [90, angle + 90, 0],
        [0.24, 0.24, 1.36],
        i % 2 ? 'straw' : 'rope',
        { sides: 6, ...TRIM },
      );
    }
    for (const side of [-1, 1])
      add('box', [x + side * 0.8, y + up + 0.008, z], [0, 0, 0], [0.12, 1.1, 0.016], 'paper2', { ...TRIM, floor: true });
    [
      [-1, -1, 'navy'],
      [1, -1, 'paper2'],
      [1, 1, 'vermilion'],
      [-1, 1, 'dark'],
    ].forEach(([ahead, group, material]) => {
      const movedX = x + ahead * 6.4,
        movedZ = z + group * 6.4;
      named('ring post');
      add('box', [movedX, y + 2.4, movedZ], [0, 0, 0], [0.36, 0.36, 5.2], 'wood2');
      beam([movedX, y + 4.8, movedZ], [movedX - ahead * 1.6, y + 5.1, movedZ - group * 1.6], 0.2, 'wood2', TRIM);
      add('cylinder', [movedX - ahead * 1.5, y + 4.1, movedZ - group * 1.5], [0, 0, 0], [0.44, 0.44, 1.5], material, { sides: 8, ...TRIM });
      add('cylinder', [movedX - ahead * 1.5, y + 4.8, movedZ - group * 1.5], [0, 0, 0], [0.5, 0.5, 0.16], 'gold', { sides: 8, ...TRIM });
      block(movedX, movedZ, 0.24);
    });
    for (const [angle, length] of [
      [-90, 3],
      [-58, 3],
      [62, 3],
      [118, 3],
    ]) {
      const movedX = x + Math.cos(angle * DEGREE) * 11.2,
        movedZ = z + Math.sin(angle * DEGREE) * 11.2;
      named('bench');
      const tools = thing([movedX, y, movedZ], angle + 180);
      tools('box', [0, 0.45, 0], [0, 0, 0], [0.6, length, 0.12], 'plank');
      for (const side of [-1, 1]) tools('box', [0, 0.2, side * (length / 2 - 0.3)], [0, 0, 0], [0.5, 0.14, 0.42], 'wood2', TRIM);
      wallOff(movedX, movedZ, 0.3, length / 2, angle + 180);
    }
    for (const angle of [-140, -108, -74, -42, 44, 78, 101, 136])
      nobori(x + Math.cos(angle * DEGREE) * 12.4, z + Math.sin(angle * DEGREE) * 12.4, angle + 180, 5.8);
    sake(144.6, -10.6, 2);
    sake(145.6, -11, 2);
    sake(146.6, -11.6, 1);
    bale(159.3, 6.6, 60, 2);
    {
      named('drum');
      const mapX = 141.6,
        mapZ = -6.9,
        tools = thing([mapX, y, mapZ], 35);
      tools('cylinder', [0, 1.35, 0], [90, 0, 0], [1.6, 1.6, 1.3], 'vermilion2', { sides: 12 });
      for (const side of [-1, 1]) {
        tools('cylinder', [side * 0.67, 1.35, 0], [90, 0, 0], [1.62, 1.62, 0.08], 'bone', { sides: 12, ...TRIM });
        tools('box', [0, 0.45, side * 0.62], [0, 0, 0], [1.1, 0.16, 1.1], 'wood2', TRIM);
      }
      block(mapX, mapZ, 0.8);
    }
  }
  // ---------- 11 the way up to the castle ----------
  for (const way of map.WAYS.filter(way => way.kind === 'steps').slice(1))
    for (let i = 1; i < way.p.length; i++) {
      const [start, end] = [way.p[i - 1], way.p[i]],
        distance = Math.hypot(end[0] - start[0], end[1] - start[1]),
        offX = (end[0] - start[0]) / distance,
        offZ = (end[1] - start[1]) / distance,
        yaw = Math.atan2(offZ, offX) / DEGREE;
      if (Math.abs(end[2] - start[2]) < 0.5 || distance < 5) continue;
      for (let up = 0.7; up < distance - 0.3; up += 1) {
        const x = start[0] + offX * up,
          z = start[1] + offZ * up;
        if (map.zoneAt(x, z) || Math.hypot(x - 175.5, z - 13) < 3.4) continue;
        add('box', [x, ground(x, z) - 0.09, z], [0, yaw, 0], [0.6, 4.4, 0.3], pick(['step', 'ishi2', 'step']), { ...TRIM, floor: true });
      }
    }
  toro(163.4, 3.7);
  toro(163.4, -3.7);
  nobori(179.6, 14.8, 215);
  nobori(173.4, 17.3, 215);
  basket(171.8, 14.6);
  basket(178.6, 10.6);
  pine(170.6, 2.2, 1.1);
  pine(166, -7.8, 1.15);
  maple(182.4, 10.8, 1, 'maple3');
  rock(178.2, -3.6, 1.6);
  rock(168.6, 12.8, 1.5);
  maple(166.4, 16.4, 1.05, 'maple2');
  // ---------- 12 the castle's walls ----------
  const FOOT_Y = { keep: 20, arena: -6, terrace: -6, court: -6 };
  for (const zone of map.ZONES) {
    const count = zone.p.length,
      side = i => zone.side[(i + count) % count],
      low = FOOT_Y[zone.name] - zone.h,
      none = i => side(i) === 'none',
      out = 1.32 - low * 0.1; // the stones lean outwards towards the foot
    const lone = i => !['wall', 'coping', 'gate'].includes(side(i)),
      steep = i => side(i) !== 'drop';
    if (zone.p.some((unused, i) => !lone(i))) {
      band(
        zone.p,
        true,
        () => zone.h,
        [
          [0.02, -0.6],
          [0.02, 0.06],
          [1.32, 0.06],
          [out, low],
          [0.02, low],
        ],
        'ishi',
        { skip: lone, castShadow: true, trim: true },
      );
      band(
        zone.p,
        true,
        () => zone.h,
        [
          [-0.06, -0.02],
          [-0.06, 0.12],
          [1.4, 0.12],
          [1.4, -0.3],
        ],
        'ishi2',
        { skip: i => lone(i) || side(i) === 'gate', castShadow: false },
      );
    }
    const face = i => {
      const [start, end] = [zone.p[i], zone.p[(i + 1) % count]],
        distance = Math.hypot(end[0] - start[0], end[1] - start[1]);
      return { a: start, b: end, l: distance, x: (start[0] + end[0]) / 2, z: (start[1] + end[1]) / 2 };
    };
    whiteWall(
      zone.p,
      true,
      () => zone.h + 0.1,
      2.2,
      0.62,
      i => side(i) !== 'wall',
    );
    zone.p.forEach((unused, i) => {
      const wallSide = side(i),
        { a: start, b: end, l: length } = face(i);
      if (wallSide === 'wall' || wallSide === 'coping')
        guard(zone.p, true, i, 0.0, 1.3, zone.h - 3, zone.h + (wallSide === 'wall' ? 2.6 : 0.4), {
          more: 0.5,
          top: zone.h + (wallSide === 'wall' ? 40 : 0.4),
        }); // the stones as single blocks, here and there
      if (wallSide === 'drop') {
        const up = zone.name === 'court' ? 20 : zone.h;
        band(
          [start, end],
          false,
          () => 0,
          (zone.name === 'court'
            ? [
                [0, zone.h - 1],
                [0, up + 0.02],
                [1.4, up + 0.02],
                [1.4, zone.h - 1],
              ]
            : [
                [0, zone.h - 0.6],
                [0, zone.h + 0.05],
                [1.34, zone.h + 0.05],
                [1.34, zone.h - 7],
              ]
          ).map(([options, y]) => [options * dirOf(zone.p, i), y]),
          'ishi',
          { castShadow: true },
        );
      }
      if (wallSide === 'none' || wallSide === 'gate') return;
      const offX = (end[0] - start[0]) / length,
        offZ = (end[1] - start[1]) / length,
        dir = dirOf(zone.p, i),
        outX = offZ * dir,
        outZ = -offX * dir,
        laid = [];
      for (let index = 0; index < length * 1.1; index++) {
        const size = randomIn(0.8, length - 0.8),
          nextSize = randomIn(0.5, zone.name === 'keep' ? 4.4 : 8),
          options = wallSide === 'drop' ? (zone.name === 'court' ? 0 : 1.32) : 1.32 + nextSize * 0.1,
          bottomY =
            wallSide === 'drop' && zone.name === 'court'
              ? randomIn(17.2, 19.6)
              : zone.h - (wallSide === 'drop' ? randomIn(0.6, 5.6) : nextSize);
        const width = randomIn(0.6, 1.3),
          height = randomIn(0.4, 0.75),
          material = pick(['ishi2', 'ishi3', 'ishi2', 'ishi3']);
        if (
          laid.some(
            earlier =>
              Math.abs(earlier[0] - size) < (earlier[2] + width) / 2 + 0.3 &&
              Math.abs(earlier[1] - bottomY) < (earlier[3] + height) / 2 + 0.3,
          )
        )
          continue;
        laid.push([size, bottomY, width, height]);
        add(
          'box',
          [start[0] + offX * size + outX * options, bottomY, start[1] + offZ * size + outZ * options],
          [0, Math.atan2(offZ, offX) / DEGREE, 0],
          [width, 0.16, height],
          material,
          TRIM,
        );
      }
    });
  }
  function dirOf(line, i) {
    const count = line.length;
    return Math.sign(
      line.reduce((sum, [x, z], index) => {
        const [nextX, nextZ] = line[(index + 1) % count];
        return sum + x * nextZ - nextX * z;
      }, 0),
    );
  }
  // the gate of the castle, between the two ends of its western wall
  {
    const zone = map.ZONES[3].p,
      tools = gatehouse(186.38, -2, 0, 2.2, 4.4, { post: 0.8, deep: 1.7, roofed: 2.4 });
    for (const side of [-1, 1]) {
      tools('box', [0, 1.6, side * 3.05], [0, 0, 0], [1.7, 0.9, 4.6], 'plaster');
      wallOff(186.38, -2 + side * 3.05, 0.85, 0.45, 0, 30);
      lantern(tools.at(-1.3, 3.1, side * 1.7), 1.4);
    }
    tools('box', [-0.5, 3.6, 0], [0, 0, 0], [0.12, 3, 0.7], 'bone', TRIM);
    drop(thing([186.38, 17, -2], 180), [0.58, 3.6, 0], 0.6);
    for (const side of [-1, 1]) {
      tools('box', [1.35, 1.5, side * 2.2], [0, 0, 0], [2.0, 0.18, 3.2], 'wood');
      for (const up of [0.6, 1.5, 2.4]) tools('box', [1.35, up, side * 2.08], [0, 0, 0], [2, 0.08, 0.16], 'iron', TRIM);
      wallOff(...pickXZ(tools.at(1.35, 0, side * 2.2)), 1, 0.09, 0, 24);
    }
  }
  // ---------- 13 the court ----------
  fire(on(206, 0), 1.2); // hedges round the fire
  // A hedge along a line, like the one round the Shogun's arena.
  const hedge = line => {
    for (let i = 1; i < line.length; i++) {
      const [start, end] = [line[i - 1], line[i]],
        distance = Math.hypot(end[0] - start[0], end[1] - start[1]),
        yaw = Math.atan2(end[1] - start[1], end[0] - start[0]) / DEGREE,
        count = Math.round(distance / 0.95);
      for (let index = 0; index < count + (i === line.length - 1); index++) {
        const x = lerp(start[0], end[0], index / count),
          z = lerp(start[1], end[1], index / count),
          height = 1.35 + 0.3 * Math.abs(Math.sin(x * 7.3 + z * 3.1)),
          width = 1.25 + 0.2 * Math.abs(Math.sin(x * 3.7 + z)),
          y = ground(x, z),
          material = ['bushA', 'bushB', 'bushA', 'bushC'][Math.floor(Math.abs(x * 13 + z * 7)) % 4];
        named('hedge');
        add('cylinder', [x, y + height * 0.24, z], [0, x * 50, 0], [width * 0.8, width * 0.8, height * 0.52], material, {
          sides: 7,
          top: 1.25,
        });
        add('cylinder', [x, y + height * 0.74, z], [0, x * 50, 0], [width, width, height * 0.52], material, { sides: 7, top: 0.5 });
      }
      wallOff((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, distance / 2 + 0.3, 0.42, yaw);
    }
  };
  hedge([
    [199.4, -8.6],
    [204, -10.2],
    [208.6, -10.2],
    [213, -8.4],
  ]);
  hedge([
    [199.4, 8.6],
    [204, 10.2],
    [208.6, 10.2],
    [213, 8.4],
  ]);
  for (const [x, z] of [
    [198.2, -5.6],
    [198.2, 5.6],
    [215, -4.8],
    [215, 4.8],
  ])
    basket(x, z);
  rack(203.4, 8.2, -90);
  rack(207, -8.6, 90);
  crate(211.6, 6.6, 0.8, 15);
  crate(211.2, 7.5, 0.6, 50);
  nobori(222.6, 5.6, 180, 6.2);
  nobori(222.6, -5.6, 180, 6.2);
  // two storehouses with white walls
  for (const [x, z, yaw] of [
    [212.5, -23.5, 90],
    [221, -19.5, 150],
  ]) {
    named('storehouse');
    const tools = thing([x, 17, z], yaw);
    tools('box', [0, 1.9, 0], [0, 0, 0], [4.6, 5.6, 4.2], 'plaster');
    tools('box', [0, 0.5, 0], [0, 0, 0], [4.75, 5.75, 1.4], 'tile2', TRIM);
    tools('box', [2.34, 1.4, 0], [0, 0, 0], [0.14, 1.7, 2.4], 'beam', TRIM);
    tools('box', [2.42, 1.4, 0], [0, 0, 0], [0.1, 0.12, 2.4], 'iron', TRIM);
    for (const side of [-1, 1]) tools('box', [2.33, 3.1, side * 1.7], [0, 0, 0], [0.1, 0.7, 0.7], 'dark', TRIM);
    roof(tools, [0, 3.95, 0], 2.8, 2.3, 1.8, 0.55, 'tile');
    wallOff(x, z, 2.42, 2.92, yaw, 30);
  }
  // corner towers on the castle walls
  const turret = (x, z, y, yaw, width = 2.9) => {
    named('turret');
    const tools = thing([x, y, z], yaw);
    tools('box', [0, 1.6, 0], [0, 0, 0], [2 * width, 2 * width, 4], 'plaster');
    tools('box', [0, 0.4, 0], [0, 0, 0], [2 * width + 0.12, 2 * width + 0.12, 1.5], 'beam', TRIM);
    roof(tools, [0, 3.5, 0], width, width, 1.5, 0.8, 'tile', { gable: 0.75 });
    tools('box', [0, 5.2, 0], [0, 0, 0], [2 * width - 1.5, 2 * width - 1.5, 2.4], 'plaster');
    for (let i = 0; i < 4; i++)
      for (const edge of [-1, 0, 1]) {
        const piece = thing([x, y, z], yaw + i * 90);
        piece('box', [width - 0.73, 5.3, edge * 1.25], [0, 0, 0], [0.1, 0.55, 0.9], 'dark', TRIM);
        piece('box', [width + 0.02, 2.1, edge * 1.7], [0, 0, 0], [0.1, 0.5, 1], 'dark', TRIM);
      }
    roof(tools, [0, 6.3, 0], width - 0.75, width - 0.75, 2.1, 0.8, 'tile');
    for (const side of [-1, 1]) tools('cone', [0, 8.9, side * 1.35], [0, 0, 0], [0.24, 0.4, 0.8], 'gold', { sides: 5, ...TRIM });
    wallOff(x, z, width + 0.06, width + 0.06, yaw, y + 30);
  };
  turret(193.3, -22.3, 17, 0);
  turret(228.2, -20.9, 17, 0);
  turret(230.1, 20.1, 17, 0);
  turret(191.8, 8.2, 17, 0, 2.6);
  turret(266.2, -16.6, 23, 0, 2.6);
  turret(266.2, 16.6, 23, 0, 2.6);
  // ---------- 14 the hidden garden: raked sand, three rocks, a pine and a small chest ----------
  add('cylinder', [205.5, 17.03, 22.4], [0, 0, 0], [13, 8.4, 0.1], 'bone', { sides: 12, ...TRIM, floor: true });
  for (const [x, z, middleRight] of [
    [203.4, 21.6, 1.6],
    [208.2, 23.6, 1.3],
  ])
    for (let scale = 0; scale < 3; scale++)
      for (let i = 0; i < 14; i++) {
        const right = middleRight + scale * 0.36,
          angle = (i * 360) / 14;
        add(
          'box',
          [x + Math.cos(angle * DEGREE) * right, 17.085, z + Math.sin(angle * DEGREE) * right],
          [0, angle + 90, 0],
          [right * 0.46, 0.07, 0.03],
          'reed2',
          { ...TRIM, floor: true },
        );
      }
  rock(203.4, 21.6, 1.8, 1.5);
  rock(208.2, 23.6, 1.3, 2);
  rock(207, 20.6, 0.8, 0.5);
  pine(213.6, 25.2, 1.1, 200);
  maple(195.4, 25, 1.05, 'maple');
  maple(219.4, 24.2, 1, 'maple2');
  toro(212.4, 18.2);
  toro(199.4, 17.4);
  // ---------- 15 the great stairs and the terrace ----------
  {
    const stair = map.STAIR,
      count = 26,
      width = (stair.to - stair.from) / count;
    for (let i = 0; i < count; i++) {
      const height = lerp(stair.y[0], stair.y[1], (i + 0.5) / count);
      add(
        'box',
        [stair.from + (i + 0.5) * width, (height + 16.6) / 2, 0],
        [0, 0, 0],
        [width + 0.01, 2 * stair.w, height - 16.6],
        ['ishi2', 'step', 'ishi2'][i % 3],
        { floor: true, castShadow: true },
      );
    }
    add('box', [237.6, 20, 0], [0, 0, 0], [1.85, 2 * stair.w, 6.04], 'ishi2', { floor: true });
    for (const side of [-1, 1]) {
      toro(223.4, side * 4.7, 1.15);
      toro(240.6, side * 5.2, 1.15);
      nobori(244.5, side * 11.5, 180, 6.4);
      nobori(251, side * 12.4, 180, 6.4);
      basket(265.4, side * 6.4, 1.15);
    }
  }
  sake(258.5, 12.3, 2);
  sake(259.5, 12.8, 2);
  bale(262, 11.8, 20, 3);
  rack(254.6, 16.2, -90);
  rack(247, -15.6, 90);
  pine(243.4, 16.4, 1.15);
  pine(243, -16.4, 1.15);
  maple(256, -17.8, 1.1, 'maple');
  crate(256.6, -13.4, 0.9, 10);
  // ---------- 16 the great gate ----------
  {
    const door = map.DOOR,
      x = door.x,
      y = 23;
    named('threshold');
    add('box', [x, y - 0.08, 0], [0, 0, 0], [2.8, 2 * door.half + 0.1, 0.2], 'ishi2', TRIM);
    for (const side of [-1, 1]) {
      const line = [
        [x, side * (door.half + 1.5)],
        [x, side * 20.6],
      ];
      whiteWall(line, false, () => y, 3.4);
      band(
        line,
        false,
        () => y,
        [
          [-0.55, -0.5],
          [-0.5, 0.9],
          [0.5, 0.9],
          [0.55, -0.5],
        ],
        'ishi',
        { castShadow: false },
      );
      guard(line, false, 0, -0.55, 0.55, y - 0.5, y + 3.6, { top: 60 });
      named('gate post');
      add('box', [x, y + 3, side * (door.half + 0.75)], [0, 0, 0], [1.5, 1.5, 7], 'beam');
      add('box', [x, y + 0.3, side * (door.half + 0.75)], [0, 0, 0], [1.8, 1.8, 0.9], 'ishi2', TRIM);
      for (const up of [1.6, 4.4]) add('box', [x, y + up, side * (door.half + 0.75)], [0, 0, 0], [1.6, 1.6, 0.22], 'iron', TRIM);
      wallOff(x, side * (door.half + 0.8), 0.8, 0.8, 0, 60);
    }
    add('box', [x, y + door.high + 0.45, 0], [0, 0, 0], [1.3, 2 * door.half + 3.4, 0.9], 'beam');
    const tools = thing([x, y, 0], 0);
    roof(tools, [0, door.high + 1, 0], door.half + 2, 1.9, 1.1, 0.9, 'tile', { gable: 0.86 });
    add('box', [x, y + door.high + 2.5, 0], [0, 0, 0], [2.6, 2 * door.half + 2, 2.2], 'plaster');
    for (let i = -3; i < 4; i++)
      for (const side of [-1, 1])
        add('box', [x + side * 1.31, y + door.high + 2.7, i * 1.05], [0, 0, 0], [0.08, 0.6, 1], i % 2 ? 'dark' : 'beam', TRIM);
    roof(tools, [0, door.high + 3.5, 0], door.half + 1.4, 1.5, 2.6, 1.3, 'tile');
    for (const side of [-1, 1]) {
      tools('cone', [0, door.high + 6.9, side * 2.7], [0, 0, 0], [0.34, 0.5, 1.2], 'gold', { sides: 5, ...TRIM });
      warCloth(thing([x, y, side * (door.half + 0.75)], 180), [1.02, 5.3, 0], 1.1, 3.4, [1]);
    }
  }
  // ---------- 17 the keep ----------
  {
    const x = 330,
      y = 28,
      tools = thing([x, y, 0], 180);
    let up = 0;
    [
      [13, 11, 5.2, 2.6],
      [10.4, 8.8, 4.4, 2.3],
      [8, 6.8, 4, 2.1],
      [5.8, 5, 3.8, 3.6],
    ].forEach(([width, depth, height, rise], i) => {
      tools('box', [0, up + height / 2 - 0.4, 0], [0, 0, 0], [2 * depth, 2 * width, height + 1.4], 'plaster');
      tools('box', [0, up + height * 0.2, 0], [0, 0, 0], [2 * depth + 0.14, 2 * width + 0.14, height * 0.42], 'beam', TRIM);
      for (let index = 0; index < 4; index++) {
        const piece = thing([x, y, 0], 180 + index * 90),
          [ahead, sideways] = index % 2 ? [width, depth] : [depth, width],
          groundHeight = Math.floor(sideways * 0.62);
        for (let row = 0; row < groundHeight; row++) {
          const right = ((row + 0.5) / groundHeight - 0.5) * 2 * (sideways - 1);
          piece('box', [ahead + 0.04, up + height * 0.68, right], [0, 0, 0], [0.14, 0.8, height * 0.26], 'dark', TRIM);
          for (const lean of [-0.2, 0.1])
            piece('box', [ahead + 0.12, up + height * 0.68, right + lean], [0, 0, 0], [0.06, 0.09, height * 0.26], 'paper2', TRIM);
        }
      }
      const last = i === 3;
      roof(tools, [0, up + height, 0], width, depth, last ? rise : rise + 1.4, 1.7, 'tile', {
        gable: last ? 0.7 : 0.72,
        turn: 0.5,
        thick: 0.34,
      });
      if (!last)
        for (const [index, scale] of i % 2
          ? [[0, 1.2]]
          : [
              [0, 1],
              [90, 0.8],
              [-90, 0.8],
            ]) {
          const piece = thing([x, y, 0], 180 + index),
            ahead = (index ? width : depth) + 0.7,
            ridgeWide = (3.4 - i * 0.4) * scale,
            ridgeDeep = ridgeWide * 0.95,
            z = up + height + 0.35;
          const partAt = (place, value, right) => piece.at(place, value, right);
          shell(
            [
              [partAt(ahead, z, -ridgeWide), partAt(ahead, z, ridgeWide), partAt(ahead, z + ridgeDeep, 0)],
              [
                partAt(ahead, z, -ridgeWide),
                partAt(ahead, z + ridgeDeep, 0),
                partAt(ahead - 3, z + ridgeDeep, 0),
                partAt(ahead - 3, z, -ridgeWide),
              ],
              [
                partAt(ahead, z, ridgeWide),
                partAt(ahead, z + ridgeDeep, 0),
                partAt(ahead - 3, z + ridgeDeep, 0),
                partAt(ahead - 3, z, ridgeWide),
              ],
            ],
            'tile',
            { from: partAt(ahead - 1.5, z + ridgeDeep * 0.25, 0), castShadow: true },
          );
          shell(
            [
              [
                partAt(ahead + 0.04, z + 0.12, -ridgeWide * 0.72),
                partAt(ahead + 0.04, z + 0.12, ridgeWide * 0.72),
                partAt(ahead + 0.04, z + ridgeDeep * 0.8, 0),
              ],
            ],
            'plaster',
            { normal: piece.at(1, 0, 0).map((value, axis) => value - piece.at(0, 0, 0)[axis]), castShadow: false },
          );
          if (i === 0 && !index) drop(piece, [ahead + 0.08, z + ridgeDeep * 0.34, 0], 1.3);
        }
      up += height + rise * 0.62;
    });
    for (const side of [-1, 1]) {
      const place = [0, up + 3.6 * 0.38 + 0.1, side * 4.3];
      tools('cone', [0, place[1] + 0.8, place[2]], [0, 0, side * -14], [0.6, 1, 2], 'gold', { sides: 5, ...TRIM });
      tools('box', [0, place[1] + 0.1, place[2]], [0, 0, 0], [0.6, 1.1, 0.5], 'gold', TRIM);
    }
  }

  // ---------- trees and rocks on the rest of the land ----------
  const clear = (x, z, margin) =>
    !map.zoneAt(x, z) &&
    map.ZONES.every(zone => map.zoned(x, z, zone) > 4) &&
    map.edge(x, z) > 3.7 &&
    floorAt(x, z).d > margin &&
    map.gorge(x, z) > 7.4 &&
    !map.FENCES.some(({ p: [start, end] }) => {
      const length = (end[0] - start[0]) ** 2 + (end[1] - start[1]) ** 2,
        share = Math.min(1, Math.max(0, ((x - start[0]) * (end[0] - start[0]) + (z - start[1]) * (end[1] - start[1])) / length));
      return Math.hypot(x - start[0] - (end[0] - start[0]) * share, z - start[1] - (end[1] - start[1]) * share) < 1.4;
    }) &&
    !solid.some(stone => Math.hypot(stone[0] - x, stone[1] - z) < Math.hypot(stone[2], stone[3] || 0) + margin) &&
    map.land(x + 0.6, z) - map.land(x - 0.6, z) < 1 &&
    map.land(x, z + 0.6) - map.land(x, z - 0.6) < 1;
  const grow = (count, fromX, toX, fromZ, toZ, margin, action) => {
    for (let i = 0; i < count; i++) {
      const x = randomIn(fromX, toX),
        z = randomIn(fromZ, toZ);
      if (clear(x, z, margin)) action(x, z, i);
    }
  };
  grow(70, -6, 66, -28, 28, 1.7, (x, z, i) =>
    i % 5 === 0
      ? maple(x, z, randomIn(0.85, 1.1))
      : i % 5 === 1
        ? pine(x, z, randomIn(0.85, 1.1))
        : i % 5 === 2
          ? rock(x, z, randomIn(0.7, 1.5))
          : small(x, z, randomIn(0.8, 1.15)),
  );
  grow(40, 80, 99, -20, 16, 1.8, (x, z, i) => (i % 3 ? maple(x, z, randomIn(0.85, 1.05)) : rock(x, z, randomIn(0.7, 1.3))));
  grow(110, 83, 102, -78, -18, 1.5, (x, z, i) => (i % 4 ? small(x, z, randomIn(0.7, 1.1)) : rock(x, z, randomIn(0.6, 1.2))));
  grow(60, 104, 170, -18, -10, 1.6, (x, z, i) => (i % 3 ? maple(x, z, randomIn(0.8, 1)) : small(x, z, randomIn(0.8, 1))));
  grow(50, 94, 133, -110, -74, 1.8, (x, z, i) => (i % 3 ? small(x, z, randomIn(0.8, 1.1)) : dead(x, z, randomIn(0.8, 1.1))));
  grow(60, 130, 206, -100, -36, 1.7, (x, z, i) => (i % 3 ? small(x, z, randomIn(0.7, 1)) : rock(x, z, randomIn(0.7, 1.3))));
  grow(60, 146, 188, -14, 26, 1.8, (x, z, i) =>
    i % 3 === 0 ? pine(x, z, randomIn(0.85, 1)) : i % 3 === 1 ? maple(x, z, randomIn(0.8, 1)) : rock(x, z, randomIn(0.7, 1.2)),
  );
  grow(420, -6, 99, -28, 30, 0.9, (x, z) => (random() < 0.6 ? reeds(x, z, randomIn(0.8, 1.1)) : grass(x, z)));
  grow(260, 80, 206, -108, 26, 0.9, (x, z) => (random() < 0.25 ? reeds(x, z, 0.9) : grass(x, z)));
  // What stands round the Shogun's arena is in the way: the hedge up to where it stops short of the gate's wall, the lanterns, his
  // standard, stool and sword rack.
  for (let angle = -150; angle <= 150; angle += 10)
    wallOff(endX + Math.cos(angle * DEGREE) * 18.1, endZ + Math.sin(angle * DEGREE) * 18.1, 1.62, 0.8, angle + 90, map.BOSS.up + 2);
  for (const side of [-1, 1]) for (const end of [-1, 1]) block(endX + end * 12.06, endZ + side * 9.42, 0.37, map.BOSS.up + 1.7);
  block(endX + 16.35, endZ, 0.25);
  block(endX + 15.6, endZ + 1.9, 0.33, map.BOSS.up + 0.5);
  wallOff(endX + 15.76, endZ - 2, 0.68, 0.2, 90, map.BOSS.up + 0.85);
  if (!ramp) return { pieces: points, solid };

  // ---------- what lies far away ----------
  for (const [x, z, right, height, material] of [
    [40, -360, 80, 64, 'far2'],
    [150, -420, 110, 92, 'far3'],
    [290, -380, 90, 74, 'far2'],
    [470, -300, 100, 86, 'far3'],
    [560, -90, 90, 70, 'far2'],
    [600, 140, 110, 84, 'far3'],
    [430, 300, 90, 60, 'far2'],
    [250, 340, 100, 70, 'far3'],
    [60, 320, 90, 58, 'far2'],
    [-160, 260, 90, 66, 'far3'],
    [-300, 60, 90, 60, 'far2'],
    [-260, -190, 110, 84, 'far3'],
    [-90, -300, 80, 58, 'far2'],
  ]) {
    add('cone', [x, map.LOW + height * 0.46, z], [0, x % 50, 0], [right * 2.7, right * 2.4, height], material, {
      sides: 7,
      castShadow: false,
    });
    add(
      'cone',
      [x + right * 0.95, map.LOW + height * 0.3, z + right * 0.25],
      [0, x % 70, 0],
      [right * 1.9, right * 1.7, height * 0.66],
      material,
      { sides: 6, castShadow: false },
    );
  }
  add('cone', [520, map.LOW + 62, -470], [0, 10, 0], [430, 430, 172], 'far', { sides: 12, castShadow: false });
  // the one great mountain
  add('cone', [520, map.LOW + 62 + 59.4, -470], [0, 10, 0], [134, 134, 53.6], 'snow', { sides: 12, castShadow: false });
  {
    for (let i = 0; i < 260; i++) {
      const angle = randomIn(0, 6.28),
        size = randomIn(1.1, 2.3),
        x = 170 + Math.cos(angle) * 170 * size,
        z = -10 + Math.sin(angle) * 105 * size;
      if (map.shore(x, z) > -7) continue;
      const scale = randomIn(1, 1.9),
        material = pick(['cedar', 'cedar2', 'maple', 'maple2', 'ginkgo', 'cedar']);
      add('cone', [x, map.LOW + 3 * scale, z], [0, randomIn(0, 60), 0], [4.4 * scale, 4.4 * scale, 7 * scale], material, {
        sides: 6,
        castShadow: false,
        trim: true,
      });
    }
    for (let i = 0; i < 90; i++) {
      const x = randomIn(108, 180),
        z = randomIn(-68, -24);
      if (map.shore(x, z) > -4) continue;
      const scale = randomIn(0.9, 1.5);
      add(
        'cone',
        [x, map.LOW + 3 * scale, z],
        [0, randomIn(0, 60), 0],
        [4.4 * scale, 4.4 * scale, 7 * scale],
        pick(['cedar', 'cedar2', 'maple2']),
        { sides: 6, castShadow: false, trim: true },
      );
    }
  }

  const draw = list => pieces({ ...nextSky, materials, pieces: list }, ramp);
  nextGroup.add(...draw(points));
  {
    const keep = points,
      group = new THREE.Group();
    points = [];
    for (const [x, z, y, scale] of [
      [140, -190, 6, 1.5],
      [330, -210, 14, 1.7],
      [20, -170, -2, 1.3],
      [-120, -60, 2, 1.3],
      [430, -40, 22, 1.6],
      [420, 130, 8, 1.6],
      [240, 150, -2, 1.6],
      [90, 130, -6, 1.4],
      [-90, 110, 0, 1.4],
      [140, -45, -9, 0.5],
    ])
      for (let i = 0; i < 5; i++)
        add(
          'box',
          [x + (i - 2) * 21 * scale, y + (i % 2) * 3 * scale, z + randomIn(-9, 9) * scale],
          [0, randomIn(-8, 8), 0],
          [randomIn(28, 40) * scale, randomIn(12, 18) * scale, randomIn(3, 5) * scale],
          i % 2 ? 'mist' : 'mist2',
          { castShadow: false },
        );
    group.add(...draw(points));
    points = keep;
    group.userData.mist = true;
    nextGroup.add(group);
  } // mist in the valleys, which the map leaves out
  // ---------- what moves: the witch's gate and the great doors ----------
  const moving = (at, action) => {
    const keep = points,
      group = new THREE.Group();
    points = [];
    action();
    group.add(...draw(points));
    for (const part of group.children) {
      part.position.set(0, 0, 0);
      part.matrixAutoUpdate = true;
    }
    points = keep;
    group.position.set(...at);
    group.userData.moves = true;
    nextGroup.add(group);
    return group;
  }; // userData.moves: the camera asks where it is now
  const gates = map.GATES.map(({ at: [x, z], dir: [up, width], half }) =>
    moving(on(x, z), () => {
      const tools = thing([0, 0, 0], Math.atan2(width, up) / DEGREE);
      for (let i = 0; i < 14; i++)
        tools('box', [0, 1.35, -half + 0.24 + (i * (2 * half - 0.48)) / 13], [0, 0, 0], [0.16, 0.4, 2.9], i % 2 ? 'wood' : 'plank2');
      for (const y of [0.6, 2.1]) tools('box', [-0.12, y, 0], [0, 0, 0], [0.14, 2 * half - 0.1, 0.24], 'beam');
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) tools('box', [side * 0.14, 1.7, -1.3 + i * 1.3], [0, 0, 0], [0.03, 0.34, 0.8], 'paper2', TRIM);
    }),
  );
  map.GATES.forEach(({ at: [x, z], dir: [up, width], half }) => {
    const keep = points;
    points = [];
    const y = ground(x, z),
      tools = thing([x, y, z], Math.atan2(width, up) / DEGREE);
    for (const side of [-1, 1]) tools('box', [0, 1.6, side * (half + 0.05)], [0, 0, 0], [0.5, 0.5, 4.4], 'trunk2');
    tools('box', [0, 3.6, 0], [0, 0, 0], [0.4, 2 * half + 1.4, 0.4], 'trunk2');
    shime(tools.at(-0.3, 3.3, -half), tools.at(-0.3, 3.3, half), 1.4);
    nextGroup.add(...draw(points));
    points = keep;
  });
  const door = map.DOOR,
    doors = [-1, 1].map(side =>
      moving([door.x, 23, side * door.half], () => {
        const tools = thing([0, 0, 0], 0),
          z = up => -side * up,
          long = door.long;
        for (let i = 0; i < 5; i++)
          tools(
            'box',
            [0, door.high / 2, z(((i + 0.5) * long) / 5)],
            [0, 0, 0],
            [door.thick - 0.08, long / 5 - 0.03, door.high],
            i % 2 ? 'wood2' : 'wood',
          );
        tools('box', [0, door.high / 2, z((door.half - 0.01) / 2)], [0, 0, 0], [door.thick - 0.16, door.half - 0.01, door.high], 'dark');
        for (const side of [-1, 1])
          for (const up of [0.7, 2.6, 4.6]) {
            tools('box', [side * 0.2, up, z(long / 2)], [0, 0, 0], [0.1, long - 0.06, 0.34], 'iron', TRIM);
            for (let i = 0; i < 4; i++) tools('box', [side * 0.26, up, z(0.4 + i * 0.75)], [45, 0, 0], [0.1, 0.17, 0.17], 'gold', TRIM);
          }
        const piece = thing([0, 0, 0], 180);
        drop(piece, [0.27, 3.65, (side * long) / 2], 1.25);
        tools('box', [-0.3, 1.45, z(long - 0.5)], [45, 0, 0], [0.1, 0.5, 0.5], 'gold', TRIM);
      }),
    );

  // ---------- the Shogun's arena ----------
  if (arena) {
    const group = new THREE.Group();
    group.add(
      ...pieces(
        {
          ...arena,
          sky: LEVEL_LOOK.sky,
          pieces: arena.pieces
            .filter(
              piece =>
                !piece.tags?.includes('arena-only') && !(piece.tags?.includes('bush') && endX + piece.location.x / 100 < map.DOOR.x + 1.6),
            )
            .map(piece => (piece.motion && !(piece.motion.kind in MOTION_KINDS) ? { ...piece, motion: undefined } : piece)),
        },
        ramp,
        { uMid: { value: new THREE.Vector3(endX, map.BOSS.up, endZ) } },
      ),
    );
    group.position.set(endX, map.BOSS.up, endZ);
    nextGroup.add(group);
    for (const part of group.children) part.updateMatrix();
  }
  const air = buildArena({ ...nextSky, pieces: [] }, ramp),
    sky = air.children[0];
  nextGroup.userData.mood = air.userData.mood;
  /* the Shogun turns the sky red, see shogun-blood.js */ sky.scale.setScalar(3.6);
  sky.userData.air = true;
  nextGroup.add(sky);
  const ease = x => {
      x = Math.min(1, Math.max(0, x));
      return x * x * (3 - 2 * x);
    },
    shut = gates.map(gate => gate.position.y);
  // cam: where the camera is. now: { witch, doors, shuts }: seconds since the witch was beaten, and since the great gate was pushed, or -1,
  // and how far it has fallen shut again, from 0 to 1. See shows in castle.js.
  const frame = (dt, cam, fired, { now } = {}) => {
    now ??= { witch: -1, doors: -1, shuts: 0 };
    sky.position.copy(cam);
    const options = now.witch < 0 ? 0 : ease(now.witch / 1.6);
    gates.forEach((gate, i) => {
      gate.position.y = shut[i] - options * 3.2;
      gate.visible = options < 1;
    });
    const scale = now.shuts ? map.DOOR.wide * (1 - ease(now.shuts)) : map.doorAt(now.doors);
    doors.forEach((door, i) => {
      door.rotation.y = (i ? -1 : 1) * scale;
    });
  };
  return { group: nextGroup, frame, sky, haze: LEVEL_LOOK.haze, pieces: points, solid };
}
// Everything of an arena file but its sky, which stays round the camera.
function pieces(sky, ramp, over) {
  const group = buildArena({ ...sky, fog: { ...sky.fog, fogDensity: 0 } }, ramp, over);
  return group.children.filter(mesh => mesh.renderOrder !== -1);
}

// For the view: how this level is drawn, out of the models of its arenas (by name, see data on its card). Its barriers and sounds come
// along with it.
LAND_FORGETTERS.castle = map.forget;
LEVEL_WORLDS.castle = (materials, ramp) => buildSamurai(ramp, materials.shogun);
