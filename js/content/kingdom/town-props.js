// The things of a kingdom's look: Kingsbell Road and whatever map looks like it. What the words mean: area-props.js. The orcs' words are
// here too (gather, idol, hut, boulder, head and so on), so that every kind of area can be built in this look.
// Pieces can carry: trim: too small or too thin to hide anybody, over: not drawn between the camera and the player, floor: drawn with the
// floor, tag: which thing it belongs to, for tools/kingdom-clips.mjs.
const DEGREE = Math.PI / 180;
// Their colours, on top of those of the arena (data/arenas/kingdom/).
export const PAINT_COLORS = {
  stoneWarm: { hex: '#8D877C' },
  stoneMid: { hex: '#7B7A7C' },
  rockA: { hex: '#7D7B78' },
  rockB: { hex: '#64636A' },
  hedge: { hex: '#4C7A3C' },
  hedge2: { hex: '#5A8A45' },
  wheat: { hex: '#D9B553' },
  wheat2: { hex: '#C79F43' },
  hay: { hex: '#DDBB5E' },
  hay2: { hex: '#C9A246' },
  white: { hex: '#EFE7D6' },
  plank: { hex: '#8A6748' },
  plank2: { hex: '#6F5138' },
  iron: { hex: '#565A66' },
  steel: { hex: '#C9CDD6' },
  red: { hex: '#A8443A' },
  water: { hex: '#3F8FBF' },
  cloud: { hex: '#EAF3FA', unlit: true },
  cloud2: { hex: '#D5E6F3', unlit: true },
  far: { hex: '#6FA0A8', unlit: true },
  far2: { hex: '#7FB0BD', unlit: true },
  ash: { hex: '#4A4550' },
  flame: { hex: '#FF8A2B', unlit: true },
  flameCore: { hex: '#FFE27A', unlit: true },
  book1: { hex: '#7E3B3B' },
  book2: { hex: '#3E6B57' },
  orb: { hex: '#8FD8FF', unlit: true },
  rug: { hex: '#6B2F4E' },
  royal: { hex: '#B3202E' },
  royal2: { hex: '#83172A' },
  navy: { hex: '#1F3172' },
  oak: { hex: '#3A2419' },
  boards: { hex: '#79573C', texture: { pattern: 'planks', px: 128, cmPerTile: 320, strength: 0.07 } },
  beams: { hex: '#5A4030' },
  oak2: { hex: '#4E3223' },
  marble: { hex: '#F1E6CE' },
  marble2: { hex: '#D9BE8A' },
  brass: { hex: '#D99A1F' },
  glint: { hex: '#FFE48A' },
  bright: { hex: '#FFC93C' },
  plate: { hex: '#F4F0E6' },
  bread: { hex: '#D69A54' },
  crust: { hex: '#A5652F' },
  cheese: { hex: '#F6C945' },
  apple: { hex: '#D23B34' },
  pear: { hex: '#8DB53C' },
  grape: { hex: '#70418F' },
  ham: { hex: '#C9624E' },
  wine: { hex: '#5E1530' },
  pine: { hex: '#3F6B3A' },
  rope: { hex: '#D3B27E' },
  flower: { hex: '#E9786B' },
  flower2: { hex: '#F2D35B' },
  log: { hex: '#5B4030' },
};
export const TRIM_MATERIAL = { trim: true, castShadow: false };
const PLACED = {
  tower: -1,
  flag: 2,
  lamp: -1,
  crate: 3,
  barrel: -1,
  hay: 2,
  cart: 2,
  stall: 2,
  tent: 2,
  rack: 2,
  dummy: 2,
  rock: -1,
  tree: -1,
  gate: 2,
  well: -1,
  stand: 2,
  mill: -1,
  shrine: 2,
  bed: -1,
  bench: 2,
  bones: -1,
  boulder: -1,
  gather: -1,
  idol: 2,
  hut: 2,
  logs: 2,
  post: 2,
  ribs: 2,
  head: 2,
  pike: 2,
  banner: 2,
  platform: 2,
  stakes: 2,
  stone: -1,
  icicle: -1,
  flinger: 2,
  heap: -1,
  torch: -1,
  shrub: -1,
  dead: -1,
}; // those that are placed by x and z, and which of their words is a turn

export const townProps = tools => {
  const { ground, floorAt, land, on, beam, R: random, rr: randomIn, pick, solid, add: raw } = tools,
    wilds = [];
  let tag,
    up = 0; // wilds: what stands on the hill beside the ways: [x, z, radius, height of its top]. up: the storey of a tower
  const add = (shape, at, turn, size, mat, options) => raw(shape, at, turn, size, mat, tag ? { tag, ...options } : options),
    thing = ([x, y, z], yaw) => {
      const cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE);
      return (shape, [ahead, up, right], [pitch, width, length], size, mat, options) =>
        add(
          shape,
          [x + ahead * cos - right * sin, y + up, z + ahead * sin + right * cos],
          [pitch, yaw + width, length],
          size,
          mat,
          options,
        );
    };
  const block = (x, z, right) => {
      solid.push(up ? [x, z, right, null, 0, up] : [x, z, right]);
      tag = undefined;
    },
    wallOff = (x, z, halfLong, halfWide, yaw) => {
      solid.push(up ? [x, z, halfLong, halfWide, yaw, up] : [x, z, halfLong, halfWide, yaw]);
      tag = undefined;
    };
  const level = height => {
      up = height;
    },
    named = name => {
      tag = name + ' ' + ++things;
    };
  const beside = (x, z, offX, offZ, margin = 0.3) => {
    const distance = Math.hypot(offX, offZ);
    for (let i = 0; i < 120; i++) {
      if (floorAt(x, z).d > margin) break;
      x += (offX / distance) * 0.12;
      z += (offZ / distance) * 0.12;
    }
    return [x, z];
  };
  // No loose thing may reach into a wall: it is moved away from the edge, to whichever side it stands on, until its whole outline is clear
  // of the wall. foot: the outline as [ahead, to the right], or a radius. Its pieces carry its name, for tools/kingdom-clips.mjs.
  let things = 0;
  const ROOM = 0.15,
    BACK = 0.88,
    settle = (name, x, z, yaw, foot) => {
      tag = name + ' ' + ++things;
      if (typeof foot === 'number') {
        const right = foot;
        foot = [...Array(12)].map((unused, i) => [Math.cos(i * 30 * DEGREE) * right, Math.sin(i * 30 * DEGREE) * right]);
      }
      const cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE),
        out = floorAt(x, z).d > 0;
      for (let index = 0; index < 200; index++) {
        let worst = 0,
          at = null;
        for (const [ahead, right] of foot) {
          const movedX = x + ahead * cos - right * sin,
            movedZ = z + ahead * sin + right * cos,
            offRoad = floorAt(movedX, movedZ).d,
            over = out ? BACK - offRoad : offRoad + ROOM;
          if (over > worst) {
            worst = over;
            at = [movedX, movedZ];
          }
        }
        if (!at) break;
        const gap = 0.05,
          [placeX, placeZ] = at,
          offRoad = floorAt(placeX + gap, placeZ).d - floorAt(placeX - gap, placeZ).d,
          nextOffRoad = floorAt(placeX, placeZ + gap).d - floorAt(placeX, placeZ - gap).d,
          distance = Math.hypot(offRoad, nextOffRoad) || 1,
          scale = ((out ? 1 : -1) * Math.min(0.1, worst + 0.005)) / distance;
        x += offRoad * scale;
        z += nextOffRoad * scale;
      }
      return [x, z];
    };
  const flames = ([x, y, z], scale) => {
    const chance = random(),
      moving = lean => ({ sides: 5, castShadow: false, trim: true, motion: { kind: 'flame', phase: (chance + lean) % 1, base: y * 100 } });
    for (const [ahead, right, width, height, material, lean] of [
      [0, 0, 0.7, 1.35, 'flame', 0],
      [-0.1, 0.12, 0.42, 0.95, 'flameCore', 0.3],
      [0.18, -0.2, 0.44, 0.9, 'flame', 0.6],
    ])
      add(
        'cone',
        [x + ahead * scale, y + (height * scale) / 2, z + right * scale],
        [0, lean * 90, 0],
        [width * scale, width * scale, height * scale],
        material,
        moving(lean),
      );
  };
  function fire([x, y, z], scale) {
    add('cylinder', [x, y + 0.04, z], [0, 0, 0], [1.7 * scale, 1.7 * scale, 0.12], 'ash', TRIM_MATERIAL);
    for (let i = 0; i < 10; i++)
      add(
        'box',
        [x + Math.cos(i * 36 * DEGREE) * 0.85 * scale, y + 0.14 * scale, z + Math.sin(i * 36 * DEGREE) * 0.85 * scale],
        [0, i * 36 + randomIn(-9, 9), 0],
        [0.34 * scale, 0.44 * scale, randomIn(0.3, 0.46) * scale],
        i % 3 ? 'stoneDark' : 'stoneLight',
        TRIM_MATERIAL,
      );
    for (let i = 0; i < 6; i++)
      add(
        'box',
        [x + Math.cos(i * 60 * DEGREE) * 0.3 * scale, y + 0.34 * scale, z + Math.sin(i * 60 * DEGREE) * 0.3 * scale],
        [-50, i * 60, 0],
        [1.15 * scale, 0.2 * scale, 0.2 * scale],
        i % 2 ? 'plank' : 'log',
        TRIM_MATERIAL,
      );
    flames([x, y + 0.2 * scale, z], 1.25 * scale);
    flames([x + 0.2 * scale, y + 0.15 * scale, z - 0.25 * scale], 0.8 * scale);
    block(x, z, 0.9 * scale);
  }
  // A small iron fire pot on three feet, with glowing coals and a fire in it. It stands on [x,y,z].
  const brazier = ([x, y, z], scale) => {
    for (let i = 0; i < 3; i++) {
      const halfLong = i * 120 + 30;
      add(
        'box',
        [x + Math.cos(halfLong * DEGREE) * 0.42 * scale, y + 0.2 * scale, z + Math.sin(halfLong * DEGREE) * 0.42 * scale],
        [0, halfLong, 0],
        [0.15 * scale, 0.15 * scale, 0.42 * scale],
        'iron',
        TRIM_MATERIAL,
      );
    }
    add('cone', [x, y + 0.42 * scale, z], [180, 0, 0], [0.95 * scale, 0.95 * scale, 0.5 * scale], 'iron', { sides: 8, ...TRIM_MATERIAL });
    add('cylinder', [x, y + 0.62 * scale, z], [0, 0, 0], [1.1 * scale, 1.1 * scale, 0.42 * scale], 'dark', { sides: 8, ...TRIM_MATERIAL });
    add('cylinder', [x, y + 0.84 * scale, z], [0, 0, 0], [1.26 * scale, 1.26 * scale, 0.12 * scale], 'iron', {
      sides: 8,
      ...TRIM_MATERIAL,
    });
    add('cylinder', [x, y + 0.9 * scale, z], [0, 0, 0], [1 * scale, 1 * scale, 0.06 * scale], 'ash', { sides: 8, ...TRIM_MATERIAL });
    for (let i = 0; i < 5; i++)
      add(
        'box',
        [x + Math.cos(i * 72 * DEGREE) * 0.3 * scale, y + 0.95 * scale, z + Math.sin(i * 72 * DEGREE) * 0.3 * scale],
        [0, i * 40, 0],
        [0.2 * scale, 0.2 * scale, 0.14 * scale],
        i % 2 ? 'flame' : 'log',
        TRIM_MATERIAL,
      );
    flames([x, y + 0.92 * scale, z], scale);
  };
  const tower = (x, z, y, right, height, roofHeight, material = 'stone') => {
    wilds.push([x, z, right * 1.15, y + height + 1]);
    add('cylinder', [x, y + height / 2 - 1.5, z], [0, 15, 0], [2 * right, 2 * right, height + 3], material, { sides: 10 });
    add('cylinder', [x, y + height + 0.5, z], [0, 15, 0], [2.4 * right, 2.4 * right, 1.1], 'stoneLight', { sides: 10 });
    add('cone', [x, y + height + 1 + roofHeight / 2, z], [0, 15, 0], [2.7 * right, 2.7 * right, roofHeight], 'roof', { sides: 10 });
    add('cylinder', [x, y + height + 1.1 + roofHeight, z], [0, 0, 0], [0.3, 0.3, 0.9], 'gold', { sides: 6, trim: true });
    for (const halfLong of [40, 130, 220, 310])
      add(
        'box',
        [x + Math.cos(halfLong * DEGREE) * right * 0.97, y + height * 0.66, z + Math.sin(halfLong * DEGREE) * right * 0.97],
        [0, halfLong, 0],
        [0.2, 0.4, 1.1],
        'window',
        TRIM_MATERIAL,
      );
  };
  const flag = (x, z, yaw, height = 5, y = ground(x, z), stop = true) => {
    const tools = thing([x, y, z], yaw);
    tools('cylinder', [0, height / 2 - 0.3, 0], [0, 0, 0], [0.2, 0.2, height + 0.6], 'plank2', { sides: 6, trim: true });
    tools('cone', [0, height + 0.25, 0], [0, 0, 0], [0.3, 0.3, 0.5], 'gold', { sides: 6, trim: true });
    tools('box', [0.1, height - 0.2, 0], [0, 0, 0], [0.12, 1.5, 0.12], 'plank2', TRIM_MATERIAL);
    tools('box', [0.12, height - 1.4, 0], [0, 0, 0], [0.07, 1.25, 2.3], 'banner', { trim: true });
    bell(tools, [0.18, height - 1.3, 0], 0.55);
    if (stop) block(x, z, 0.16);
  };
  // The sign of the kingdom, a golden bell
  function bell(tools, [ahead, up, right], scale) {
    tools('box', [ahead, up, right], [0, 0, 0], [0.05, 0.72 * scale, 0.8 * scale], 'gold', TRIM_MATERIAL);
    tools('box', [ahead, up - 0.42 * scale, right], [0, 0, 0], [0.05, 1.05 * scale, 0.18 * scale], 'gold', TRIM_MATERIAL);
    tools('box', [ahead, up + 0.5 * scale, right], [0, 0, 0], [0.05, 0.3 * scale, 0.24 * scale], 'gold', TRIM_MATERIAL);
  }
  const lamp = (x, z, y = ground(x, z)) => {
    add('box', [x, y + 1.4, z], [0, 0, 0], [0.17, 0.17, 3.2], 'dark', TRIM_MATERIAL);
    add('box', [x, y + 3.2, z], [0, 0, 0], [0.44, 0.44, 0.5], 'window', TRIM_MATERIAL);
    add('box', [x, y + 3.5, z], [0, 0, 0], [0.6, 0.6, 0.16], 'dark', TRIM_MATERIAL);
    if (floorAt(x, z).d < 0) block(x, z, 0.12);
  };
  const crate = (x, z, width = 0.9, yaw = randomIn(0, 90)) => {
    [x, z] = settle('crate', x, z, yaw, [
      [width * 0.53, width * 0.53],
      [width * 0.53, -width * 0.53],
      [-width * 0.53, width * 0.53],
      [-width * 0.53, -width * 0.53],
    ]);
    const tools = thing(on(x, z), yaw);
    tools('box', [0, width / 2, 0], [0, 0, 0], [width, width, width], 'plank');
    for (const up of [0.12, 0.88])
      tools('box', [0, width * up, 0], [0, 0, 0], [width * 1.06, width * 1.06, width * 0.14], 'plank2', TRIM_MATERIAL);
    wallOff(x, z, width / 2, width / 2, yaw);
  };
  const barrel = (x, z) => {
    [x, z] = settle('barrel', x, z, 0, 0.48);
    const tools = thing(on(x, z), randomIn(0, 60));
    tools('cylinder', [0, 0.55, 0], [0, 0, 0], [0.85, 0.85, 1.1], 'plank', { sides: 9 });
    for (const up of [0.25, 0.85]) tools('cylinder', [0, up, 0], [0, 0, 0], [0.92, 0.92, 0.12], 'iron', { sides: 9, ...TRIM_MATERIAL });
    block(x, z, 0.44);
  };
  const hay = (x, z, yaw = 0, big = true) => {
    const long = big ? 1.5 : 0.64;
    [x, z] = settle('hay', x, z, yaw, [
      [0.84, long],
      [0.84, -long],
      [-0.84, long],
      [-0.84, -long],
    ]);
    const tools = thing(on(x, z), yaw);
    for (const [ahead, up, right] of big
      ? [
          [0, 0.6, -0.85],
          [0, 0.6, 0.85],
          [0, 1.7, 0],
        ]
      : [[0, 0.6, 0]]) {
      tools('cylinder', [ahead, up, right], [90, 0, 0], [1.25, 1.25, 1.6], random() < 0.5 ? 'hay' : 'hay2', { sides: 9 });
      for (const side of [-1, 1])
        tools('cylinder', [ahead + side * 0.81, up, right], [90, 0, 0], [0.7, 0.7, 0.04], 'hay2', { sides: 9, ...TRIM_MATERIAL });
    }
    wallOff(x, z, 0.8, big ? 1.45 : 0.6, yaw);
  };
  const cart = (x, z, yaw, load = true) => {
    [x, z] = settle('cart', x, z, yaw, [
      [-1.28, 1.03],
      [-1.28, -1.03],
      [1.28, 1.03],
      [1.28, -1.03],
      [2.72, 0.56],
      [2.72, -0.56],
    ]);
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.95, 0], [0, 0, 0], [2.5, 1.5, 0.16], 'plank');
    for (const side of [-1, 1]) {
      tools('box', [0, 1.28, side * 0.75], [0, 0, 0], [2.5, 0.1, 0.55], 'plank2');
      tools('cylinder', [0.1, 0.6, side * 0.9], [0, 0, 90], [1.25, 1.25, 0.14], 'plank2', { sides: 10 });
      tools('cylinder', [0.1, 0.6, side * 0.98], [0, 0, 90], [0.4, 0.4, 0.06], 'iron', { sides: 8, ...TRIM_MATERIAL });
      tools('box', [1.9, 0.75, side * 0.5], [-12, 0, 0], [1.6, 0.1, 0.1], 'plank2', TRIM_MATERIAL);
    }
    if (load) {
      tools('cylinder', [-0.4, 1.65, 0], [0, 0, 90], [1.1, 1.1, 1.3], 'hay', { sides: 9 });
      tools('box', [0.65, 1.5, 0.1], [0, 12, 0], [0.8, 0.8, 0.9], 'plank');
      tools('box', [-0.2, 2.2, 0], [0, 20, 0], [0.8, 0.9, 0.5], 'hay2');
    }
    wallOff(x, z, 1.3, 0.95, yaw);
  };
  const stall = (x, z, yaw, material = 'banner') => {
    [x, z] = settle('stall', x, z, yaw, [
      [1, 1.32],
      [1, -1.32],
      [-1, 1.32],
      [-1, -1.32],
    ]);
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.5, 0], [0, 0, 0], [0.9, 2.3, 1], 'plank');
    tools('box', [0, 1.04, 0], [0, 0, 0], [1.1, 2.5, 0.1], 'plank2', TRIM_MATERIAL);
    for (const side of [-1, 1])
      for (const ahead of [-0.75, 0.6]) tools('box', [ahead, 1.2, side * 1.15], [0, 0, 0], [0.12, 0.12, 2.4], 'plank2', TRIM_MATERIAL);
    for (let i = 0; i < 5; i++) tools('box', [-0.05, 2.45, -1.04 + i * 0.52], [14, 0, 0], [1.9, 0.52, 0.1], i % 2 ? 'white' : material);
    tools('box', [-0.6, 1.4, 0], [0, 0, 0], [0.08, 2.2, 1.9], 'plank2');
    for (let i = 0; i < 4; i++)
      tools('cylinder', [randomIn(-0.2, 0.25), 1.2, -0.8 + i * 0.5], [0, 0, 0], [0.36, 0.36, 0.3], pick(['flower', 'flower2', 'hedge2']), {
        sides: 7,
        ...TRIM_MATERIAL,
      });
    wallOff(x, z, 0.62, 1.2, yaw);
  };
  // A round tent with a pointed roof, in the kingdom's colours
  const tent = (x, z, yaw, right = 1.9, material = 'banner') => {
    [x, z] = settle('tent', x, z, yaw, 1.16 * right);
    const tools = thing(on(x, z), yaw),
      height = right * 1.05;
    for (let i = 0; i < 10; i++) {
      const halfLong = i * 36;
      tools(
        'box',
        [Math.cos(halfLong * DEGREE) * right * 0.93, height / 2 - 0.1, Math.sin(halfLong * DEGREE) * right * 0.93],
        [0, halfLong, 0],
        [0.12, right * 0.64, height + 0.2],
        i % 2 ? 'white' : material,
        i ? {} : {},
      );
    }
    tools('cylinder', [0, height + 0.12, 0], [0, 18, 0], [2.25 * right, 2.25 * right, 0.26], 'gold', { sides: 10, ...TRIM_MATERIAL });
    tools('cone', [0, height + (0.95 * right) / 1.6 + 0.2, 0], [0, 18, 0], [2.3 * right, 2.3 * right, right * 1.25], material, {
      sides: 10,
    });
    tools('cylinder', [0, height + right * 1.25 + 0.3, 0], [0, 0, 0], [0.1, 0.1, 0.9], 'plank2', { sides: 5, ...TRIM_MATERIAL });
    tools('box', [0.3, height + right * 1.25 + 0.6, 0], [0, 0, 0], [0.6, 0.04, 0.34], 'gold', TRIM_MATERIAL);
    tools('box', [right * 0.96, height * 0.44, 0], [0, 0, 0], [0.1, 0.9, height * 0.86], 'dark', TRIM_MATERIAL);
    block(x, z, right);
  };
  const rack = (x, z, yaw) => {
    [x, z] = settle('rack', x, z, yaw, [
      [0.28, 1.2],
      [0.28, -1.2],
      [-0.28, 1.2],
      [-0.28, -1.2],
    ]);
    const tools = thing(on(x, z), yaw);
    for (const side of [-1, 1]) tools('box', [0, 0.75, side * 1.1], [0, 0, 0], [0.5, 0.14, 1.5], 'plank2');
    for (const up of [0.6, 1.35]) tools('box', [0, up, 0], [0, 0, 0], [0.12, 2.3, 0.12], 'plank', TRIM_MATERIAL);
    for (let i = 0; i < 4; i++) {
      const right = -0.75 + i * 0.5;
      if (i % 2) {
        tools('box', [0.14, 1.0, right], [-7, 0, 0], [0.06, 0.14, 1.7], 'steel', TRIM_MATERIAL);
        tools('box', [0.1, 0.5, right], [-7, 0, 0], [0.1, 0.44, 0.08], 'gold', TRIM_MATERIAL);
      } else {
        tools('box', [0.16, 0.95, right], [-7, 0, 0], [0.08, 0.5, 0.75], 'banner');
        tools('box', [0.21, 1, right], [-7, 0, 0], [0.05, 0.16, 0.3], 'gold', TRIM_MATERIAL);
      }
    }
    wallOff(x, z, 0.3, 1.2, yaw);
  };
  const dummy = (x, z, yaw) => {
    [x, z] = settle('dummy', x, z, yaw, [
      [0.2, 1.25],
      [-0.1, 1.25],
      [-0.12, -0.92],
      [0.12, -0.92],
      [-0.37, 0],
      [0.37, 0],
    ]);
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, 1, 0], [0, 0, 0], [0.26, 0.26, 2.3], 'plank2', { sides: 6 });
    tools('cylinder', [0, 1.25, 0], [0, 0, 0], [0.7, 0.7, 0.95], 'hay', { sides: 8 });
    tools('box', [0, 1.5, 0], [0, 0, 0], [0.2, 1.8, 0.2], 'plank2');
    tools('box', [0.1, 1.35, 0.85], [0, 0, 0], [0.12, 0.75, 0.9], 'banner');
    tools('box', [0.17, 1.35, 0.85], [0, 0, 0], [0.05, 0.3, 0.36], 'gold', TRIM_MATERIAL);
    tools('cylinder', [0, 2.05, 0], [0, 0, 0], [0.5, 0.5, 0.5], 'hay2', { sides: 8 });
    block(x, z, 0.36);
  };
  const rock = (x, z, width, height = width * randomIn(0.6, 0.9), y = ground(x, z)) =>
    wilds.push([x, z, width * 0.5, y + height * 0.9]) &&
    add(
      'cylinder',
      [x, y + height * 0.36, z],
      [randomIn(-6, 6), randomIn(0, 90), 0],
      [width * 1.2, width, height * 1.1],
      pick(['rockA', 'rockB', 'stoneWarm']),
      { sides: 6, top: randomIn(0.55, 0.75) },
    );
  const tree = (x, z, scale = 1, y = ground(x, z)) => {
    wilds.push([x, z, 0.24 * scale, y + 5 * scale]);
    if (random() < 0.62) {
      add('cylinder', [x, y + 0.9 * scale, z], [0, 0, 0], [0.42 * scale, 0.42 * scale, 2.2 * scale], 'log', { sides: 6 });
      for (const [up, width, height] of [
        [2.3, 2.9, 2.4],
        [3.6, 2.2, 2.1],
        [4.7, 1.5, 1.8],
      ])
        add(
          'cone',
          [x, y + up * scale, z],
          [0, randomIn(0, 60), 0],
          [width * scale, width * scale, height * scale],
          up < 3 ? 'pine' : 'leaves',
          { sides: 7 },
        );
    } else {
      add('cylinder', [x, y + 1 * scale, z], [0, 0, 0], [0.46 * scale, 0.46 * scale, 2.6 * scale], 'log', { sides: 6 });
      add('cylinder', [x, y + 3.1 * scale, z], [0, randomIn(0, 60), 0], [3 * scale, 2.8 * scale, 2 * scale], 'hedge2', {
        sides: 7,
        top: 0.72,
      });
      add('cylinder', [x + 0.2 * scale, y + 4.4 * scale, z], [0, randomIn(0, 60), 0], [2.1 * scale, 2 * scale, 1.1 * scale], 'leaves', {
        sides: 7,
        top: 0.5,
      });
    }
  };
  const sign = (x, z, ...arms) => {
    [x, z] = settle('sign', x, z, 0, 0.12);
    const place = on(x, z);
    add('cylinder', [x, place[1] + 1.3, z], [0, 0, 0], [0.2, 0.2, 3], 'plank2', { sides: 6, trim: true });
    arms.forEach((yaw, i) => {
      const up = 2.45 - i * 0.42;
      add(
        'box',
        [x + Math.cos(yaw * DEGREE) * 0.6, place[1] + up, z + Math.sin(yaw * DEGREE) * 0.6],
        [0, yaw, 0],
        [1.2, 0.09, 0.32],
        'plank',
        TRIM_MATERIAL,
      );
      add(
        'box',
        [x + Math.cos(yaw * DEGREE) * 1.22, place[1] + up, z + Math.sin(yaw * DEGREE) * 1.22],
        [0, yaw + 45, 0],
        [0.23, 0.23, 0.31],
        'plank',
        TRIM_MATERIAL,
      );
    });
    block(x, z, 0.14);
  };
  // A gate with two round towers over a way that goes towards yaw
  function gate(x, z, yaw, half, height = 5.6, roof = 3) {
    const y = ground(x, z),
      tools = thing([x, y, z], yaw),
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    for (const side of [-1, 1]) {
      const right = 1.5,
        scale = side * (half + right - 0.15);
      tower(x - sin * scale, z + cos * scale, y, right, height, roof);
      solid.push([x - sin * scale, z + cos * scale, right - 0.05]);
      tools('box', [0, height * 0.62, side * half * 0.8], [0, 0, -side * 38], [1.1, 0.5, 2], 'stoneLight', TRIM_MATERIAL);
    }
    tools('box', [0, height - 0.55, 0], [0, 0, 0], [1.4, 2 * half + 1, 1.3], 'stone');
    tools('box', [0, height + 0.15, 0], [0, 0, 0], [1.7, 2 * half + 0.6, 0.2], 'stoneLight', TRIM_MATERIAL);
    for (const right of [-0.6, 0, 0.6])
      tools('box', [0, height + 0.5, right * half], [0, 0, 0], [1.5, 0.7, 0.6], 'stoneLight', TRIM_MATERIAL);
    for (const side of [-1, 1]) {
      tools('box', [side * 0.76, height - 1.3, 0], [0, 0, 0], [0.08, 1.5, 1.9], 'banner', TRIM_MATERIAL);
      const piece = thing([x, y, z], yaw + (side < 0 ? 180 : 0));
      bell(piece, [0.84, height - 1.2, 0], 0.7);
    }
  }
  // ---------- the greater things ----------
  // House number n of the land. h1: how high its ground floor is.
  function house(count, toHeight = land.HOUSES[count][6] > 5.7 ? 3.2 : land.HOUSES[count][6] > 5.4 ? 2.9 : 2.7) {
    const [x, z, yaw, width, dep, y, high, roofHeight, front, side] = land.HOUSES[count],
      upperHeight = high - toHeight;
    {
      const cos = Math.cos((yaw + 180) * DEGREE),
        sin = Math.sin((yaw + 180) * DEGREE);
      wallOff(x + (cos * dep) / 2, z + (sin * dep) / 2, dep / 2, width / 2, yaw);
    }
    {
      const doorway = land.DOORWAYS[count],
        cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE),
        distance = Math.hypot(doorway[2][0] - doorway[0][0], doorway[2][1] - doorway[0][1]);
      for (let up = 0.5; up < distance - 0.5; up += 0.78)
        for (const right of [-0.5, 0.5]) {
          const ahead = up + randomIn(-0.08, 0.08),
            lean = right + randomIn(-0.06, 0.06),
            placeX = doorway[0][0] - cos * ahead - sin * lean,
            placeZ = doorway[0][1] - sin * ahead + cos * lean,
            height = ground(placeX, placeZ),
            groundHeight = ground(placeX - cos * 0.3, placeZ - sin * 0.3);
          add(
            'box',
            [placeX, height, placeZ],
            [Math.atan2(groundHeight - height, 0.3) / DEGREE, yaw + 180, 0],
            [randomIn(0.6, 0.7), randomIn(0.84, 0.94), 0.12],
            pick(['stoneLight', 'stoneMid', 'stoneWarm']),
            { ...TRIM_MATERIAL, floor: true },
          );
        }
    }
    const tools = thing([x, y, z], yaw + 180),
      roofFoot = toHeight + upperHeight,
      ahead = 0.15; // ahead is into the house
    tools('box', [dep / 2, toHeight / 2 - 1.5, 0], [0, 0, 0], [dep, width, toHeight + 3], 'stone');
    tools('box', [dep / 2, 0, 0], [0, 0, 0], [dep + 0.3, width + 0.3, 0.9], 'stoneDark', TRIM_MATERIAL);
    tools('box', [dep / 2 - ahead, toHeight + upperHeight / 2, 0], [0, 0, 0], [dep + 0.3, width + 0.3, upperHeight], 'plaster');
    for (const up of [toHeight, roofFoot - 0.13])
      tools('box', [-0.33, up, 0], [0, 0, 0], [0.2, width + 0.5, 0.27], 'timber', TRIM_MATERIAL);
    for (const side of [-1, 1]) {
      tools('box', [-0.33, toHeight + upperHeight / 2, (side * width) / 2], [0, 0, 0], [0.2, 0.3, upperHeight], 'timber', TRIM_MATERIAL);
      tools('box', [-0.33, toHeight + upperHeight / 2, side * width * 0.17], [0, 0, 0], [0.18, 0.2, upperHeight], 'timber', TRIM_MATERIAL);
      tools('box', [-0.32, toHeight + 1.25, side * width * 0.33], [0, 0, 0], [0.14, 0.85, 1.1], 'window', TRIM_MATERIAL);
      tools('box', [-0.44, toHeight + 0.6, side * width * 0.33], [0, 0, 0], [0.34, 1.1, 0.24], 'leaves', TRIM_MATERIAL);
      tools('box', [-0.04, 1.65, side * width * 0.32], [0, 0, 0], [0.14, 0.8, 0.95], 'window', TRIM_MATERIAL);
      tools('box', [-0.08, 2.25, side * width * 0.32], [0, 0, 0], [0.26, 1.1, 0.25], 'stoneLight', TRIM_MATERIAL);
    }
    tools('box', [-0.06, 1.18, 0], [0, 0, 0], [0.24, 1.5, 2.36], 'stoneLight', TRIM_MATERIAL);
    tools('box', [-0.14, 1.06, 0], [0, 0, 0], [0.24, 1.1, 2.12], 'timber', TRIM_MATERIAL);
    const gable = (len, wide, dir) => {
      const sizeX = roofHeight / 0.75;
      tools('cylinder', [dep / 2 - ahead, roofFoot + sizeX / 4, 0], [90, dir, 0], [sizeX, wide / Math.sqrt(0.75), len], 'roof', {
        sides: 3,
      });
      tools('cylinder', [dep / 2 - ahead, roofFoot + roofHeight - 0.1, 0], [90, dir, 0], [0.5, 0.9, len + 0.2], 'roofDark', {
        sides: 3,
        trim: true,
      });
    };
    if (front) gable(dep + 1.3, width + 2 * side, 0);
    else gable(width + 2 * side, dep + 1.3, 90); // side: how far the roof reaches over the side walls
    tools(
      'box',
      [dep * 0.6, roofFoot + roofHeight / 2 + 0.3, width * 0.3],
      [0, 0, 0],
      [0.8, 0.8, roofHeight + 0.6],
      'stone',
      TRIM_MATERIAL,
    );
    tools('box', [dep * 0.6, roofFoot + roofHeight + 0.7, width * 0.3], [0, 0, 0], [1, 1, 0.25], 'stoneDark', TRIM_MATERIAL);
  }
  const well = (x, z) => {
    const place = on(x, z);
    add('cylinder', [x, place[1] + 0.45, z], [0, 0, 0], [2.1, 2.1, 1.3], 'stoneLight', { sides: 9 });
    add('cylinder', [x, place[1] + 1.11, z], [0, 0, 0], [1.6, 1.6, 0.06], 'water', { sides: 9, ...TRIM_MATERIAL });
    for (const side of [-1, 1]) add('box', [x, place[1] + 1.6, z + side * 0.9], [0, 0, 0], [0.18, 0.18, 2.2], 'plank2', TRIM_MATERIAL);
    add('cylinder', [x, place[1] + 2.95, z], [90, 0, 0], [1.3, 2.2, 1.9], 'roof', { sides: 3 });
    add('box', [x, place[1] + 1.55, z], [0, 0, 0], [0.5, 0.5, 0.5], 'plank');
    block(x, z, 1.05);
  };
  // A windmill without its sails. It gives back where they turn.
  const mill = (x, z) => {
    const y = ground(x, z) - 0.4;
    wilds.push([x, z, 2.8, y + 9]);
    add('cylinder', [x, y + 4, z], [0, 0, 0], [6, 6, 8.4], 'white', { sides: 9, top: 0.72 });
    add('cylinder', [x, y + 1, z], [0, 0, 0], [6.3, 6.3, 2.4], 'stone', { sides: 9, top: 0.95 });
    add('cone', [x, y + 9.6, z], [0, 0, 0], [5.6, 5.6, 3], 'roof', { sides: 9 });
    add('box', [x, y + 1.7, z + 2.8], [0, 90, 0], [0.4, 1.3, 2.6], 'timber', TRIM_MATERIAL);
    for (const [up, halfLong] of [
      [5.2, 70],
      [6.2, 130],
    ])
      add(
        'box',
        [x + Math.cos(halfLong * DEGREE) * 2.4, y + up, z + Math.sin(halfLong * DEGREE) * 2.4],
        [0, halfLong, 0],
        [0.4, 0.8, 1],
        'window',
        TRIM_MATERIAL,
      );
    return [x, y + 7.4, z + 2.7];
  };
  const sails = () => {
    for (let i = 0; i < 4; i++) {
      const halfLong = i * 90 * DEGREE,
        cos = Math.cos(halfLong),
        sin = Math.sin(halfLong);
      add('box', [cos * 3, sin * 3, 0.3], [i * 90, 0, 0], [6, 0.16, 0.2], 'plank2');
      add('box', [cos * 3.4 - sin * 0.55, sin * 3.4 + cos * 0.55, 0.32], [i * 90, 0, 0], [4.6, 0.06, 1], 'white');
    }
    add('cylinder', [0, 0, 0.2], [0, 0, 90], [0.7, 0.7, 0.7], 'plank2', { sides: 8 });
  };
  // A roof on four pillars over a golden bell, with two small fires before it.
  const shrine = (x, z, yaw = 0) => {
    const y = ground(x, z),
      tools = thing([x, y, z], yaw),
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    tools('cylinder', [0, 0.2, 0], [0, 0, 0], [4, 4, 0.7], 'stoneLight', { sides: 8 });
    for (const ahead of [-1.1, 1.1]) for (const edge of [-1.1, 1.1]) tools('box', [ahead, 2, edge], [0, 0, 0], [0.44, 0.44, 3.2], 'stone');
    tools('box', [0, 3.7, 0], [0, 0, 0], [3.2, 3.2, 0.4], 'stoneLight');
    tools('cone', [0, 4.9, 0], [0, 45, 0], [4.6, 4.6, 2.1], 'roof', { sides: 4 });
    tools('cylinder', [0, 2.55, 0], [0, 0, 0], [1.1, 1.1, 1.2], 'gold', { sides: 9, top: 0.55 });
    tools('cylinder', [0, 1.92, 0], [0, 0, 0], [1.35, 1.35, 0.16], 'gold', { sides: 9 });
    block(x, z, 1.9);
    for (const side of [-1, 1]) {
      const movedX = x + cos * 1.4 - sin * 1.9 * side,
        movedZ = z + sin * 1.4 + cos * 1.9 * side;
      flames([movedX, y + 0.95, movedZ], 0.4);
      add('cylinder', [movedX, y + 0.45, movedZ], [0, 0, 0], [0.4, 0.4, 1], 'stoneDark', { sides: 7, trim: true });
      block(movedX, movedZ, 0.2);
    }
  };
  // Covered seats for those who watch, looking towards yaw.
  const stand = (x, z, yaw = 0, y = ground(x, z)) => {
    const tools = thing([x, y, z], yaw),
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    for (let i = -5.5; i < 6; i += 1.5) wilds.push([x - cos * 0.8 - sin * i, z - sin * 0.8 + cos * i, 1.7, y + 6.4]);
    for (let i = 0; i < 3; i++) tools('box', [-i * 1.05 + 0.6, 1.9 + i * 0.55, 0], [0, 0, 0], [1.1, 13, 0.4 + i * 0.1], 'plank');
    tools('box', [-0.6, 0.8, 0], [0, 0, 0], [3.2, 13, 2], 'plank2');
    for (const right of [-6.3, -2.1, 2.1, 6.3]) {
      tools('box', [1.05, 3.2, right], [0, 0, 0], [0.2, 0.2, 5.6], 'plank2', TRIM_MATERIAL);
      tools('box', [-2.1, 3.6, right], [0, 0, 0], [0.2, 0.2, 6.4], 'plank2', TRIM_MATERIAL);
    }
    for (let i = 0; i < 13; i++) tools('box', [-0.5, 6.45, -6 + i], [-14, 0, 0], [4.2, 1, 0.12], i % 2 ? 'white' : 'banner');
    for (let i = 0; i < 13; i++) tools('box', [1.45, 5.7, -6 + i], [0, 0, 0], [0.06, 1, 0.6], i % 2 ? 'banner' : 'white', TRIM_MATERIAL);
    for (const right of [-1.2, 1.2]) {
      tools('box', [-1.4, 3.7, right], [0, 0, 0], [0.25, 1, 1.8], 'gold');
      tools('box', [-1.1, 3.1, right], [0, 0, 0], [0.8, 1, 0.3], 'red');
    }
  };
  function flinger(x, z, yaw = 0) {
    const tools = thing(on(x, z), yaw),
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    for (const side of [-1, 1]) {
      tools('box', [0, 0.75, side * 1.25], [0, 0, 0], [5.2, 0.42, 0.5], 'plank2');
      for (const ahead of [-1.9, 1.9]) {
        tools('cylinder', [ahead, 0.7, side * 1.72], [0, 0, 90], [1.5, 1.5, 0.34], 'plank', { sides: 12 });
        tools('cylinder', [ahead, 0.7, side * 1.8], [0, 0, 90], [0.5, 0.5, 0.36], 'gold', { sides: 8 });
      }
      tools('box', [0.5, 2, side * 1.15], [0, 0, 0], [0.5, 0.42, 2.9], 'plank2');
      tools('box', [-0.7, 1.9, side * 1.15], [-44, 0, 0], [0.36, 0.32, 3.1], 'plank');
      tools('box', [2.66, 0.75, side * 1.25], [0, 0, 0], [0.16, 0.56, 0.64], 'gold', TRIM_MATERIAL);
      tools('box', [0.5, 1.55, side * 1.4], [0, 90, 0], [0.08, 0.9, 1.3], 'banner', TRIM_MATERIAL);
    }
    for (const ahead of [-2.3, 0, 2.3]) tools('box', [ahead, 0.75, 0], [0, 0, 0], [0.4, 2.5, 0.4], 'plank2');
    tools('box', [0.5, 3.4, 0], [0, 0, 0], [0.56, 2.9, 0.5], 'plank2');
    tools('box', [0.5, 3.72, 0], [0, 0, 0], [0.7, 3.1, 0.16], 'gold', TRIM_MATERIAL);
    bell(tools, [0.86, 3.35, 0], 1.1);
    bell(thing(on(x, z), yaw + 180), [-0.2, 3.35, 0], 1.1);
    tools('cylinder', [0.5, 2.1, 0], [0, 0, 90], [0.4, 0.4, 2.3], 'iron', { sides: 8 });
    for (const [ahead, lean, right] of [
      [0, -1.3, 0.9],
      [0, 1.3, 0.9],
      [1.8, 0, 1.2],
      [-0.2, 0, 0.8],
      [-1.8, -1.4, 0.7],
      [-1.8, 1.4, 0.7],
    ])
      block(x + ahead * cos - lean * sin, z + ahead * sin + lean * cos, right);
  }
  const flingerArm = () => {
    add('box', [-1.6, 0, 0], [0, 0, 0], [5.4, 0.36, 0.42], 'plank');
    for (const x of [-3, -1.4]) add('box', [x, 0, 0], [0, 0, 0], [0.2, 0.46, 0.52], 'gold');
    add('cylinder', [-4.4, 0.14, 0], [0, 0, 0], [1.9, 1.9, 0.44], 'plank2', { sides: 9, top: 1.15 });
    add('cylinder', [-4.4, 0.3, 0], [0, 0, 0], [1.6, 1.6, 0.16], 'dark', { sides: 9 });
    add('box', [1.3, -0.1, 0], [0, 0, 0], [1.1, 1.3, 1.1], 'stoneMid');
    add('box', [1.3, -0.1, 0], [0, 0, 0], [0.3, 1.4, 1.2], 'iron');
  };
  // A platform to look out from, with an open stair up to it. As in the list of the land: yaw is the way one walks up.
  function platform(x, z, yaw, { long, wide, up: height, ramp }) {
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      gap = ground(x, z) - height,
      tools = thing([x, gap, z], yaw),
      halfLong = long / 2,
      halfWide = wide / 2;
    for (const ahead of [0.25 - halfLong, halfLong - 0.25])
      for (const right of [0.25 - halfWide, halfWide - 0.25]) {
        tools('box', [ahead, height / 2 + 0.45, right], [0, 0, 0], [0.42, 0.42, height + 1.7], 'plank2');
        tools('cone', [ahead, height + 1.6, right], [0, 45, 0], [0.7, 0.7, 0.5], 'roof', { sides: 4, ...TRIM_MATERIAL });
      }
    tools('box', [0, height / 2 - 0.1, 0], [0, 0, 0], [long - 0.3, wide - 0.3, height - 0.2], 'stoneWarm');
    tools('box', [0, height - 0.09, 0], [0, 0, 0], [long, wide, 0.18], 'plank', TRIM_MATERIAL);
    tools('box', [halfLong - 0.2, height + 0.5, 0], [0, 90, 0], [wide, 0.16, 0.95], 'plank');
    for (const side of [-1, 1]) tools('box', [0, height + 0.5, side * (halfWide - 0.2)], [0, 0, 0], [long, 0.16, 0.95], 'plank');
    const count = 12,
      width = wide - 1.2;
    for (let i = 0; i < count; i++)
      tools(
        'box',
        [-halfLong - (ramp * (i + 0.5)) / count, height * (1 - (i + 0.5) / count) - 0.09, 0],
        [0, 0, 0],
        [ramp / count + 0.06, width, 0.2],
        i % 2 ? 'plank' : 'plank2',
        TRIM_MATERIAL,
      );
    for (const right of [-width / 2 + 0.02, width / 2 - 0.02]) {
      const lean = ahead => [x + ahead * cos - right * sin, 0, z + ahead * sin + right * cos],
        rampFoot = lean(-halfLong - ramp),
        rampTop = lean(-halfLong);
      rampFoot[1] = gap - 0.05;
      rampTop[1] = gap + height - 0.05;
      beam(rampFoot, rampTop, 0.26, 'plank2', TRIM_MATERIAL);
    }
    for (const side of [-1, 1]) wallOff(x - sin * side * (halfWide - 0.05), z + cos * side * (halfWide - 0.05), halfLong, 0.12, yaw);
    wallOff(x + cos * (halfLong - 0.05), z + sin * (halfLong - 0.05), 0.12, halfWide, yaw);
  } // the stairs have open sides: one can walk and jump off them
  const bench = (x, z, yaw = 0) => {
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.45, 0], [0, 0, 0], [1.7, 0.5, 0.12], 'plank', TRIM_MATERIAL);
    for (const side of [-1, 1]) tools('box', [side * 0.65, 0.2, 0], [0, 0, 0], [0.12, 0.45, 0.45], 'stoneDark', TRIM_MATERIAL);
    wallOff(x, z, 0.85, 0.25, yaw);
  };
  const bed = (x, z) => {
    for (let i = 0; i < 5; i++)
      add(
        'box',
        [x + randomIn(-0.4, 0.4), ground(x, z) + 0.12, z + randomIn(-0.4, 0.4)],
        [0, randomIn(0, 90), 0],
        [0.16, 0.16, 0.26],
        pick(['flower', 'flower2']),
        TRIM_MATERIAL,
      );
  }; // flowers
  // A torch on a wall or a pillar: a bracket at [x,y,z], leaning out towards `yaw`. Nothing of it stands on the floor.
  const wallTorch = ([x, y, z], yaw, spread = 0.42) => {
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      at = (options, height) => [x + cos * options, y + height, z + sin * options];
    add('box', at(0.04, 0), [0, yaw, 0], [0.12, 0.3, 0.55], 'iron', TRIM_MATERIAL);
    beam(at(0.08, -0.12), at(0.42, 0.42), 0.11, 'plank2', TRIM_MATERIAL);
    flames(at(0.41, 0.38), spread);
  }; // the flame sits right on the wood
  const post2 = (x, z, yaw, material) => {
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.5, 0], [0, 0, 0], [0.4, 1.3, 0.8], 'stoneLight');
    tools('cylinder', [0, 1.1, 0], [0, 0, 90], [0.8, 0.8, 0.4], 'stoneLight', { sides: 10 });
    block(x, z, 0.42);
  }; // a milestone

  // ---------- by the words that every kind of area uses ----------
  const pair = (x, z, offX, offZ) => {
    for (const side of [-1, 1]) {
      const [spotX, spotZ] = beside(x, z, offX * side, offZ * side, 0.75);
      if (Math.hypot(spotX - x, spotZ - z) < 6) {
        const ahead = floorAt(spotX, spotZ).h;
        lamp(spotX, spotZ, Math.max(ahead + 0.6, ground(spotX, spotZ) - 0.6));
      }
    }
  };
  const planks = (halfLong, halfWide, count) => {
    const yaw = Math.atan2(halfWide[1] - halfLong[1], halfWide[0] - halfLong[0]) / DEGREE;
    for (let i = 0; i < count; i++) {
      const up = i / (count - 1),
        place = on(halfLong[0] + (halfWide[0] - halfLong[0]) * up, halfLong[1] + (halfWide[1] - halfLong[1]) * up, 0.05);
      add('box', place, [0, yaw, 0], [0.34, 2.5, 0.14], i % 2 ? 'stoneLight' : 'stoneMid', TRIM_MATERIAL);
    }
  };
  const steps = (halfLong, halfWide, wide) => {
    const distance = Math.hypot(halfWide[0] - halfLong[0], halfWide[1] - halfLong[1]),
      count = Math.round(distance / 1.06),
      yaw = Math.atan2(halfWide[1] - halfLong[1], halfWide[0] - halfLong[0]) / DEGREE;
    for (let i = 0; i < count; i++) {
      const up = (i + 0.5) / count,
        x = halfLong[0] + (halfWide[0] - halfLong[0]) * up,
        z = halfLong[1] + (halfWide[1] - halfLong[1]) * up;
      add('box', [x, ground(x, z) - 0.1, z], [0, yaw, 0], [0.5, wide, 0.32], i % 2 ? 'stoneLight' : 'stoneMid', TRIM_MATERIAL);
    }
  };
  const heap = (x, z, scale = 1) => {
    for (const [spotX, spotZ, width] of [
      [-0.5, -0.2, 0.5],
      [0.5, 0.1, 0.5],
      [0, 0.6, 0.42],
    ])
      add(
        'cylinder',
        [x + spotX * scale, ground(x, z) + width * scale * 0.8, z + spotZ * scale],
        [20, x * 40, 0],
        [width * 2 * scale, width * 2 * scale, width * 1.7 * scale],
        'stoneMid',
        { sides: 7 },
      );
    block(x, z, 0.95 * scale);
  }; // stones for the catapult
  const words = {
    gather: (x, z, index = 1.15) => fire(on(x, z), index),
    idol: shrine,
    hut: (x, z, yaw = 0, right = 1.8) => tent(x, z, yaw, right, pick(['banner', 'red'])),
    logs: (x, z, yaw = 0) => hay(x, z, yaw),
    post: dummy,
    ribs: () => {},
    head: (x, z, yaw = 0) => post2(x, z, yaw),
    pike: (x, z, yaw = 0) => {
      if (floorAt(x, z).d > 0) flag(x, z, yaw, 4.2, ground(x, z), false);
    },
    banner: (x, z, yaw = 0, height = 5) => flag(x, z, yaw, height),
    boulder: (x, z, width = 2) => cart(x, z, randomIn(0, 180), width > 1.7),
    bones: bed,
    stakes: () => {},
    stone: (x, z, width = 1, height = 2) => {
      add('cylinder', [x, ground(x, z) + height / 2, z], [0, randomIn(0, 60), 0], [width, width, height], 'stoneMid', {
        sides: 7,
        top: 0.8,
      });
      block(x, z, width * 0.52);
    },
    icicle: () => {},
    torch: lamp,
    shrub: tree,
    dead: tree,
  };
  const own = {
    pair: (tools, x, z, offX, offZ) => pair(...tools.put(x, z), ...tools.way(offX, offZ)),
    planks: (tools, halfLong, halfWide, count) => planks(tools.put(...halfLong), tools.put(...halfWide), count),
    steps: (tools, halfLong, halfWide, wide) => steps(tools.put(halfLong, 0), tools.put(halfWide, 0), wide),
    sign: (tools, x, z, ...arms) => sign(...tools.put(x, z), ...arms.map(arm => tools.yaw(arm))),
  };
  return {
    wilds,
    add,
    thing,
    block,
    wallOff,
    level,
    named,
    beside,
    flames,
    fire,
    brazier,
    bell,
    tower,
    flag,
    lamp,
    crate,
    barrel,
    hay,
    cart,
    stall,
    tent,
    rack,
    dummy,
    rock,
    tree,
    sign,
    gate,
    house,
    well,
    mill,
    sails,
    shrine,
    stand,
    flinger,
    flingerArm,
    platform,
    bench,
    bed,
    wallTorch,
    milestone: post2,
    pair,
    planks,
    steps,
    heap,
    ...words,
    own,
    placed: { ...PLACED, milestone: 2 },
  };
};
