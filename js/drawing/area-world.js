// Draws a map that was put together from areas (area.js): its land, caves, everything that stands there, the gates and the lever of a
// shortcut, and what an area moves by itself. The colours and the sky come from the map's look.
// look.soil: the colours of the ground: path, pad, ring (round a fire), side (ways of the kind side, ledge and run), bank (edges), den,
// bands (steep rock, by height), tops (level rock), low (the plain), roof (inside a cave). look.paint: more materials. look.sky: the arena
// file whose sky and materials it uses. look.far(scenery): what stands on the plain, far away. look.puffs: the two colours of the smoke
// that
// shows where the boss is, look.dust: what flies up when one is thrown to him. look.haze, look.floor: as in the other worlds.
// An area's moves(scenery, values) gives a list of { at:[x, up, z], parts: a function that adds pieces round 0, frame(group, now,
// deltaSeconds) }. now: see
// frame below.
import * as THREE from 'three';
import { buildArena } from './arena.js';
import { noise } from '../engines/areas/area-land.js';
import { placeProps, insideArea, seededRandom, seedFromWord } from '../engines/areas/area-props.js';
import { GATE_SIZE } from '../engines/areas/area.js';
const DEGREE = Math.PI / 180,
  easeInOut = share => {
    share = Math.min(1, Math.max(0, share));
    return share * share * (3 - 2 * share);
  };

function flatMesh(tris, mat) {
  // triangles: [a, b, c, colour, how much lighter]
  const pos = [],
    col = [],
    colour = new THREE.Color(),
    cache = {};
  for (const [a, b, c, hex, lighter = 0] of tris) {
    pos.push(...a, ...b, ...c);
    colour.copy((cache[hex] ??= new THREE.Color(hex))).multiplyScalar(1 + lighter);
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

// The skin of a cave, outside and in, with its door.
function caveMeshes(cave, { ground }, colours, strata, random) {
  const steps = 80,
    outer = [],
    inner = [],
    [middleX, middleZ] = cave.mid,
    door = cave.door,
    floor = cave.floor,
    wrap = angle => ((((angle + Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI / 2,
    angles = [
      ...[...Array(steps)].map((_, i) => (i / steps) * 2 * Math.PI - Math.PI / 2),
      ...[...Array(13)].map((_, i) => wrap(door.a + (door.half * (i - 6)) / 6)),
    ]
      .sort((a, b) => a - b)
      .filter((angle, i, sorted) => !i || angle - sorted[i - 1] > 0.004);
  const rows = angles.map((angle, i) => {
    const edge = cave.edge(angle),
      point = (radius, y) => [middleX + Math.cos(angle) * radius, y, middleZ + Math.sin(angle) * radius],
      out = ground(middleX + Math.cos(angle) * (edge + 0.6), middleZ + Math.sin(angle) * (edge + 0.6)),
      lift = cave.lintel(angle),
      base = Math.min(out, floor + 5),
      waviness = k => 1 + (noise(i * 0.45 + k * 5, k * 3) - 0.5) * 0.13;
    const outside = [[1.02, lift > 0 ? floor + lift : base - 1.4]];
    for (const [share, height] of [
      [0.99, 0.2],
      [0.93, 0.42],
      [0.82, 0.63],
      [0.64, 0.81],
      [0.4, 0.94],
      [0.14, 1],
    ])
      outside.push([share * waviness(share), Math.max(outside.at(-1)[1] + 0.05, base + (cave.top - base) * height)]);
    const innerRadius = edge - cave.wall,
      inside = [[1, floor + (lift || -0.6)]];
    for (const share of [0.97, 0.86, 0.68, 0.42, 0.12])
      inside.push([
        share * (1 + (noise(i * 0.9, share * 9) - 0.5) * 0.05),
        Math.max(floor + lift, floor + cave.ceiling(share) + (noise(i * 0.6, share * 7 + 3) - 0.5) * 0.6),
      ]);
    return {
      outside: outside.map(([share, y]) => point(share * edge, y)),
      inside: inside.map(([share, y]) => point(share * innerRadius, y)),
    };
  });
  const quad = (list, a, b, c, d, col) => {
    const jitter = (random() - 0.5) * 0.09;
    list.push([a, b, c, col, jitter], [a, c, d, col, jitter + (random() - 0.5) * 0.04]);
  };
  rows.forEach((row, i) => {
    const next = rows[(i + 1) % rows.length];
    for (let k = 1; k < row.outside.length; k++)
      quad(
        outer,
        row.outside[k - 1],
        row.outside[k],
        next.outside[k],
        next.outside[k - 1],
        k >= 5 ? colours.tops[1] : strata(row.outside[k][1]),
      );
    for (let k = 1; k < row.inside.length; k++)
      quad(inner, row.inside[k - 1], next.inside[k - 1], next.inside[k], row.inside[k], colours.roof[k % 2 ? 0 : 1]);
    quad(outer, row.outside[0], next.outside[0], next.inside[0], row.inside[0], colours.bands[1]);
  });
  const tip = y => [middleX, y, middleZ];
  rows.forEach((row, i) => {
    const next = rows[(i + 1) % rows.length];
    outer.push([row.outside.at(-1), tip(cave.top + 0.1), next.outside.at(-1), colours.tops[0], 0]);
    inner.push([row.inside.at(-1), next.inside.at(-1), tip(floor + cave.high), colours.roof[1], 0]);
  });
  return [outer, inner];
}

// Everything of an arena file but its sky, which stays round the camera.
const meshesOf = (model, ramp, over) =>
  buildArena({ ...model, fog: { ...model.fog, fogDensity: 0 } }, ramp, over).children.filter(mesh => mesh.renderOrder !== -1);

// map: from buildMap. sky: the model whose sky and materials it uses, pit: that of the boss's arena, both from data/. What comes back is
// what
// view.js asks of a level's world.
export function drawAreaMap(map, { sky, pit = sky }, ramp) {
  const { land, look, far } = map,
    soilColours = look.soil,
    { R: random } = seededRandom(seedFromWord(map.seed + ':ground')),
    group = new THREE.Group(),
    toon = options => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...options }),
    materials = { ...sky.materials, ...look.paint },
    model = { ...sky, materials };
  land.survey();
  // ---------- the ground ----------
  const all = [],
    strata = y =>
      soilColours.bands[((Math.floor(y / 1.45) % soilColours.bands.length) + soilColours.bands.length) % soilColours.bands.length],
    [minX, minZ, maxX, maxZ] = map.box;
  for (const triangle of land.TRI) {
    const [a, b, c] = triangle.map(i => land.V[i]);
    if (Math.max(a[1], b[1], c[1]) <= land.LOW + 0.01) continue;
    const x = (a[0] + b[0] + c[0]) / 3,
      z = (a[2] + b[2] + c[2]) / 3,
      y = (a[1] + b[1] + c[1]) / 3;
    if (land.BOSS && Math.hypot(x - land.BOSS.at[0], z - land.BOSS.at[1]) < land.BOSS.r - 1.5) continue;
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2],
      nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx,
      levelness = Math.abs(ny) / Math.hypot(nx, ny, nz),
      speckle = noise(x / 3.3, z / 3.3),
      floor = x < far || land.more ? land.floorAt(x, z) : { d: 9 };
    let colour;
    if (floor.d < 0.5) {
      const fire = Math.min(...land.FIRES.map(fire => Math.hypot(x - fire.at[0], z - fire.at[1])));
      colour =
        floor.kind === 'den'
          ? soilColours.den
          : floor.kind !== 'pad' && floor.kind !== 'main'
            ? soilColours.side
            : fire > 2.4 && fire < 4.2
              ? soilColours.ring
              : floor.kind === 'main' && floor.d < -0.8 + (speckle - 0.5)
                ? soilColours.path
                : soilColours.pad;
      if (floor.d > -0.7 + (speckle - 0.5) * 0.9 && floor.kind !== 'ledge' && floor.kind !== 'den') colour = soilColours.bank;
    } else
      colour =
        levelness < 0.8
          ? strata(y + (noise(x / 11, z / 11) - 0.5) * 2.2)
          : speckle > 0.66
            ? soilColours.tops[2]
            : speckle > 0.36
              ? soilColours.tops[1]
              : soilColours.tops[0];
    all.push([a, b, c, colour, (random() - 0.5) * 0.06]);
  }
  const soil = flatMesh(all, toon({}));
  soil.castShadow = true;
  group.add(soil);
  {
    const triangles = [],
      centreX = (minX + maxX) / 2,
      centreZ = (minZ + maxZ) / 2;
    for (let i = 0; i < 48; i++) {
      const rimAt = k => [centreX + Math.cos((k * Math.PI) / 24) * 1100, land.LOW, centreZ + Math.sin((k * Math.PI) / 24) * 1100];
      triangles.push([[centreX, land.LOW, centreZ], rimAt(i + 1), rimAt(i), soilColours.low]);
    }
    group.add(flatMesh(triangles, toon({})));
  }
  const stone = toon({ side: THREE.DoubleSide });
  for (const cave of land.CAVES)
    for (const layer of caveMeshes(cave, land, soilColours, strata, random)) {
      const mesh = flatMesh(layer, stone);
      mesh.castShadow = true;
      group.add(mesh);
    }

  // ---------- what stands there, and what moves ----------
  const scenery = placeProps(land, seedFromWord(map.seed + ':far'), ...look.things);
  look.far?.(scenery);
  group.add(...meshesOf({ ...model, pieces: [...map.pieces, ...scenery.pieces] }, ramp));
  const moving = (place, addParts) => {
      const holder = new THREE.Group(),
        pieces = scenery.apart(addParts);
      holder.userData.moves = true;
      holder.add(...meshesOf({ ...model, pieces }, ramp));
      for (const mesh of holder.children) {
        mesh.position.set(0, 0, 0);
        mesh.matrixAutoUpdate = true;
      }
      holder.position.set(...place);
      group.add(holder);
      return holder;
    },
    groundPlace = ([x, z], up = 0) => [x, land.ground(x, z) + up, z];
  const gates = (land.GATES || []).map(({ at: place, dir: [directionX, directionZ] }) =>
      moving(groundPlace(place), () => scenery.shutter(Math.atan2(directionZ, directionX) / DEGREE, GATE_SIZE)),
    ),
    shutAt = gates.map(gate => gate.position.y),
    lever = land.LEVER && moving(groundPlace(land.LEVER.at, 0.7), () => scenery.leverArm());
  const more = map.areas.flatMap(({ F: areaFrame, P: areaPlan }) =>
    (areaPlan.moves?.(insideArea(scenery, areaFrame), areaPlan.v) || []).map(({ at: [x, up, z], parts, frame }) => {
      const [worldX, worldZ] = areaFrame.put(x, z),
        holder = moving([worldX, areaFrame.up(up), worldZ], parts);
      holder.rotation.y = -areaFrame.yaw(0) * DEGREE;
      holder.rotation.order = 'YXZ';
      return { holder, frame };
    }),
  );

  // ---------- the boss's arena ----------
  const uEye = { value: new THREE.Vector3() },
    boss = land.BOSS,
    crowd = new THREE.Group(),
    gone = new THREE.Group(); // gone: the part of the stands that sinks away once he is beaten
  if (boss) {
    const arena = new THREE.Group(),
      arenaModel = { ...pit, fog: { ...pit.fog, fogDensity: 0 } },
      part = isWanted => meshesOf({ ...arenaModel, pieces: pit.pieces.filter(piece => isWanted(piece)) }, ramp, { uEye }),
      exits = land.EXIT,
      leaves = piece => {
        const x = piece.location.x / 100,
          z = piece.location.y / 100;
        return (
          !!exits &&
          Math.hypot(x, z) > 12 &&
          exits.some(exit => (exit.back ? -x : x) > exit.from && Math.abs(z - (exit.z || 0)) < exit.half)
        );
      };
    arena.add(...part(piece => !piece.crowd && !leaves(piece)));
    crowd.add(...part(piece => piece.crowd && !leaves(piece)));
    arena.add(crowd);
    if (exits) {
      gone.userData.moves = true;
      gone.add(...part(leaves));
      for (const mesh of gone.children) mesh.matrixAutoUpdate = true;
      arena.add(gone);
    }
    arena.position.set(boss.at[0], boss.up, boss.at[1]);
    group.add(arena);
  }
  const puffs = map.smoke.flatMap(([x, z, size]) =>
    [...Array(7)].map((_, i) => {
      const puff = new THREE.Mesh(
        new THREE.OctahedronGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: look.puffs?.[i % 2] || '#999', transparent: true, opacity: 0.8 }),
      );
      puff.userData = { x, z, size, i };
      group.add(puff);
      return puff;
    }),
  );
  let time = 20;
  const smokes = (isShown, seconds) => {
    for (const puff of puffs) {
      puff.visible = isShown;
      if (!isShown) continue;
      const { x, z, size, i } = puff.userData,
        share = (seconds * 0.035 + i / 7) % 1;
      puff.position.set(x + share * 9 * size + Math.sin(i * 2 + seconds * 0.2), boss.up + 7 + share * 34 * size, z + share * 4);
      puff.scale.setScalar((1 + share * 5.5) * size);
      puff.material.opacity = 0.75 * Math.min(1, share * 8) * (1 - share);
      puff.rotation.y = i + seconds * 0.05;
    }
  };
  const dust = land.SHOT
    ? [...Array(16)].map((_, i) => {
        const grain = new THREE.Mesh(
          new THREE.OctahedronGeometry(1, 0),
          new THREE.MeshToonMaterial({ gradientMap: ramp, color: look.dust?.[i % 4 ? 0 : 1] || '#ccc' }),
        );
        grain.visible = false;
        group.add(grain);
        return grain;
      })
    : [];
  const dome = buildArena({ ...sky, pieces: [] }, ramp).children[0];
  dome.scale.setScalar(3);
  group.add(dome);
  // deltaSeconds: 0 while nothing may move. cam: where the camera is. fired: seconds since somebody was thrown to the boss. now: { x, y, z,
  // top,
  // lever, ride, now:{ past } }: past: seconds since the boss fell, or -1; the rest: where the player is, whether they are in the arena,
  // seconds since the lever was pulled, or -1, and seconds since somebody climbed in, or -1.
  const frame = (deltaSeconds, cam, fired, now) => {
    dome.position.copy(cam);
    if (boss) {
      uEye.value.set(cam.x - boss.at[0], cam.y - boss.up, cam.z - boss.at[1]);
      crowd.visible = now.x > far - 80;
    }
    const pulled = now.lever ?? -1,
      past = now.now?.past ?? -1,
      opened = pulled < 0 ? 0 : easeInOut((pulled - 0.15) / 1.1);
    time += deltaSeconds;
    smokes(!now.top && past < 0, time);
    {
      const sunk = past < 0 ? 0 : Math.min(1, Math.max(0, (past - 0.9) / 2));
      gone.position.y = -7 * sunk * sunk;
      gone.visible = sunk < 1;
    }
    gates.forEach((gate, i) => {
      gate.position.y = shutAt[i] - opened * 4.6;
      gate.visible = opened < 1;
    });
    if (lever) lever.rotation.z = 0.7 - 1.4 * (pulled < 0 ? 0 : easeInOut(pulled / 0.35));
    if (dust.length) {
      const flight = fired < 0 ? 1 : fired / 1.6,
        [x, y, z] = land.SHOT.mouth;
      dust.forEach((grain, i) => {
        grain.visible = flight < 1;
        if (flight >= 1) return;
        const angle = i * 2.4,
          spread = 1 - (1 - flight) ** 3,
          along = (1 + (i % 5)) * spread * 1.1,
          side = (0.4 + (i % 3) * 0.5) * spread * 1.6;
        grain.position.set(
          x - 1.8 + 0.62 * along - 0.78 * Math.cos(angle) * side,
          y - 3.2 + 0.78 * along + 0.62 * Math.cos(angle) * side + flight * 0.8,
          z + Math.sin(angle) * side,
        );
        grain.scale.setScalar((0.22 + (i % 4) * 0.1) * (1 - flight) * (1 + spread));
      });
    }
    for (const part of more) part.frame?.(part.holder, now, deltaSeconds, fired);
  };
  return { group, frame, haze: look.haze, floor: look.floor };
}
