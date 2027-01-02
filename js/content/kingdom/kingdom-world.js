// Draws Kingsbell Road: town-world.js does it, from the areas and the look of the map. Here is what only this map has: Kingsbell Square,
// and what moves in its Endzone: the drawbridge, the wickets and the doors of the castle.
import * as THREE from 'three';
import { KINGDOM_MAP, LAND } from './kingdom-map.js';
import { drawTown, arenaMeshes, flatMesh } from './town-world.js';
import { drawEndzone } from './kingdom-endzone-look.js';
import { TRIM_MATERIAL } from './town-props.js';
import { LAND_FORGETTERS, LEVEL_WORLDS } from '../../definitions/registry.js';
import './kingdom-barriers.js';
import './kingdom-sound.js';
import { ThroneRoom } from './throne/throne-view.js';
const { ground } = LAND,
  DEGREE = Math.PI / 180,
  lerp = (from, to, share) => from + (to - from) * share,
  ease = x => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  };

// square: the layout of Kingsbell Square.
export function buildKingdom(square, ramp) {
  const width = drawTown(KINGDOM_MAP, square, ramp),
    { group, moving, toon } = width,
    { add, thing, bell } = width.t,
    [endX, endZ] = LAND.BOSS.at;
  {
    const mesh = flatMesh(drawEndzone(width.use('castle'), LAND), toon({ side: THREE.DoubleSide }));
    mesh.castShadow = true;
    group.add(mesh);
  }
  // ---------- what moves: the drawbridge with its lever and gratings, and the doors ----------
  const bridge = LAND.BRIDGE,
    long = Math.hypot(bridge.hinge[0] - bridge.from, bridge.top - bridge.hinge[1]),
    low = -Math.atan2(bridge.top - bridge.hinge[1], bridge.hinge[0] - bridge.from),
    leaf = moving([bridge.hinge[0], bridge.hinge[1], bridge.z], () => {
      for (let i = 0; i < 12; i++)
        add(
          'box',
          [(-(i + 0.5) * long) / 12, -0.16, 0],
          [0, 0, 0],
          [long / 12 - 0.05, 2 * bridge.w + 0.3, 0.3],
          i % 2 ? 'plank' : 'plank2',
        );
      for (const side of [-1, 1]) {
        add('box', [-long / 2, -0.36, side * 1.4], [0, 0, 0], [long, 0.4, 0.3], 'plank2');
        add('box', [-long / 2, 0.95, side * (bridge.w + 0.12)], [0, 0, 0], [long, 0.14, 0.16], 'plank2', TRIM_MATERIAL);
        for (let i = 0; i < 7; i++)
          add(
            'box',
            [-0.3 - (i * (long - 0.6)) / 6, 0.45, side * (bridge.w + 0.12)],
            [0, 0, 0],
            [0.18, 0.18, 1.1],
            'plank2',
            TRIM_MATERIAL,
          );
        add('cylinder', [-long + 0.4, 0.05, side * (bridge.w + 0.12)], [0, 0, 0], [0.5, 0.5, 0.4], 'iron', { sides: 8, trim: true });
      }
      for (const x of [0.12, 0.88]) add('box', [-long * x, 0.01, 0], [0, 0, 0], [0.3, 2 * bridge.w + 0.32, 0.06], 'iron', TRIM_MATERIAL);
    });
  const chains = [-1, 1].map(side => {
    const movedGroup = moving([276.4, 26, bridge.z + side * (bridge.w + 0.3)], () =>
      add('box', [0.5, 0, 0], [0, 0, 0], [1, 0.13, 0.13], 'iron'),
    );
    return movedGroup;
  });
  const grating = (x, z, world, height, yaw = 0) =>
      moving([x, ground(x, z), z], () => {
        const tools = thing([0, 0, 0], yaw),
          count = Math.round(world / 0.5);
        for (let i = 0; i <= count; i++)
          tools('box', [0, height / 2, -world / 2 + (i * world) / count], [0, 0, 0], [0.14, 0.14, height], 'iron');
        for (const share of [0.15, 0.5, 0.88]) tools('box', [0, height * share, 0], [0, 0, 0], [0.2, world, 0.14], 'iron');
      }),
    mouth = grating(bridge.mouth + 0.2, bridge.z, 4.4, 3.4),
    wickets = [308.1, 333.9].map(x => {
      const group = grating(x, 0, 4.4, 1.5);
      group.position.y = 17;
      return group;
    });
  const lever2 = moving([LAND.LEVER2.at[0], ground(...LAND.LEVER2.at) + 0.75, LAND.LEVER2.at[1]], () => {
    add('box', [0, 0.65, 0], [0, 0, 0], [0.12, 0.12, 1.4], 'iron');
    add('box', [0, 1.4, 0], [0, 0, 0], [0.26, 0.26, 0.3], 'gold');
  });
  // The castle's doors: each leaf turns about its outer side. In its own place it runs from there to the middle.
  const door = LAND.DOOR,
    leaves = [-1, 1].map(side =>
      moving([door.x, 17, side * door.half], () => {
        const tools = thing([0, 0, 0], 0),
          z = share => -side * share,
          long = door.long;
        for (let i = 0; i < 6; i++)
          tools(
            'box',
            [0, door.high / 2, z(((i + 0.5) * long) / 6)],
            [0, 0, 0],
            [door.thick - 0.12, long / 6 - 0.03, door.high],
            i % 2 ? 'plank2' : 'timber',
          );
        tools('box', [0, door.high / 2, z((door.half - 0.01) / 2)], [0, 0, 0], [door.thick - 0.2, door.half - 0.01, door.high], 'dark');
        if (side < 0) tools('box', [-0.36, door.high / 2, z(door.half)], [0, 0, 0], [0.12, 0.36, door.high], 'iron');
        for (const side of [-1, 1]) {
          for (const share of [0.8, 3, 5.6, 7.9]) {
            tools('box', [side * 0.32, share, z(long / 2)], [0, 0, 0], [0.12, long - 0.06, 0.42], 'iron', TRIM_MATERIAL);
            for (let i = 0; i < 5; i++)
              tools('box', [side * 0.4, share, z(0.4 + i * 0.85)], [45, 0, 0], [0.12, 0.2, 0.2], 'gold', TRIM_MATERIAL);
          }
          tools('box', [side * 0.3, door.high / 2, z(long - 0.12)], [0, 0, 0], [0.14, 0.24, door.high - 0.1], 'iron', TRIM_MATERIAL);
          tools('box', [side * 0.3, door.high / 2, z(0.12)], [0, 0, 0], [0.14, 0.24, door.high - 0.1], 'iron', TRIM_MATERIAL);
        }
        const piece = thing([0, 0, 0], 180);
        piece('cylinder', [0.36, 4.3, side * (long / 2)], [90, 0, 0], [2.1, 2.1, 0.1], 'gold', { sides: 12, trim: true });
        piece('cylinder', [0.4, 4.3, side * (long / 2)], [90, 0, 0], [1.8, 1.8, 0.1], 'banner', { sides: 12, trim: true });
        bell(piece, [0.47, 4.3, side * (long / 2)], 1);
        piece('box', [0.42, 1.95, side * (long - 0.75)], [45, 0, 0], [0.12, 0.62, 0.62], 'gold', TRIM_MATERIAL);
        piece('box', [0.45, 1.95, side * (long - 0.75)], [45, 0, 0], [0.12, 0.38, 0.38], 'dark', TRIM_MATERIAL);
      }),
    );
  const glow = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: '#FFD98A',
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexColors: true,
      blending: 2,
    }),
  );
  glow.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  glow.geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array([1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]), 3),
  );
  glow.frustumCulled = false;
  glow.visible = false;
  glow.userData.air = true;
  group.add(glow);
  const grit = [...Array(26)].map((unused, i) => {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.025 + 0.012 * (i % 4), 0),
      new THREE.MeshBasicMaterial({ color: '#B9B2A4' }),
    );
    mesh.visible = false;
    mesh.userData.air = true;
    group.add(mesh);
    return mesh;
  });

  // ---------- Kingsbell Square, turned so that the castle stands ahead ----------
  // Left out, with the tag arena-only: the plain it had for itself, the two houses in the way of the road to the drawbridge, the two low
  // walls where the wickets are, and the castle's old gate.
  // The castle's front makes room for its great doors, and the keep and its tower for the hall. CHANGES: what happens to the pieces with
  // each tag, in centimetres.
  const raised = (piece, by) => ({ ...piece, location: { ...piece.location, z: piece.location.z + by } });
  const cutBelow = (piece, bottom) => {
    const top = piece.location.z + piece.size.z / 2;
    return { ...piece, location: { ...piece.location, z: (top + bottom) / 2 }, size: { ...piece.size, z: top - bottom } };
  };
  const CHANGES = {
    'beside-doors': piece => ({ ...piece, location: { ...piece.location, x: Math.sign(piece.location.x) * 690 } }),
    'over-doors': piece => raised(piece, 250),
    'above-hall': piece => cutBelow(piece, 1300),
    'on-hall-front': piece => raised(piece, 260),
  };
  const fit = piece => (piece.tags || []).reduce((changed, tag) => CHANGES[tag]?.(changed) || changed, piece);
  const stays = piece => !piece.tags?.includes('arena-only');
  const town = new THREE.Group();
  town.add(
    ...arenaMeshes({ ...square, pieces: square.pieces.filter(stays).map(fit) }, ramp, {
      uMid: { value: new THREE.Vector3(endX, LAND.BOSS.up, endZ) },
    }),
  );
  town.position.set(endX, LAND.BOSS.up, endZ);
  town.rotation.y = Math.PI / 2;
  group.add(town);
  // dt, cam, fired, now: see drawTown. now.after: how far what lies behind the boss is open, see kingdom-endzone.js, or nothing.
  let sunk = 0;
  const frame = (dt, cam, fired, now) => {
    width.frame(dt, cam, fired, now);
    const after = now.after,
      bridgeShare = after ? LAND.bridgeNow(after) : 0,
      angle = lerp(-Math.PI / 2 + 0.05, low, bridgeShare);
    leaf.rotation.z = angle;
    lever2.rotation.x =
      0.6 - 1.2 * (after && after.lift >= 0 ? 1 - ease(after.lift / 0.4) : after && after.bridge >= 0 ? ease(after.bridge / 0.4) : 0);
    mouth.position.y = 22 + 3.3 * ease((bridgeShare - 0.6) / 0.4);
    mouth.visible = bridgeShare < 1;
    sunk += ((after ? 1 : 0) - sunk) * (1 - Math.exp(-dt * 2.5));
    wickets.forEach(wicket => {
      wicket.position.y = 17 - sunk * 1.75;
      wicket.visible = sunk < 0.98;
    });
    chains.forEach((chain, i) => {
      const reach = long - 0.4,
        toeX = bridge.hinge[0] - Math.cos(angle) * reach,
        toeY = bridge.hinge[1] - Math.sin(angle) * reach,
        offX = toeX - chain.position.x,
        offY = toeY - chain.position.y;
      chain.rotation.z = Math.atan2(offY, offX);
      chain.children.forEach(mesh => mesh.scale.set(Math.hypot(offX, offY), 1, 1));
    });
    const seconds = after ? after.doors : -1,
      world = LAND.doorAt(seconds),
      gap = door.half - door.long * Math.cos(world);
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? -1 : 1) * world;
    });
    glow.visible = world > 0.012 && seconds < 20;
    if (glow.visible) {
      const count = Math.min(gap, 2.6),
        y = 17.06,
        movedX = door.x - 0.3,
        fallen = Math.min(11, 2 + gap * 5),
        position = glow.geometry.attributes.position;
      [
        [movedX, y, -count],
        [movedX, y, count],
        [movedX - fallen, y, count * 2.1],
        [movedX, y, -count],
        [movedX - fallen, y, count * 2.1],
        [movedX - fallen, y, -count * 2.1],
      ].forEach((cycle, i) => position.setXYZ(i, ...cycle));
      position.needsUpdate = true;
      glow.material.opacity = 0.42 * (1 - ease((seconds - 15) / 5));
    }
    grit.forEach((mesh, i) => {
      const since = seconds - 0.9 - (i % 13) * 0.55 - (i % 2) * 0.2,
        cycle = since % 2.2;
      mesh.visible = seconds > 0.9 && seconds < 13 && since > 0 && cycle < 1.3;
      if (mesh.visible)
        mesh.position.set(
          door.x - 0.75 - (i % 5) * 0.12,
          17 + door.high - 4.9 * cycle * cycle,
          (((i * 37) % 80) / 80 - 0.5) * 2 * door.half,
        );
    });
  };
  return { group, frame, haze: width.haze, floor: width.floor };
}

// For the view: how this level is drawn, out of the models of its arenas (by name, see data on its card). Its barriers and sounds come
// along with it. play: what is drawn of the scenes that only this level has, see throne-view.js.
LAND_FORGETTERS.kingdom = LAND.forget;
LEVEL_WORLDS.kingdom = (materials, ramp) => ({ ...buildKingdom(materials.kingdom, ramp), play: ThroneRoom });
