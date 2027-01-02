// What the Endzone of Kingsbell Road looks like: the road and the gatehouse of the drawbridge, the way to the castle, and its hall with the
// thrones. Where all of it is: kingdom-endzone.js. What moves there, and the square itself: kingdom-world.js.
// t: the things of town-props.js, by the places of the whole map. L: the land. What comes back is the roads and their low walls, for the
// screen: [a, b, c, colour, how much lighter].
import { TRIM_MATERIAL } from './town-props.js';
const DEGREE = Math.PI / 180,
  SLAB = '#8B8C92',
  COBBLE = '#99907F';
export function drawEndzone(tools, map) {
  const { ground, thing, wallOff, bell, flag, flames, tower, brazier, R: random, rr: randomIn, add, block } = tools;
  // Roads and their low walls are drawn in one go along a line of [x, z, height], so that nothing overlaps at a bend.
  const paths = [],
    shift = (line, index, options) => {
      const normalBetween = (start, end) => {
          const x = end[0] - start[0],
            z = end[1] - start[1],
            distance = Math.hypot(x, z);
          return [-z / distance, x / distance];
        },
        point = normalBetween(line[Math.max(0, index - 1)], line[Math.max(1, index)]),
        value = normalBetween(line[Math.min(line.length - 2, index)], line[Math.min(line.length - 1, index + 1)]),
        material = [point[0] + value[0], point[1] + value[1]],
        reach = (2 * options) / (material[0] * material[0] + material[1] * material[1]);
      return [line[index][0] + material[0] * reach, line[index][1] + material[1] * reach];
    };
  // A bar along the line p, from o0 to o1 beside it and from y0 to y1 over it.
  const bar = (line, innerOff, outerOff, low, high, col) => {
    const at = (index, options, y) => {
        const [x, z] = shift(line, index, options);
        return [x, line[index][2] + y, z];
      },
      face = (start, end, third, distance, mid) => {
        const variation = (random() - 0.5) * 0.06,
          toSecond = end.map((value, i) => value - start[i]),
          toThird = third.map((half, i) => half - start[i]),
          normal = [
            toSecond[1] * toThird[2] - toSecond[2] * toThird[1],
            toSecond[2] * toThird[0] - toSecond[0] * toThird[2],
            toSecond[0] * toThird[1] - toSecond[1] * toThird[0],
          ];
        if (normal.reduce((sum, value, i) => sum + value * ((start[i] + third[i]) / 2 - mid[i]), 0) < 0) [end, distance] = [distance, end];
        paths.push([start, end, third, col, variation], [start, third, distance, col, variation]);
      },
      middle = (innerOff + outerOff) / 2,
      middleY = (low + high) / 2,
      half = (index, material) => at(index, middle, middleY).map((value, i) => (value + at(material, middle, middleY)[i]) / 2);
    for (let index = 1; index < line.length; index++) {
      const turn = [
        [innerOff, low],
        [innerOff, high],
        [outerOff, high],
        [outerOff, low],
      ];
      turn.forEach(([options, y], i) => {
        const [nextX, nextZ] = turn[(i + 1) % 4];
        face(
          at(index - 1, options, y),
          at(index, options, y),
          at(index, nextX, nextZ),
          at(index - 1, nextX, nextZ),
          half(index - 1, index),
        );
      });
    }
    for (const index of [0, line.length - 1])
      face(
        at(index, innerOff, low),
        at(index, innerOff, high),
        at(index, outerOff, high),
        at(index, outerOff, low),
        half(index ? index - 1 : 1, index ? index - 1 : 1),
      );
  };
  const wall = (line, options) => {
      const outwards = Math.sign(options) || 1;
      bar(line, options, options + outwards * 0.42, -0.7, 0.95, '#7B7A7C');
      bar(line, options - outwards * 0.07, options + outwards * 0.49, 0.95, 1.1, SLAB);
    },
    road = (line, width) => {
      bar(line, -width, width, -0.4, 0, COBBLE);
      for (const options of [-width, width]) wall(line, options);
    };
  {
    const bridge = map.BRIDGE,
      width = bridge.w,
      z = bridge.z;
    bar(
      [
        [255.3, z, 22.015],
        [263, z, 22.015],
      ],
      -width,
      width,
      -0.4,
      0,
      SLAB,
    );
    for (const options of [-width, width])
      wall(
        [
          [257.05, z, 22],
          [263, z, 22],
        ],
        options,
      );
    road([[274.98, z, 19.4], ...map.ROAD.slice(3, -1), [307.6, 0, 17]], width);
    const pier = (x, len, top) => {
      add('box', [x, (top + map.LOW) / 2 - 0.4, z], [0, 0, 0], [len, 2 * width + 1.4, top - map.LOW], 'stone');
      add('box', [x, top - 0.8, z], [0, 0, 0], [len + 0.4, 2 * width + 1.9, 0.5], 'stoneLight');
    };
    pier(260, 6, 22);
    pier(279, 8.4, 17.6);
    // the arch and the grating at the terrace
    for (const [edge, x, len] of [
      [-1, 257.1, 2.4],
      [1, 256.5, 1.2],
    ]) {
      add('box', [x, 22 + 1.8, z + edge * 2.95], [0, 0, 0], [len, 1.5, 5.2], 'stone');
      add('box', [x, 26.5, z + edge * 2.95], [0, 0, 0], [len + 0.2, 1.7, 0.3], 'stoneLight', TRIM_MATERIAL);
      wallOff(x, z + edge * 2.95, len / 2, 0.75, 0);
      flag(256.5, z + edge * 2.95, 180, 4.2, 26.6, false);
    }
    add('box', [256.5, 25.9, z], [0, 0, 0], [1.1, 4.4, 0.9], 'stone');
    add('box', [256.5, 26.45, z], [0, 0, 0], [1.3, 4.2, 0.2], 'stoneLight', TRIM_MATERIAL);
    // From the arch a high wall follows the edge of the terrace until the parapet begins. The parapet itself leaves this stretch out, so
    // nothing runs through anything.
    {
      const line = [
        [253.4, 10.72, 22],
        [255, 9.6, 22],
        [256.3, 9.95, 22],
      ];
      bar(line, -0.4, 0.4, -1.5, 3.3, '#7B7A7C');
      bar(line, -0.5, 0.5, 3.3, 3.5, SLAB);
      bar(
        [
          [253.2, 10.15, 22],
          [255.4, 8.75, 22],
        ],
        -0.6,
        0.7,
        -0.5,
        0.02,
        COBBLE,
      );
    }
    // the gatehouse: two towers that hold the chains
    for (const side of [-1, 1]) tower(277.2, z + side * 3.75, 18.6, 1.35, 8.2, 3.2);
    add('box', [277.2, 25.4, z], [0, 0, 0], [1.4, 5.4, 1.4], 'stone');
    add('box', [277.2, 26.2, z], [0, 0, 0], [1.7, 5.4, 0.2], 'stoneLight', TRIM_MATERIAL);
    {
      const piece = thing([277.2, 25.4, z], 0);
      bell(piece, [0.74, 0, 0], 1);
      bell(thing([277.2, 25.4, z], 180), [0.74, 0, 0], 1);
    }
    const [leftX, leftZ] = map.LEVER2.at,
      height = ground(leftX, leftZ);
    add('box', [leftX, height + 0.42, leftZ], [0, 0, 0], [0.7, 0.56, 0.9], 'stone');
    add('box', [leftX, height + 0.92, leftZ], [0, 0, 0], [0.84, 0.66, 0.12], 'stoneLight', TRIM_MATERIAL);
  }
  {
    // the way to the castle
    const boxes = map.BOXES,
      y = 17;
    add('box', [335.3, y - 0.2, 0], [0, 0, 0], [3.4, 4.6, 0.4], 'cobbleB', { floor: true });
    add('box', [(336.5 + 371) / 2, y - 0.2, 0], [0, 0, 0], [34.6, 8.8, 0.4], 'cobbleA', { floor: true });
    add('box', [353, y + 0.02, 0], [0, 0, 0], [33, 2.6, 0.06], 'cobbleB', { ...TRIM_MATERIAL, floor: true });
    for (const side of [-1, 1]) {
      const half = [
        [334.1, side * 2.2, 17],
        [336.5, side * 2.2, 17],
        [336.5, side * 4.2, 17],
        [367.6, side * 4.2, 17],
      ];
      wall(half, side * 0.001);
      for (const x of [346, 356, 366.6]) {
        add('box', [x, y + 0.8, side * 4.45], [0, 0, 0], [0.8, 0.8, 2], 'stone');
        add('box', [x, y + 1.9, side * 4.45], [0, 0, 0], [1, 1, 0.22], 'stoneLight', TRIM_MATERIAL);
        brazier([x, y + 2.01, side * 4.45], 0.55);
      }
    }
    // the front: towers, lintel and the frame round the doors
    const high = map.DOOR.high,
      half = map.DOOR.half;
    for (const side of [-1, 1]) {
      add('box', [371, y + 4.5, (side * (half + 17)) / 2], [0, 0, 0], [3, 17 - half, 9.1], 'stone');
      add('box', [369.75, y + high / 2, side * (half + 0.25)], [0, 0, 0], [0.7, 0.6, high], 'stoneLight');
      add('box', [369.6, y + 0.4, side * (half + 0.3)], [0, 0, 0], [1, 0.9, 0.9], 'stoneDark', TRIM_MATERIAL);
    }
    add('box', [371, y + high + 1.5, 0], [0, 0, 0], [3.2, 13, 3], 'stone');
    add('box', [369.7, y + high + 0.35, 0], [0, 0, 0], [0.8, 2 * half + 1.4, 0.7], 'stoneLight');
    add('box', [369.3, y + high + 3, 0], [0, 0, 0], [0.5, 11, 0.24], 'stoneLight', TRIM_MATERIAL);
    {
      const tools = thing([369.36, y + high + 1.75, 0], 180);
      tools('box', [0, 0, 0], [0, 0, 0], [0.1, 2.4, 2.2], 'banner', TRIM_MATERIAL);
      bell(tools, [0.1, 0, 0], 2);
    }
    {
      const high = map.DOOR.high,
        nextHigh = map.HALL.high,
        half = 2 * map.DOOR.half + 0.3;
      add('box', [372.8, y + (high + nextHigh) / 2 + 0.02, 0], [0, 0, 0], [0.4, half, nextHigh - high], 'stoneMid');
      add('box', [373.04, y + (high + nextHigh) / 2 + 0.02, 0], [0, 0, 0], [0.1, half, nextHigh - high - 0.04], 'marble', TRIM_MATERIAL);
      for (const [share, scale] of [
        [high + 0.2, 0.34],
        [9.6, 0.26],
        [nextHigh - 0.95, 0.3],
      ])
        add('box', [373.12, y + share, 0], [0, 0, 0], [0.12, half - 0.1, scale], 'bright', TRIM_MATERIAL);
      add('box', [373.12, y + 10.55, 0], [0, 0, 0], [0.1, 3.4, 1.4], 'royal', TRIM_MATERIAL);
    }
    // the hall: its shell with a great roof, windows along both sides, two rows of pillars, tables, and the throne at the end
    const [fromX, toX] = map.HALL.x,
      nextHalf = map.HALL.half,
      nextHigh = map.HALL.high,
      middle = (fromX + toX) / 2,
      wallWide = nextHalf + 2.2;
    for (const side of [-1, 1]) {
      add('box', [middle, y + nextHigh / 2 - 1.5, side * (nextHalf + 1.1)], [0, 0, 0], [toX - fromX, 2.2, nextHigh + 3], 'stoneMid');
      add('box', [middle, y + nextHigh / 2, side * (nextHalf - 0.03)], [0, 0, 0], [toX - fromX, 0.1, nextHigh], 'marble', TRIM_MATERIAL);
      add('box', [middle, y + 1.45, side * (nextHalf - 0.08)], [0, 0, 0], [toX - fromX, 0.12, 2.9], 'royal2', TRIM_MATERIAL);
      for (const [share, scale] of [
        [0.12, 0.24],
        [2.95, 0.2],
        [9.6, 0.26],
        [nextHigh - 0.95, 0.3],
      ])
        add('box', [middle, y + share, side * (nextHalf - 0.12)], [0, 0, 0], [toX - fromX, 0.2, scale], 'bright', TRIM_MATERIAL);
      for (let x = 374.4; x < 409; x += 2.5) {
        add('box', [x, y + 1.55, side * (nextHalf - 0.16)], [0, 0, 0], [1.7, 0.06, 1.9], 'bright', TRIM_MATERIAL);
        add('box', [x, y + 1.55, side * (nextHalf - 0.19)], [0, 0, 0], [1.45, 0.06, 1.65], 'royal', TRIM_MATERIAL);
      }
      add('box', [372.8, y + nextHigh / 2, (side * (half + nextHalf)) / 2], [0, 0, 0], [0.4, nextHalf - half + 0.1, nextHigh], 'stoneMid');
      add(
        'box',
        [373.04, y + nextHigh / 2, (side * (half + nextHalf)) / 2],
        [0, 0, 0],
        [0.1, nextHalf - half, nextHigh],
        'marble',
        TRIM_MATERIAL,
      );
      add('box', [373.12, y + 4.6, side * 7.4], [0, 0, 0], [0.1, 2.4, 6.4], 'royal', TRIM_MATERIAL);
      bell(thing([373.1, y, side * 7.4], 0), [0.14, 5, 0], 1.5);
      add('box', [373.15, y + 7.9, side * 7.4], [0, 0, 0], [0.2, 2.8, 0.2], 'bright', TRIM_MATERIAL);
      for (let x = 376.9; x < 404; x += 5) {
        add('box', [x, y + 6.3, side * (nextHalf - 0.02)], [0, 0, 0], [2.1, 0.2, 5.6], 'bright', TRIM_MATERIAL);
        for (const end of [-1, 1])
          add('box', [x + end * 1.25, y + 6.1, side * (nextHalf - 0.2)], [0, 0, 0], [0.55, 0.3, 6.4], 'royal', TRIM_MATERIAL);
        add('box', [x, y + 9.2, side * (nextHalf - 0.24)], [0, 0, 0], [3.3, 0.4, 0.7], 'royal2', TRIM_MATERIAL);
        add('box', [x, y + 6.3, side * (nextHalf - 0.12)], [0, 0, 0], [1.6, 0.2, 5.1], 'window', TRIM_MATERIAL);
        add('box', [x, y + 6.3, side * (nextHalf - 0.16)], [0, 0, 0], [0.12, 0.2, 5.1], 'bright', TRIM_MATERIAL);
        if (x > 386) {
          add('box', [x, y + 6.3, side * (wallWide + 0.04)], [0, 0, 0], [2.1, 0.2, 5.6], 'stoneLight', TRIM_MATERIAL);
          add('box', [x, y + 6.3, side * (wallWide + 0.1)], [0, 0, 0], [1.6, 0.2, 5.1], 'window', TRIM_MATERIAL);
          add('box', [x + 2.5, y + nextHigh / 2 - 1.2, side * (wallWide + 0.4)], [0, 0, 0], [1, 1.2, nextHigh + 2], 'stone');
        }
      }
    }
    add('box', [toX + 0.9, y + nextHigh / 2 - 1.5, 0], [0, 0, 0], [1.8, 2 * wallWide, nextHigh + 3], 'stoneMid');
    add('box', [(372.6 + toX + 1.8) / 2, y + nextHigh + 0.4, 0], [0, 0, 0], [toX + 1.8 - 372.6, 2 * wallWide, 0.8], 'stone', {
      over: true,
    });
    add(
      'cylinder',
      [(385 + toX + 2.4) / 2, y + nextHigh + 0.8 + 2.6, 0],
      [90, 0, 0],
      [10.4, (2 * wallWide + 1.4) / Math.sqrt(0.75), toX + 2.4 - 385],
      'roof',
      { sides: 3, over: true },
    );
    for (let i = 0; i < 19; i++)
      for (let index = 0; index < 10; index++)
        add('box', [372 + i * 2, y - 0.16, (index - 4.5) * 2], [0, 0, 0], [2, 2, 0.32], (i + index) % 2 ? 'marble' : 'marble2', {
          castShadow: false,
          trim: true,
          floor: true,
        });
    add('box', [388.4, y + 0.02, 0], [0, 0, 0], [30, 3.7, 0.05], 'bright', { ...TRIM_MATERIAL, floor: true });
    add('box', [388.4, y + 0.035, 0], [0, 0, 0], [30, 2.9, 0.06], 'royal', { ...TRIM_MATERIAL, floor: true });
    for (const [start, scale] of [
      [403.7, 0.25],
      [404.3, 0.5],
    ])
      add('box', [(start + toX) / 2, y + scale - 0.25, 0], [0, 0, 0], [toX - start, 2 * nextHalf - 0.1, 0.5], 'gold', {
        trim: true,
        floor: true,
      });
    add('box', [(404.3 + 406.2) / 2, y + 0.52, 0], [0, 0, 0], [1.9, 2.9, 0.05], 'royal', { ...TRIM_MATERIAL, floor: true });
    for (const [x, z, radius] of map.PILLARS) {
      add('cylinder', [x, y + nextHigh / 2, z], [0, 0, 0], [2 * radius, 2 * radius, nextHigh], 'marble', { sides: 10 });
      add('cylinder', [x, y + 0.4, z], [0, 0, 0], [2.7 * radius, 2.7 * radius, 0.8], 'royal2', { sides: 8, trim: true });
      add('cylinder', [x, y + nextHigh - 0.6, z], [0, 0, 0], [3.2 * radius, 3.2 * radius, 1.1], 'bright', { sides: 8, trim: true });
      for (const share of [0.88, 3.6, 9.4])
        add('cylinder', [x, y + share, z], [0, 0, 0], [2.35 * radius, 2.35 * radius, 0.18], 'bright', { sides: 10, trim: true });
      add('box', [x - radius - 0.06, y + 7.2, z], [0, 0, 0], [0.08, 1.05, 3.2], 'royal', TRIM_MATERIAL);
      bell(thing([x, y, z], 180), [radius + 0.12, 7.4, 0], 0.75);
      const side = Math.sign(z),
        place = [x, y + 3, z - side * (radius + 0.2)];
      add('box', place, [0, 0, 0], [0.2, 0.4, 0.2], 'iron', TRIM_MATERIAL);
      flames([place[0], place[1] + 0.1, place[2] - side * 0.1], 0.4);
    }
    // Tables laid for a feast, and benches on legs.
    for (const [x, z, start, end] of map.TABLES) {
      const top = y + 0.98,
        set = (share, value, height, width, tall, material, options = {}) =>
          add('cylinder', [x + share, top + height + tall / 2, z + value], [0, randomIn(0, 40), 0], [width, width, tall], material, {
            sides: 8,
            ...TRIM_MATERIAL,
            ...options,
          });
      add('box', [x, y + 0.92, z], [0, 0, 0], [2 * start, 2 * end, 0.12], 'plank');
      add('box', [x, y + 0.99, z], [0, 0, 0], [2 * start + 0.1, 0.42, 0.04], 'royal', TRIM_MATERIAL);
      for (const side of [-1, 1])
        add('box', [x + side * (start - 0.4), y + 0.43, z], [0, 0, 0], [0.2, 2 * end - 0.2, 0.86], 'plank2', TRIM_MATERIAL);
      add('box', [x, y + 0.3, z], [0, 0, 0], [2 * start - 0.9, 0.14, 0.16], 'plank2', TRIM_MATERIAL);
      for (const side of [-1, 1]) {
        const value = side * (end + 0.5);
        add('box', [x, y + 0.48, z + value], [0, 0, 0], [2 * start - 0.1, 0.36, 0.1], 'plank');
        for (const ahead of [-1, 0, 1]) {
          for (const side of [-1, 1])
            add(
              'box',
              [x + ahead * (start - 0.4), y + 0.215, z + value + side * 0.11],
              [0, 0, 0],
              [0.12, 0.1, 0.43],
              'plank2',
              TRIM_MATERIAL,
            );
          add('box', [x + ahead * (start - 0.4), y + 0.16, z + value], [0, 0, 0], [0.08, 0.2, 0.08], 'plank2', TRIM_MATERIAL);
        }
        // a plate and a goblet for each seat, with something different on every plate
        for (let i = 0; i < 4; i++) {
          const share = (i - 1.5) * 1.1,
            width = side * 0.33,
            index = (i + (side > 0 ? 2 : 0) + Math.round(x)) % 4;
          set(share, width, 0, 0.36, 0.03, 'plate', { sides: 10, top: 1.15 });
          set(share + 0.27, width - side * 0.05, 0, 0.13, 0.03, 'bright');
          set(share + 0.27, width - side * 0.05, 0.03, 0.05, 0.09, 'bright', { sides: 6 });
          set(share + 0.27, width - side * 0.05, 0.12, 0.11, 0.14, 'bright', { top: 1.35 });
          set(share + 0.27, width - side * 0.05, 0.245, 0.125, 0.02, 'wine');
          if (index === 0) {
            set(share, width, 0.03, 0.22, 0.09, 'ham', { top: 0.8 });
            set(share + 0.02, width, 0.12, 0.07, 0.03, 'plate');
          } else if (index === 1) {
            set(share - 0.05, width, 0.03, 0.17, 0.1, 'bread', { top: 0.7 });
            add('box', [x + share + 0.09, top + 0.07, z + width], [0, 30, 0], [0.12, 0.08, 0.08], 'cheese', TRIM_MATERIAL);
          } else if (index === 2) {
            set(share - 0.05, width - 0.03, 0.03, 0.12, 0.11, 'apple', { sides: 7, top: 0.75 });
            set(share + 0.07, width + 0.03, 0.03, 0.11, 0.12, 'pear', { sides: 7, top: 0.55 });
          } else {
            add('box', [x + share, top + 0.075, z + width], [0, 20, 0], [0.2, 0.13, 0.09], 'cheese', TRIM_MATERIAL);
            set(share - 0.1, width + 0.04, 0.03, 0.08, 0.07, 'grape', { sides: 6 });
          }
        }
      }
      // the middle: a ham on a dish, a pie, loaves, a cheese, a bowl of fruit and a jug
      set(0, 0, 0.03, 0.52, 0.04, 'bright', { sides: 10, top: 1.1 });
      add('cylinder', [x - 0.02, top + 0.19, z], [0, 0, 90], [0.27, 0.27, 0.36], 'ham', { sides: 8, top: 0.7, ...TRIM_MATERIAL });
      add('cylinder', [x - 0.28, top + 0.19, z], [0, 0, 90], [0.07, 0.07, 0.2], 'plate', { sides: 6, ...TRIM_MATERIAL });
      set(-0.85, 0, 0.03, 0.4, 0.1, 'crust', { sides: 10, top: 1.1 });
      set(-0.85, 0, 0.13, 0.4, 0.05, 'bread', { sides: 10, top: 0.7 });
      for (const value of [-0.09, 0.09]) {
        add('cylinder', [x + 0.82, top + 0.11, z + value], [0, 0, 90], [0.15, 0.15, 0.42], 'bread', { sides: 7, ...TRIM_MATERIAL });
        for (const share of [-0.1, 0, 0.1])
          add('box', [x + 0.82 + share, top + 0.18, z + value], [0, 25, 0], [0.03, 0.12, 0.03], 'crust', TRIM_MATERIAL);
      }
      set(-1.5, 0, 0.03, 0.36, 0.1, 'bright', { sides: 9, top: 1.3 });
      for (const [share, value, material] of [
        [-0.09, -0.06, 'apple'],
        [0.08, -0.07, 'pear'],
        [0, 0.09, 'apple'],
        [-0.02, 0, 'grape'],
      ])
        set(-1.5 + share, value, material === 'grape' ? 0.18 : 0.11, 0.15, 0.13, material, { sides: 7, top: 0.7 });
      set(1.45, 0, 0.03, 0.3, 0.15, 'cheese', { sides: 10 });
      set(1.95, 0, 0.03, 0.2, 0.22, 'bright', { top: 0.75 });
      set(1.95, 0, 0.25, 0.15, 0.08, 'bright', { top: 1.3 });
      add('box', [x + 2.09, top + 0.17, z], [0, 0, 0], [0.12, 0.04, 0.16], 'bright', TRIM_MATERIAL);
      set(-2, 0, 0.03, 0.2, 0.22, 'bright', { top: 0.75 });
      set(-2, 0, 0.25, 0.15, 0.08, 'bright', { top: 1.3 });
    }
    // The dais: gold tiles in two shades, each darker one with a diamond in it, and a bright edge along both steps.
    {
      const fromX = 404.3,
        count = 5,
        material = 20,
        width = (toX - fromX) / count,
        depth = (2 * nextHalf - 0.1) / material;
      for (let i = 0; i < count; i++)
        for (let index = 0; index < material; index++) {
          const middleX = fromX + (i + 0.5) * width,
            middleZ = (index - (material - 1) / 2) * depth,
            odd = (i + index) % 2;
          if (Math.abs(middleZ) < 1.5 && i < 2) continue;
          add('box', [middleX, y + 0.505, middleZ], [0, 0, 0], [width - 0.05, depth - 0.05, 0.03], odd ? 'bright' : 'brass', {
            ...TRIM_MATERIAL,
            floor: true,
          });
          add('box', [middleX, y + 0.515, middleZ], [0, 45, 0], [width * 0.42, width * 0.42, 0.03], odd ? 'brass' : 'glint', {
            ...TRIM_MATERIAL,
            floor: true,
          });
        }
      for (const [middleX, scale] of [
        [403.7, 0.25],
        [404.3, 0.5],
      ]) {
        add('box', [middleX - 0.02, y + scale - 0.05, 0], [0, 0, 0], [0.12, 2 * nextHalf - 0.1, 0.12], 'glint', {
          ...TRIM_MATERIAL,
          floor: true,
        });
        for (let middleZ = -9.5; middleZ < 10; middleZ += 1)
          add('box', [middleX - 0.03, y + scale - 0.16, middleZ], [0, 0, 0], [0.05, 0.5, 0.05], 'glint', { ...TRIM_MATERIAL, floor: true });
      }
    }
    // The great throne, and a shorter one on either side of it.
    // The thrones: dark carved wood with gold on it, so that they stand out from the golden hall. The king's is the tall one with the red
    // cushions and the crown, the two beside it are blue.
    for (const [middleX, middleZ] of map.THRONES) {
      const small = !!middleZ,
        scale = small ? 0.74 : 1,
        backHigh = small ? 3.1 : 5.1,
        piece = thing([middleX, y + 0.5, middleZ], 180),
        [cloth, trim] = small ? ['banner', 'navy'] : ['royal', 'royal2'],
        tools = (kind, [start, height, across], radius, [length, width, gap], material, options = TRIM_MATERIAL) =>
          piece(kind, [start * scale, height, across * scale], radius, [length * scale, width * scale, gap], material, options),
        gem = (start, height, across, half, material) =>
          tools('box', [start, height, across], [0, 0, 45], [0.06, half, half * scale], material);
      tools('box', [0.02, 0.09, 0], [0, 0, 0], [1.66, 2.1, 0.18], 'brass', {});
      tools('box', [-0.2, 0.32, 0], [0, 0, 0], [1, 1.8, 0.34], 'oak', {});
      for (const height of [0.21, 0.46]) tools('box', [-0.18, height, 0], [0, 0, 0], [1.04, 1.86, 0.06], 'bright');
      for (const across of [-0.6, -0.2, 0.2, 0.6]) {
        gem(0.31, 0.335, across, 0.16, 'bright');
        gem(0.33, 0.335, across, 0.08, cloth);
      }
      for (const side of [-1, 1])
        for (const start of [-0.45, -0.18, 0.09])
          tools('box', [start, 0.335, side * 0.91], [45, 0, 0], [0.11, 0.05, 0.11 * scale], 'bright');
      tools('box', [-0.08, 0.55, 0], [0, 0, 0], [0.8, 1.3, 0.16], cloth, {});
      tools('box', [-0.08, 0.51, 0], [0, 0, 0], [0.85, 1.36, 0.06], 'glint'); // the seat, as high as a fighter's knees
      tools('box', [-0.6, backHigh / 2, 0], [0, 0, 0], [0.36, 2.1, backHigh], 'oak', {});
      const low = 0.75,
        high = backHigh - (small ? 0.85 : 1.25),
        mid = (low + high) / 2;
      tools('box', [-0.41, mid, 0], [0, 0, 0], [0.06, 1.56, high - low + 0.2], 'bright');
      tools('box', [-0.37, mid, 0], [0, 0, 0], [0.08, 1.34, high - low], cloth); // the back and its cushion, quilted in diamonds
      const count = Math.round((high - low) / (0.45 * scale)),
        gapHigh = (high - low) / count;
      for (let radius = 0; radius < count; radius++)
        for (let half = 0; half < 3; half++) {
          const height = low + (radius + 0.5) * gapHigh,
            across = (half - 1) * 0.45;
          gem(-0.335, height, across, 0.3, trim);
          gem(-0.32, height, across, 0.09, 'glint');
        }
      for (let radius = 1; radius < count; radius++)
        for (const across of [-0.225, 0.225]) gem(-0.33, low + radius * gapHigh, across, 0.07, 'glint');
      for (const side of [-1, 1]) {
        tools('box', [-0.1, 0.8, side * 0.82], [0, 0, 0], [0.95, 0.26, 0.14], 'oak');
        tools('box', [-0.1, 0.89, side * 0.82], [0, 0, 0], [0.99, 0.3, 0.06], 'bright');
        tools('box', [0.26, 0.62, side * 0.82], [0, 0, 0], [0.2, 0.24, 0.4], 'oak');
        // the arms
        tools('cylinder', [0.42, 0.81, side * 0.82], [0, 0, 90], [0.3 * scale, 0.3, 0.12 * scale], 'glint', { sides: 8, ...TRIM_MATERIAL });
        tools('cylinder', [-0.6, backHigh / 2 + 0.2, side * 1.12], [0, 0, 0], [0.34, 0.34, backHigh + 0.4], 'oak2', { sides: 8 });
        for (let index = 0.5; index < backHigh + 0.2; index += small ? 0.62 : 0.8)
          tools('cylinder', [-0.6, index, side * 1.12], [0, 0, 0], [0.42, 0.42, 0.09], 'bright', { sides: 8, ...TRIM_MATERIAL });
        tools('cylinder', [-0.6, backHigh + 0.45, side * 1.12], [0, 0, 0], [0.5, 0.5, 0.14], 'glint', { sides: 8, ...TRIM_MATERIAL });
        tools('cone', [-0.6, backHigh + 0.86 * (small ? 0.92 : 1), side * 1.12], [0, 0, 0], [0.46, 0.46, 0.7], cloth, {
          sides: 8,
          ...TRIM_MATERIAL,
        });
      }
      tools('box', [-0.5, backHigh - 0.02, 0], [0, 0, 0], [0.5, 2.0, 0.14], 'bright');
      const material = small ? 3 : 5;
      for (let half = 0; half < material; half++) {
        const across = (half - (material - 1) / 2) * (small ? 0.52 : 0.4),
          gap = (small ? 0.42 : 0.6) * (1 + 0.5 * (1 - Math.abs(half - (material - 1) / 2) / ((material - 1) / 2)));
        tools('cone', [-0.55, backHigh + 0.04 + gap / 2, across], [0, 0, 0], [0.34, 0.34, gap], 'glint', { sides: 4, ...TRIM_MATERIAL });
      } // a crown of points
      bell(piece, [-0.33 * scale, backHigh - (small ? 0.42 : 0.62), 0], small ? 0.5 : 0.78);
    }
    {
      const piece = thing([toX - 0.1, y, 0], 180);
      piece('box', [0, nextHigh / 2, 0], [0, 0, 0], [0.06, 2 * nextHalf, nextHigh], 'marble', TRIM_MATERIAL);
      piece('box', [0.06, 1.45, 0], [0, 0, 0], [0.06, 2 * nextHalf, 2.9], 'royal2', TRIM_MATERIAL);
      piece('box', [0.1, 2.95, 0], [0, 0, 0], [0.14, 2 * nextHalf, 0.2], 'bright', TRIM_MATERIAL);
      piece('box', [0.08, 6.9, 0], [0, 0, 0], [0.1, 7.4, 9], 'bright', TRIM_MATERIAL);
      piece('box', [0.14, 6.9, 0], [0, 0, 0], [0.1, 6.9, 8.5], 'royal', TRIM_MATERIAL);
      bell(piece, [0.24, 7.4, 0], 4.4);
      // a red canopy over the throne, and drapes to either side
      const middleX = map.THRONES[0][0];
      add('box', [middleX + 0.5, y + 9.6, 0], [0, 0, 0], [3.4, 5, 0.5], 'royal');
      add('box', [middleX + 0.5, y + 9.3, 0], [0, 0, 0], [3.6, 5.2, 0.2], 'bright', TRIM_MATERIAL);
      for (let i = 0; i < 6; i++)
        add('cone', [middleX - 1.25, y + 8.9, -2.1 + i * 0.84], [180, 0, 0], [0.7, 0.7, 0.8], i % 2 ? 'bright' : 'royal', {
          sides: 4,
          trim: true,
        });
      for (const side of [-1, 1]) {
        piece('box', [0.6, 5.2, side * 2.5], [0, 0, 0], [0.5, 0.6, 8.4], 'royal2', TRIM_MATERIAL);
        piece('box', [0.1, 6.6, side * 6.6], [0, 0, 0], [0.1, 2.4, 6.8], 'bright', TRIM_MATERIAL);
        piece('box', [0.16, 6.6, side * 6.6], [0, 0, 0], [0.1, 2.1, 6.5], 'royal', TRIM_MATERIAL);
        piece('cylinder', [1.2, 1.4, side * 6.2], [0, 0, 0], [0.22, 0.22, 1.9], 'bright', { sides: 6, ...TRIM_MATERIAL });
        piece('cylinder', [1.2, 2.35, side * 6.2], [0, 0, 0], [0.9, 0.9, 0.24], 'bright', { sides: 8, ...TRIM_MATERIAL });
        flames([toX - 1.3, y + 2.4, -side * 6.2], 0.75);
      }
    }
    // red beams with gold edges under the ceiling
    for (let x = 376.9; x < 408; x += 5) {
      add('box', [x, y + nextHigh - 0.35, 0], [0, 0, 0], [0.8, 2 * nextHalf, 0.7], 'royal2', TRIM_MATERIAL);
      add('box', [x, y + nextHigh - 0.75, 0], [0, 0, 0], [0.95, 2 * nextHalf, 0.12], 'bright', TRIM_MATERIAL);
    }
    for (const x of [381.9, 391.9, 401.4]) {
      add('cylinder', [x, y + 8.2, 0], [0, 0, 0], [3.4, 3.4, 0.24], 'bright', { sides: 12, trim: true });
      add('cylinder', [x, y + 7.8, 0], [0, 0, 0], [1.4, 1.4, 0.7], 'bright', { sides: 8, top: 1.5, trim: true });
      add('cylinder', [x, y + 10.3, 0], [0, 0, 0], [0.12, 0.12, 4.2], 'bright', { sides: 5, trim: true });
      for (let i = 0; i < 8; i++) flames([x + Math.cos(i * 45 * DEGREE) * 1.45, y + 8.3, Math.sin(i * 45 * DEGREE) * 1.45], 0.4);
    }
  }
  return paths;
}
