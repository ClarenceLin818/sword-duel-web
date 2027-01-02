// Draws the land of a map in the kingdom's look (town-land.js), with everything that stands there: the ground, the walls along the ways,
// the tower, and what an area moves by itself. What only one map has it adds itself, see kingdom-world.js.
import * as THREE from 'three';
import { buildArena } from '../../drawing/arena.js';
import { noise } from '../../engines/areas/area-land.js';
import { placeProps, insideArea, seededRandom, seedFromWord } from '../../engines/areas/area-props.js';
import { buildWalls, buildTower } from './town-walls.js';
const DEGREE = Math.PI / 180;
const COLOURS = {
  road: '#B79B6C',
  meadow: '#86AE52',
  cobble: ['#A39B89', '#99907F', '#A89F8C'],
  sand: ['#D3B87F', '#CDB178'],
  slab: '#8B8C92',
  dirt: '#A58C62',
  grass: ['#6F9A45', '#79A54B', '#668F3F'],
  stone: ['#7D7B78', '#6E6D70', '#8A8680', '#64636A'],
  low: '#6E9C48',
  low2: '#7DAA50',
  street: '#6F6A63',
  water: '#3F8FBF',
};
export function flatMesh(tris, mat) {
  // tris: [a, b, c, colour, how much lighter]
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
// Everything of an arena file but its sky, which stays round the camera.
export const arenaMeshes = (sky, ramp, over) =>
  buildArena({ ...sky, fog: { ...sky.fog, fogDensity: 0 } }, ramp, over).children.filter(mesh => mesh.renderOrder !== -1);

// map: from buildMap. sky: the model whose sky and materials it uses. What comes back: group, t: the things to build with, toon: a material
// for flatMesh(), moving(at, fn): a group of its own of the pieces that fn adds, on(x, z, up): a place on the ground, draw(pieces), and
// frame(dt, cam, fired, now), as in area-world.js.
export function drawTown(map, sky, ramp) {
  const { land, look } = map,
    { R: random, pick } = seededRandom(seedFromWord(map.seed + ':ground')),
    group = new THREE.Group(),
    toon = options => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...options }),
    stone = sky.materials.stone;
  land.survey();
  const pieces = {
      ...sky,
      materials: { ...sky.materials, ...look.paint, cobbles: { hex: stone.hex, texture: { ...stone.texture, world: false } } },
    },
    draw = list => arenaMeshes({ ...pieces, pieces: list }, ramp),
    sides = () => toon({ side: THREE.DoubleSide }); // cobbles: the arena's stone, but its texture runs along a wall
  // ---------- the ground ----------
  const all = [],
    strata = y => COLOURS.stone[((Math.floor(y / 1.5) % 4) + 4) % 4],
    boss = land.BOSS,
    endX = boss?.at[0],
    endZ = boss?.at[1];
  for (const triangle of land.TRI) {
    const [first, second, third] = triangle.map(i => land.V[i]);
    if (Math.max(first[1], second[1], third[1]) <= land.LOW + 0.01) continue;
    const x = (first[0] + second[0] + third[0]) / 3,
      z = (first[2] + second[2] + third[2]) / 3,
      y = (first[1] + second[1] + third[1]) / 3;
    if (boss && Math.hypot(x - endX, z - endZ) < boss.r - 1.8) continue;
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
      noisy = noise(x / 3.3, z / 3.3),
      floor = x < land.FAR ? land.floorAt(x, z) : { d: 9 };
    let col;
    if (floor.d < land.LIP) {
      const is = land.paving(x, z, floor, noisy);
      col = is === 'cobble' ? pick(COLOURS.cobble) : is === 'sand' ? pick(COLOURS.sand) : COLOURS[is];
    } else if (x > land.FAR)
      col = up < 0.8 ? strata(y) : Math.hypot(x - endX, z - endZ) < 36 && x > endX - 34 ? COLOURS.street : pick(COLOURS.grass);
    else if (land.ravine(x, z) < 2.4 && y < land.water + 1.6) col = COLOURS.stone[1];
    else col = up < 0.74 ? strata(y + (noise(x / 11, z / 11) - 0.5) * 2) : COLOURS.grass[noisy > 0.62 ? 1 : noisy > 0.3 ? 0 : 2];
    all.push([first, second, third, col, (random() - 0.5) * 0.055]);
  }
  {
    const mesh = flatMesh(all, toon({}));
    mesh.castShadow = true;
    group.add(mesh);
  }
  {
    const places = [],
      [fromX, , toX] = map.box,
      middleX = (fromX + Math.min(toX, land.FAR + 96)) / 2,
      middleZ = 0;
    for (let i = 0; i < 48; i++)
      for (const [innerRadius, outerRadius] of [
        [0, 260],
        [260, 520],
        [520, 1150],
      ]) {
        const pointAt = (scale, radius) => [
            middleX + Math.cos((scale * Math.PI) / 24) * radius,
            land.LOW,
            middleZ + Math.sin((scale * Math.PI) / 24) * radius,
          ],
          foamy = noise(i * 1.7, innerRadius / 90) > 0.5 ? COLOURS.low : COLOURS.low2;
        places.push([pointAt(i, innerRadius), pointAt(i + 1, outerRadius), pointAt(i, outerRadius), foamy]);
        if (innerRadius) places.push([pointAt(i, innerRadius), pointAt(i + 1, innerRadius), pointAt(i + 1, outerRadius), foamy]);
      }
    const river = look.river || [];
    for (let i = 1; i < river.length; i++) {
      const [start, end] = [river[i - 1], river[i]],
        sideOf = index => {
          const [point, value] = [river[Math.max(0, index - 1)], river[Math.min(river.length - 1, index + 1)]],
            distance = Math.hypot(value[0] - point[0], value[1] - point[1]);
          return [(-(value[1] - point[1]) / distance) * 9, ((value[0] - point[0]) / distance) * 9];
        },
        [fromSide, toSide] = [sideOf(i - 1), sideOf(i)],
        y = land.LOW + 0.12,
        outline = [
          [start[0] - fromSide[0], y, start[1] - fromSide[1]],
          [start[0] + fromSide[0], y, start[1] + fromSide[1]],
          [end[0] + toSide[0], y, end[1] + toSide[1]],
          [end[0] - toSide[0], y, end[1] - toSide[1]],
        ];
      places.push([outline[0], outline[1], outline[2], COLOURS.water], [outline[0], outline[2], outline[3], COLOURS.water]);
    }
    group.add(flatMesh(places, sides()));
  }
  for (const brook of land.BROOKS) {
    const places = [],
      world = 2.1,
      pointAt = (share, value) => {
        const [x, z] = brook.put(1.5 * Math.sin(value / 8) + share, value);
        return [x, brook.water, z];
      };
    for (let value = -34; value < 34; value += 2)
      places.push(
        [pointAt(-world, value), pointAt(world, value + 2), pointAt(world, value), COLOURS.water],
        [pointAt(-world, value), pointAt(-world, value + 2), pointAt(world, value + 2), COLOURS.water],
      );
    group.add(flatMesh(places, sides()));
  }

  // ---------- what stands there ----------
  const use = word => placeProps(land, seedFromWord(`${map.seed}:${word}`), ...look.things),
    wallTools = use('walls'),
    all_ = [...map.pieces];
  buildWalls(wallTools, land, true);
  if (land.TOWER) {
    const world = use('tower'),
      { decks, rim } = buildTower(world, land, true);
    all_.push(...world.pieces.filter(piece => piece.own));
    /* the rest of it is in map.pieces */ for (const list of [decks, rim]) {
      const mesh = flatMesh(list, sides());
      mesh.castShadow = true;
      group.add(mesh);
    }
  }
  all_.push(...wallTools.pieces);
  {
    const farAway = use('far');
    look.far?.(farAway, map);
    all_.push(...farAway.pieces);
  }
  group.add(...draw(all_.filter(piece => !piece.floor)), ...draw(all_.filter(piece => piece.floor)));
  const moveTools = use('moves'),
    moving = (at, action) => {
      const nextGroup = new THREE.Group();
      nextGroup.add(...draw(moveTools.apart(action)));
      for (const mesh of nextGroup.children) {
        mesh.position.set(0, 0, 0);
        mesh.matrixAutoUpdate = true;
      }
      nextGroup.position.set(...at);
      nextGroup.userData.moves = true;
      group.add(nextGroup);
      return nextGroup;
    },
    // userData.moves: the camera asks where it is now; userData.air: the camera goes through it
    on = (x, z, up = 0) => [x, land.ground(x, z) + up, z];
  const more = map.areas.flatMap(({ F: floor, P: part }) => {
    const own = insideArea(moveTools, floor);
    return (part.moves?.(own, part.v) || []).map(({ at: [x, up, z], parts, frame }) => {
      const [placeX, placeZ] = floor.put(x, z),
        group = moving([placeX, floor.up(up), placeZ], parts);
      group.rotation.order = 'YXZ';
      group.rotation.y = -floor.yaw(0) * DEGREE;
      return { g: group, frame };
    });
  });
  const dust = land.SHOT
    ? [...Array(14)].map(() => {
        const mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(1, 1),
          new THREE.MeshBasicMaterial({ color: look.dust[0], transparent: true, opacity: 0.85 }),
        );
        mesh.visible = false;
        mesh.userData.air = true;
        group.add(mesh);
        return mesh;
      })
    : [];
  const dome = buildArena({ ...sky, pieces: [] }, ramp).children[0];
  dome.scale.setScalar(3);
  dome.userData.air = true;
  group.add(dome);
  let time = 20;
  const frame = (dt, cam, fired, now) => {
    time += dt;
    dome.position.copy(cam);
    for (const mover of more) mover.frame?.(mover.g, now, dt, fired, time);
    const idle = !dust.length || now.ride < land.SHOT.load ? 1 : (now.ride - land.SHOT.load) / 1.4;
    dust.forEach((mesh, i) => {
      mesh.visible = idle < 1;
      if (idle >= 1) return;
      const [offX, offY, offZ] = land.SHOT.mouth,
        pointAt = i * 2.4,
        length = (1 + (i % 5)) * (1 - (1 - idle) ** 3),
        world = 0.5 + (i % 3) * 0.5;
      mesh.position.set(offX - 1.5 + length, offY - 3 + length * 0.7 + Math.cos(pointAt) * world, offZ + Math.sin(pointAt) * world);
      mesh.scale.setScalar((0.22 + (i % 4) * 0.1) * (1 - idle) * (1 + length * 0.4));
    });
  };
  return { group, frame, haze: look.haze, floor: look.floor, t: moveTools, use, toon, moving, on, draw };
}
