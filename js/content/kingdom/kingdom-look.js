// What Kingsbell Road looks like: the kingdom's things (town-props.js) in each kind of area, its colours, and what grows beside its ways.
// The rules use it too, because what is drawn also stands in the way. What only the castle and the square have is in kingdom-world.js. No
// drawing here.
// areas: for a kind of area: parts(v, P): what this look adds to its parts, or puts in their place, such as houses, the ground (meadow,
// cobble, sand) and what stands along the edge (field, cobble, parapet, town, yard, castle), see area.js. dress(t, v, P): what stands
// there. Everything in the area's own metres; most of these areas are flipped on the map, so z is the other way round there.
import { townLandFrom } from '../../engines/areas/town-land.js';
import { townProps, PAINT_COLORS, TRIM_MATERIAL } from './town-props.js';
import { buildWalls, buildTower } from './town-walls.js';
import { drawEndzone } from './kingdom-endzone-look.js';
import { placeAlongLine } from '../../engines/areas/area-props.js';
const DEGREE = Math.PI / 180,
  SMALL = ['crate', 'barrel', 'hay'],
  small = (tools, entry, list) => {
    for (const [what, x, z, ...more] of list) {
      const index = SMALL.indexOf(what),
        width = index >= 0 ? SMALL[(index + entry.props - 1) % 3] : what;
      if (width === 'hay') tools.hay(x, z, 20, false);
      else tools[width](x, z, ...(width === what ? more : []));
    }
  }; // the small things of a place, by the value of props
const MEADOW = {
  singles: [
    { files: ['lark1', 'lark2'], every: [8, 20], loud: 0.24 },
    { files: ['sheep1', 'sheep2'], every: [14, 32], loud: 0.26 },
  ],
}; // what one hears in the fields
const EAVES = [0.65, 0.25]; // how far a roof reaches over the side walls: in the village, and in the street
const rise = (length, share) => (5.4 * (share - 4)) / length;
const AREAS = {
  opening: {
    parts: (value, areaParts) => ({
      ground: 'meadow',
      edge: 'field',
      wall: 1.5,
      sound: {
        phrase: 'fields',
        loops: { bees: { seconds: 16, loud: 0.18, at: [[6, 9, 3, 11]] } },
        singles: [...MEADOW.singles, { files: ['mill1'], every: [7, 14], loud: 0.42, from: [7, -18.6], reach: 32 }],
      },
      moves: tools => [
        {
          at: [7, tools.ground(7, -18.6) + 7 - tools.frame.up(0), -15.9],
          parts: () => tools.sails(),
          frame: (group, now, dt, fired, time) => {
            group.rotation.z = time * 0.5;
          },
        },
      ],
    }),
    dress: (tools, entry) => {
      const extra = entry.size - 9;
      for (const right of [-3.4, 3.4]) tools.tower(-10.6 - extra, right, tools.ground(-2, 0), 1.4, 4.6, 2.6);
      {
        const piece = tools.thing(-10.4 - extra, 0, 0, tools.ground(-2, 0) - tools.ground(-10.4 - extra, 0));
        piece('box', [0, 3.9, 0], [0, 0, 0], [1.4, 5, 1.5], 'stone');
        piece('box', [0, 1.6, 0], [0, 0, 0], [0.5, 4.4, 3.6], 'timber');
        for (const share of [0.7, 2.3]) piece('box', [0.28, share, 0], [0, 0, 0], [0.12, 4.2, 0.24], 'iron', TRIM_MATERIAL);
        for (const size of [-1.6, 0, 1.6]) piece('box', [0, 4.95, size], [0, 0, 0], [1.5, 0.8, 0.7], 'stoneLight', TRIM_MATERIAL);
      } // the toll gate behind the start
      tools.sign(4.4 + extra, 5.6, 0, 150);
      tools.cart(-4.4, -5.6 - extra, 28);
      tools.milestone(6.6 + extra, -6, 20);
      small(tools, entry, [['barrel', -3.4, 6.6 + extra]]);
      tools.mill(7, -18.6);
    },
  },
  crossing: {
    parts: () => ({ ground: 'meadow', edge: 'field', wall: 1.5, sound: MEADOW }),
    dress: (tools, entry) => {
      const extra = entry.size - 9;
      tools.hay(-7.2 - extra, -3.7, -80);
      tools.hay(-6 - extra, 4.3, -100);
      tools.flag(...tools.beside(0, 5, 0, 1, 0.8), -90, 5.4);
      small(tools, entry, [['hay', 5.8 + extra, -7.1]]);
    },
  },
  shrine: {
    parts: () => ({ ground: 'meadow', edge: 'field', wall: 1.5, sound: MEADOW }),
    dress: (tools, entry) => {
      const size = entry.size;
      tools.shrine(0, 1.5 - size, 90);
      tools.hay(-0.72 * size, 0.36 * size, -20, false);
      small(tools, entry, [['crate', 4.6, 2.6, 0.9, -20]]);
    },
  },
  bridge: {
    parts: entry => ({
      ground: 'meadow',
      edge: 'cobble',
      wall: 1.7,
      grounds: [{ is: 'slab', x: [-entry.long / 2 - 0.5, entry.long / 2 + 0.5] }],
      sound: {
        loops: {
          stream: {
            seconds: 20,
            loud: 0.28,
            at: [
              [0, -9, 5, 20],
              [0, 0, 5, 20],
              [0, 9, 5, 20],
            ],
          },
        },
      },
    }),
    dress: (tools, entry) => {
      for (const side of [-1, 1]) {
        const piece = tools.thing(0, side * 3.42, 0, -tools.ground(0, side * 3.42) + tools.frame.up(-2.8));
        piece('cylinder', [0, 0, 0], [0, 0, 90], [4.6, 4.6, 0.12], 'dark', { sides: 14, ...TRIM_MATERIAL });
        for (const x of [-1, 1]) {
          const movedX = x * (entry.long / 2 - 0.1);
          tools.lamp(movedX, side * 3.5, tools.frame.up(0.95));
        }
      }
      if (entry.props > 1) small(tools, entry, [['crate', -entry.long / 2 - 1.4, 2.6, 0.8]]);
    },
  },
  camp: {
    parts: ({ size }) => {
      const extra = size - 10;
      return {
        ground: 'meadow',
        edge: 'cobble',
        wall: 2,
        houses: [
          [-8, 15 + extra, -90, 6.4, 5.4, null, 5.1, 3.2, 0],
          [1, 15.4 + extra, -90, 7, 5.6, null, 5.3, 3.4, 0],
          [-5.4, -15 - extra, 90, 6.6, 5.6, null, 5.3, 3.4, 0],
          [3.2, -14.6 - extra, 90, 7, 5.6, null, 5.3, 3.8, 1],
          [9, 15 + extra, -90, 5.6, 5, null, 5.3, 3.4, 0],
        ].map(point => [...point, EAVES[0]]),
        sound: {
          phrase: 'market',
          loops: { torches: { seconds: 20, loud: 0.3, at: [[0, 0, 1.5, 13]] } },
          singles: [
            { files: ['rooster1'], every: [40, 80], loud: 0.26 },
            { files: ['dove1', 'dove2'], every: [9, 22], loud: 0.28 },
          ],
        },
      };
    },
    dress: (tools, entry) => {
      const extra = entry.size - 10;
      tools.gather(0, 0, 1.15);
      for (const [x, z, turn, size, material] of [
        [4.5, 5.7 + extra, -95, 1.8],
        [-4.4, 6.2 + extra, -60, 1.7, 'red'],
        [-3.4, -6.4 - extra, 80, 1.7],
      ].slice(0, entry.huts))
        tools.tent(x, z, turn, size, material);
      tools.rack(-0.9 + (entry.huts > 2 ? 3 : 0), -9.5 - extra, 90);
      tools.cart(5.6 + extra * 0.7, 2.6, -100, false);
      small(tools, entry, [
        ['crate', 4.6, -6.6 - extra, 0.9],
        ['crate', 5.6, -6.2 - extra, 0.7],
      ]);
    },
  },
  street: {
    parts: ({ long: length, crew }) => {
      const scale = length / 22,
        houseAt = (x, z, yaw, width, dep, front) => [x * scale, z, yaw, width, dep, rise(length, x * scale), 5.5, 3.2, front, EAVES[1]];
      return {
        ground: 'cobble',
        edge: 'town',
        wall: 2.8,
        grounds: [{ is: 'cobble', x: [-5, length + 13], z: [-6, 6] }],
        styles: [{ is: 'cobble', x: [-6, 2], z: [-9, 9] }],
        houses: [
          ...(crew > 1 ? [] : [houseAt(11.6, -4.2, 90, 5.6, 5.4, 0)]),
          houseAt(18, -4.2, 90, 6, 5.6, 1),
          ...(crew > 2 ? [] : [houseAt(24.6, -4.2, 90, 5.8, 5.4, 0)]),
          houseAt(11.4, 4.2, -90, 4.6, 5, 0),
        ],
        sound: { phrase: 'market', singles: [{ files: ['dove1', 'dove2'], every: [9, 22], loud: 0.28 }] },
      };
    },
    dress: (tools, entry) => {
      const long = entry.long,
        scale = long / 22,
        x = long - 5;
      tools.sign(2.2, -2.2, 0, 90, -80);
      tools.lamp(-3.6, 3.9);
      tools.flag(...tools.beside(2.6, 2.6, 0.5, 1, 0.5), 200, 4.6, undefined, false);
      tools.gate(6, 0, 0, 3.2, 5.8, 3.2);
      tools.stall(8.5 * scale, 1.7, 180);
      tools.cart(15.6 * scale, -1.5, 12);
      tools.well(21.4 * scale, 1.7);
      for (const ahead of [13 * scale, 25 * scale]) tools.pair(ahead, 0, 0, 1);
      {
        const y = tools.ground(x, 3) - 0.1,
          height = y - tools.ground(x, 4.7);
        for (const right of [-1.8, 0, 1.8])
          tools.thing(x + right, 4.75, 0, tools.frame.up(4) - tools.ground(x + right, 4.75))(
            'box',
            [0, 0, 0],
            [0, 0, 0],
            [0.5, 0.5, 4.4],
            'stoneLight',
            TRIM_MATERIAL,
          );
        const piece = tools.thing(x, 4.62, -90, tools.frame.up(3.4) - tools.ground(x, 4.62));
        piece('box', [0, 0.9, 0], [0, 0, 0], [0.1, 1.5, 2.2], 'banner', TRIM_MATERIAL);
        tools.bell(piece, [0.08, 1, 0], 0.8);
      } // the balcony over the street: a stone front with a banner
      tools.flag(...tools.beside(long + 7.4, -2, 0, -1, 0.7), 0, 4.8, undefined, false);
      tools.bench(long + 6.6, 3, 0);
      if (entry.props > 1) small(tools, entry, [['crate', 3, -3, 0.8]]);
    },
  },
  rampart: {
    parts: () => ({ ground: 'cobble', edge: 'town', wall: 2.8 }),
    dress: (tools, entry) => {
      const scale = entry.long - 22;
      tools.planks([0.3, 3.2], [2.9, 8.2], 8);
      small(tools, entry, [
        ['crate', 7.4, 10.9, 0.7],
        ['barrel', 14.6 + scale * 0.6, 12.2],
      ]);
    },
  },
  tower: {
    parts: () => ({
      ground: 'cobble',
      edge: 'parapet',
      wall: 2.9,
      lows: [
        [
          [18.6, 1.4],
          [13.2, 0],
        ],
      ],
      sound: { phrase: 'tower', singles: [{ files: ['spark1', 'spark2'], every: [8, 17], loud: 0.32 }] },
    }),
    dress: tools => {
      buildTower(tools.world, tools.world.land, false);
    },
  },
  green: {
    parts: () => ({ ground: 'meadow', edge: 'yard', wall: 2.9 }),
    dress: (tools, entry) => {
      if (entry.props > 1)
        small(tools, entry, [
          ['crate', 7, 5, 0.8],
          ['barrel', -2, 4.4],
        ]);
    },
  },
  lists: {
    parts: ({ long: length }) => ({
      ground: 'sand',
      edge: 'yard',
      wall: 3,
      grounds: [{ is: 'sand', x: [-length - 12, length + 12], z: [-13, 8.9] }],
      sound: {
        phrase: 'lists',
        singles: [
          { files: ['banner1', 'banner2'], every: [7, 16], loud: 0.3 },
          { files: ['horse1'], every: [10, 22], loud: 0.36, from: [5, 14], reach: 32 },
        ],
      },
    }),
    dress: (tools, entry) => {
      const extra = entry.long - 12;
      tools.stand(0, -14.6, 90, tools.frame.up(1.2));
      tools.tent(-2.5, 16.2, -90, 2.1);
      tools.tent(5, 16, -90, 2.3, 'red');
      tools.tent(15 + extra, 15.2, -95, 1.9);
      for (const [x, z, yaw] of [
        [-11.4 - extra, 9.2, 95],
        [-4, 9.8, 80],
        [4, 9.4, 100],
        [12 + extra, 8.8, 85],
      ])
        tools.hay(x, z, yaw);
      tools.dummy(-19.6 - extra, 7.4, -30);
      tools.dummy(21.4 + extra, -5.6, 150);
      tools.dummy(-20 - extra, -6.6, 30);
      tools.rack(19.6 + extra, 6.6, -140);
      if (entry.props > 1)
        small(tools, entry, [
          ['crate', -14 - extra, -9.6, 0.8],
          ['barrel', 14 + extra, -9.6],
        ]);
    },
  },
  winding: {
    parts: () => ({ ground: 'cobble', edge: 'castle', wall: 3 }),
    dress: (tools, entry, areaParts) => {
      const wayLine = areaParts.ways[0].p,
        count = wayLine.length,
        way = i => (Math.atan2(wayLine[i + 1][1] - wayLine[i][1], wayLine[i + 1][0] - wayLine[i][0]) * 180) / Math.PI,
        on = (i, row) => [
          wayLine[i][0] + (wayLine[i + 1][0] - wayLine[i][0]) * row,
          wayLine[i][1] + (wayLine[i + 1][1] - wayLine[i][1]) * row,
        ],
        first = entry.route === 'wall' ? 1 : 0;
      tools.gate(...on(first, entry.route === 'wall' ? 0.3 : 0.37), way(first), 3.1, 6, 3.2);
      for (const [i, share] of [[count - 2, 0.5]])
        tools.pair(...on(i, share), -Math.sin((way(i) * Math.PI) / 180), Math.cos((way(i) * Math.PI) / 180));
      if (entry.route === 'wall') tools.tower(13.6, 18.2, tools.frame.up(5.5), 2, 7.5, 4);
      if (entry.props > 1) small(tools, entry, [['crate', ...tools.beside(...on(count - 3, 0.3), 0, 1, -0.9)]]);
    },
  },
  warcamp: {
    parts: ({ size }) => ({
      ground: 'cobble',
      edge: 'castle',
      wall: 3.1,
      houses: [[-1, 17.2 + size - 14, -90, 8.6, 5.6, 0, 5.8, 3.4, 0, EAVES[1]]],
      sound: {
        phrase: 'vow',
        loops: { torches: { seconds: 20, loud: 0.3, at: [[0, 0, 1.5, 14]] } },
        singles: [
          { files: ['smith1', 'smith2'], every: [7, 17], loud: 0.36, from: [-1, 14], reach: 62 },
          { files: ['dove1', 'dove2'], every: [9, 22], loud: 0.28 },
        ],
      },
    }),
    dress: (tools, entry) => {
      const extra = entry.size - 14,
        two = entry.platforms > 1;
      tools.gather(0, 0, 1.5);
      tools.tent(-4.4, -9.2 - extra, 80, 1.8);
      tools.tent(-0.1, -11.8 - extra, 90, 1.9, 'red');
      tools.tent(4.8, -10.4 - extra, 100, 1.7);
      tools.rack(-9.8 - extra, 5.4, -30);
      if (!two) {
        tools.rack(3.2, 12.2 + extra, -75);
        tools.dummy(5, 10.4 + extra, -130);
        tools.dummy(7.4 + extra, 8.4, -140);
      }
      small(tools, entry, [
        ['crate', 8.6 + extra, 4.8, 1, 10],
        ['crate', 9.8 + extra, 4.2, 0.75],
        ['barrel', 8 + extra, 6.2],
        ['barrel', -10 - extra, 2.4],
      ]);
      const y = tools.frame.up(-0.5);
      tools.tower(6.5 + extra * 0.5, 16.3 + extra, y, 2.3, 8.5, 4.6);
      tools.tower(-7.4, 15.6 + extra, y, 1.9, 7.5, 4);
      tools.tower(17.6 + extra, 6.4, y, 1.9, 8, 4.2);
      tools.platform(9, -4, 90, { long: 4, wide: 4, up: entry.up + 0.5, ramp: 5.5 });
      if (two) tools.platform(3, 7.8, 0, { long: 4, wide: 4, up: entry.up + 0.5, ramp: 5.5 });
    },
  },
  hideaway: {
    parts: () => ({
      ground: 'cobble',
      edge: 'castle',
      wall: 3,
      views: [
        [1, -4.5, 6.5],
        [6, -0.5, 4.5],
      ],
      sound: {
        phrase: 'garden',
        loops: { bees: { seconds: 16, loud: 0.18, at: [[-1.6, 2.5, 3, 9]] } },
        singles: [{ files: ['dove1', 'dove2'], every: [9, 22], loud: 0.28 }],
      },
    }),
    dress: (tools, entry) => {
      tools.stone(-1.6, -2.5, 1.5, 0.7);
      {
        const piece = tools.thing(-1.6, -2.5);
        piece('cylinder', [0, 1.3, 0], [0, 0, 0], [0.4, 0.4, 1.6], 'log', { sides: 6 });
        piece('cylinder', [0, 2.6, 0], [0, 0, 0], [2, 1.9, 1.4], 'hedge2', { sides: 7, top: 0.7 });
      }
      for (const [x, z] of [
        [-4.6, 4.9],
        [-2.4, 4],
        [-2.2, 1.7],
      ])
        tools.bed(x, z);
      if (entry.props > 1) small(tools, entry, [['crate', 2, 2, 0.7]]);
    },
  }, // flowers lead there
  stair: {
    parts: () => ({ ground: 'cobble', edge: 'parapet', wall: 0.8 }),
    dress: (tools, entry) => {
      const long = entry.long;
      tools.steps(1.2, long + 0.8, 7.8);
      for (const share of [0.1, 0.45, 0.8])
        for (const side of [-1, 1]) {
          const x = 1 + long * share,
            piece = tools.thing(x, side * 4.5, 0, tools.frame.up(entry.up * share) - tools.ground(x, side * 4.5));
          piece('box', [0, 1.1, 0], [0, 0, 0], [1, 1, 3.6], 'stoneLight');
          piece('box', [0, 3, 0], [0, 0, 0], [1.25, 1.25, 0.25], 'stoneDark', TRIM_MATERIAL);
          tools.flag(x, side * 4.5, 180, 5.4, tools.frame.up(entry.up * share + 3), false);
        }
    },
  },
  launch: {
    parts: (value, areaParts) => ({
      launch: { ...areaParts.launch, fly: 3.4 },
      ground: 'cobble',
      edge: 'parapet',
      wall: 0,
      views: [[15, 7, 5]],
      sound: {
        phrase: 'vow',
        singles: [
          { files: ['banner1', 'banner2'], every: [7, 16], loud: 0.3 },
          { files: ['dove1', 'dove2'], every: [9, 22], loud: 0.28 },
        ],
      },
    }),
    dress: (tools, entry) => {
      const extra = entry.size - 14;
      tools.tent(-5, -10.4 - extra, 60, 1.9);
      tools.rack(6.4, -9.4 - extra, 130);
      small(tools, entry, [
        ['crate', -7.4, 8.8 + extra, 1, 15],
        ['crate', -7.8, 10 + extra, 0.8],
        ['barrel', 3.4, 11.2 + extra],
      ]);
      tools.flinger(8.4, 0, 0);
      tools.heap(7.6, -5.3);
    },
  },
  castle: {
    dress: tools => {
      drawEndzone(tools.world, tools.world.land);
    },
  },
};

export const LEVEL_LOOK = {
  land: townLandFrom,
  lacks: ['caves', 'rocks'],
  things: [townProps],
  paint: PAINT_COLORS,
  areas: AREAS,
  sea: '#6d9a4e',
  river: [
    [-400, 150],
    [-160, 120],
    [-60, 70],
    [40, 62],
    [130, 80],
    [215, 66],
    [262, 48],
    [268, 0],
    [266, -45],
    [215, -70],
    [120, -95],
    [20, -150],
    [-60, -330],
  ],
  haze: ['#7FB2D8', 70, 640],
  floor: '#B79B6C',
  dust: ['#D8D2C2'],
  road: (tools, { p: path }, radius) => {
    for (const torch of radius.torches || []) tools.pair(...placeAlongLine(path, torch));
  },
  // What stands all over the map: the walls and the houses first, then fields, trees and stones on the hill, and what grows in the paving
  // and the meadows.
  scatter: (tools, { land: map, box: [fromX, fromZ, , toZ], solid, wilds, start }) => {
    const { rr: randomIn, R: random, pick, add, ground } = tools,
      far = map.FAR - 38,
      floorAt = map.floorAt;
    buildWalls(tools, map, false);
    map.HOUSES.forEach((unused, count) => tools.house(count));
    const full = [
      ...wilds.map(([x, z, radius]) => [x, z, radius + 0.9]),
      ...map.HOUSES.map(([x, z, yaw, width, depth]) => [
        x - (Math.cos((yaw * Math.PI) / 180) * depth) / 2,
        z - (Math.sin((yaw * Math.PI) / 180) * depth) / 2,
        Math.hypot(width, depth) / 2 + 0.6,
      ]),
      ...solid.filter(spot => floorAt(spot[0], spot[1]).d > 0).map(spot => [spot[0], spot[1], Math.max(spot[2], spot[3] || 0) + 0.5]),
    ];
    const free = (x, z, margin) =>
      floorAt(x, z).d > margin &&
      map.shore(x, z) > 4.4 &&
      (!map.TOWER || map.TOWER.away(x, z) > 16.4) &&
      map.ravine(x, z) > 5 &&
      map.seen(x, z) >= 1 &&
      !full.some(([spotX, spotZ, radius]) => Math.hypot(spotX - x, spotZ - z) < radius + margin * 0.6);

    const [sizeX, sizeZ] = start || [6, 0];
    for (const [first, second, third, fourth] of [
      [12, 44, -24, -11],
      [2, 28, 12, 22],
    ])
      for (let x = sizeX + first; x < sizeX + second; x += 1.15)
        for (let z = sizeZ + third; z < sizeZ + fourth; z += 2.6)
          if (free(x, z, 1.1) && free(x, z + 1.2, 1)) {
            const size = randomIn(0.7, 1);
            add(
              'box',
              [x, ground(x, z + 0.6) + size / 2 - 0.1, z + 0.6],
              [0, randomIn(-4, 4), 0],
              [0.75, 2.3, size],
              random() < 0.5 ? 'wheat' : 'wheat2',
              { trim: true },
            );
          }
    const drop = (count, margin, ahead, start = fromX + 18, end = far) => {
      for (let i = 0, index = 0; i < count && index < count * 40; index++) {
        const x = randomIn(start, end),
          z = randomIn(fromZ + 27, toZ - 12);
        if (free(x, z, margin)) {
          ahead(x, z, i);
          i++;
        }
      }
    };
    drop(26, 2.6, (x, z) => tools.tree(x, z, randomIn(0.7, 1.05)), 50, far);
    drop(10, 3, (x, z) => tools.tree(x, z, randomIn(0.7, 1)), -10, 50);
    drop(26, 1.8, (x, z) => tools.rock(x, z, randomIn(0.6, 1.6)));
    drop(60, 1.5, (x, z) => {
      for (let i = 0; i < 3; i++)
        add(
          'box',
          [x + randomIn(-0.4, 0.4), ground(x, z) + 0.15, z + randomIn(-0.4, 0.4)],
          [0, randomIn(0, 90), 0],
          [0.17, 0.17, 0.4],
          pick(['flower', 'flower2', 'white']),
          TRIM_MATERIAL,
        );
    });
    // cobbles that stand out of the paving, and tufts in the meadow
    const plank = (x, z) => map.DECKS.some(deck => Math.hypot(x - deck.at[0], z - deck.at[1]) < deck.long / 2 + deck.ramp + 0.6);
    for (let i = 0; i < 620; i++) {
      const x = randomIn(fromX + 26, map.FAR - 13),
        z = randomIn(fromZ + 32, toZ - 34),
        ahead = floorAt(x, z);
      if (ahead.d > -0.35 || ahead.kind === 'hall' || map.doorway(x, z) < 1.3 || map.TOWER?.away(x, z) < 19 || plank(x, z)) continue;
      const on = map.paving(x, z, ahead);
      if (
        on === 'sand' ||
        solid.some(([spotX, spotZ, radius, right]) => Math.hypot(x - spotX, z - spotZ) < Math.max(radius, right || 0) + 0.5)
      )
        continue;
      const y = ground(x, z);
      if (on !== 'meadow' && on !== 'dirt')
        add(
          'box',
          [x, y, z],
          [0, randomIn(0, 90), 0],
          [randomIn(0.4, 0.8), randomIn(0.35, 0.6), 0.09],
          pick(['cobbleA', 'cobbleB', 'stoneWarm']),
          TRIM_MATERIAL,
        );
      else if (on === 'meadow')
        for (let index = 0; index < 3; index++)
          add(
            'cone',
            [x + randomIn(-0.15, 0.15), y + 0.12, z + randomIn(-0.15, 0.15)],
            [randomIn(-18, 18), randomIn(0, 360), 0],
            [0.12, 0.12, 0.34],
            'hedge2',
            { sides: 4, ...TRIM_MATERIAL },
          );
    }
  },
  // Far away: the trees on the town's hill and on the plain, hills and clouds.
  far: ({ add, tree, R: random, rr: randomIn, land: map }) => {
    const [endX, endZ] = map.BOSS.at,
      town = (x, z) => Math.hypot((x - 337) / (x > 337 ? 86 : 57), z / 48) * 50;
    for (let i = 0, tools = 0; i < 54 && tools < 2000; tools++) {
      const angle = randomIn(0, 360) * DEGREE,
        scale = randomIn(0.8, 0.95),
        x = 337 + Math.cos(angle) * 57 * scale,
        z = Math.sin(angle) * 48 * scale;
      if (Math.hypot(x - endX, z - endZ) < 40 || (x > endX + 44 && Math.abs(z) < 24) || (x < 300 && Math.abs(z) < 6)) continue;
      tree(x, z, randomIn(0.9, 1.4));
      i++;
    }
    for (let i = 0, tools = 0; i < 150 && tools < 4000; tools++) {
      const angle = randomIn(0, 360) * DEGREE,
        size = randomIn(70, 330),
        x = 170 + Math.cos(angle) * size * 1.25,
        z = Math.sin(angle) * size;
      if (map.shore(x, z) > -9 || town(x, z) < 64 || (x > -40 && x < 300 && Math.abs(Math.abs(z) - 72) < 22) || (x > 255 && x < 285))
        continue;
      const scale = randomIn(1.4, 2.6);
      add(
        'cone',
        [x, map.LOW + 2.4 * scale, z],
        [0, randomIn(0, 60), 0],
        [2.8 * scale, 2.8 * scale, 5 * scale],
        random() < 0.5 ? 'pine' : 'leaves',
        { sides: 7, castShadow: false, trim: true },
      );
      i++;
    }
    for (const [x, z, radius, height, material] of [
      [60, -300, 70, 40, 'far'],
      [210, -360, 95, 58, 'far2'],
      [430, -230, 80, 46, 'far'],
      [560, 60, 90, 64, 'far2'],
      [400, 300, 85, 44, 'far'],
      [120, 330, 90, 52, 'far2'],
      [-160, 240, 70, 40, 'far'],
      [-240, -60, 80, 56, 'far2'],
      [-90, -240, 60, 34, 'far'],
    ]) {
      add('cone', [x, map.LOW + height * 0.45, z], [0, x % 50, 0], [radius * 2.6, radius * 2.4, height], material, {
        sides: 8,
        castShadow: false,
      });
      add(
        'cone',
        [x + radius * 0.9, map.LOW + height * 0.3, z + radius * 0.3],
        [0, x % 70, 0],
        [radius * 1.8, radius * 1.7, height * 0.66],
        material,
        { sides: 7, castShadow: false },
      );
    }
    for (const [x, z, y, scale] of [
      [80, -260, 105, 1],
      [260, -300, 130, 1.3],
      [470, -120, 120, 1.2],
      [480, 140, 140, 1.4],
      [300, 290, 110, 1.1],
      [60, 280, 125, 1.2],
      [-170, 150, 110, 1],
      [-190, -130, 130, 1.3],
      [420, -10, 170, 1],
    ])
      for (let i = 0; i < 5; i++)
        add(
          'box',
          [x + (i - 2) * 13 * scale, y + (i % 2) * 4 * scale, z + randomIn(-6, 6)],
          [0, randomIn(-8, 8), 0],
          [randomIn(18, 26) * scale, randomIn(12, 18) * scale, randomIn(5, 9) * scale],
          i % 2 ? 'cloud' : 'cloud2',
          { castShadow: false },
        );
  },
};
