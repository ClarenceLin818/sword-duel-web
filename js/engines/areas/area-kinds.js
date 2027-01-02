// The kinds of areas that Clarence marked on Orc Canyon (30 Dec 2026) and Kingsbell Road (31 Dec 2026) and allowed on other maps too. An
// area here is a layout and a kind of encounter. What it looks like comes from the map's look (orc-props.js for the orcs), and who stands
// there from the map, so the same camp can be one of orcs or of peasants.
// How to describe a kind: area.js. free: what Clarence said may change besides the values in may: place (it can stand elsewhere), many
// (more than one on a map), skip (it can be left out). What isn't there doesn't move, comes once, and is always there.
// base in may is how it is on Orc Canyon. props: 1 is what stands there today, 2 and 3 are other small things on the same places.
// Every look has to know these words: gather (what a group stands around: a fire, a shrine, a cart), idol, hut, rack, logs, post, crate,
// barrel, bones, head, pike, gate, banner, rock, boulder, dead, torch, pair (two torches, one on each side of a way), platform, ribs,
// stakes, planks, steps, sign, stone, icicle, flinger, flingerArm, heap.
import { defineAreaKind } from './area.js';
import { placeInTower, flightsOf, isWallFree, TOWER_SIZES } from './area-tower.js';
const DEGREE = Math.PI / 180,
  PROPS = { least: 1, most: 3, base: 1 },
  ease = share => {
    share = Math.min(1, Math.max(0, share));
    return share * share * (3 - 2 * share);
  },
  lerp = (from, to, share) => from + (to - from) * share;
const SMALL = ['crate', 'barrel', 'bones'],
  small = (tools, values, list) => {
    for (const [what, x, z, ...more] of list) {
      const index = SMALL.indexOf(what),
        word = values.props > 1 && index >= 0 ? SMALL[(index + values.props - 1) % 3] : what;
      tools[word](x, z, ...(word === what ? more : []));
    }
  }; // the small things of a place, by the value of props
const crewOf = (count, list) => list.slice(0, count).map((spot, i) => ({ id: spot.id || `one ${i + 1}`, fits: ['small'], ...spot }));

// Where one begins: open ground with a way out, and nobody near. (Dry Ford)
defineAreaKind('opening', {
  name: 'The start',
  may: { size: { least: 8, most: 12, base: 9 }, props: PROPS },
  free: {},
  keeps: [['nobody waits there', parts => !parts.spots]],
  build: ({ size: radius }) => ({
    pads: [[0, 0, radius]],
    start: [0, 0],
    doors: { out: { at: [radius - 1, 0], out: 0, w: 4 } },
    wall: 3.4,
    dress: (tools, values) => {
      tools.ribs(10, 0, 0, 4, 5.2, 6.4);
      for (const [x, z, size] of [
        [-9, -8, 2.2],
        [-4, 8.5, 1.7],
        [-10, 6, 1.4],
      ])
        tools.rock(x, z, size, undefined, undefined, false);
      small(tools, values, [
        ['bones', 3, -6],
        ['bones', -4, 5.5],
      ]);
      tools.head(4.5, 6.6, 205, 1.9, 0.75);
    },
  }),
});

// One guard, or a few, who walk to and fro across the way, with something to hide behind in front of them. (Sentry crossing)
defineAreaKind('crossing', {
  name: 'Guarded crossing',
  may: { size: { least: 8, most: 11, base: 9 }, crew: { least: 1, most: 3, base: 1 }, props: PROPS },
  free: { place: true, many: true },
  keeps: [['somebody walks across the way', parts => parts.spots.some(spot => spot.patrol)]],
  build: ({ size: radius, crew }) => ({
    pads: [[0, 0, radius - 0.4]],
    doors: {
      in: { at: [1.4 - radius, 0], out: 180, w: 4 },
      out: { at: [radius - 1.4, 0], out: 0, w: 3.2 },
      side: { at: [radius - 2.4, -2.6], out: -64, w: 2.4 },
    },
    spots: crewOf(
      crew,
      [0, 3, -3].map((x, i) => ({
        id: `guard ${i + 1}`,
        patrol:
          i % 2
            ? [
                [x, radius - 3],
                [x, 3 - radius],
              ]
            : [
                [x, 2 - radius],
                [x, radius - 2],
              ],
        kind: 'orcclub',
      })),
    ),
    dress: (tools, values) => {
      tools.boulder(-6.5, 3.6, 2.1, 2.7);
      tools.boulder(-5.5, -4, 2, 2.6);
      tools.banner(...tools.beside(0, -6, 0.2, -1, 0.5), 90, 5.2);
      small(tools, values, [
        ['bones', 5, 7.6],
        ['bones', -4, -8],
      ]);
    },
  }),
});

// Two who talk to each other in front of something they worship, off the way. (Totem camp)
defineAreaKind('shrine', {
  name: 'Shrine beside the way',
  may: { size: { least: 6, most: 8, base: 6 }, crew: { least: 1, most: 4, base: 2 }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [['they stand in front of what they worship', parts => parts.spots.every(spot => spot.at[1] > -2)]],
  build: ({ size: radius, crew }) => ({
    pads: [[0, 0, radius]],
    rims: [[0, 180, 360, 2.8]],
    edges: [0],
    doors: { in: { at: [-0.66 * radius, 0.66 * radius], out: 135, w: 2.4 } },
    anchors: [],
    spots: crewOf(crew, [
      { at: [-1.5, 0], face: [1.5, 0], kind: 'orcaxe' },
      { at: [1.5, 0], face: [-1.5, 0], kind: 'orcclub' },
      { at: [-3, -1.4], face: [0, -3.6], kind: 'orcclub' },
      { at: [3, -1.4], face: [0, -3.6], kind: 'orcaxe' },
    ]),
    dress: (tools, values) => {
      tools.idol(0, 2.4 - radius, 90);
      if (values.props > 1)
        small(tools, values, [
          ['crate', -radius + 1.6, -1.6, 0.8],
          ['barrel', radius - 1.4, -1.4],
        ]);
      tools.boulder(-4.4, 2.4, 1.7, 2.3);
    },
  }),
});

// A small camp: a group round something, a fence behind them, the way right through. (Skinners' fire)
defineAreaKind('camp', {
  name: 'Small camp',
  may: { size: { least: 8, most: 11, base: 9 }, crew: { least: 1, most: 5, base: 3 }, huts: { least: 0, most: 3, base: 1 }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [
    ['they gather round something in the middle', parts => parts.fires.length === 1 && Math.hypot(...parts.fires[0].at) < 1],
    ['everybody looks at it', parts => parts.spots.every(spot => spot.face && Math.hypot(...spot.face) < 1)],
  ],
  build: ({ size: radius, crew }) => ({
    pads: [[0, 0, radius]],
    rims: [
      [0, 20, 160, 3.2],
      [0, 200, 340, 3],
    ],
    edges: [0],
    doors: { in: { at: [0.8 - radius, -2.9], out: 199, w: 3.2 }, out: { at: [radius - 1.8, -3.6], out: -27, w: 3.2 } },
    fires: [{ at: [0, 0], name: 'Small camp' }],
    spots: crewOf(
      crew,
      [
        { at: [-3, -1.5], kind: 'orcclub' },
        { at: [-3, 1.5], kind: 'orcaxe' },
        { at: [radius - 1, 0], kind: 'orcclub' },
        { at: [1, 3.4], kind: 'orcaxe' },
        { at: [1.4, -3.4], kind: 'orcclub' },
      ].map(spot => ({ ...spot, face: [0, 0] })),
    ),
    dress: (tools, values) => {
      const extra = values.size - 9;
      tools.gather(0, 0, 1.15);
      for (const [x, z, yaw] of [
        [3.6, 6.6 + extra, -105],
        [-3, 6.8 + extra, -80],
        [1, -6.8 - extra, 95],
      ].slice(0, values.huts))
        tools.hut(x, z, yaw, 1.9);
      tools.rack(-6.4 - extra, 5.2, 35);
      tools.rack(-3.8, -6.4 - extra, -20);
      if (values.huts < 3) tools.rack(5.4, -6.6 - extra, 20, 'arms');
      small(tools, values, [
        ['crate', -6.8 - extra, 2.8, 0.8],
        ['barrel', 7.2 + extra * 0.6, 5.6],
      ]);
    },
  }),
});

// A narrow climb with cover, under somebody with something to throw. It ends on a lookout, from where a ledge goes out over the place
// behind it: whoever is down there can be jumped at from above. (The Gullet)
defineAreaKind('gorge', {
  name: 'Climb under fire',
  needs: 'rocks',
  may: { long: { least: 19, most: 30, base: 22 }, crew: { least: 1, most: 2, base: 1 }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [
    ['somebody who throws stands above the way', parts => parts.spots.every(spot => spot.fits.includes('thrower'))],
    ['there is cover on the way', (parts, values) => values.long >= 19],
  ],
  build: ({ long: length, crew }) => {
    const x = Math.round(length * 0.82),
      top = length + 8.6;
    return {
      pads: [[0, 0, 5], [x, -7, 2.2, 6], [top, 0, 4, 6], ...(crew > 1 ? [[x - 6, 8.6, 2.2, 5.4]] : [])],
      ways: [
        {
          kind: 'main',
          w: 3,
          p: [
            [4, 0, 0],
            [length + 4, 0, 5.4],
            [length + 6, 0, 6],
            [length + 9, 0, 6],
            [top + 3.8, 0, 6],
          ],
        },
        {
          kind: 'ledge',
          w: 1.15,
          p: [
            [top + 0.2, -2, 6],
            [top + 4.9, -6.4, 6.4],
            [top + 11.2, -7.4, 6.8],
          ],
        },
      ],
      doors: {
        in: { at: [-3.6, 1.8], out: 153, w: 3.2 },
        ledge: { at: [0, -3.4], out: -90, w: 1.25 },
        over: { at: [top, -3.2], y: 6, out: -90, w: 1.25 },
        stand: { at: [x + 1.5, -7.4], y: 6, out: -15, w: 1.5 },
        out: { at: [top + 3.4, 0], y: 6, out: 0, w: 3 },
      },
      wall: 7,
      views: [
        [x - 3, -6.5, 6],
        [x + 7, -7, 6.5],
        [x - 8, -7.5, 5],
        [top + 5.9, -3, 4],
        [top + 10.4, -5, 5],
        [top + 5.9, 5, 4],
      ],
      spots: crewOf(
        crew,
        [
          { id: 'above', at: [x, -7], face: [x - 10, 0], kind: 'troll' },
          { id: 'across', at: [x - 6, 8.6], face: [x - 14, 0], kind: 'troll' },
        ].map(spot => ({ ...spot, fits: ['thrower'], high: true })),
      ),
      dress: (tools, values) => {
        tools.gate(6.2, 0, 0, 3.1, 6.6);
        tools.boulder(9.6, 1.4, 1.9, 2.5);
        tools.boulder(x - 1.6, -0.9, 1.9, 2.5);
        tools.boulder(length + 1, 1.3, 1.8, 2.4);
        tools.stakes(x, -4.6, 90, 5);
        tools.pike(x - 2.6, -9, 130, 3, 0.75);
        tools.pike(4.6, -4.6, 150, 3, 0.7);
        tools.sign(-1.8, -4.4, -90);
        tools.banner(...tools.beside(top + 0.4, 1, 0, 1, 0.4), 180, 4.6);
        tools.rock(top + 4, -3.6, 1, 0.7);
        for (const place of [4.4, 12.6, length - 2, length + 5]) tools.pair(place, 0, 0, 1);
        if (values.props > 1)
          small(tools, values, [
            ['crate', 2.6, 3.6, 0.8],
            ['barrel', top - 1.6, 2.6],
          ]);
      },
    };
  },
});

// A narrow path along the rock, round behind whoever stands above a climb: it passes over their head, so that they can be jumped at from
// there. Its other ways lead to where they stand and further off. (Goat ledge)
defineAreaKind('ledge', {
  name: 'Ledge round the back',
  may: { wide: { of: ['narrow', 'wide'], base: 'narrow' }, props: PROPS },
  free: { place: true, many: true, skip: true },
  pairs: 'gorge',
  keeps: [
    ['it is higher than where it ends', parts => Math.max(...parts.ways[0].p.map(point => point[2])) > parts.ways[0].p.at(-1)[2] + 1],
  ],
  build: ({ wide }) => {
    const width = wide === 'wide' ? 1.6 : 1.25,
      line = [
        [0, 0, 0],
        [3, -5.5, 2.4],
        [13, -8.6, 6.4],
        [18, -7.4, 8],
        [22, -7.6, 7.4],
        [26, -10.5, 6],
        [30.6, -4.4, 6],
      ];
    return {
      ways: [{ kind: 'ledge', w: width, p: line }],
      ropes: [[0, { from: 2, to: 6, gaps: [[18, -6.4, 3.1]] }]],
      wall: 8,
      doors: {
        in: { at: [0, 0], out: 90, w: width },
        out: { at: [30.6, -4.4], y: 6, out: 88, w: width },
        side: { at: [26, -10.5], y: 6, out: -63, w: 1.9 },
        stand: { at: [25.6, -9.8], y: 6, out: 112, w: 1.5 },
      },
      dress: (tools, values) => {
        tools.planks(line[0], [2.6, -4.8], 9);
        if (values.props > 1) small(tools, values, [['bones', 12.6, -9.2]]);
      },
    };
  },
});

// A cave with the strongest on this side of the map in it, who guard a chest. Where a map has a mini-boss, he lives here. (Troll den)
defineAreaKind('lair', {
  name: 'Lair with a chest',
  needs: 'caves',
  may: { size: { least: 90, most: 115, base: 100 }, crew: { least: 1, most: 3, base: 2 }, props: PROPS },
  free: { place: true },
  keeps: [
    ['a chest stands in it', parts => parts.chests.length === 1],
    ['somebody guards it', parts => parts.spots.length > 0],
  ],
  build: ({ size, crew }) => {
    const scale = size / 100;
    return {
      ways: [
        {
          kind: 'side',
          w: 1.9,
          p: [
            [-7 * scale, 8.9 * scale, 0],
            [-4.8 * scale, 6 * scale, 0],
          ],
        },
      ],
      caves: [
        {
          mid: [0, 0],
          wide: 15.2 * scale,
          deep: 11.4 * scale,
          floor: 0,
          wall: 3,
          high: 7.2,
          top: 10,
          door: { a: 128.2, half: 11.5 / scale, high: 4.4 },
          shelf: (x, z) => 0.9 * ease((x * 0.64 - z * 0.77 + 0.4) / 3),
        },
      ],
      doors: { in: { at: [-7.2 * scale, 9.2 * scale], out: 128, w: 1.9 } },
      spots: crewOf(
        crew,
        [
          { id: 'before the chest', at: [3 * scale, -3 * scale], kind: 'troll' },
          { id: 'beside the chest', at: [8 * scale, 0], kind: 'troll' },
          { id: 'at the door', at: [1, 3.4 * scale], kind: 'troll' },
        ].map(spot => ({ ...spot, face: [-7.5, 9.5], fits: ['big', 'thrower', 'mini'] })),
      ),
      chests: [{ tier: 1, at: [6.6 * scale, -4.6 * scale], face: [0, 2], r: 0.55, size: [1.25, 0.78, 0.86] }],
      dress: (tools, values) => {
        const doorAngle = 128.2,
          cos = Math.cos(doorAngle * DEGREE),
          sin = Math.sin(doorAngle * DEGREE),
          threshold = 13.2 * scale;
        for (const side of [-1, 1]) {
          tools.pike(cos * threshold - sin * side * 2.7, sin * threshold + cos * side * 2.7, doorAngle, 3.4, 0.9);
          const bearing = doorAngle * DEGREE + side * 0.42;
          tools.torch(Math.cos(bearing) * 8.6 * scale, Math.sin(bearing) * 8.6 * scale, 2);
        }
        for (const [x, z, width, height] of [
          [-3.6, 2.6, 1.3, 2.6],
          [0.6, 4.4, 1.4, 3],
          [-3.4, -2.6, 1.3, 2.8],
          [1.4, 0.8, 1.1, 2.4],
        ])
          if (Math.hypot(x - 1, z - 3.4 * scale) > 1.8 || crew < 3) tools.stone(x * scale, z * scale, width, height);
        for (const [x, z, height] of [
          [-6, 1, 1.8],
          [3, 3, 2],
          [5, -4, 1.5],
          [-1.5, -4.5, 1.7],
          [9, 2, 1.4],
        ])
          tools.icicle(x * scale, z * scale, height, 7.2 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x / 12, z / 8.4) * 0.8) ** 4)));
        tools.torch(10.4 * scale, -2.2 * scale, 1.9);
        tools.torch(1.6 * scale, -6.6 * scale, 1.9);
        small(tools, values, [
          ['bones', -2, 0],
          ['bones', 4.5 * scale, 2.4 * scale],
          ['bones', 6 * scale, -1.6 * scale],
        ]);
      },
    };
  },
});

// Open ground where one very big enemy walks to and fro. (The Yard)
defineAreaKind('yard', {
  name: 'Ground of a big one',
  may: { size: { least: 11, most: 14, base: 12 }, props: PROPS },
  free: { place: true, many: true },
  keeps: [
    ['one very big enemy is there and nobody else', parts => parts.spots.length === 1 && parts.spots[0].fits[0] === 'big'],
    ['he has room to walk', parts => parts.pads[0][2] >= 11],
  ],
  build: ({ size: radius }) => ({
    pads: [[0, 0, radius]],
    rims: [[0, -104, -30, 3.4]],
    edges: [0],
    doors: { in: { at: [0.6 - radius, -1.8], out: 190, w: 3 }, out: { at: [radius - 1, 1], out: 5, w: 3 } },
    wall: 6.6,
    spots: [
      {
        id: 'the big one',
        patrol: [
          [-5.2, -7],
          [7, 0],
        ],
        fits: ['big'],
        kind: 'bullhorn',
      },
    ],
    dress: (tools, values) => {
      const extra = radius - 12;
      tools.post(-1.6, -9 - extra, 70);
      tools.post(2, -9.6 - extra, 90);
      tools.post(5.4, -8.6 - extra, 110);
      tools.rack(8.6 + extra, -6.6, 150, 'arms');
      tools.logs(-6.4, 7.2 + extra, 65);
      tools.logs(0.4, 8.2 + extra, 90);
      tools.logs(7, 7 + extra, 110);
      tools.head(-10.2 - extra, -5.2, -20, 1.6, 0.65);
      if (values.props > 1)
        small(tools, values, [
          ['crate', 4, 8.6 + extra, 0.8],
          ['barrel', -3.4, 8.8 + extra],
        ]);
    },
  }),
});

// A steep way up in bends, without anybody. (Switchback)
const ROUTES = {
  bend: [
    [0, 0, 0],
    [5.4, 3, 1.2],
    [8.4, -14, 4.2],
    [13.9, -15, 5.6],
    [18.4, -10, 7],
  ],
  zigzag: [
    [0, 0, 0],
    [6.4, 4, 1.5],
    [8, -5, 3.4],
    [3, -12, 4.6],
    [12, -15.5, 5.9],
    [18.4, -10, 7],
  ],
  sweep: [
    [0, 0, 0],
    [3.6, -7, 1.8],
    [6.4, -15, 3.8],
    [14, -18.6, 5.6],
    [18.4, -10, 7],
  ],
  wall: [
    [0, 0, 0],
    [2, 0, 0],
    [7, -1, 1.4],
    [11.5, 12.5, 5],
    [16.5, 12.5, 6.4],
    [20.5, 8, 7],
  ],
}; // wall: up through a town's wall, as on Kingsbell Road

defineAreaKind('winding', {
  name: 'Winding way up',
  may: { route: { of: Object.keys(ROUTES), base: 'bend' }, props: PROPS },
  free: { place: true, many: true },
  keeps: [
    ['it goes up', parts => parts.ways[0].p.at(-1)[2] > 5],
    ['it bends', parts => parts.ways[0].p.length >= 5],
  ],
  build: ({ route }) => {
    const line = ROUTES[route],
      count = line.length;
    return {
      ways: [{ kind: 'main', w: 3, p: line }],
      doors: {
        in: { at: [0, 0], out: 180, w: 3 },
        out: {
          at: line.at(-1).slice(0, 2),
          y: 7,
          out: Math.atan2(line[count - 1][1] - line[count - 2][1], line[count - 1][0] - line[count - 2][0]) / DEGREE,
          w: 3,
        },
      },
      wall: 6.6,
      dress: (tools, values) => {
        const way = i => Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]) / DEGREE,
          on = (i, share) => [lerp(line[i][0], line[i + 1][0], share), lerp(line[i][1], line[i + 1][1], share)];
        tools.gate(...on(0, 0.37), way(0), 3.1, 6.2);
        for (const [i, share] of [
          [0, 0.8],
          [1, 0.6],
          [count - 2, 0.6],
        ])
          tools.pair(...on(i, share), -Math.sin(way(i) * DEGREE), Math.cos(way(i) * DEGREE));
        tools.pike(...tools.beside(...on(count - 3, 0.4), -1, -0.6, 0.5), 20, 3.4, 0.9);
        if (route === 'bend') tools.dead(12.4, -3, 4.4);
        if (values.props > 1) small(tools, values, [['bones', ...tools.beside(...on(1, 0.3), 1, 0, 0.3)]]);
      },
    };
  },
});

// The great camp: a crowd round something big, a lane behind the huts to get past them unseen, and somebody who throws on a platform, from
// which one can jump at those below. (War camp)
defineAreaKind('warcamp', {
  name: 'Great camp',
  may: {
    size: { least: 12, most: 15, base: 13 },
    crew: { least: 2, most: 5, base: 3 },
    up: { least: 2, most: 3, base: 2 },
    platforms: { least: 1, most: 2, base: 1 },
    props: PROPS,
  },
  free: { place: true, many: true },
  keeps: [
    ['they gather round something in the middle', parts => parts.fires.length === 1 && Math.hypot(...parts.fires[0].at) < 1],
    ['there is a way past behind the huts', parts => parts.ways.some(way => way.kind === 'lane')],
    ['somebody watches from the platform', parts => parts.spots.some(spot => spot.id === 'lookout')],
  ],
  build: ({ size: radius, crew, up, platforms }) => {
    const extra = radius - 13,
      two = platforms > 1;
    return {
      // the second platform stands across from the first, with its own thrower
      pads: [
        [0, 0, radius],
        [8.5, -13 - extra, 3.2],
      ],
      rims: [
        [0, -175, -60, 3.6],
        [0, 30, 150, 3.4],
      ],
      edges: [0],
      decks: [
        { at: [9, -4], turn: 90, long: 4, wide: 4, up: up + 0.5, ramp: 5.5 },
        ...(two ? [{ at: [3, 7.8], turn: 0, long: 4, wide: 4, up: up + 0.5, ramp: 5.5 }] : []),
      ],
      ways: [
        {
          kind: 'lane',
          w: 1.7,
          p: [
            [-12 - extra, -9, -0.4],
            [-8.6, -11.9 - extra, 0],
            [-3.5, -13.6 - extra, 0],
            [4, -14.6 - extra, 0],
            [8.5, -13 - extra, 0],
          ],
        },
        {
          kind: 'side',
          w: 1.8,
          p: [
            [9, -13 - extra, 0],
            [9, -6, 0],
          ],
        },
      ],
      wall: 6.4,
      doors: {
        in: { at: [-10.4 - extra, -5.2], out: 208, w: 3 },
        out: { at: [radius - 1, 0], out: 0, w: 4 },
        back: { at: [9.9, -15.1 - extra], out: -56, w: 1.3 },
      },
      fires: [{ at: [0, 0], name: 'Great camp' }],
      spots: [
        ...crewOf(
          crew,
          [
            { at: [-3, 0], kind: 'orcaxe' },
            { at: [1.5, 2.6], kind: 'orcclub' },
            { at: [1.5, -2.6], kind: 'orcaxe' },
            { at: [-1.6, 3.2], kind: 'orcclub' },
            { at: [3.4, 0], kind: 'orcclub' },
          ].map(spot => ({ ...spot, face: [0, 0] })),
        ),
        { id: 'lookout', at: [9, -4], face: [0, 0], fits: ['thrower'], kind: 'troll' },
        ...(two ? [{ id: 'second lookout', at: [3, 7.8], face: [0, 0], fits: ['thrower'], kind: 'troll' }] : []),
      ],
      dress: (tools, values) => {
        tools.gather(0, 0, 1.6);
        tools.hut(-7.4, -7.8 - extra, 40, 1.9);
        tools.hut(-1.8, -9.7 - extra, 80, 2);
        tools.hut(3.8, -9.4 - extra, 100, 1.7);
        tools.rack(-9.4 - extra, 5.4, -12);
        if (!two) tools.rack(0, 10.6 + extra, -90, 'arms');
        small(tools, values, [
          ...(two
            ? []
            : [
                ['crate', 4.6, 9.6 + extra],
                ['crate', 5.7, 9 + extra, 0.75],
                ['barrel', 3.4, 10.6 + extra],
              ]),
          ['barrel', 8.4, 7],
          ['bones', 6.4, -15 - extra],
          ['bones', 9.4, -15.6 - extra],
        ]);
        tools.banner(-10.8 - extra, -4.6, 0, 5.4);
        tools.torch(-11 - extra, 4.6);
        tools.torch(11.4 + extra, 5.9);
        tools.platform(9, -4, 90, { long: 4, wide: 4, up: up + 0.5, ramp: 5.5 });
        if (two) tools.platform(3, 7.8, 0, { long: 4, wide: 4, up: up + 0.5, ramp: 5.5 });
      },
    };
  },
});

// A small place nobody sees from the way, with a chest. (Secret ledge)
defineAreaKind('hideaway', {
  name: 'Hidden chest',
  may: { size: { least: 4, most: 6, base: 4 }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [
    ['a chest stands there', parts => parts.chests.length === 1],
    ['nobody guards it', parts => !parts.spots],
  ],
  build: ({ size: radius }) => ({
    pads: [[0, 0, radius]],
    flats: [[-9, -1.5, 5.5]],
    views: [[-8.5, -1.5, 7]],
    wall: 6,
    doors: { in: { at: [-0.5 * radius, 0.8 * radius], out: 122, w: 1.3 } },
    chests: [{ tier: 1, small: true, at: [1.1, -1.4], face: [-3.5, 4], r: 0.45, size: [0.9, 0.6, 0.62] }],
    dress: (tools, values) => {
      tools.pike(2.5, 1.6, 150, 2.6, 0.7);
      if (values.props > 1) small(tools, values, [['bones', -1, -2.6]]);
    },
  }),
});

// A wide straight stair under three gates: the last climb. (Tusk Stair)
defineAreaKind('stair', {
  name: 'The great stair',
  may: { long: { least: 9, most: 15, base: 11 }, up: { least: 4, most: 5, base: 4 }, props: PROPS },
  free: {},
  keeps: [['it goes up to what takes one to the boss', parts => parts.ways[0].p.at(-1)[2] >= 4]],
  build: ({ long: length, up }) => ({
    ways: [
      {
        kind: 'main',
        w: 4,
        p: [
          [0, 0, 0],
          [1, 0, 0],
          [length + 1, 0, up],
          [length + 2, 0, up],
        ],
      },
    ],
    doors: { in: { at: [0, 0], out: 180, w: 4 }, out: { at: [length + 2, 0], y: up, out: 0, w: 4 } },
    wall: 4.8,
    dress: (tools, values) => {
      tools.steps(1.2, length + 0.8, 7.4);
      for (const share of [0.18, 0.57, 0.95]) tools.gate(length * share, 0, 0, 4.2, 7.6);
      for (const side of [-1, 1]) tools.boulder(length * 0.77, side * 5.8, 1.8, 2.2);
      if (values.props > 1)
        small(tools, values, [
          ['crate', 1.4, 4.8, 0.8],
          ['barrel', 1.6, -4.8],
        ]);
    },
  }),
});

// The end of the way on foot, guarded, with what throws one to the boss. It throws along x. (Catapult terrace)
const ARM = { x: 8.9, y: 2.1, long: 4.4, up: 1.75 },
  swing = time => ease((time - 0.62) / 0.28) * (1 - ease((time - 1.8) / 1.6));
defineAreaKind('launch', {
  name: 'What takes one to the boss',
  may: { size: { least: 12, most: 14, base: 12 }, crew: { least: 1, most: 4, base: 2 }, props: PROPS },
  free: {},
  keeps: [
    ['it takes one to the boss', parts => !!parts.launch],
    ['a big one guards it', parts => parts.spots.some(spot => spot.fits[0] === 'big')],
  ],
  build: ({ size: radius, crew }) => ({
    pads: [[0, 0, radius]],
    rims: [
      [0, -160, -25, 3.6],
      [0, 25, 160, 3.6],
    ],
    edges: [0],
    doors: { in: { at: [1 - radius, 0], out: 180, w: 4 } },
    views: [
      [17, 0, 13],
      [14, -10, 8],
      [14, 10, 8],
    ],
    wall: 3.6,
    spots: [
      {
        id: 'the guard',
        patrol: [
          [-5, -5],
          [5, 3],
        ],
        fits: ['big'],
        kind: 'bullhorn',
      },
      ...crewOf(crew, [
        { at: [-2, 7], face: [1, 7], kind: 'orcclub' },
        { at: [1, 7], face: [-2, 7], kind: 'orcaxe' },
        { at: [-1, -7], face: [2, -7], kind: 'orcaxe' },
        { at: [2, -7], face: [-1, -7], kind: 'orcclub' },
      ]),
    ],
    // Climbing in, so many seconds after it began, from a place in the world: first into the cup, then up with the arm. swing: how far the
    // arm
    // has come up, from 0 to 1.
    launch: {
      at: [9, 0],
      r: 5,
      mouth: [9.75, 7.75, 0],
      load: 0.9,
      fly: 3.2,
      pull: 11,
      swing,
      ride: (time, [x, y, z], put) => {
        const share = ease(time / 0.4),
          climbed = ease((time - 0.62) / 0.28),
          angle = climbed * ARM.up,
          [armX, armY, armZ] = put(ARM.x - Math.cos(angle) * ARM.long, ARM.y + Math.sin(angle) * ARM.long + 0.4, 0);
        return [lerp(x, armX, share), lerp(y, armY, share) + Math.sin(share * Math.PI) * 1.6 * (1 - climbed), lerp(z, armZ, share)];
      },
    },
    dress: (tools, values) => {
      small(tools, values, [
        ['crate', -0.5, 9.4, 1.1, 12],
        ['crate', -2.6, 9.8, 0.9],
        ['barrel', -3.8, 9.2],
      ]);
      tools.rack(-7.4, 8, -35, 'arms');
      tools.hut(-2.4, -9.6 - (radius - 12), 75, 1.9);
      for (const side of [-1, 1]) {
        tools.banner(5.8, side * 10.8, 180 - side * 20, 6);
        tools.torch(9.6, side * 6.2);
      }
      tools.logs(4.4, 8.6, 120);
      tools.pair(-6, 0, 0, 1);
      tools.flinger(8.4, 0, 0);
    },
    moves: tools => [
      {
        at: [ARM.x, ARM.y, 0],
        parts: () => tools.flingerArm(),
        frame: (group, now) => {
          group.rotation.z = now.ride < 0 ? 0 : -swing(now.ride) * ARM.up;
        },
      },
    ],
  }),
});

// ---------- the kinds that Clarence marked on Kingsbell Road ----------
// Their words, besides those above: stall, cart, well, tent, hay, dummy, lamp, stand (seats for those who watch), tree, bed (flowers).

// A bridge over running water. Clarence: "Variations could have an enemy guarding the bridge standing in the middle or enemies guarding
// either side of the bridge or an enemy patrolling the bridge". (Brook bridge)
defineAreaKind('bridge', {
  name: 'Bridge',
  may: { long: { least: 9, most: 13, base: 9 }, guard: { of: ['nobody', 'middle', 'ends', 'patrol'], base: 'nobody' }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [['water runs under it', parts => parts.brooks.length === 1]],
  build: ({ long: length, guard }) => {
    const half = length / 2,
      one = spot => [{ fits: ['small'], kind: 'orcclub', ...spot }];
    return {
      ways: [
        {
          kind: 'main',
          w: 3.2,
          p: [
            [-half, 0, 0],
            [half, 0, 0],
          ],
        },
      ],
      brooks: [{ at: [0, 0], y: -3.9 }],
      doors: { in: { at: [-half, 0], out: 180, w: 3.2 }, out: { at: [half, 0], out: 0, w: 3.2 } },
      wall: 1.7,
      spots:
        guard === 'middle'
          ? one({ id: 'on the bridge', at: [0, 0], face: [-half - 4, 0] })
          : guard === 'patrol'
            ? one({
                id: 'on the bridge',
                patrol: [
                  [1 - half, 0],
                  [half - 1, 0],
                ],
              })
            : guard === 'ends'
              ? [
                  ...one({ id: 'at the near end', at: [0.8 - half, 1.5], face: [-half - 6, 0] }),
                  ...one({ id: 'at the far end', at: [half - 0.8, -1.5], face: [-half - 6, 0] }),
                ]
              : [],
      dress: tools => {
        for (const x of [-half, half]) tools.pair(x, 0, 0, 1);
      },
    };
  },
});

// A street that climbs between houses, with cover, under somebody who throws from a balcony. Clarence: "Variations could change the number
// and position of ranged enemies". crew: 1 on the right, 2 also one on the left further down, 3 also one at the top. Turned the other way
// round (flip) they stand on the other sides. (Steep street)
defineAreaKind('street', {
  name: 'Street under fire',
  may: { long: { least: 20, most: 28, base: 22 }, crew: { least: 1, most: 3, base: 1 }, props: PROPS },
  free: { place: true, many: true, skip: true },
  keeps: [
    [
      'somebody who throws stands above the way',
      parts => parts.spots.length > 0 && parts.spots.every(spot => spot.fits.includes('thrower')),
    ],
  ],
  build: ({ long: length, crew }) => {
    const x = length - 5,
      top = length + 8.5,
      rise = distance => (5.4 * (distance - 4)) / length;
    return {
      pads: [
        [0, 0, 5],
        [top, 0, 4.2, 6],
        [x, 7.4, 2.3, 6],
        ...(crew > 1 ? [[9.6, -7.2, 2.2, rise(9.6) + 3]] : []),
        ...(crew > 2 ? [[x + 7, -7.4, 2.2, 7.2]] : []),
      ],
      ways: [
        {
          kind: 'main',
          w: 3.2,
          p: [
            [0, 0, 0],
            [4, 0, 0],
            [length + 4, 0, 5.4],
            [length + 6, 0, 6],
            [top + 3.1, 0, 6],
          ],
        },
      ],
      doors: {
        in: { at: [-3.6, 0], out: 180, w: 3.2 },
        ramp: { at: [0, 3], out: 90, w: 1.4 },
        stand: { at: [x, 8.6], y: 6, out: 90, w: 1.4, high: true },
        over: { at: [top, 3], y: 6, out: 90, w: 1.4 },
        out: { at: [top + 3, 0], y: 6, out: 0, w: 3.2 },
      },
      wall: 3,
      views: [
        [x, 4.4, 3.2],
        [top + 4.3, 4.6, 3.6],
        [top + 4.3, -4.8, 3.6],
      ],
      spots: [
        { id: 'on the balcony', at: [x - 0.4, 6], face: [7, 0] },
        ...(crew > 1 ? [{ id: 'across the street', at: [9.6, -6.4], face: [2, 0] }] : []),
        ...(crew > 2 ? [{ id: 'at the top', at: [x + 7, -6.6], face: [x - 4, 0] }] : []),
      ].map(spot => ({ ...spot, fits: ['thrower'], kind: 'troll', high: true })),
      dress: (tools, values) => {
        tools.gate(6, 0, 0, 3.1, 6.4);
        tools.boulder(9.6, 1.6, 1.8, 2.4);
        tools.boulder(15.6, -1.5, 1.8, 2.4);
        tools.boulder(21, 1.6, 1.8, 2.4);
        for (const place of [13, length + 3]) tools.pair(place, 0, 0, 1);
        if (values.props > 1)
          small(tools, values, [
            ['crate', 3, 3.6, 0.8],
            ['barrel', top + 1, 2.8],
          ]);
      },
    };
  },
});

// A narrow way up behind the houses, level with whoever throws from the balcony: one path leads to their back. (Rampart walk)
defineAreaKind('rampart', {
  name: 'Way round behind the houses',
  may: { long: { least: 20, most: 28, base: 22 }, wide: { of: ['narrow', 'wide'], base: 'narrow' }, props: PROPS },
  free: { place: true, many: true, skip: true },
  pairs: 'street',
  keeps: [
    ['it climbs', parts => parts.ways[0].p.at(-1)[2] >= 6],
    ['a path leads to the balcony', parts => !!parts.doors.stand],
  ],
  build: ({ long: length, wide }) => {
    const width = wide === 'wide' ? 1.8 : 1.4,
      extra = length - 22,
      line = [
        [0, 0, 0],
        [0, 3, 0],
        [3, 8.5, 2.2],
        [13 + extra * 0.6, 11.4, 4.9],
        [18.6 + extra, 9.6, 6],
        [22.4 + extra, 9.6, 6],
        [26.4 + extra, 12.6, 6],
        [30.3 + extra, 7, 6],
        [30.5 + extra, 0, 6],
      ];
    return {
      ways: [{ kind: 'ledge', w: width, p: line }],
      wall: 3,
      lows: [
        [
          [30.6 + extra, 0],
          [30.3 + extra, 7],
          [26.4 + extra, 12.6],
        ],
        [
          [26.4 + extra, 12.6],
          [22.4 + extra, 9.6],
          [20.6 + extra, 9.6],
        ],
      ],
      doors: {
        in: { at: [0, 0], out: -90, w: width },
        stand: { at: [17.6 + extra, 9.6], y: 6, out: -90, w: 1.4 },
        side: { at: [26.4 + extra, 12.6], y: 6, out: 70, w: 1.9 },
        out: { at: [30.5 + extra, 0], y: 6, out: -90, w: width },
      },
      dress: (tools, values) => {
        tools.planks([0, 3.4], [2.6, 8], 8);
        small(tools, values, [
          ['crate', 7.4, 10.9, 0.7],
          ['barrel', 14.6 + extra, 12.2],
        ]);
      },
    };
  },
});

// The wizards' tower: round rooms above each other with stairs along the wall, and on the roof the mini-boss, who guards a chest. One can
// jump off the roof. Clarence, 31 Dec 2026: its place, the number of floors, who is in it and the small things may change, its size may
// not. The door looks along x. crew: at most so many in each room, and one less on the ground floor. (The Wizards' tower)
// What stands in the rooms: 0 the library on the ground, 1 the study, 2 the star room, which is always the highest; more floors are studies
// and libraries in turn.
export const roomOnFloor = (storey, floors) =>
  storey === 0 ? 'library' : storey === floors - 1 ? 'stars' : ['study', 'library'][(storey - 1) % 2];
const WAIT = {
  library: [
    [180, 5.5],
    [280, 6],
    [60, 3],
  ],
  study: [
    [300, 6.5],
    [20, 5],
    [150, 3.4],
  ],
  stars: [
    [125, 6],
    [205, 6.5],
    [45, 5.5],
  ],
};

defineAreaKind('tower', {
  name: "The wizards' tower",
  needs: 'storeys',
  sided: true,
  may: { floors: { least: TOWER_SIZES.least, most: TOWER_SIZES.most, base: 3 }, crew: { least: 1, most: 3, base: 2 }, props: PROPS },
  free: { place: true },
  keeps: [
    [
      'a mini-boss guards a chest on the roof',
      (parts, values) =>
        parts.chests.length === 1 &&
        parts.chests[0].up === values.floors &&
        parts.spots.some(spot => spot.fits[0] === 'mini' && spot.up === values.floors),
    ],
    [
      'somebody waits in every room',
      (parts, values) => [...Array(values.floors)].every((_, storey) => parts.spots.some(spot => (spot.up || 0) === storey)),
    ],
    ['one gets off the roof by jumping', parts => !!parts.tower],
  ],
  build: ({ floors: storeys, crew }) => {
    const at = (deg, radius) => placeInTower(0, deg, radius),
      flights = flightsOf(storeys),
      spot = (storey, i) => {
        const room = roomOnFloor(storey, storeys),
          [degrees, radius] = WAIT[room][i],
          from = storey ? flights[storey - 1] + TOWER_SIZES.stairs.arc : 0;
        return {
          id: `storey ${storey}, ${i + 1}`,
          at: at(degrees, radius),
          face: at(from, storey ? 11 : 12),
          up: storey,
          fits: ['small', 'thrower'],
          kind: room === 'study' && i === 0 ? 'orcclub' : 'troll',
        };
      };
    return {
      tower: { mid: [0, 0], floors: storeys },
      doors: { in: { at: at(0, 13.4), out: 0, w: 1.9 } },
      wall: 3,
      chests: [{ tier: 1, at: at(85, 11), face: [0, 0], up: storeys, r: 0.55, size: [1.25, 0.78, 0.86] }],
      spots: [
        ...[...Array(storeys)].flatMap((_, storey) => [...Array(Math.max(1, storey ? crew : crew - 1))].map((_, i) => spot(storey, i))),
        {
          id: 'on the roof',
          at: at(85, 5.5),
          face: at(flights[storeys - 1] + TOWER_SIZES.stairs.arc, 11),
          up: storeys,
          fits: ['mini'],
          kind: 'chieftain',
        },
      ],
    };
  },
});

// Level ground at the foot of something high, where one lands who jumps off. It opens on to what lies beside it. (Tower green)
defineAreaKind('green', {
  name: 'Where one lands',
  may: { size: { least: 4, most: 6, base: 5 }, props: PROPS },
  free: {},
  pairs: 'tower',
  keeps: [['nobody waits there', parts => !parts.spots]],
  build: ({ size: radius }) => ({
    pads: [
      [-6, -1, radius - 0.4, 0],
      [-1.5, 2, radius, 0],
      [4.5, 3.5, radius + 0.6, 0],
      [0.5, -3, radius - 0.5, -0.3],
    ],
    doors: { out: { at: [0.5, -radius - 0.5], y: -0.3, out: -90, w: 4 } },
    wall: 2.4,
    dress: (tools, values) => {
      if (values.props > 1)
        small(tools, values, [
          ['crate', 4.5, 4.6, 0.8],
          ['barrel', -2, 3.4],
        ]);
    },
  }),
});

// A long yard where one of the biggest rides or walks to and fro. Clarence: "have it that this area is not restricted to 1 specific enemy,
// however it should remain an area for the tank class". (Jousting yard)
defineAreaKind('lists', {
  name: 'Yard of a big one',
  may: { long: { least: 10, most: 16, base: 12 }, props: PROPS },
  free: { place: true, many: true },
  keeps: [
    ['one of the biggest is there and nobody else', parts => parts.spots.length === 1 && parts.spots[0].fits[0] === 'big'],
    ['there is room to ride', parts => parts.ways[0].w >= 12],
  ],
  build: ({ long: length }) => ({
    ways: [
      {
        kind: 'yard',
        w: 12,
        p: [
          [-length, 0, 0],
          [length, 0, 0],
        ],
      },
    ],
    doors: {
      in: { at: [-length - 9, 0.8], out: 172, w: 3.2 },
      out: { at: [length + 9, 0], out: 0, w: 3.2 },
      green: { at: [-length - 4.4, 8.4], out: 90, w: 4 },
    },
    wall: 3,
    spots: [
      {
        id: 'the big one',
        patrol: [
          [-length - 2, 0],
          [length + 2, 0],
        ],
        fits: ['big'],
        kind: 'bullhorn',
      },
    ],
    dress: (tools, values) => {
      for (const x of [-9, 0, 9]) tools.logs(x, 9.4, 90);
      tools.post(-length - 7, 6.4, -30);
      tools.post(length + 8.4, -5.2, 150);
      tools.post(-length - 8, -5.6, 30);
      tools.rack(length + 7, 6, -140, 'arms');
      if (values.props > 1)
        small(tools, values, [
          ['crate', -length - 4, -8.6, 0.8],
          ['barrel', length + 4, -8.8],
        ]);
    },
  }),
});
