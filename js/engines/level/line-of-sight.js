// What can be seen from where in a level: past its objects, its chests, its gates while they are shut, and its ground.
import { heightAfterJump } from '../../rules/sim.js';
import { worldPolygons } from '../../definitions/arena-geometry.js';
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { far } from './level-distances.js';

// Every object as a round space that holds it, and the planes of its sides: [x, y, z, distance], less than 0 inside.
export const objectSides = list =>
  list.map(([sideCount, top, x, y, z, pitch, yaw, roll, sizeX, sizeY, sizeZ]) => ({
    x,
    y,
    z,
    r: (Math.hypot(sizeX, sizeY, sizeZ) / 2) * Math.max(1, top),
    planes: worldPolygons({
      shape: sideCount ? (sideCount < 0 ? 'cone' : 'cylinder') : 'box',
      sides: Math.abs(sideCount),
      top,
      location: { x, y: z, z: y },
      rotation: { pitch, yaw, roll },
      size: { x: sizeX, y: sizeY, z: sizeZ },
    }).map(face => {
      const [normalX, normalZ, normalY] = face.normal,
        corner = face.verts[0];
      return [normalX, normalY, normalZ, -(normalX * corner[0] + normalY * corner[2] + normalZ * corner[1])];
    }),
  }));

// land, objects: see makeTrailLevel in level-rules.js. stand: how high the ground is for a fighter.
export const lineOfSight = ({ land, objects, stand }) => {
  const { at, ground, rock, CHESTS: BOXES } = land;
  // The gates of the shortcut as something nobody can look through, while they are shut.
  let barred;
  const gates = () =>
    (barred ??= objectSides(
      land.GATES.map(({ at: [x, z], dir: [dirX, dirZ] }) => [
        0,
        1,
        x,
        ground(x, z) + land.GATE[2] / 2,
        z,
        0,
        (Math.atan2(dirZ, dirX) * 180) / Math.PI,
        0,
        ...land.GATE,
      ]),
    ));
  let sides;
  const box = chest =>
    (([x, z], [faceX, faceZ]) => [
      0,
      1,
      x,
      ground(x, z, chest.up || 0) + chest.size[2] / 2,
      z,
      0,
      (-Math.atan2(faceX - x, faceZ - z) * 180) / Math.PI,
      0,
      ...chest.size,
    ])(at(...chest.at), at(...chest.face));
  // Is there nothing between these two places?
  function clear(start, end, more = []) {
    // more: what only sometimes stands there, as in sides
    const way = end.map((value, i) => value - start[i]),
      length = Math.hypot(...way);
    sides ??= objectSides([...objects, ...BOXES.map(box)]);
    for (const thing of more.length ? [...sides, ...more] : sides) {
      const share = Math.min(
        1,
        Math.max(
          0,
          ((thing.x - start[0]) * way[0] + (thing.y - start[1]) * way[1] + (thing.z - start[2]) * way[2]) / (length * length || 1),
        ),
      );
      if (
        Math.hypot(start[0] + way[0] * share - thing.x, start[1] + way[1] * share - thing.y, start[2] + way[2] * share - thing.z) > thing.r
      )
        continue;
      let from = 0,
        to = 1;
      for (const [x, y, z, distance] of thing.planes) {
        const offset = x * start[0] + y * start[1] + z * start[2] + distance,
          closing = x * way[0] + y * way[1] + z * way[2];
        if (closing < -1e-9) from = Math.max(from, -offset / closing);
        else if (closing > 1e-9) to = Math.min(to, -offset / closing);
        else if (offset > 0) to = -1;
        if (from >= to) break;
      }
      if (from < to) return false;
    }
    for (let distance = 0.4; distance < length - 0.2; distance += 0.4) {
      const share = distance / length,
        x = start[0] + way[0] * share,
        y = start[1] + way[1] * share,
        z = start[2] + way[2] * share;
      if (ground(x, z) > y || rock(x, y, z)) return false;
    }
    return true;
  }
  // Is anything of b's body open to a, from this height over the ground?
  // how high somebody's feet are, also in a jump
  const feet = fighter => (fighter.overLedges ? fighter.jumpedFromHeight + heightAfterJump(fighter) : stand(fighter));
  const reaches = (watcher, up, target, more, parts = target.crouching ? LEVEL_ENGINE_RULES.low.seen : LEVEL_ENGINE_RULES.seen) => {
    const distance = far(watcher, target),
      y = feet(target),
      from = [watcher.x, stand(watcher) + up, watcher.z],
      acrossX = distance > 0.01 ? (target.z - watcher.z) / distance : 1,
      acrossZ = distance > 0.01 ? -(target.x - watcher.x) / distance : 0;
    return parts.some(([side, height]) => clear(from, [target.x + acrossX * side, y + height, target.z + acrossZ * side], more));
  };

  return { clear, feet, reaches, gates };
};
