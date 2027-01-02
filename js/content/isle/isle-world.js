// Draws Scout Island: land, sea, cave, everything that stands on it, and Big Toast's island with the whole of Ember Isle. Pieces use the
// arenas' own format (centimetres, z up).
import * as THREE from 'three';
import { buildArena } from '../../drawing/arena.js';
import * as map from './isle-map.js';
import { LAND_FORGETTERS, LEVEL_WORLDS } from '../../definitions/registry.js';
import './isle-barriers.js';
import './isle-sound.js';
const { K: scale, at, ground, shore, noise } = map,
  DEGREE = Math.PI / 180;
const COLOURS = {
  sand: '#E0BC7F',
  sand2: '#D6AF71',
  wet: '#B8935F',
  path: '#CDAA6C',
  grass: '#64A23E',
  grass2: '#589637',
  hill: '#70AC45',
  rock: '#9C8A86',
  rock2: '#82727A',
  deep: '#6E6470',
  cave: '#91818F',
  caveFloor: '#95847A',
  cave2: '#7F7183',
};
let seed = 7;
const random = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5) | 0;
    return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
  },
  randomIn = (start, end) => start + (end - start) * random();

function flat(tris, mat) {
  // tris: [a, b, c, colour]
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

// ember: the layout of Ember Isle. Comes back with the group, and frame(dt, camera, since), which moves the sea and the sky; since: seconds
// after the cannon fired.
export function buildIsland(ember, ramp) {
  map.survey();
  // Its own sea, far islands and clouds are left out, because the level has them already: in the file they have the tag arena-only.
  const isle = {
    ...ember,
    fog: { ...ember.fog, fogDensity: 0 },
    pieces: ember.pieces.filter(rayAt => !rayAt.tags?.includes('arena-only')),
  };
  seed = 7;
  const group = new THREE.Group(),
    toon = outward => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...outward });
  // ---------- land ----------
  const land = [];
  for (const triangle of map.TRI) {
    const [first, second, third] = triangle.map(i => map.V[i]);
    if (Math.max(first[1], second[1], third[1]) <= -3.2) continue;
    const x = (first[0] + second[0] + third[0]) / 3,
      z = (first[2] + second[2] + third[2]) / 3,
      y = (first[1] + second[1] + third[1]) / 3,
      alongX = second[0] - first[0],
      alongY = second[1] - first[1],
      alongZ = second[2] - first[2],
      acrossX = third[0] - first[0],
      acrossY = third[1] - first[1],
      acrossZ = third[2] - first[2],
      normalX = alongY * acrossZ - alongZ * acrossY,
      normalY = alongZ * acrossX - alongX * acrossZ,
      normalZ = alongX * acrossY - alongY * acrossX,
      up = Math.abs(normalY) / Math.hypot(normalX, normalY, normalZ);
    const pointX = x / scale,
      pointY = z / scale,
      noisy = noise(pointX / 22, pointY / 22),
      way = map.pathDist(pointX, pointY),
      offShore = shore(x, z),
      cave = map.caveAt(x, z),
      variation = (random() - 0.5) * 0.055;
    let col;
    if (cave.r < cave.edge + 0.2) col = COLOURS.caveFloor;
    else if (y < -0.05) col = y < -1.2 ? COLOURS.deep : COLOURS.wet;
    else if (y < 0.22) col = COLOURS.wet;
    else if (up < 0.62) col = noisy > 0.5 ? COLOURS.rock : COLOURS.rock2;
    else if (y < 2.15 + (noisy - 0.5) * 1.1 && pointX < 330) col = noisy > 0.5 ? COLOURS.sand : COLOURS.sand2;
    else if (offShore < 4.5 && y < 1.9) col = COLOURS.sand;
    else if (way < 1.25 + (noisy - 0.5) * 0.9) col = COLOURS.path;
    else col = noisy > 0.62 ? COLOURS.hill : noisy > 0.34 ? COLOURS.grass : COLOURS.grass2;
    land.push([first, second, third, col, variation]);
  }
  const ground0 = flat(land, toon({}));
  ground0.castShadow = true;
  group.add(ground0);

  // ---------- sea ----------
  const sea = new THREE.Group(),
    wet = [],
    seaCell = 2.7,
    seaCol = distance => (distance > -2.2 ? '#7FD8CB' : distance > -5.5 ? '#46BDB6' : distance > -10 ? '#2FA3B4' : '#1D86AE'),
    isleEdge = (x, z) => map.BOSS.beach - Math.hypot(x - map.BOSS.at[0] * scale, z - map.BOSS.at[1] * scale);
  const seaCorner = (i, row) => {
    const waveAt = (start, end) => {
      const nextColumn = Math.sin(start * 127.1 + end * 311.7) * 43758.5453;
      return nextColumn - Math.floor(nextColumn) - 0.5;
    };
    return [(i + waveAt(i, row) * 0.6) * seaCell, 0, (row + waveAt(row + 9, i) * 0.6) * seaCell];
  };
  for (let i = -30; i < 130; i++)
    for (let row = -34; row < 58; row++) {
      const x = (i + 0.5) * seaCell,
        z = (row + 0.5) * seaCell,
        distance = Math.max(shore(x, z), isleEdge(x, z));
      if (distance > 6) continue;
      const col = seaCol(distance + (noise(x / 5, z / 5) - 0.5) * 2);
      for (const triangle of (i + row) % 2
        ? [
            [
              [0, 0],
              [0, 1],
              [1, 1],
            ],
            [
              [0, 0],
              [1, 1],
              [1, 0],
            ],
          ]
        : [
            [
              [0, 0],
              [0, 1],
              [1, 0],
            ],
            [
              [1, 0],
              [0, 1],
              [1, 1],
            ],
          ])
        wet.push([...triangle.map(([spotX, spotZ]) => seaCorner(i + spotX, row + spotZ)), col, (random() - 0.5) * 0.03]);
    }
  sea.add(flat(wet, toon({})));
  const wide = [];
  for (let i = 0; i < 40; i++) {
    const phase = (scale, radius) => [
      140 + Math.cos((scale * Math.PI) / 20) * radius,
      -0.35,
      32 + Math.sin((scale * Math.PI) / 20) * radius,
    ];
    wide.push([phase(i, 80), phase(i + 1, 900), phase(i, 900), '#1D86AE'], [phase(i, 80), phase(i + 1, 80), phase(i + 1, 900), '#1D86AE']);
  }
  sea.add(flat(wide, toon({})));
  // foam in broken strips along both coasts, two sets that come and go in turn
  const foam = [[], []];
  const strip = (start, nextEnd, normalX, normalZ, index) => {
    const options = randomIn(0.1, 0.5),
      wobble = randomIn(0.35, 0.8),
      y = 0.05;
    const startNear = [start[0] + normalX * options, y, start[1] + normalZ * options],
      endNear = [nextEnd[0] + normalX * options, y, nextEnd[1] + normalZ * options],
      end = [endNear[0] + normalX * wobble, y, endNear[2] + normalZ * wobble],
      startFar = [startNear[0] + normalX * wobble, y, startNear[2] + normalZ * wobble];
    foam[index].push([startNear, end, endNear, '#F3FBF6'], [startNear, startFar, end, '#F3FBF6']);
  };
  for (const loop of [map.coast])
    loop.forEach((place, i) => {
      const leafEnd = loop[(i + 1) % loop.length],
        len = Math.hypot(leafEnd[0] - place[0], leafEnd[1] - place[1]),
        alongX = (leafEnd[0] - place[0]) / len,
        alongZ = (leafEnd[1] - place[1]) / len;
      let normalX = alongZ,
        normalZ = -alongX;
      if (shore((place[0] + leafEnd[0]) / 2 + normalX * 0.5, (place[1] + leafEnd[1]) / 2 + normalZ * 0.5) > 0)
        ((normalX = -normalX), (normalZ = -normalZ));
      for (let triangle = 0; triangle < len;) {
        const length = Math.min(randomIn(1.4, 3.4), len - triangle);
        if (random() < 0.8)
          strip(
            [place[0] + alongX * triangle, place[1] + alongZ * triangle],
            [place[0] + alongX * (triangle + length), place[1] + alongZ * (triangle + length)],
            normalX,
            normalZ,
            random() < 0.5 ? 0 : 1,
          );
        triangle += length + randomIn(0.2, 0.9);
      }
    });
  const foamy = foam.map(triangles => {
    const material = flat(triangles, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }));
    material.receiveShadow = false;
    sea.add(material);
    return material;
  });
  group.add(sea);

  // ---------- cave ----------
  const startFar = 88,
    stone = toon({ side: THREE.DoubleSide }),
    outer = [],
    inner = [],
    [middleX, middleZ] = map.CAVE.mid,
    door = map.CAVE.door;
  const ang = [...Array(startFar)].map((unused, i) => (i / startFar) * 2 * Math.PI - Math.PI / 2);
  for (let i = -6; i <= 6; i++)
    ang.push(((((door.a + (door.half * i) / 6 + Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI / 2);
  ang.sort((one, other) => one - other);
  const startNear = ang.filter((start, i) => !i || start - ang[i - 1] > 0.004);
  const rows = startNear.map((angle, i) => {
    const leafEnd = map.caveEdge(angle),
      pointAt = (radius, y) => [middleX + Math.cos(angle) * radius, y, middleZ + Math.sin(angle) * radius],
      out = ground(...[middleX + Math.cos(angle) * (leafEnd + 0.6), middleZ + Math.sin(angle) * (leafEnd + 0.6)]),
      lift = map.lintel(angle),
      floor = map.CAVE.floor,
      base = Math.min(out, floor + 5),
      wobble = scale => 1 + (noise(i * 0.45 + scale * 5, scale * 3) - 0.5) * 0.13;
    const outward = [[1.02, lift > 0 ? floor + lift : base - 1.4]];
    for (const [scale, waveAt] of [
      [0.99, 0.2],
      [0.93, 0.42],
      [0.82, 0.63],
      [0.64, 0.81],
      [0.4, 0.94],
      [0.14, 1],
    ])
      outward.push([scale * wobble(scale), Math.max(outward.at(-1)[1] + 0.05, base + (map.CAVE.top - base) * waveAt)]);
    const innerRadius = leafEnd - map.CAVE.wall,
      inn = [[1, floor + (lift || -0.6)]];
    for (const scale of [0.97, 0.86, 0.68, 0.42, 0.12])
      inn.push([
        scale * (1 + (noise(i * 0.9, scale * 9) - 0.5) * 0.05),
        Math.max(floor + lift, floor + map.ceiling(scale) + (noise(i * 0.6, scale * 7 + 3) - 0.5) * 0.6),
      ]);
    return {
      o: outward.map(([scale, y]) => pointAt(scale * leafEnd, y)),
      n: inn.map(([scale, y]) => pointAt(scale * innerRadius, y)),
      lift,
    };
  });
  const quad = (list, first, second, third, fourth, col) => {
    const variation = (random() - 0.5) * 0.09;
    list.push([first, second, third, col, variation], [first, third, fourth, col, variation + (random() - 0.5) * 0.04]);
  };
  rows.forEach((row, i) => {
    const nextColumn = rows[(i + 1) % rows.length];
    for (let index = 1; index < row.o.length; index++) {
      const grassy = index >= 4 || (index === 3 && noise(i * 0.35, index) < 0.6),
        hue = noise(row.o[index][0] / 4, row.o[index][2] / 4);
      quad(
        outer,
        row.o[index - 1],
        row.o[index],
        nextColumn.o[index],
        nextColumn.o[index - 1],
        grassy ? (hue > 0.6 ? COLOURS.hill : hue > 0.35 ? COLOURS.grass : COLOURS.grass2) : index % 2 ? COLOURS.rock2 : COLOURS.rock,
      );
    }
    for (let index = 1; index < row.n.length; index++)
      quad(inner, row.n[index - 1], nextColumn.n[index - 1], nextColumn.n[index], row.n[index], index % 2 ? COLOURS.cave : COLOURS.cave2);
    quad(outer, row.o[0], nextColumn.o[0], nextColumn.n[0], row.n[0], COLOURS.rock2);
  });
  const tip = y => [middleX, y, middleZ];
  rows.forEach((row, i) => {
    const nextColumn = rows[(i + 1) % rows.length];
    outer.push([row.o.at(-1), tip(map.CAVE.top + 0.1), nextColumn.o.at(-1), COLOURS.hill, 0]);
    inner.push([row.n.at(-1), nextColumn.n.at(-1), tip(map.CAVE.floor + map.CAVE.high), COLOURS.cave2, 0]);
  });
  for (const length of [outer, inner]) {
    const mesh = flat(length, stone);
    mesh.castShadow = true;
    group.add(mesh);
  }

  // ---------- pieces ----------
  const materials = {
      ...isle.materials,
      iron: { hex: '#3E3B4C' },
      iron2: { hex: '#5A566B' },
      brass: { hex: '#E9B44C' },
      bore: { hex: '#17141E' },
      plate: { hex: '#A79FA8' },
      plate2: { hex: '#8B838F' },
      red: { hex: '#D8483A' },
      crystal: { hex: '#8FE3E0', unlit: true },
      tuft: { hex: '#7DB94C' },
      bone: { hex: '#EDE3CE' },
      bush2: { hex: '#4C8C42' },
    },
    props = [];
  const add = (shape, [x, y, z], [pitch, yaw, roll], [sizeX, sizeY, sizeZ], material, outward = {}) =>
    props.push({
      shape,
      sides: 8,
      location: { x: x * 100, y: z * 100, z: y * 100 },
      rotation: { pitch, yaw, roll },
      size: { x: sizeX * 100, y: sizeY * 100, z: sizeZ * 100 },
      material,
      visible: true,
      castShadow: true,
      ...outward,
    }); // place and size in metres, y up
  const pointX = (start, offY = 0) => {
    const [x, z] = at(...start);
    return [x, ground(x, z) + offY, z];
  };
  function fire([x, y, z], scale = 1) {
    add('cylinder', [x, y + 0.03, z], [0, 0, 0], [1.18 * scale, 1.18 * scale, 0.1], 'ash');
    for (let i = 0; i < 9; i++) {
      const angle = i * 40 * DEGREE,
        waveAt = randomIn(0.18, 0.3) * scale;
      add(
        'box',
        [x + Math.cos(angle) * 0.62 * scale, y + waveAt / 2 - 0.03, z + Math.sin(angle) * 0.62 * scale],
        [0, i * 40 + randomIn(-9, 9), 0],
        [0.27 * scale, 0.4 * scale, waveAt + 0.06],
        'stone',
      );
    }
    for (let i = 0; i < 5; i++) {
      const angle = i * 72 * DEGREE;
      add(
        'box',
        [x + Math.cos(angle) * 0.2 * scale, y + 0.24 * scale, z + Math.sin(angle) * 0.2 * scale],
        [-52, i * 72, 0],
        [0.86 * scale, 0.15 * scale, 0.15 * scale],
        'log',
      );
    }
    const moving = rayAt => ({ castShadow: false, motion: { kind: 'flame', phase: rayAt % 1, base: (y + 0.08) * 100 } }),
      rayAt = random(),
      cone = (offX, offZ, wobble, waveAt, material, twist) =>
        add(
          'cone',
          [x + offX * scale, y + 0.08 + (waveAt * scale) / 2, z + offZ * scale],
          [0, twist * 90, 0],
          [wobble * scale, wobble * scale, waveAt * scale],
          material,
          { sides: 5, ...moving(rayAt + twist) },
        );
    cone(0, 0, 0.78, 1.05, 'flameOut', 0);
    cone(0.27, 0.1, 0.42, 0.66, 'flameOut', 0.3);
    cone(-0.2, 0.24, 0.42, 0.58, 'flameIn', 0.6);
    cone(-0.05, -0.24, 0.5, 0.72, 'flameIn', 0.45);
    for (let i = 0; i < 4; i++)
      add('box', [x + randomIn(-0.2, 0.2), y + 0.5, z + randomIn(-0.2, 0.2)], [0, 0, 0], [0.05, 0.05, 0.05], 'spark', {
        castShadow: false,
        motion: { kind: 'spark', phase: random(), base: 0 },
      });
  }
  function palm([x, y, z], tall, lean, yaw, big) {
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      count = 5,
      length = tall / count;
    let topX = x,
      topY = y - 0.4,
      topZ = z;
    for (let i = 0; i < count; i++) {
      const triangle = (lean * (i + 1)) / count,
        sideX = topX + cos * length * Math.sin(triangle * DEGREE),
        sideZ = topZ + sin * length * Math.sin(triangle * DEGREE),
        endY = topY + length * Math.cos(triangle * DEGREE),
        wobble = (0.62 - i * 0.07) * big;
      add(
        'cylinder',
        [(topX + sideX) / 2, (topY + endY) / 2, (topZ + sideZ) / 2],
        [-triangle, yaw, 0],
        [wobble, wobble, length + 0.14],
        'trunk',
        { sides: 6, top: 0.86 },
      );
      topX = sideX;
      topY = endY;
      topZ = sideZ;
    }
    for (let i = 0; i < 8; i++) {
      const angle = yaw + 20 + i * 45 + (i % 2) * 8,
        cos = Math.cos(angle * DEGREE),
        sin = Math.sin(angle * DEGREE),
        leafLength = (i % 2 ? 2.05 : 2.35) * big,
        up = i % 2 ? 8 : 24,
        outward = { motion: { kind: 'sway', phase: (0.13 * i + 0.2) % 1, x: topX * 100, y: topZ * 100 } },
        material = i % 2 ? 'leafDark' : 'leaf',
        leafEnd = [leafLength * Math.cos(up * DEGREE), leafLength * Math.sin(up * DEGREE)],
        grassy = leafLength * 0.85,
        waveAt = [grassy * Math.cos(-38 * DEGREE), grassy * Math.sin(-38 * DEGREE)];
      add(
        'box',
        [topX + (cos * leafEnd[0]) / 2, topY + leafEnd[1] / 2 + 0.08, topZ + (sin * leafEnd[0]) / 2],
        [up, angle, 0],
        [leafLength + 0.12, 0.62 * big, 0.09],
        material,
        outward,
      );
      add(
        'box',
        [topX + cos * (leafEnd[0] + waveAt[0] / 2), topY + leafEnd[1] + waveAt[1] / 2 + 0.08, topZ + sin * (leafEnd[0] + waveAt[0] / 2)],
        [-38, angle, 0],
        [grassy, 0.46 * big, 0.08],
        material,
        outward,
      );
    }
    for (const angle of [40, 160, 280])
      add(
        'box',
        [topX + 0.24 * big * Math.cos(angle * DEGREE), topY - 0.16, topZ + 0.24 * big * Math.sin(angle * DEGREE)],
        [0, angle, 0],
        [0.28 * big, 0.28 * big, 0.28 * big],
        'coconut',
      );
  }
  function round([x, y, z], scale, start = 0) {
    add('cylinder', [x, y + 0.7 * scale, z], [0, start, 0], [0.52 * scale, 0.52 * scale, 1.8 * scale], 'trunk', { sides: 6, top: 0.8 });
    add('cylinder', [x, y + 1.95 * scale, z], [0, start, 0], [2.1 * scale, 2.1 * scale, 1.1 * scale], 'bush', { sides: 7, top: 1.18 });
    add('cylinder', [x, y + 3.05 * scale, z], [0, start, 0], [2.48 * scale, 2.48 * scale, 1.15 * scale], 'bush2', { sides: 7, top: 0.55 });
  }
  const rockAt = ([x, y, z], wobble, material = 'stone') => {
      const waveAt = wobble * randomIn(0.6, 0.95);
      add('cylinder', [x, y + waveAt * 0.28, z], [randomIn(-8, 8), randomIn(0, 90), 0], [wobble * 1.4, wobble * 1.15, waveAt], material, {
        sides: 6,
        top: randomIn(0.55, 0.75),
      });
    },
    bush = ([x, y, z], wobble) => {
      add('cylinder', [x, y + wobble * 0.27, z], [0, randomIn(0, 60), 0], [wobble, wobble, wobble * 0.72], 'bush', { sides: 6, top: 0.7 });
      add(
        'cylinder',
        [x + wobble * 0.45, y + wobble * 0.18, z + wobble * 0.25],
        [0, randomIn(0, 60), 0],
        [wobble * 0.7, wobble * 0.7, wobble * 0.5],
        'bush2',
        { sides: 6, top: 0.7 },
      );
    };

  for (const triangles of map.FIRES) fire(pointX(triangles.at), 1.25);
  map.TREES.forEach((tree, i) => {
    const rayAt = pointX(tree.at);
    if (tree.kind === 'palm') palm(rayAt, i ? 7.2 : 7.8, [16, 14][i], [215, 70][i], 1.25);
    else round(rayAt, 1.95, i * 30);
  });
  // the cannon, on its five-cornered platform, points at Big Toast's island
  {
    const [x, z] = at(...map.CANNON.at),
      y = ground(x, z) - 0.55,
      angle = map.SHOT.tilt,
      radius = map.CANNON.r * scale,
      cos = Math.cos(angle * DEGREE),
      nextColumn = Math.sin(angle * DEGREE),
      piv = [x - 0.4, y + 2.35, z],
      on = share => [piv[0] + cos * share, piv[1] + nextColumn * share, piv[2]],
      tube = (share, length, wobble, material, top = 1) =>
        add('cylinder', on(share), [angle - 90, 0, 0], [wobble, wobble, length], material, { sides: 12, top });
    add('cylinder', [x, y - 0.1, z], [0, -90, 0], [2 * radius, 2 * radius, 1.2], 'plate2', { sides: 5 });
    add('cylinder', [x, y + 0.27, z], [0, -90, 0], [1.78 * radius, 1.78 * radius, 0.56], 'plate', { sides: 5 });
    tube(1.0, 4.4, 1.95, 'iron', 0.8);
    tube(-1.35, 0.5, 2.1, 'iron2', 0.98);
    tube(-1.85, 0.5, 1.3, 'iron2', 1.5);
    tube(-2.2, 0.35, 0.55, 'brass');
    tube(-0.55, 0.3, 2.14, 'brass');
    tube(1.15, 0.26, 1.98, 'brass');
    tube(3.05, 0.5, 1.86, 'iron2', 1.04);
    tube(3.3, 0.04, 1.42, 'bore');
    for (const leafEnd of [-1, 1]) {
      add('cylinder', [x - 0.35, y + 1.65, z + leafEnd * 1.42], [0, 0, 90], [2.3, 2.3, 0.34], 'crate', { sides: 12 });
      add('cylinder', [x - 0.35, y + 1.65, z + leafEnd * 1.46], [0, 0, 90], [1.7, 1.7, 0.36], 'log', { sides: 12 });
      add('cylinder', [x - 0.35, y + 1.65, z + leafEnd * 1.52], [0, 0, 90], [0.55, 0.55, 0.42], 'brass', { sides: 8 });
      add('box', [x - 1.5, y + 1.35, z + leafEnd * 1.0], [18, 0, 0], [3.4, 0.3, 0.5], 'log');
    }
    add('box', [x - 2.7, y + 0.95, z], [0, 0, 0], [0.4, 2.3, 0.35], 'log');
    [
      [-3.6, -2.2],
      [-3.0, -2.6],
      [-3.4, 2.7],
    ].forEach(([share, value], i) =>
      add('cylinder', [x + share, y + 0.95, z + value], [0, i * 20, 0], [0.75, 0.75, 0.85], i < 2 ? 'crate' : 'red', { sides: 8 }),
    );
  }
  // torches just inside the cave, crystals and bones further in
  for (const leafEnd of [-1, 1]) {
    const angle = map.CAVE.door.a + leafEnd * 0.3,
      radius = map.caveEdge(angle) - map.CAVE.wall - 0.45,
      x = middleX + Math.cos(angle) * radius,
      z = middleZ + Math.sin(angle) * radius,
      y = map.CAVE.floor;
    add('box', [x, y + 1.05, z], [0, 0, 0], [0.16, 0.16, 2.1], 'log');
    add('cylinder', [x, y + 2.15, z], [0, 0, 0], [0.42, 0.42, 0.26], 'iron', { sides: 6 });
    const moving = { castShadow: false, sides: 5, motion: { kind: 'flame', phase: 0.3 + leafEnd * 0.2, base: (y + 2.2) * 100 } };
    add('cone', [x, y + 2.62, z], [0, 0, 0], [0.44, 0.44, 0.8], 'flameOut', moving);
    add('cone', [x, y + 2.5, z], [0, 30, 0], [0.3, 0.3, 0.55], 'flameIn', moving);
  }
  for (const [distance, scale] of [
    [15, 1.3],
    [62, 1],
    [118, 0.9],
    [-28, 1.1],
    [-75, 1.2],
    [-120, 1],
  ]) {
    const angle = distance * DEGREE,
      radius = map.caveEdge(angle) - map.CAVE.wall - 0.9,
      x = middleX + Math.cos(angle) * radius,
      z = middleZ + Math.sin(angle) * radius;
    for (let i = 0; i < 4; i++)
      add(
        'cone',
        [x + randomIn(-0.7, 0.7), map.CAVE.floor + 0.7 * scale, z + randomIn(-0.7, 0.7)],
        [randomIn(-16, 16), randomIn(0, 360), 0],
        [0.45 * scale, 0.45 * scale, randomIn(1.2, 2.2) * scale],
        'crystal',
        { sides: 5 },
      );
  }
  for (let i = 0; i < 9; i++)
    add(
      'box',
      [middleX + randomIn(-7, 5), map.CAVE.floor + 0.06, middleZ + randomIn(-4.5, 4.5)],
      [0, randomIn(0, 180), 0],
      [randomIn(0.4, 0.8), 0.12, 0.12],
      'bone',
    );
  // the hills past the edges of the picture have their own trees; inside it only the four that are drawn
  [
    [318, 462, 1.2],
    [395, 470, 1.45],
    [452, 492, 1.3],
    [540, 476, 1.5],
    [612, 496, 1.4],
    [690, 500, 1.5],
    [770, 486, 1.6],
    [845, 500, 1.35],
    [925, 490, 1.5],
    [1010, 488, 1.35],
    [1090, 486, 1.3],
    [955, -52, 1.4],
    [1015, -62, 1.5],
    [1085, -52, 1.3],
    [1150, -34, 1.2],
  ].forEach(([spotX, spotZ, scale], i) => {
    const rayAt = pointX([spotX, spotZ], -0.15);
    round(rayAt, scale, i * 23);
  });
  // loose things on clear ground
  const free = (start, end, material) => {
      const [x, z] = at(start, end),
        offShore = map.shore(x, z),
        cave = map.caveAt(x, z);
      return (
        offShore > material &&
        map.pathDist(start, end) > 2.2 &&
        map.flatAt(start, end) < 0.15 &&
        cave.r > cave.edge + 1.6 &&
        !map.TREES.some(tree => Math.hypot(tree.at[0] - start, tree.at[1] - end) < 22)
      );
    },
    drop = (count, low, high, material, triangles) => {
      for (let i = 0, triangle = 0; i < count && triangle < count * 40; triangle++) {
        const angle = randomIn(low, high),
          size = randomIn(-80, 540);
        if (free(angle, size, material)) {
          triangles([angle, size], i);
          i++;
        }
      }
    };
  drop(34, 240, 1290, 1.8, start => {
    const wobble = randomIn(0.5, 1.5);
    rockAt(pointX(start), wobble);
  });
  drop(46, 290, 1290, 2, start => bush(pointX(start, -0.05), randomIn(0.8, 1.7)));
  drop(330, 300, 1290, 1.2, start => {
    const rayAt = pointX(start),
      waveAt = randomIn(0.25, 0.5);
    for (let i = 0; i < 2; i++)
      add(
        'cone',
        [rayAt[0] + i * 0.17, rayAt[1] + waveAt / 2 - 0.03, rayAt[2] + i * 0.1],
        [randomIn(-14, 14), randomIn(0, 360), 0],
        [0.16, 0.16, waveAt],
        'tuft',
        { sides: 3, castShadow: false },
      );
  });
  drop(90, 300, 1290, 1.5, (start, i) => {
    const rayAt = pointX(start);
    add('box', [rayAt[0], rayAt[1] + 0.1, rayAt[2]], [0, randomIn(0, 90), 0], [0.2, 0.2, 0.2], i % 2 ? 'flowerA' : 'flowerB', {
      castShadow: false,
    });
  });
  // things washed up on the beach
  [
    [60, 110, 30, 2.6],
    [118, 372, -15, 2.9],
    [205, 395, 8, 2.3],
    [22, 330, 70, 1.9],
  ].forEach(([spotX, spotZ, radius, length]) => {
    const rayAt = pointX([spotX, spotZ]);
    add('box', [rayAt[0], rayAt[1] + 0.12, rayAt[2]], [3, radius, 0], [length, 0.38, 0.36], 'log');
  });
  [
    [92, 92, 0.8],
    [98, 99, 0.65],
    [196, 372, 0.8],
  ].forEach(([spotX, spotZ, wobble], i) => {
    const rayAt = pointX([spotX, spotZ]);
    add('box', [rayAt[0], rayAt[1] + wobble / 2 - 0.06, rayAt[2]], [0, i * 31 + 8, 0], [wobble, wobble, wobble], 'crate');
  });
  [
    [84, 99],
    [188, 381],
  ].forEach(([spotX, spotZ]) => {
    const rayAt = pointX([spotX, spotZ]);
    add('cylinder', [rayAt[0], rayAt[1] + 0.42, rayAt[2]], [0, 0, 0], [0.7, 0.7, 0.95], 'crate');
    add('cylinder', [rayAt[0], rayAt[1] + 0.42, rayAt[2]], [0, 0, 0], [0.74, 0.74, 0.16], 'log');
  });
  [
    [20, 120, 1.0],
    [112, 85, 1.3],
    [80, 385, 1.1],
    [172, 58, 1.2],
    [140, 392, 0.9],
    [-22, 250, 1.1],
    [-34, 150, 1.3],
    [-16, 372, 1.2],
  ].forEach(([spotX, spotZ, wobble]) => rockAt(pointX([spotX, spotZ]), wobble));
  // rocks in the water at the foot of the cliffs
  for (let i = 0; i < 26; i++) {
    const rayAt = map.coast[12 + Math.floor(random() * 32)],
      x = rayAt[0] + randomIn(-4, 4),
      z = rayAt[1] + randomIn(-4, 4);
    if (shore(x, z) < -0.6 && shore(x, z) > -4.5) rockAt([x, -0.4, z], randomIn(1, 2.2), 'rock');
  }
  // clouds and islets far away
  [
    [-60, -150, 46, 26, 7],
    [60, -230, 60, 34, 8],
    [190, -190, 52, 30, 7],
    [350, -120, 62, 30, 8],
    [400, 110, 60, 26, 7],
    [-140, 60, 48, 26, 7],
    [120, 250, 58, 34, 8],
  ].forEach(([x, z, y, wobble, waveAt], i) => {
    add('cylinder', [x, y, z], [0, i * 40, 0], [wobble * 1.4, wobble, waveAt], 'cloud', { sides: 7, castShadow: false });
    add('cylinder', [x + wobble * 0.5, y - 2, z + 4], [0, i * 20, 0], [wobble * 0.9, wobble * 0.6, waveAt * 0.7], 'cloud', {
      sides: 7,
      castShadow: false,
    });
  });
  [
    [60, -170, 16, 11],
    [250, -130, 22, 15],
    [430, -60, 20, 13],
    [300, 190, 14, 9],
    [-120, -60, 15, 9],
  ].forEach(([x, z, radius, waveAt]) => {
    add('cylinder', [x, -1, z], [0, 0, 0], [2.2 * radius, 2.2 * radius, 3.4], 'rock', { sides: 9, castShadow: false });
    add('cylinder', [x, waveAt * 0.3 + 0.5, z], [0, 20, 0], [2 * radius, 2 * radius, waveAt * 0.6], 'hillLow', {
      sides: 9,
      top: 0.72,
      castShadow: false,
    });
    add('cylinder', [x, waveAt * 0.8 + 0.5, z], [0, 20, 0], [1.44 * radius, 1.44 * radius, waveAt * 0.4], 'grass', {
      sides: 9,
      top: 0.45,
      castShadow: false,
    });
  });
  // the campfires on the way stay as they are when Big Toast's erupt
  group.add(...pieces({ ...isle, materials, pieces: props }, ramp, { uErupt: { value: 0 } }));

  // ---------- Big Toast's island: the whole of Ember Isle, turned so that its hills and waterfall stand behind him and its wreck lies
  // between the islands ----------
  const nextGroup = new THREE.Group(),
    eye = { value: new THREE.Vector3() };
  nextGroup.add(...pieces(isle, ramp, { uEye: eye }));
  nextGroup.position.set(map.BOSS.at[0] * scale, map.BOSS.up, map.BOSS.at[1] * scale);
  nextGroup.rotation.y = Math.PI / 2;
  group.add(nextGroup);
  // ---------- what moves ----------
  const smoke = [...Array(16)].map((unused, i) => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1, 0),
        new THREE.MeshToonMaterial({ gradientMap: ramp, color: i % 4 ? '#F2EEE8' : '#FFB52E' }),
      );
      mesh.visible = false;
      group.add(mesh);
      return mesh;
    }),
    sky = buildArena({ ...isle, pieces: [] }, ramp).children[0];
  sky.scale.setScalar(3);
  group.add(sky);
  let time = 0;
  const [endX, by, endZ] = [map.BOSS.at[0] * scale, map.BOSS.up, map.BOSS.at[1] * scale];
  const frame = (dt, cam, since) => {
    time += dt;
    sea.position.y = Math.sin(time * 0.7) * 0.09;
    foamy.forEach((mesh, i) => {
      mesh.material.opacity = 0.55 + 0.4 * Math.sin(time * 0.7 + i * 2.4);
      mesh.position.y = 0.02 + i * 0.01;
    });
    sky.position.copy(cam);
    eye.value.set(-(cam.z - endZ), cam.y - by, cam.x - endX); // the camera as Ember Isle's own shaders know it
    const share = since < 0 ? 1 : since / 1.6,
      angle = map.SHOT.tilt * DEGREE,
      nextColumn = Math.sin(angle),
      cos = Math.cos(angle),
      [x, y, z] = map.SHOT.mouth;
    smoke.forEach((mesh, i) => {
      mesh.visible = share < 1;
      if (share >= 1) return;
      const seaCell = i * 2.4,
        outward = 1 - (1 - share) ** 3,
        length = (1 + (i % 5)) * outward * 1.1,
        radius = (0.4 + (i % 3) * 0.5) * outward * 1.6;
      mesh.position.set(
        x + cos * length - nextColumn * Math.cos(seaCell) * radius,
        y + nextColumn * length + cos * Math.cos(seaCell) * radius + share * 0.8,
        z + Math.sin(seaCell) * radius,
      );
      mesh.scale.setScalar((0.22 + (i % 4) * 0.1) * (1 - share) * (1 + outward));
    });
  };
  return { group, frame, haze: ['#5597C8', 90, 560], floor: ember.materials[ember.floor].hex };
}

// Everything of an arena but its sky, which stays round the camera here.
const pieces = (isle, ramp, over) => buildArena(isle, ramp, over).children.filter(mesh => mesh.renderOrder !== -1);

// For the view: how this level is drawn, out of the models of its arenas (by name, see data on its card). Its barriers and sounds come
// along with it.
LAND_FORGETTERS.isle = map.forget;
LEVEL_WORLDS.isle = (materials, ramp) => buildIsland(materials.emberisle, ramp);
