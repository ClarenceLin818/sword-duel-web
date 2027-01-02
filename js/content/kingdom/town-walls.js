// The two largest things of a kingdom's look: the walls along the ways, and the round tower with floors above each other. They follow the
// land (town-land.js, area-tower.js), wherever it puts them.
// draw: for the screen: then their faces are made as well, with a texture where they have one. Without it only the pieces come out that the
// rules look at. t: the things of town-props.js. L: the land.
import { ROOF_WALL, isWallFree } from '../../engines/areas/area-tower.js';
import { roomOnFloor } from '../../engines/areas/area-kinds.js';
import { TRIM_MATERIAL } from './town-props.js';
const DEGREE = Math.PI / 180,
  lerp = (from, to, storey) => from + (to - from) * storey,
  STONE = ['#7D7B78', '#6E6D70', '#8A8680', '#64636A'],
  SLAB = '#8B8C92';

// Whatever stops the player is something one sees. Each wall is one band along the edge: at every bend both pieces are cut to the same
// slant, so they meet without a gap and never reach into each other. The boxes that the rules look at are there as well, but aren't drawn.
export function buildWalls(tools, map, draw) {
  const { R: random, rr: randomIn, pick } = tools,
    add = (shape, at, turn, size, mat, off = {}) => {
      if (draw ? off.visible !== false : off.visible === false) tools.add(shape, at, turn, size, mat, off);
    };
  const all = map.edges(),
    drawn = edge => edge && edge.style && !map.end?.mouth(edge.x - 1, edge.z),
    same = (place, corners) => place && place[0] === corners[0] && place[1] === corners[1],
    from = new Map(all.map(mesh => [mesh.a + '', mesh])),
    upto = new Map(all.map(mesh => [mesh.b + '', mesh]));
  // How the edge's end at `p` is cut: the way from the edge's line to a line one metre further out.
  const slant = (edge, off) => {
      if (!drawn(off) || off === edge) return [edge.ox, edge.oz];
      const alongBoth = edge.ox * off.ox + edge.oz * off.oz;
      if (alongBoth < -0.35) return [edge.ox, edge.oz];
      return [(edge.ox + off.ox) / (1 + alongBoth), (edge.oz + off.oz) / (1 + alongBoth)];
    },
    look = { field: 0.5, cobble: 0.8, parapet: 0.52, town: 0.6, yard: 0.6, castle: 1 };
  all.forEach((mesh, i) => {
    if (!drawn(mesh)) return;
    const { x, z, ox: outX, oz: outZ, l: length, ha: highA, hb: highB, style } = mesh,
      before = upto.get(mesh.a + ''),
      after = from.get(mesh.b + ''),
      startSlant = slant(mesh, before),
      endSlant = slant(mesh, after),
      yaw = Math.atan2(mesh.b[1] - mesh.a[1], mesh.b[0] - mesh.a[0]) / DEGREE,
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      mid = (highA + highB) / 2,
      low = Math.min(highA, highB),
      at = (storey, off) => [
        lerp(mesh.a[0] + startSlant[0] * off, mesh.b[0] + endSlant[0] * off, storey),
        lerp(mesh.a[1] + startSlant[1] * off, mesh.b[1] + endSlant[1] * off, storey),
      ],
      rise = share => ((highB - highA) * share) / length;
    const joins = off => drawn(off) && off.style === style && mesh.ox * off.ox + mesh.oz * off.oz >= -0.35;
    // A piece of the band from k0 to k1 of its length, o0 to o1 metres out and y0 to y1 above the edge's floor. deep: its foot is level,
    // this far below the floor.
    const band = (
      innerOff,
      outerOff,
      low,
      high,
      material,
      { k0: fromIndex = 0, k1: toIndex = 1, deep = 0, ends = false, trim = true } = {},
    ) => {
      const cornerAt = (storey, off, y) => {
          const [spotX, spotZ] = at(storey, off);
          return [spotX * 100, spotZ * 100, (lerp(highA, highB, storey) + y) * 100];
        },
        faces = [],
        face = (corners, point) => {
          const tools = [cos, sin],
            up = Math.abs(point[2]) > 0.5;
          faces.push({
            verts: corners,
            normal: point,
            uv: corners.map(corner => [
              corner[0] * tools[0] + corner[1] * tools[1],
              up ? corner[0] * -tools[1] + corner[1] * tools[0] : corner[2],
            ]),
          });
        },
        foot = low - deep,
        outline = [
          [innerOff, foot],
          [innerOff, high],
          [outerOff, high],
          [outerOff, foot],
        ].map(([off, y]) => [cornerAt(fromIndex, off, y), cornerAt(toIndex, off, y)]),
        out = [outX, outZ, 0],
        lengths = [...outline[0][0].map((corners, index) => outline[0][1][index] - corners)];
      face([outline[0][0], outline[0][1], outline[1][1], outline[1][0]], [-outX, -outZ, 0]);
      face([outline[3][0], outline[3][1], outline[2][1], outline[2][0]], out);
      face([outline[1][0], outline[1][1], outline[2][1], outline[2][0]], [0, 0, 1]);
      face([outline[0][0], outline[0][1], outline[3][1], outline[3][0]], [0, 0, -1]);
      if (fromIndex > 0 || ends || !joins(before))
        face(
          outline.map(corners => corners[0]),
          [-cos, -sin, 0],
        );
      if (toIndex < 1 || ends || !joins(after))
        face(
          outline.map(corners => corners[1]),
          [cos, sin, 0],
        );
      outline.length = 0;
      const middle = at((fromIndex + toIndex) / 2, (innerOff + outerOff) / 2);
      add(
        'box',
        [middle[0], mid + (low + high) / 2, middle[1]],
        [0, yaw, 0],
        [length * (toIndex - fromIndex), outerOff - innerOff, high - low],
        material,
        { own: faces, trim: true, castShadow: !trim },
      );
    };
    const hide = (out, low, high, width, material) =>
        add('box', [x + outX * out, mid + (low + high) / 2, z + outZ * out], [0, yaw, 0], [length + 0.12, width, high - low], material, {
          visible: false,
        }),
      wallLook = look[style];
    const bit = (out, share, height, len, width, y, material) => {
      if (len > length - 0.1) return;
      share = Math.max(-(length - len) / 2, Math.min((length - len) / 2, share));
      add(
        'box',
        [x + outX * out + cos * share, mid + rise(share) + y + height / 2, z + outZ * out + sin * share],
        [0, yaw, 0],
        [len, width, height],
        material,
        TRIM_MATERIAL,
      );
    };
    if (style === 'field') {
      hide(0.27, -0.5, 1.45, 0.54, 'stoneWarm');
      band(0, 0.54, -0.5, 1.18, ['stoneWarm', 'stoneMid', 'stoneWarm'][i % 3], { trim: false });
      const count = Math.max(1, Math.round(length / 0.7));
      for (let storey = 0; storey < count; storey++)
        band(-0.03, 0.57, 1.18, 1.36 + random() * 0.22, pick(['stoneLight', 'stoneWarm', 'stoneDark']), {
          k0: storey / count,
          k1: (storey + 1) / count,
          ends: true,
        });
      if (i % 2) bit(0.02, randomIn(-0.6, 0.6), 0.3, 0.6, 0.1, randomIn(0.2, 0.8), 'stoneDark');
    } else if (style === 'cobble') {
      const height = Math.max(1.9, map.bank(x, z) + 0.3);
      hide(0.4, -0.6, height, 0.8, 'stone');
      band(0, 0.8, -0.8, height - 0.14, 'stone', { trim: false });
      band(-0.06, 0.05, -0.2, 0.26, 'stoneDark');
      const count = Math.max(1, Math.round(length / 0.8));
      for (let storey = 0; storey < count; storey++)
        band(-0.05, 0.85, height - 0.14, height + random() * 0.1, ['stoneLight', 'stoneMid', 'stoneWarm'][(i + storey) % 3], {
          k0: storey / count,
          k1: (storey + 1) / count,
          ends: true,
        });
      for (let storey = 0; storey < Math.round(length * 1.6); storey++)
        bit(
          0.0,
          randomIn(-length / 2, length / 2),
          randomIn(0.2, 0.34),
          randomIn(0.3, 0.55),
          0.1,
          randomIn(0.3, height - 0.6),
          pick(['stoneLight', 'stoneDark', 'stoneMid', 'stoneWarm']),
        );
    } else if (style === 'parapet') {
      hide(0.26, -1.5, 1, 0.52, 'stoneMid');
      band(0, 0.52, -1.5, 0.92, 'stoneMid', { trim: false });
      band(-0.08, 0.6, 0.92, 1.06, 'stoneLight');
      if (i % 2 || length > 1.8) bit(0.26, 0, 0.45, 0.8, 0.52, 1.03, 'stoneMid');
    } else if (style === 'town') {
      hide(0.3, -1, 2.9, 0.6, 'stone');
      band(0, 0.6, -1, 2.8, 'stone', { trim: false });
      band(-0.1, 0.7, 2.8, 2.98, 'stoneLight');
      band(-0.07, 0.05, -0.2, 0.34, 'stoneDark');
      if (i % 2) bit(0.0, randomIn(-0.5, 0.5), 0.34, 0.7, 0.1, randomIn(0.7, 2), pick(['stoneDark', 'stoneLight']));
    } else if (style === 'yard') {
      hide(0.3, -1, 2.7, 0.6, 'stoneWarm');
      band(0, 0.6, -1, 1.5, 'stoneWarm', { trim: false });
      band(-0.08, 0.68, 1.5, 1.66, 'stoneLight');
      band(0.24, 0.36, 1.66, 2.75, i % 2 ? 'banner' : 'white', { trim: false });
      const corners = at(0, 0.3);
      add('cylinder', [corners[0], highA + 2, corners[1]], [0, 0, 0], [0.2, 0.2, 4.2], 'plank2', { sides: 6, trim: true });
      if (i % 2)
        add(
          'box',
          [corners[0] + cos * 0.45, highA + 3.75, corners[1] + sin * 0.45],
          [0, yaw, 0],
          [0.85, 0.05, 0.55],
          i % 4 === 1 ? 'gold' : 'banner',
          TRIM_MATERIAL,
        );
    } else {
      hide(0.5, -1.5, 3.8, 1, 'stone');
      band(0, 1, -1.5, 3.7, 'stone', { trim: false });
      band(-0.12, 1.12, 3.7, 3.9, 'stoneLight');
      band(-0.08, 0.05, -0.2, 0.4, 'stoneDark');
      const count = Math.max(1, Math.round(length / 1.05));
      for (let storey = 0; storey < count; storey++)
        bit(0.75, ((storey + 0.5) / count - 0.5) * length, 0.62, Math.min(0.62, length * 0.6), 0.5, 3.88, 'stoneLight');
      if (i % 2) bit(-0.0, randomIn(-0.5, 0.5), 0.34, 0.7, 0.1, randomIn(0.9, 2.8), pick(['stoneDark', 'stoneLight']));
      if (i % 5 === 2 && length > 1.2) {
        bit(-0.05, 0, 1.9, 1.0, 0.08, 1.5, 'banner');
        bit(-0.11, 0, 0.4, 0.4, 0.06, 2.3, 'gold');
      }
    }
  });
}

// The tower. What comes back, if it is drawn: decks: triangles for its stairs and the edges of its floors, rim: those of the wall round the
// roof, as [a, b, c, colour, how much lighter].
export function buildTower(tools, map, draw) {
  const { R: random, rr: randomIn, pick, add, thing, block, beam, wallOff, bell, flag, flames, level, named } = tools,
    colours = { stone: STONE, slab: SLAB };
  const [middleX, middleZ] = map.CAVE.mid,
    floor = map.CAVE.floor,
    door = map.CAVE.door,
    doorAngle = door.a / DEGREE,
    wallAt = map.CAVE.r - map.CAVE.wall,
    storey = map.CAVE.storey,
    TOP = map.ROOF.floor,
    [innerRadius, outerRadius] = map.STAIRS.r,
    around = (angle, radius, y = floor) => [middleX + Math.cos(angle * DEGREE) * radius, y, middleZ + Math.sin(angle * DEGREE) * radius];
  const decks = [],
    rim = [],
    quad = (list, first, second, third, fourth, col) => {
      const variation = (random() - 0.5) * 0.07;
      list.push([first, second, third, col, variation], [first, third, fourth, col, variation]);
    };
  // Faces of the tower with a texture: four corners in metres, seen from the side of `eye`. round: the texture runs along the wall,
  // otherwise it lies on the floor.
  const sheet = (material, options = {}) => {
    const own = [];
    if (draw) add('box', [middleX, floor, middleZ], [0, 0, 0], [1, 1, 1], material, { own, trim: true, ...options });
    return (pointAt, eye, round = true) => {
      const toSecond = pointAt[1].map((value, i) => value - pointAt[0][i]),
        toThird = pointAt[2].map((value, i) => value - pointAt[0][i]),
        normal = [
          toSecond[1] * toThird[2] - toSecond[2] * toThird[1],
          toSecond[2] * toThird[0] - toSecond[0] * toThird[2],
          toSecond[0] * toThird[1] - toSecond[1] * toThird[0],
        ],
        length = Math.hypot(...normal);
      if (length < 1e-6) return;
      const facing = normal.reduce((sum, value, i) => sum + value * (eye[i] - pointAt[0][i]), 0) < 0 ? -1 : 1;
      own.push({
        verts: pointAt.map(([x, y, z]) => [x * 100, z * 100, y * 100]),
        normal: [(normal[0] / length) * facing, (normal[2] / length) * facing, (normal[1] / length) * facing],
        uv: pointAt.map(([x, y, z]) =>
          round === true
            ? [(((Math.atan2(z - middleZ, x - middleX) - door.a) / DEGREE + 720.01) % 360) * DEGREE * 1300, y * 100]
            : round
              ? [(x * round[0] + z * round[1]) * 100, y * 100]
              : [x * 100, z * 100],
        ),
      });
    };
  };
  const wallOut = sheet('cobbles', { over: true }),
    wallIn = sheet('cobbles', { castShadow: false }),
    inner = sheet('cobbles'),
    boards = sheet('boards', { floor: true }),
    under = sheet('beams', { castShadow: false });
  {
    const wallHigh = TOP - floor,
      rad = angle => angle * DEGREE,
      mid = (angle, radius, y) => around(angle, radius, y),
      doorHalf = door.half / DEGREE;
    const bearings = [
      ...[...Array(72)].map((unused, i) => i * 5 - 180).filter(angle => Math.abs(angle) > doorHalf),
      ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map(storey => storey * doorHalf),
    ].sort((one, other) => one - other);
    bearings.forEach((bearing, i) => {
      const fromBack = i + 1 < bearings.length ? bearings[i + 1] : 180,
        angle = doorAngle + bearing,
        endAngle = doorAngle + fromBack,
        way = Math.abs((bearing + fromBack) / 2) < doorHalf,
        lowA = way ? Math.max(map.lintel(rad(angle)), 2.9) : 0,
        lowB = way ? Math.max(map.lintel(rad(endAngle)), 2.9) : 0,
        far = around((angle + endAngle) / 2, 40, floor + 6),
        mids = y => [middleX, y, middleZ];
      const rows = storey => (way ? [storey ? lowB : lowA, 5.5, wallHigh] : [-9, 2.6, 5.5, wallHigh]),
        nearRows = rows(0),
        farRows = rows(1),
        wide = y => map.CAVE.r + (y < 0 ? 0.5 : y < 3 ? 0.25 : 0);
      for (let storey = 1; storey < nearRows.length; storey++)
        wallOut(
          [
            around(angle, wide(nearRows[storey - 1]), floor + nearRows[storey - 1]),
            around(endAngle, wide(farRows[storey - 1]), floor + farRows[storey - 1]),
            around(endAngle, wide(farRows[storey]), floor + farRows[storey]),
            around(angle, wide(nearRows[storey]), floor + nearRows[storey]),
          ],
          far,
        );
      for (let index = 0; index < map.LAST; index++) {
        const low = index ? [index * storey, index * storey] : way ? [lowA, lowB] : [-0.8, -0.8];
        wallIn(
          [
            around(angle, wallAt, floor + low[0]),
            around(endAngle, wallAt, floor + low[1]),
            around(endAngle, wallAt, floor + (index + 1) * storey),
            around(angle, wallAt, floor + (index + 1) * storey),
          ],
          mids(floor + index * storey + 2),
        );
      }
      if (way)
        for (const edge of [0, 1]) {
          const radius = map.CAVE.r + 0.26;
          if (edge)
            inner(
              [
                around(angle, wallAt, floor + lowA),
                around(endAngle, wallAt, floor + lowB),
                around(endAngle, radius, floor + lowB),
                around(angle, radius, floor + lowA),
              ],
              around(doorAngle, 13, floor + 1),
              [Math.sin(rad(doorAngle)), -Math.cos(rad(doorAngle))],
            );
        }
    });
    // the two sides of the doorway, as thick as the wall is
    for (const side of [-1, 1]) {
      const angle = doorAngle + doorHalf * side;
      inner(
        [
          around(angle, wallAt, floor - 0.5),
          around(angle, map.CAVE.r + 0.45, floor - 0.5),
          around(angle, map.CAVE.r + 0.26, floor + 3),
          around(angle, wallAt, floor + 3),
        ],
        around(doorAngle, 13.2, floor + 1),
        [Math.cos(rad(angle)), Math.sin(rad(angle))],
      );
    }
    // the ground floor
    for (let i = 0; i < 72; i++) {
      const angle = doorAngle + i * 5,
        endAngle = angle + 5;
      for (const [fromIndex, toIndex] of [
        [0.02, 6.8],
        [6.8, wallAt],
      ])
        boards(
          [
            around(angle, fromIndex, floor + 0.03),
            around(endAngle, fromIndex, floor + 0.03),
            around(endAngle, toIndex, floor + 0.03),
            around(angle, toIndex, floor + 0.03),
          ],
          around(angle, 1, floor + 40),
          false,
        );
    }
    // The boards end in one clean circle. In the doorway a curved doorstep of cut stone lies outside it.
    const step = sheet('stoneLight', { floor: true });
    for (let i = 0; i < 8; i++) {
      const angle = doorAngle + doorHalf * (i / 4 - 1),
        endAngle = angle + doorHalf / 4,
        options = map.CAVE.r + 0.55;
      step(
        [
          around(angle, wallAt, floor + 0.05),
          around(endAngle, wallAt, floor + 0.05),
          around(endAngle, options, floor + 0.05),
          around(angle, options, floor + 0.05),
        ],
        around(angle, 1, floor + 40),
        false,
      );
      step(
        [
          around(angle, options, floor - 0.3),
          around(endAngle, options, floor - 0.3),
          around(endAngle, options, floor + 0.05),
          around(angle, options, floor + 0.05),
        ],
        around(angle, 40, floor),
      );
      step(
        [
          around(angle, wallAt, floor),
          around(endAngle, wallAt, floor),
          around(endAngle, wallAt, floor + 0.05),
          around(angle, wallAt, floor + 0.05),
        ],
        [middleX, floor, middleZ],
      );
    }
    // The floors. Where a flight comes up, the floor leaves room for it.
    const slab = (scale, angle, endAngle, fromIndex, toIndex) => {
      const y = floor + scale * storey,
        pointAt = height => [
          around(angle, fromIndex, height),
          around(endAngle, fromIndex, height),
          around(endAngle, toIndex, height),
          around(angle, toIndex, height),
        ];
      boards(pointAt(y), [middleX, y + 40, middleZ], false);
      under(pointAt(y - 0.45), [middleX, y - 40, middleZ], false);
    };
    for (let index = 1; index <= map.LAST; index++) {
      const y = floor + index * storey,
        from = map.STAIRS.from[index - 1],
        hole = width => (((width - from) % 360) + 360) % 360 < map.STAIRS.arc - 0.01,
        out = index === map.LAST ? map.CAVE.r : wallAt;
      for (let i = 0; i < 72; i++) {
        const angle = doorAngle + i * 5,
          endAngle = angle + 5;
        for (const [fromIndex, toIndex] of [
          [0.02, 3.4],
          [3.4, 6.8],
          [6.8, innerRadius],
        ])
          slab(index, angle, endAngle, fromIndex, toIndex);
        if (!hole(i * 5 + 2.5)) slab(index, angle, endAngle, innerRadius, out);
        else {
          if (out > outerRadius) slab(index, angle, endAngle, outerRadius, out);
          quad(
            decks,
            around(angle, innerRadius, y),
            around(endAngle, innerRadius, y),
            around(endAngle, innerRadius, y - 0.45),
            around(angle, innerRadius, y - 0.45),
            '#5A4030',
          );
        }
      }
      for (const width of [from, from + map.STAIRS.arc])
        quad(
          decks,
          around(doorAngle + width, innerRadius, y),
          around(doorAngle + width, outerRadius, y),
          around(doorAngle + width, outerRadius, y - 0.45),
          around(doorAngle + width, innerRadius, y - 0.45),
          '#5A4030',
        );
    }
    // The flights: solid wooden steps along the cobblestone wall, each with a balustrade towards the room, and one round the opening above.
    for (let index = 0; index < map.LAST; index++) {
      const y = floor + index * storey,
        count = 24,
        width = map.STAIRS.arc / count,
        rail = (angle, end, fromIndex, toIndex, low, highA, highB, colour) => {
          inner(
            [around(angle, fromIndex, low), around(end, fromIndex, low), around(end, fromIndex, highB), around(angle, fromIndex, highA)],
            [middleX, low + 1, middleZ],
          );
          inner(
            [around(angle, toIndex, low), around(end, toIndex, low), around(end, toIndex, highB), around(angle, toIndex, highA)],
            around(angle, 40, low + 1),
          );
          quad(
            decks,
            around(angle, fromIndex, highA),
            around(end, fromIndex, highB),
            around(end, toIndex, highB),
            around(angle, toIndex, highA),
            colours.slab,
          );
        };
      for (let i = 0; i < count; i++) {
        const angle = doorAngle + map.STAIRS.from[index] + i * width,
          endAngle = angle + width,
          height = y + ((i + 0.8) / count) * storey,
          was = i ? y + ((i - 0.2) / count) * storey : y;
        quad(
          decks,
          around(angle, innerRadius, height),
          around(angle, outerRadius, height),
          around(endAngle, outerRadius, height),
          around(endAngle, innerRadius, height),
          '#79573C',
        );
        quad(
          decks,
          around(angle, innerRadius, was),
          around(angle, outerRadius, was),
          around(angle, outerRadius, height),
          around(angle, innerRadius, height),
          '#5A4030',
        );
        const tools = pointAt => y + (pointAt / count) * storey + 1;
        rail(angle, endAngle, innerRadius - 0.24, innerRadius, y, tools(i), tools(i + 1), colours.stone[i % 2 ? 1 : 3]);
        if (y + storey + 0.95 > tools(i + 1))
          rail(
            angle,
            endAngle,
            innerRadius - 0.24,
            innerRadius,
            y + storey,
            y + storey + 0.95,
            y + storey + 0.95,
            colours.stone[i % 2 ? 1 : 3],
          );
        if (i % 2 === 0) {
          const place = around(angle + width, (innerRadius + outerRadius) / 2, (y + height) / 2);
          add('box', place, [0, angle + width, 0], [outerRadius - innerRadius, 1.6, height - y], 'stone', { visible: false });
        }
      }
      const end = doorAngle + map.STAIRS.from[index] + map.STAIRS.arc;
      {
        const pointAt = [
            around(end, innerRadius - 0.24, y),
            around(end, outerRadius, y),
            around(end, outerRadius, y + storey),
            around(end, innerRadius - 0.24, y + storey),
          ],
          outwards = [Math.cos(end * DEGREE), Math.sin(end * DEGREE)];
        inner(pointAt, around(end + 20, 11, y + 2), outwards);
        inner(pointAt, around(end - 20, 11, y + 2), outwards);
      }
      {
        const angle = doorAngle + map.STAIRS.from[index],
          place = around(angle - 0.9, (innerRadius + outerRadius) / 2, y + storey + 0.475);
        add('box', place, [0, angle, 0], [outerRadius - innerRadius + 0.2, 0.24, 0.95], 'stoneMid');
        add(
          'box',
          [place[0], y + storey + 1, place[2]],
          [0, angle, 0],
          [outerRadius - innerRadius + 0.3, 0.36, 0.12],
          'stoneLight',
          TRIM_MATERIAL,
        );
      }
      for (const pointAt of [0, 1]) {
        const place = around(doorAngle + map.STAIRS.from[index] + pointAt * map.STAIRS.arc, innerRadius - 0.12, y);
        add(
          'box',
          [place[0], y + pointAt * storey + 0.65, place[2]],
          [0, doorAngle + map.STAIRS.from[index] + pointAt * map.STAIRS.arc, 0],
          [0.44, 0.44, 1.3],
          'stone',
        );
        add(
          'box',
          [place[0], y + pointAt * storey + 1.36, place[2]],
          [0, doorAngle + map.STAIRS.from[index] + pointAt * map.STAIRS.arc, 0],
          [0.56, 0.56, 0.14],
          'gold',
          TRIM_MATERIAL,
        );
      }
    }
  }
  // The rules look at pieces, so the wall is also there as pieces that aren't drawn.
  for (let i = 0; i < 40; i++) {
    const angle = doorAngle + i * 9,
      off = Math.abs(((i * 9 + 180) % 360) - 180);
    if (off < 13) continue;
    const place = around(angle, map.CAVE.r - 0.75, (floor + TOP) / 2 - 0.25);
    add('box', place, [0, angle, 0], [1.5, 2.3, TOP - floor + 0.5], 'stone', { visible: false });
  }
  // outside: rings, windows, the door, and the low wall with four turrets round the balcony
  {
    for (let scale = 1; scale < map.LAST; scale++)
      for (let i = 0; i < 24; i++)
        add('box', around(i * 15 + 7.5, 13.95, floor + scale * storey), [0, i * 15 + 7.5, 0], [0.7, 3.75, 0.4], 'stoneLight', {
          over: true,
          trim: true,
        });
    for (let i = 0; i < 12; i++) {
      const angle = doorAngle + i * 30 + 15;
      for (let index = 0; index < map.LAST; index++) {
        if (!index && i % 11 === 0) continue;
        const y = floor + index * storey + 2.9,
          width = (((i * 30 + 15 - map.STAIRS.from[index]) % 360) + 360) % 360,
          inside = width > map.STAIRS.arc + 3 || width < 1;
        add('box', around(angle, map.CAVE.r, y), [0, angle, 0], [0.5, 1.6, 2.7], 'stoneLight', { trim: true, over: true });
        add('box', around(angle, map.CAVE.r + 0.12, y), [0, angle, 0], [0.5, 1, 2], 'window', { trim: true, over: true });
        if (inside) {
          add('box', around(angle, wallAt + 0.03, y), [0, angle, 0], [0.16, 1.5, 2.5], 'stoneLight', TRIM_MATERIAL);
          add('box', around(angle, wallAt - 0.04, y), [0, angle, 0], [0.16, 1, 2], 'window', TRIM_MATERIAL);
        }
      }
    }
    for (const side of [-1, 1]) {
      const place = around(doorAngle + side * 11.35, map.CAVE.r + 0.5, floor);
      add('box', [place[0], floor + 1.9, place[2]], [0, doorAngle, 0], [0.9, 0.7, 4], 'stoneLight');
    }
    add('box', around(doorAngle, map.CAVE.r + 0.35, floor + 7.6), [0, doorAngle, 0], [0.1, 2.4, 2.8], 'banner', { trim: true, over: true });
    bell(thing(around(doorAngle, map.CAVE.r + 0.43, floor + 7.6), doorAngle), [0, 0, 0], 1.4);
    // A low, broad wall: one can jump on to it, and off the tower from it. One ring, so that no pieces overlap.
    {
      const { in: fromIndex, out: toIndex, high: height } = map.RIM,
        sides = 48,
        lap = 0.08,
        bottom = height - 0.13;
      for (let i = 0; i < sides; i++) {
        const angle = doorAngle + (i * 360) / sides,
          endAngle = angle + 360 / sides,
          side = (radius, low, high, col) => {
            const pointAt = radius > toIndex - 0.1 ? [angle, endAngle] : [endAngle, angle];
            quad(
              rim,
              around(pointAt[0], radius, TOP + low),
              around(pointAt[0], radius, TOP + high),
              around(pointAt[1], radius, TOP + high),
              around(pointAt[1], radius, TOP + low),
              col,
            );
          },
          flat_ = (radius, pointAt, y, col) => {
            const edge = y === height ? [angle, endAngle] : [endAngle, angle];
            quad(
              rim,
              around(edge[0], pointAt, TOP + y),
              around(edge[0], radius, TOP + y),
              around(edge[1], radius, TOP + y),
              around(edge[1], pointAt, TOP + y),
              col,
            );
          };
        side(fromIndex, 0, bottom, '#74757D');
        side(toIndex, -0.45, bottom, '#74757D');
        flat_(map.CAVE.r - 0.1, toIndex, -0.45, colours.stone[1]);
        for (const radius of [fromIndex - lap, toIndex + lap]) side(radius, bottom, height, colours.stone[2]);
        flat_(fromIndex - lap, fromIndex, bottom, colours.stone[1]);
        flat_(toIndex, toIndex + lap, bottom, colours.stone[1]);
        flat_(fromIndex - lap, toIndex + lap, height, colours.slab);
      }
    }
    {
      const merlon = map.MERLON,
        radius = (merlon.in + map.RIM.out) / 2;
      level(0);
      for (const angle of merlon.at) {
        const [pointX, , pointZ] = around(doorAngle + angle, radius);
        add(
          'box',
          [pointX, TOP + map.RIM.high + merlon.high / 2 - 0.02, pointZ],
          [0, doorAngle + angle, 0],
          [map.RIM.out - merlon.in, merlon.wide * DEGREE * radius, merlon.high + 0.04],
          'stoneMid',
        );
      }
    }
    for (let i = 0; i < 36; i++) {
      const angle = doorAngle + i * 10 + 5;
      add('box', around(angle, 14.2, TOP - 0.75), [0, angle, 0], [0.6, 0.7, 0.6], 'stoneDark', TRIM_MATERIAL);
    }
    for (const angle of [40, 130, 220, 310]) {
      const [x, , z] = around(doorAngle + angle, 14.6);
      add('cylinder', [x, TOP + 0.6, z], [0, 15, 0], [3.2, 3.2, 6], 'stone', { sides: 10 });
      add('cylinder', [x, TOP + 3.7, z], [0, 15, 0], [3.8, 3.8, 0.7], 'stoneLight', { sides: 10, trim: true });
      add('cone', [x, TOP + 6.5, z], [0, 15, 0], [4.3, 4.3, 5], 'roof', { sides: 10 });
      add('cylinder', [x, TOP + 9.3, z], [0, 0, 0], [0.28, 0.28, 0.9], 'gold', { sides: 6, trim: true });
      add('box', around(doorAngle + angle, 13.0, TOP + 2.2), [0, doorAngle + angle, 0], [0.2, 0.5, 1.2], 'window', TRIM_MATERIAL);
      level(map.LAST);
      block(x, z, 1.6);
      level(0);
    }
  }
  // ---------- what the storeys hold ----------
  const floorAt = scale => floor + scale * storey,
    spot = (storey, angle, radius) => {
      const place = around(doorAngle + angle, radius, floorAt(storey));
      level(storey);
      named('in the tower, storey ' + storey + ' at ' + angle + ' degrees,');
      return place;
    },
    BOOKS = ['book1', 'book2', 'banner', 'gold', 'plaster'];
  const shelf = (storey, angle, radius, yaw, height = 2.6) => {
    const [x, y, z] = spot(storey, angle, radius),
      tools = thing([x, y, z], doorAngle + yaw);
    tools('box', [0, height / 2, 0], [0, 0, 0], [0.75, 2.6, height], 'plank2');
    for (let index = 0; index < 4; index++)
      for (const side of [-1, 1]) {
        let pointAt = -1.1;
        while (pointAt < 1) {
          const size = randomIn(0.12, 0.24);
          tools(
            'box',
            [side * 0.36, 0.42 + index * 0.58, pointAt + size / 2],
            [0, 0, 0],
            [0.12, size * 0.92, randomIn(0.34, 0.48)],
            pick(BOOKS),
            TRIM_MATERIAL,
          );
          pointAt += size;
        }
      }
    wallOff(x, z, 0.4, 1.3, doorAngle + yaw);
    level(0);
  };
  // A window is always halfway between two of these places, 30 degrees apart, so no shelf stands in front of one.
  const wallShelf = (storey, angle) => {
    const [x, y, z] = spot(storey, angle, wallAt - 0.5),
      tools = thing([x, y, z], doorAngle + angle + 180);
    tools('box', [0, 1.7, 0], [0, 0, 0], [0.7, 3, 3.4], 'plank2', TRIM_MATERIAL);
    for (let index = 0; index < 5; index++)
      for (let pointAt = 0; pointAt < 7; pointAt++)
        tools(
          'box',
          [0.36, 0.5 + index * 0.64, -1.2 + pointAt * 0.4],
          [0, 0, 0],
          [0.1, 0.3, randomIn(0.36, 0.5)],
          pick(BOOKS),
          TRIM_MATERIAL,
        );
    wallOff(x, z, 0.4, 1.5, doorAngle + angle);
    level(0);
  };
  // On the wall of storey k, `up` metres above its floor; on the stairs, above the steps.
  // high on the door posts outside
  for (const side of [-1, 1]) tools.wallTorch(around(doorAngle + side * 11.35, map.CAVE.r + 0.95, floor + 3.15), doorAngle, 0.55);
  const hang = (index, angle) => {
    const width = (((angle - (map.STAIRS.from[index] ?? 999)) % 360) + 360) % 360,
      height = index < map.LAST && width < map.STAIRS.arc ? (width / map.STAIRS.arc) * storey : 0;
    tools.wallTorch(around(doorAngle + angle, wallAt - 0.08, floorAt(index) + height + 2.35), doorAngle + angle + 180);
  };
  const pillar = (index, angle, radius) => {
    const [x, y, z] = spot(index, angle, radius);
    add('cylinder', [x, y + storey / 2 - 0.2, z], [0, 0, 0], [1.1, 1.1, storey - 0.4], 'stoneLight', { sides: 8 });
    add('cylinder', [x, y + 0.3, z], [0, 0, 0], [1.6, 1.6, 0.6], 'stoneDark', { sides: 8 });
    add('cylinder', [x, y + storey - 0.75, z], [0, 0, 0], [1.6, 1.6, 0.5], 'stoneDark', { sides: 8, trim: true });
    block(x, z, 0.75);
    level(0);
    const pointAt = doorAngle + angle + 180;
    tools.wallTorch([x + Math.cos(pointAt * DEGREE) * 0.5, y + 2.45, z + Math.sin(pointAt * DEGREE) * 0.5], pointAt);
  }; // one torch, towards the middle of the tower
  const table = (storey, angle, radius, yaw, length = 2.4, width = 1.1) => {
    const [x, y, z] = spot(storey, angle, radius),
      tools = thing([x, y, z], doorAngle + yaw);
    tools('box', [0, 0.92, 0], [0, 0, 0], [width, length, 0.12], 'plank');
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        tools('box', [end * (width / 2 - 0.12), 0.45, side * (length / 2 - 0.15)], [0, 0, 0], [0.14, 0.14, 0.9], 'plank2', TRIM_MATERIAL);
    wallOff(x, z, width / 2, length / 2, doorAngle + yaw);
    level(0);
    return tools;
  };
  const rug = (storey, radius, material, secondMaterial) => {
    for (const [pointAt, mat, height] of [
      [radius, material, 0.02],
      [radius * 0.8, secondMaterial, 0.035],
      [radius * 0.28, 'gold', 0.05],
    ])
      add('cylinder', [middleX, floorAt(storey) + height, middleZ], [0, 0, 0], [2 * pointAt, 2 * pointAt, 0.05], mat, {
        sides: 18,
        ...TRIM_MATERIAL,
        floor: true,
      });
  };
  const ROOMS = {
    library: storey => {
      // the library
      rug(storey, 4.2, 'rug', 'banner');
      shelf(storey, -52, 6.2, 18);
      shelf(storey, 58, 6, -22);
      shelf(storey, 30, 8.2, 100);
      shelf(storey, -22, 8.2, 80);
      shelf(storey, 118, 6.4, 28);
      for (const angle of [100, -100]) pillar(storey, angle, 7.8);
      for (const angle of [30, 60, 90, 120, 270, 300, 330]) if (isWallFree(map.LAST, storey, angle, 10)) wallShelf(storey, angle);
    },
    study: storey => {
      // the study: tables with flasks, and a kettle over a fire
      rug(storey, 3.6, 'book2', 'gold');
      for (const angle of [105, 285]) pillar(storey, angle, 6.8);
      shelf(storey, 250, 6.6, 250);
      shelf(storey, 325, 6.4, 325);
      shelf(storey, 65, 7, 65);
      for (const [angle, radius, yaw] of [
        [45, 3.6, 50],
        [165, 5.2, 160],
        [110, 10.6, 110],
      ]) {
        if (radius > 9.4 && !isWallFree(map.LAST, storey, angle, 8)) continue;
        const tools = table(storey, angle, radius, yaw);
        for (let i = 0; i < 5; i++) {
          const pointAt = -0.9 + i * 0.45,
            thing = pick(['orb', 'flower', 'flower2', 'book2']);
          tools('cylinder', [randomIn(-0.25, 0.25), 1.1, pointAt], [0, 0, 0], [0.22, 0.22, 0.26], thing, { sides: 7, ...TRIM_MATERIAL });
          tools('cylinder', [randomIn(-0.25, 0.25), 1.28, pointAt], [0, 0, 0], [0.09, 0.09, 0.18], thing, { sides: 6, ...TRIM_MATERIAL });
        }
      }
      {
        const [x, y, z] = spot(storey, 205, 5.8);
        add('cylinder', [x, y + 0.62, z], [0, 0, 0], [1.5, 1.5, 0.9], 'iron', { sides: 9 });
        add('cylinder', [x, y + 1.04, z], [0, 0, 0], [1.25, 1.25, 0.1], 'orb', { sides: 9, ...TRIM_MATERIAL });
        flames([x, y + 0.0, z], 0.5);
        block(x, z, 0.8);
        level(0);
      }
      for (const angle of [90, 120, 270, 300]) if (isWallFree(map.LAST, storey, angle, 10)) wallShelf(storey, angle);
    },
    stars: storey => {
      // the star room: a globe of rings in the middle
      rug(storey, 4.8, 'banner', 'rug');
      for (const angle of [15, 140, 300]) pillar(storey, angle, 7.4);
      shelf(storey, 95, 6.4, 95);
      shelf(storey, 165, 7.6, 165);
      shelf(storey, 240, 5.6, 240);
      shelf(storey, 330, 6, 330);
      {
        const [x, y, z] = [middleX, floorAt(storey), middleZ];
        level(storey);
        add('cylinder', [x, y + 0.5, z], [0, 0, 0], [1.7, 1.7, 1], 'stoneLight', { sides: 9 });
        add('cylinder', [x, y + 2.5, z], [0, 0, 0], [0.9, 0.9, 0.85], 'orb', { sides: 8, ...TRIM_MATERIAL });
        block(x, z, 0.9);
        level(0);
        for (const [pitch, roll, radius] of [
          [90, 0, 1.5],
          [60, 60, 1.8],
          [70, -50, 2.1],
        ])
          for (let i = 0; i < 16; i++) {
            const value = i * 22.5 * DEGREE,
              pointNow = [
                Math.cos(value) * radius,
                Math.sin(value) * radius * Math.cos(pitch * DEGREE),
                Math.sin(value) * radius * Math.sin(pitch * DEGREE),
              ],
              turnedNow = [
                pointNow[0] * Math.cos(roll * DEGREE) - pointNow[2] * Math.sin(roll * DEGREE),
                pointNow[1],
                pointNow[0] * Math.sin(roll * DEGREE) + pointNow[2] * Math.cos(roll * DEGREE),
              ],
              nextTurn = value + 22.5 * DEGREE,
              pointNext = [
                Math.cos(nextTurn) * radius,
                Math.sin(nextTurn) * radius * Math.cos(pitch * DEGREE),
                Math.sin(nextTurn) * radius * Math.sin(pitch * DEGREE),
              ],
              turnedNext = [
                pointNext[0] * Math.cos(roll * DEGREE) - pointNext[2] * Math.sin(roll * DEGREE),
                pointNext[1],
                pointNext[0] * Math.sin(roll * DEGREE) + pointNext[2] * Math.cos(roll * DEGREE),
              ];
            beam(
              [x + turnedNow[0], y + 2.5 + turnedNow[1], z + turnedNow[2]],
              [x + turnedNext[0], y + 2.5 + turnedNext[1], z + turnedNext[2]],
              0.09,
              'gold',
              TRIM_MATERIAL,
            );
          }
      }
      for (const angle of [120, 150, 300, 330]) if (isWallFree(map.LAST, storey, angle, 10)) wallShelf(storey, angle);
    },
  };
  for (let storey = 0; storey < map.LAST; storey++) {
    ROOMS[roomOnFloor(storey, map.LAST)](storey);
    for (const [count, list] of [
      [storey, storey ? (storey === map.LAST - 1 ? [25, 97] : [25, 65]) : [-8, 35, 72]],
      [storey - 1, storey === map.LAST - 1 ? [45, 105] : [-8, 30, 90]],
    ])
      if (count >= 0) for (const item of list) hang(storey, (map.STAIRS.from[count] + item) % 360);
    if (!storey) for (const angle of [17, 279.3]) if (isWallFree(map.LAST, 0, angle, 4)) hang(0, angle);
  }
  {
    // the balcony: a star in the paving, two braziers, and the chest on a low step
    const y = TOP;
    for (let i = 0; i < 8; i++) {
      const angle = doorAngle + i * 45;
      add('box', around(angle, 3.4, y + 0.02), [0, angle, 0], [5.6, i % 2 ? 0.5 : 0.9, 0.06], i % 2 ? 'gold' : 'banner', {
        ...TRIM_MATERIAL,
        floor: true,
      });
    }
    add('cylinder', [middleX, y + 0.03, middleZ], [0, 0, 0], [2.6, 2.6, 0.08], 'gold', { sides: 10, ...TRIM_MATERIAL, floor: true });
    for (const angle of [63, 107]) {
      const [x, , z] = spot(map.LAST, angle, innerRadius + 1);
      add('cylinder', [x, y + 0.45, z], [0, 0, 0], [1, 1, 0.9], 'stoneDark', { sides: 8 });
      add('cylinder', [x, y + 1, z], [0, 0, 0], [1.3, 1.3, 0.25], 'iron', { sides: 8, ...TRIM_MATERIAL });
      flames([x, y + 1.05, z], 0.85);
      block(x, z, 0.55);
      level(0);
    }
    const [x, , z] = around(doorAngle + 85, 11);
    add('cylinder', [x, y + 0.02, z], [0, doorAngle + 85, 0], [3.4, 3.4, 0.12], 'stoneLight', { sides: 10, floor: true, ...TRIM_MATERIAL });
    for (const side of [-1, 1]) {
      const place = around(doorAngle + 85 + side * 9, 12.2, y);
      flag(place[0], place[2], doorAngle + 85 + 180, 3.6, y, false);
    }
  }
  return { decks, rim };
}
