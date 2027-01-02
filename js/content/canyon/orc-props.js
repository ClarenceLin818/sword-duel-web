// The things of the orcs' look: Orc Canyon and whatever map looks like it. What the words mean: area-props.js. Made for one area or a whole
// map, by whoever calls placeProps().
import { PALISADE_SIZES } from '../../engines/areas/area-land.js';
const DEGREE = Math.PI / 180;
// Their colours, on top of those of The Bonepit (data/arenas/orcpit/).
export const PAINT_COLORS = {
  brass: { hex: '#E9B44C' },
  rockA: { hex: '#8A4835' },
  rockB: { hex: '#753E30' },
  rockC: { hex: '#5F3A38' },
  hide: { hex: '#C49A6A' },
  hide2: { hex: '#A87B50' },
  rope: { hex: '#D3B27E' },
  straw: { hex: '#D9A94E' },
  sage: { hex: '#8C8A4C' },
  sage2: { hex: '#6F7344' },
  ash: { hex: '#4A3B3C' },
  smoke: { hex: '#8E6E6C', unlit: true },
  dead: { hex: '#7C5A48' },
  mesa: { hex: '#C27E5C', unlit: true },
  mesa2: { hex: '#D08E68', unlit: true },
  spark: { hex: '#FFD45A', unlit: true },
  dark: { hex: '#33222A' },
};
// Its things that are placed by x and z, and which of their words is a turn in degrees, or -1. An area that is turned turns them along, see
// insideArea() in area-props.js.
const PLACED = {
  campfire: -1,
  torch: -1,
  rock: -1,
  boulder: -1,
  barrel: -1,
  bones: -1,
  shrub: -1,
  dead: -1,
  pike: 2,
  gate: 2,
  banner: 2,
  hut: 2,
  rack: 2,
  logs: 2,
  post: 2,
  ribs: 2,
  head: 2,
  platform: 2,
  crate: 3,
  gather: -1,
  idol: 2,
  stakes: 2,
  sign: 2,
  stone: -1,
  icicle: -1,
  flinger: 2,
  heap: -1,
};

export const orcProps = ({ add, on, thing, block, beam, beside, ground, floorAt, R: random, rr: randomIn, pick }) => {
  const flames = ([x, y, z], scale) => {
    const place = random(),
      moving = options => ({ sides: 5, castShadow: false, motion: { kind: 'flame', phase: (place + options) % 1, base: y * 100 } });
    for (const [ahead, right, width, height, material, turn] of [
      [0, 0, 0.7, 1.35, 'flame', 0],
      [-0.1, 0.12, 0.42, 0.95, 'flameCore', 0.3],
      [0.18, -0.2, 0.44, 0.9, 'flame', 0.6],
    ])
      add(
        'cone',
        [x + ahead * scale, y + (height * scale) / 2, z + right * scale],
        [0, turn * 90, 0],
        [width * scale, width * scale, height * scale],
        material,
        moving(turn),
      );
  };
  function fire([x, y, z], scale) {
    add('cylinder', [x, y + 0.04, z], [0, 0, 0], [1.7 * scale, 1.7 * scale, 0.12], 'ash');
    for (let i = 0; i < 10; i++)
      add(
        'box',
        [x + Math.cos(i * 36 * DEGREE) * 0.85 * scale, y + 0.14 * scale, z + Math.sin(i * 36 * DEGREE) * 0.85 * scale],
        [0, i * 36 + randomIn(-9, 9), 0],
        [0.34 * scale, 0.44 * scale, randomIn(0.3, 0.46) * scale],
        i % 3 ? 'rockC' : 'rockB',
      );
    for (let i = 0; i < 6; i++)
      add(
        'box',
        [x + Math.cos(i * 60 * DEGREE) * 0.3 * scale, y + 0.34 * scale, z + Math.sin(i * 60 * DEGREE) * 0.3 * scale],
        [-50, i * 60, 0],
        [1.15 * scale, 0.2 * scale, 0.2 * scale],
        i % 2 ? 'log' : 'logDark',
      );
    flames([x, y + 0.2 * scale, z], 1.25 * scale);
    flames([x + 0.2 * scale, y + 0.15 * scale, z - 0.25 * scale], 0.8 * scale);
    block(x, z, 0.9 * scale, 0.4);
  }
  const torch = (x, z, height = 2.5) => {
    const [, y] = on(x, z);
    add('cylinder', [x, y + height / 2 - 0.3, z], [0, random() * 60, 0], [0.24, 0.24, height + 0.6], 'log', { sides: 6, top: 0.8 });
    add('cylinder', [x, y + height + 0.1, z], [0, 0, 0], [0.56, 0.56, 0.42], 'iron', { sides: 6, top: 1.25 });
    flames([x, y + height + 0.25, z], 0.72);
    block(x, z, 0.12, height);
  };
  function skull(tools, [ahead, up, right], lean, width = 0) {
    tools('box', [ahead, up, right], [0, width, 0], [lean * 0.9, lean, lean * 0.72], 'bone');
    tools('box', [ahead + lean * 0.12, up - lean * 0.5, right], [0, width, 0], [lean * 0.66, lean * 0.6, lean * 0.34], 'bone');
    for (const side of [-1, 1]) {
      tools(
        'box',
        [ahead + lean * 0.46, up - lean * 0.02, right + side * lean * 0.24],
        [0, width, 0],
        [lean * 0.06, lean * 0.24, lean * 0.26],
        'ink',
        { castShadow: false },
      );
      tools(
        'cone',
        [ahead + lean * 0.44, up - lean * 0.16, right + side * lean * 0.5],
        [0, width, side * 24],
        [lean * 0.3, lean * 0.3, lean * 1.05],
        'tusk',
        { sides: 5 },
      );
    }
  } // looks ahead
  const pike = (x, z, yaw, height = 3, options = 0.62) => {
    const place = on(x, z),
      tools = thing(place, yaw);
    tools('cylinder', [0, height / 2 - 0.3, 0], [randomIn(-3, 3), 0, randomIn(-3, 3)], [0.22, 0.22, height + 0.6], 'log', {
      sides: 6,
      top: 0.6,
    });
    skull(tools, [0, height + options * 0.3, 0], options);
    block(x, z, 0.11, height);
  };
  // A pair of great tusks with a red banner between them, over a way that goes towards yaw
  function gate(x, z, yaw, half, height, banner = true) {
    const y = ground(x, z),
      tools = thing([x, y, z], yaw);
    for (const side of [-1, 1]) {
      const outside = half + 0.55;
      tools('cylinder', [0, height * 0.32 - 0.4, side * outside], [0, 0, side * 8], [1.1, 1.1, height * 0.68 + 0.8], 'bone', {
        sides: 6,
        top: 0.72,
      });
      tools('cone', [0, height * 0.86, side * (outside - 0.72 * height * 0.17)], [0, 0, -side * 36], [0.8, 0.8, height * 0.52], 'bone', {
        sides: 6,
      });
      tools('cylinder', [0, 0.1, side * outside], [0, 0, 0], [1.6, 1.6, 0.9], 'rockC', { sides: 7, top: 0.8 });
    }
    if (banner) {
      const body = height * 0.7;
      tools('box', [0, body + 0.75, 0], [0, 0, 0], [0.2, 2 * half + 1.4, 0.24], 'log');
      tools('box', [0, body - 0.1, 0], [0, 0, 0], [0.08, Math.min(2.4, half), 1.6], 'clothA');
      for (const [right, length] of [
        [-0.36, 0.8],
        [0, 1.1],
        [0.36, 0.8],
      ])
        for (const side of [-1, 1])
          tools('box', [side * 0.05, body - 0.1, right], [0, 0, 10], [0.03, 0.16, length], 'bone', { castShadow: false });
    }
  }
  const banner = (x, z, yaw, height = 5) => {
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, height / 2 - 0.3, 0], [0, 0, 0], [0.26, 0.26, height + 0.6], 'log', { sides: 6, top: 0.7 });
    tools('box', [0.1, height - 0.25, 0], [0, 0, 0], [0.16, 1.7, 0.16], 'logDark');
    tools('box', [0.12, height - 1.45, 0], [0, 0, 0], [0.07, 1.3, 2.2], 'clothA');
    for (const [right, length] of [
      [-0.3, 0.7],
      [0, 1.0],
      [0.3, 0.7],
    ])
      tools('box', [0.18, height - 1.4, right], [0, 0, 12], [0.03, 0.14, length], 'bone', { castShadow: false });
    skull(tools, [0, height + 0.2, 0], 0.5);
    block(x, z, 0.13, height);
  };
  const rock = (x, z, width, height = width * randomIn(0.7, 1), material = pick(['rockA', 'rockB', 'rockC']), stop = true) => {
    const place = on(x, z);
    add(
      'cylinder',
      [place[0], place[1] + height * 0.42, place[2]],
      [randomIn(-6, 6), randomIn(0, 90), 0],
      [width * 1.2, width, height * 1.15],
      material,
      { sides: 6, top: randomIn(0.55, 0.75) },
    );
    if (stop) block(x, z, width * 0.52, height);
  };
  const boulder = (x, z, width = 2, height = 2.6) => {
    rock(x, z, width, height, 'rockA');
    rock(x + width * 0.42, z + width * 0.3, width * 0.6, height * 0.5, 'rockB', false);
  };
  // Round hide huts with a low, flat topped roof: pointed ones were taken out of the pit.
  function hut(x, z, yaw, right = 2.2) {
    const tools = thing(on(x, z), yaw),
      height = right * 0.95;
    tools('cylinder', [0, height / 2 - 0.2, 0], [0, 0, 0], [2 * right, 2 * right, height + 0.4], 'hide2', { sides: 10, top: 0.93 });
    tools('cylinder', [0, height + 0.32, 0], [0, 18, 0], [2.25 * right, 2.25 * right, 0.75], 'hide', { sides: 10, top: 0.72 });
    tools('cylinder', [0, height + 0.95, 0], [0, 18, 0], [1.62 * right, 1.62 * right, 0.6], 'hide2', { sides: 10, top: 0.5 });
    tools('cylinder', [0, height + 1.3, 0], [0, 0, 0], [0.7, 0.7, 0.25], 'dark', { sides: 8 });
    tools('box', [right * 0.95, height * 0.4, 0], [-4, 0, 0], [0.25, 1.15, height * 0.86], 'dark');
    for (const side of [-1, 1]) {
      tools('box', [right * 1.0, height * 0.42, side * 0.68], [0, 0, 0], [0.26, 0.24, height * 0.95], 'log');
      tools('cone', [right * 1.08, height * 0.95, side * 0.8], [0, 0, side * 30], [0.2, 0.2, 0.9], 'tusk', { sides: 5 });
    }
    for (let i = 0; i < 5; i++) {
      const angle = (60 + i * 60) * DEGREE;
      tools(
        'box',
        [Math.cos(angle) * right * 0.96, height / 2, Math.sin(angle) * right * 0.96],
        [0, 60 + i * 60, 0],
        [0.16, 0.2, height],
        'log',
      );
    }
    block(x, z, right * 1.02, height + 1);
  }
  function rack(x, z, yaw, kind = 'hide') {
    const tools = thing(on(x, z), yaw);
    for (const side of [-1, 1]) {
      tools('box', [0, 1.15, side * 1.25], [14, 0, 0], [0.16, 0.16, 2.7], 'log');
      tools('box', [0, 1.15, side * 1.25], [-14, 0, 0], [0.16, 0.16, 2.7], 'log');
      block(x - Math.sin(yaw * DEGREE) * side * 0.8, z + Math.cos(yaw * DEGREE) * side * 0.8, 0.55, 2.3);
    }
    tools('box', [0, 2.3, 0], [0, 0, 0], [0.17, 3.0, 0.17], 'logDark');
    block(x, z, 0.5, 2.3);
    if (kind === 'hide') {
      tools('box', [0, 1.35, 0], [0, 0, 0], [0.09, 1.9, 1.6], 'hide');
      tools('box', [0, 1.45, -0.95], [0, 0, 0], [0.08, 0.5, 0.5], 'hide2');
      tools('box', [0, 1.45, 0.95], [0, 0, 0], [0.08, 0.5, 0.5], 'hide2');
      tools('box', [0, 0.5, 0.5], [0, 0, 0], [0.08, 0.4, 0.5], 'hide2');
    } else
      for (let i = 0; i < 4; i++) {
        const right = -0.95 + i * 0.63;
        tools('box', [0.16, 1.2, right], [-6, 0, 0], [0.09, 0.09, 2.1], 'log');
        if (i % 2) {
          tools('box', [0.05, 2.0, right], [0, 0, 0], [0.09, 0.75, 0.5], 'steel');
        } else {
          tools('box', [0.05, 2.05, right], [0, 0, 0], [0.34, 0.5, 0.34], 'iron');
        }
      }
  }
  const logs = (x, z, yaw) => {
    const tools = thing(on(x, z), yaw);
    for (const [up, ahead] of [
      [0.32, -0.68],
      [0.32, 0],
      [0.32, 0.68],
      [0.9, -0.34],
      [0.9, 0.34],
      [1.48, 0],
    ]) {
      tools('cylinder', [ahead, up, 0], [0, 0, 90], [0.66, 0.66, 3 + ahead * 0.3], up > 1 ? 'log' : 'logDark', { sides: 7 });
      for (const side of [-1, 1])
        tools('cylinder', [ahead, up, side * (1.5 + ahead * 0.15)], [0, 0, 90], [0.5, 0.5, 0.06], 'hide', { sides: 7, castShadow: false });
    }
    for (const edge of [-1.2, -0.4, 0.4, 1.2]) block(x - Math.sin(yaw * DEGREE) * edge, z + Math.cos(yaw * DEGREE) * edge, 0.8, 1.8);
  };
  const post = (x, z, yaw) => {
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, 1.1, 0], [0, 0, 0], [0.5, 0.5, 2.6], 'log', { sides: 7 });
    tools('box', [0, 1.55, 0], [0, 0, 0], [0.26, 1.7, 0.26], 'logDark');
    tools('cylinder', [0, 1.2, 0], [0, 0, 0], [0.74, 0.74, 0.9], 'straw', { sides: 8 });
    tools('box', [0.2, 1.35, 0.05], [0, 0, 40], [0.5, 0.1, 0.7], 'dark');
    skull(tools, [0, 2.65, 0], 0.5);
    block(x, z, 0.4, 2);
  };
  const crate = (x, z, width = 0.9, yaw = randomIn(0, 90)) => {
    const tools = thing(on(x, z), yaw);
    tools('box', [0, width / 2, 0], [0, 0, 0], [width, width, width], 'plank');
    for (const up of [0.12, 0.88]) tools('box', [0, width * up, 0], [0, 0, 0], [width * 1.06, width * 1.06, width * 0.14], 'logDark');
    block(x, z, width * 0.6, width);
  };
  const barrel = (x, z) => {
    const tools = thing(on(x, z), randomIn(0, 60));
    tools('cylinder', [0, 0.55, 0], [0, 0, 0], [0.85, 0.85, 1.1], 'plank', { sides: 9 });
    for (const up of [0.25, 0.85]) tools('cylinder', [0, up, 0], [0, 0, 0], [0.92, 0.92, 0.12], 'iron', { sides: 9 });
    block(x, z, 0.46, 1.1);
  };
  const bones = (x, z) => {
    const [, y] = on(x, z);
    for (let i = 0; i < 4; i++)
      add(
        'box',
        [x + randomIn(-0.4, 0.4), y + 0.08, z + randomIn(-0.4, 0.4)],
        [randomIn(-8, 8), randomIn(0, 180), 0],
        [randomIn(0.5, 0.9), 0.13, 0.13],
        'bone',
      );
    const piece = thing([x, y, z], randomIn(0, 360));
    skull(piece, [0, 0.3, 0], 0.42);
  };
  // Half of a great rib cage over the way
  function ribs(x, z, yaw, count, half, height) {
    const tools = thing(on(x, z), yaw);
    for (let i = 0; i < count; i++) {
      const ahead = (i - (count - 1) / 2) * 2.1,
        scale = 1 - 0.1 * Math.abs(i - (count - 1) / 2);
      for (const side of [-1, 1]) {
        let point = [ahead, -0.6, side * half * 1.02];
        for (const [up, right, width] of [
          [height * 0.42 * scale, 1.1, 0.62],
          [height * 0.8 * scale, 0.86, 0.52],
          [height * 1.0 * scale, 0.42, 0.4],
          [height * 1.03 * scale, 0.06, 0.26],
        ]) {
          const options = [ahead + 0.12 * up, up, side * half * right],
            way = options.map((value, axis) => value - point[axis]),
            length = Math.hypot(...way);
          tools(
            'box',
            point.map((value, axis) => value + way[axis] / 2),
            [0, 0, Math.atan2(way[2], way[1]) / DEGREE],
            [width * 0.8, width, length + 0.16],
            'bone',
          );
          point = options;
        }
      }
    }
  }
  function shrub(x, z, scale = 1) {
    const [, y] = on(x, z, -0.05);
    for (let i = 0; i < 4; i++)
      add(
        'cone',
        [x + randomIn(-0.25, 0.25) * scale, y + 0.35 * scale, z + randomIn(-0.25, 0.25) * scale],
        [randomIn(-26, 26), randomIn(0, 360), 0],
        [0.36 * scale, 0.36 * scale, randomIn(0.6, 1) * scale],
        i % 2 ? 'sage' : 'sage2',
        { sides: 4 },
      );
  }
  function dead(x, z, height = 4) {
    const place = on(x, z, -0.3),
      angle = randomIn(0, 360),
      top = [x + Math.cos(angle) * 0.6, place[1] + height, z + Math.sin(angle) * 0.6];
    beam(place, top, 0.38, 'dead');
    block(x, z, 0.2, height);
    for (let i = 0; i < 4; i++) {
      const body = angle + i * 95,
        up = 0.45 + i * 0.14,
        options = place.map((value, axis) => value + (top[axis] - value) * up),
        length = height * 0.36 * (1.2 - up * 0.5);
      beam(
        options,
        [options[0] + Math.cos(body * DEGREE) * length, options[1] + length * 0.8, options[2] + Math.sin(body * DEGREE) * length],
        0.2,
        'dead',
      );
    }
  }
  // The fence of a camp: a palisade behind it, on an arc of a level place, and knee-high logs along its edge.
  const rim = (pad, from, to, height) => {
    const [x, z, right] = pad,
      options = right + PALISADE_SIZES.off;
    for (let angle = from, i = 0; angle < to; angle += 0.82 / right / DEGREE, i++) {
      const movedX = x + Math.cos(angle * DEGREE) * options,
        movedZ = z + Math.sin(angle * DEGREE) * options;
      if (floorAt(movedX, movedZ).d < PALISADE_SIZES.clear) continue;
      const length = height * randomIn(0.86, 1.12),
        y = pad[3];
      add(
        'cylinder',
        [movedX, y + length / 2 - 0.4, movedZ],
        [randomIn(-3, 3), angle, randomIn(-3, 3)],
        [PALISADE_SIZES.thick, PALISADE_SIZES.thick, length + 0.8],
        i % 3 ? 'log' : 'logDark',
        { sides: 6 },
      );
      add('cone', [movedX, y + length + 0.35, movedZ], [0, angle, 0], [0.7, 0.7, 0.7], i % 3 ? 'log' : 'logDark', { sides: 6 });
    }
  };
  const edge = pad => {
    const [x, z, right, y] = pad;
    for (let angle = 0; angle < 360; angle += 360 / Math.round(right * 2.1)) {
      const movedX = x + Math.cos(angle * DEGREE) * (right + 0.12),
        movedZ = z + Math.sin(angle * DEGREE) * (right + 0.12);
      if (
        [-1.35, 0, 1.35].some(edge => floorAt(movedX - Math.sin(angle * DEGREE) * edge, movedZ + Math.cos(angle * DEGREE) * edge).d < -0.2)
      )
        continue;
      add('box', [movedX, y + 0.14, movedZ], [0, angle + randomIn(-3, 3), 0], [0.42, 3.0, 0.42], random() < 0.5 ? 'log' : 'plank');
    }
  };
  const campfire = (x, z, index = 1.15) => fire(on(x, z), index),
    head = (x, z, yaw, options = 1.7, up = 0.7) => {
      skull(thing(on(x, z), yaw), [0, up, 0], options);
      block(x, z, options * 0.62, up + options * 0.4);
    };
  // A watch platform with its ramp, the middle of the platform at x, z; one walks up towards yaw. Its measures are those of a deck in
  // area-land.js.
  function platform(x, z, yaw, { long, wide, up, ramp, side = 0.6 }) {
    const tools = thing([x, floorAt(x, z).h, z], yaw),
      height = up,
      halfLong = long / 2,
      halfWide = wide / 2,
      bar = (start, body, width, mat) => {
        const way = body.map((value, i) => value - start[i]),
          length = Math.hypot(...way);
        tools(
          'box',
          start.map((value, i) => value + way[i] / 2),
          [Math.asin(way[1] / length) / DEGREE, Math.atan2(way[2], way[0]) / DEGREE, 0],
          [length, width, width],
          mat,
        );
      };
    const stop = (ahead, right) => {
      const outside = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE);
      block(x + ahead * outside - right * sin, z + ahead * sin + right * outside, 0.3, 3);
    };
    for (const ahead of [-halfLong + 0.25, halfLong - 0.25])
      for (const right of [-halfWide + 0.25, halfWide - 0.25]) {
        tools('cylinder', [ahead, height / 2 + 0.45, right], [0, 0, 0], [0.46, 0.46, height + 1.7], 'log', { sides: 6 });
        tools('cone', [ahead, height + 1.5, right], [0, 0, 0], [0.44, 0.44, 0.5], 'log', { sides: 6 });
      }
    for (let i = 0; i < 7; i++)
      tools('box', [0, height - 0.09, -halfWide + 0.3 + (i * (wide - 0.6)) / 6], [0, 0, 0], [long, 0.52, 0.16], i % 2 ? 'plank' : 'log');
    for (const side of [1, -1])
      bar(
        [halfLong - 0.2, side > 0 ? 0.2 : height - 0.3, -halfWide + 0.2],
        [halfLong - 0.2, side > 0 ? height - 0.3 : 0.2, halfWide - 0.2],
        0.2,
        'logDark',
      );
    for (const right of [-halfWide + 0.2, halfWide - 0.2]) {
      bar([-halfLong + 0.3, 0.2, right], [halfLong - 0.3, height - 0.3, right], 0.2, 'logDark');
      tools('box', [0, height + 0.75, right], [0, 0, 0], [long, 0.18, 0.24], 'log');
    }
    tools('box', [halfLong - 0.25, height + 0.75, 0], [0, 90, 0], [wide, 0.18, 0.24], 'log');
    for (let i = 0; i < 12; i++)
      tools(
        'box',
        [-halfLong - ramp + (ramp * (i + 0.5)) / 12, (height * (i + 0.5)) / 12 - 0.08, 0],
        [0, 0, 0],
        [ramp / 12 + 0.06, wide - 2 * side - 0.1, 0.18],
        i % 2 ? 'plank' : 'log',
      );
    for (const end of [-1, 1]) {
      bar(
        [-halfLong - ramp, -0.1, end * (halfWide - side - 0.1)],
        [-halfLong, height - 0.1, end * (halfWide - side - 0.1)],
        0.24,
        'logDark',
      );
      for (let ahead = -halfLong + 1; ahead <= halfLong - 0.5; ahead += 2) stop(ahead, end * (halfWide + 0.1));
    }
    for (let right = -halfWide + 0.5; right <= halfWide - 0.4; right += 1) stop(halfLong + 0.1, right);
  }
  // A gate that shuts a way: what stays there, and what goes up. Both are placed by the map, see area-world.js.
  const jambs = (at, yaw, [, wide]) => {
    const tools = thing(at, yaw),
      height = wide / 2 + 0.35;
    for (const side of [-1, 1]) {
      tools('cylinder', [0, 2.1, side * height], [0, 0, 0], [0.9, 0.9, 5], 'log', { sides: 7 });
      tools('cone', [0, 5, side * height], [0, 0, 0], [0.9, 0.9, 0.9], 'log', { sides: 7 });
    }
    tools('box', [0, 4.3, 0], [0, 0, 0], [0.5, 2 * height + 0.7, 0.5], 'logDark');
  };
  const shutter = (yaw, [, wide]) => {
    const tools = thing([0, 0, 0], yaw),
      count = Math.round((wide - 0.6) / 0.6) + 1;
    for (let i = 0; i < count; i++) {
      const right = (i - (count - 1) / 2) * 0.6;
      tools('cylinder', [0, 1.6, right], [0, 0, 0], [0.52, 0.52, 3.8], i % 2 ? 'log' : 'logDark', { sides: 6 });
      tools('cone', [0, 3.75, right], [0, 0, 0], [0.5, 0.5, 0.6], i % 2 ? 'log' : 'logDark', { sides: 6 });
    }
    for (const y of [0.9, 2.5]) tools('box', [-0.3, y, 0], [0, 0, 0], [0.2, wide - 0.1, 0.36], 'iron');
    skull(tools, [0.42, 2.3, 0], 0.95);
    skull(thing([0, 0, 0], yaw + 180), [0.42, 2.3, 0], 0.95);
  };
  const leverBase = (x, z) => {
      const place = on(x, z);
      add('box', [x, place[1] + 0.35, z], [0, -35, 0], [0.9, 0.6, 0.8], 'logDark');
      add('box', [x, place[1] + 0.72, z], [0, -35, 0], [0.7, 0.3, 0.12], 'iron');
      block(x, z, 0.4, 0.7);
    },
    leverArm = () => {
      add('box', [0, 0.65, 0], [0, 0, 0], [0.14, 0.14, 1.4], 'log');
      add('box', [0, 1.4, 0], [0, 0, 0], [0.26, 0.26, 0.3], 'clothA');
    };
  // ---------- what the kinds of areas ask for (area-kinds.js) ----------
  // What the orcs stand around, and what they worship: a post of skulls.
  const gather = campfire,
    idol = (x, z, yaw) => {
      const tools = thing(on(x, z), yaw);
      tools('cylinder', [0, 0.3, 0], [0, 0, 0], [2.4, 2.4, 0.8], 'rockC', { sides: 7, top: 0.85 });
      tools('cylinder', [0, 3, 0], [0, 0, 0], [0.95, 0.95, 5.4], 'log', { sides: 7, top: 0.8 });
      for (const [up, options] of [
        [1.9, 1.5],
        [3.5, 1.3],
        [5.1, 1.5],
      ])
        skull(tools, [0.35, up, 0], options);
      tools('box', [0, 4.4, 0], [0, 0, 0], [0.35, 3.4, 0.35], 'logDark');
      for (const side of [-1, 1]) {
        tools('box', [0, 3.6, side * 1.45], [0, 0, 0], [0.08, 0.7, 1.4], 'clothA');
        tools('cone', [0, 6.4, side * 0.55], [0, 0, side * 22], [0.4, 0.4, 1.7], 'tusk', { sides: 5 });
      }
      block(x, z, 1.25, 5);
    };
  // Short stakes in a row, a sign, a stone that stands in a cave and one that hangs from its roof, so high over the floor.
  const stakes = (x, z, yaw, count) => {
    const outside = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    for (let i = 0; i < count; i++) {
      const up = (i - (count - 1) / 2) * 0.8,
        tools = thing(on(x + sin * up, z - outside * up), yaw + randomIn(-5, 5));
      tools('box', [0, 0.25, 0], [0, 0, randomIn(-6, 6)], [0.2, 0.24, 1], 'log');
    }
  };
  const sign = (x, z, yaw) => {
    const tools = thing(on(x, z), yaw);
    tools('box', [0, 0.9, 0], [0, 0, 0], [0.18, 0.18, 2], 'log');
    tools('box', [0, 1.6, 0.4], [0, 0, 8], [0.12, 1.4, 0.4], 'plank');
  };
  const stone = (x, z, width, height) => {
    const place = on(x, z);
    add('cone', [x, place[1] + height / 2 - 0.1, z], [0, randomIn(0, 60), 0], [width * 1.25, width * 1.25, height + 0.2], 'rockC', {
      sides: 6,
    });
    add(
      'cone',
      [x + width * 0.5, place[1] + height * 0.25, z + width * 0.2],
      [0, 20, 0],
      [width * 0.7, width * 0.7, height * 0.55],
      'rockB',
      { sides: 5 },
    );
    block(x, z, width * 0.55, height * 0.7);
  };
  const icicle = (x, z, height, up) =>
    add('cone', [x, floorAt(x, z).h + up - height / 2 + 0.4, z], [180, 0, 0], [0.9, 0.9, height], 'rockC', { sides: 5 });
  // What throws one to the boss: a catapult. Its arm is drawn round where it turns.
  function flinger(x, z, yaw) {
    const tools = thing(on(x, z), yaw),
      outside = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      stop = (ahead, right, width, height) => block(x + ahead * outside - right * sin, z + ahead * sin + right * outside, width, height);
    for (const side of [-1, 1]) {
      tools('box', [0, 0.75, side * 1.25], [0, 0, 0], [5.2, 0.42, 0.5], 'log');
      for (const ahead of [-1.9, 1.9]) {
        tools('cylinder', [ahead, 0.7, side * 1.72], [0, 0, 90], [1.5, 1.5, 0.34], 'plank', { sides: 10 });
        tools('cylinder', [ahead, 0.7, side * 1.8], [0, 0, 90], [0.5, 0.5, 0.36], 'iron', { sides: 8 });
      }
      tools('box', [0.5, 2.0, side * 1.15], [0, 0, 0], [0.5, 0.42, 2.9], 'logDark');
      tools('box', [-0.7, 1.9, side * 1.15], [-44, 0, 0], [0.36, 0.32, 3.1], 'log');
      tools('cone', [2.9, 1.1, side * 1.25], [-70, 0, 0], [0.5, 0.5, 1.9], 'tusk', { sides: 6 });
    }
    for (const ahead of [-2.3, 0, 2.3]) tools('box', [ahead, 0.75, 0], [0, 0, 0], [0.4, 2.5, 0.4], 'logDark');
    tools('box', [0.5, 3.4, 0], [0, 0, 0], [0.56, 2.9, 0.5], 'log');
    skull(tools, [0.95, 3.5, 0], 0.95);
    tools('cylinder', [0.5, 2.1, 0], [0, 0, 90], [0.4, 0.4, 2.3], 'iron', { sides: 8 });
    for (const side of [-1, 1]) {
      stop(0, side * 1.3, 0.9, 1.2);
      stop(-1.8, side * 1.4, 0.7, 1.2);
    }
    stop(1.8, 0, 1.2, 3);
    stop(-0.2, 0, 0.8, 2.5);
  }
  const flingerArm = () => {
    add('box', [-1.6, 0, 0], [0, 0, 0], [5.4, 0.36, 0.42], 'log');
    add('cylinder', [-4.4, 0.14, 0], [0, 0, 0], [1.9, 1.9, 0.44], 'plank', { sides: 9, top: 1.15 });
    add('cylinder', [-4.4, 0.3, 0], [0, 0, 0], [1.6, 1.6, 0.16], 'dark', { sides: 9 });
    add('box', [1.3, -0.1, 0], [0, 0, 0], [1.1, 1.3, 1.1], 'rockC');
  };
  // The great totem on the rim of the boss's pit, round 0, so high and as thick as twice half: faces that look towards those who come, a
  // flat back with rungs. Once it has fallen that back is a bridge, see canyon-places.js.
  const greatTotem = (high, half) => {
    const tools = thing([0, 0, 0], 180),
      width = 2 * half,
      stripe = ['clothA', 'bone', 'logDark'];
    tools('cylinder', [-0.12, high / 2 - 0.8, 0], [0, 0, 0], [width * 0.96, width * 0.96, high + 1.6], 'log', { sides: 9, top: 0.86 });
    tools('box', [-half + 0.16, high / 2, 0], [0, 0, 0], [0.32, 2.3, high], 'plank');
    for (const side of [-1, 1]) tools('box', [-half + 0.2, high / 2, side * 1.2], [0, 0, 0], [0.44, 0.22, high], 'logDark');
    for (let up = 0.8, i = 0; up < high - 0.3; up += 1.15, i++)
      tools('box', [-half - 0.03, up, 0], [0, 0, 0], [0.1, 2.2, 0.26], i % 4 ? 'logDark' : 'iron');
    for (let i = 0; i < 5; i++) {
      const up = high * (0.24 + i * 0.165);
      skull(tools, [half * 0.72, up, 0], 2.5 - i * 0.12);
      tools('cylinder', [-0.1, up - 2.05, 0], [0, 0, 0], [width * 1.06 - i * 0.08, width * 1.06 - i * 0.08, 0.55], stripe[i % 3], {
        sides: 9,
      });
    }
    for (const [up, length] of [
      [high * 0.62, 3.4],
      [high * 0.9, 4.4],
    ])
      for (const side of [-1, 1]) {
        tools('box', [0.5, up, side * (half + length * 0.36)], [0, 0, -side * 14], [0.34, length, 1.3], 'logDark');
        tools('box', [0.72, up - 0.1, side * (half + length * 0.36)], [0, 0, -side * 14], [0.1, length * 0.8, 0.8], 'clothA');
      }
    for (const side of [-1, 1]) tools('cone', [0.35, high + 0.5, side * 0.75], [0, 0, side * 20], [0.62, 0.62, 2.8], 'tusk', { sides: 6 });
  };
  // Spoils in a heap: gold with a few things sticking out.
  const heap = (x, z, right = 1.6) => {
    const place = on(x, z);
    add('cone', [x, place[1] + right * 0.32, z], [0, randomIn(0, 60), 0], [right * 2, right * 2, right * 0.72], 'brass', { sides: 9 });
    add(
      'cone',
      [x + right * 0.6, place[1] + right * 0.18, z - right * 0.4],
      [0, 20, 0],
      [right * 1.2, right * 1.2, right * 0.42],
      'brass',
      { sides: 7 },
    );
    for (let i = 0; i < 9; i++) {
      const angle = randomIn(0, 6.28),
        options = right * randomIn(0.7, 1.25);
      add(
        'box',
        [x + Math.cos(angle) * options, place[1] + 0.05, z + Math.sin(angle) * options],
        [randomIn(-9, 9), randomIn(0, 90), 0],
        [0.17, 0.17, 0.06],
        'brass',
        { castShadow: false },
      );
    }
    add('box', [x - right * 0.2, place[1] + right * 0.8, z], [24, randomIn(0, 360), 0], [0.12, 0.4, 1.3], 'steel');
    add('cylinder', [x + right * 0.3, place[1] + right * 0.6, z + right * 0.2], [22, 0, 14], [0.5, 0.5, 0.4], 'iron', {
      sides: 8,
      top: 0.7,
    });
    block(x, z, right * 0.85, right * 0.6);
  };
  // For an area that is turned these work with places in the world; their short forms below are what an area uses, see insideArea() in
  // area-props.js.
  const rope = list =>
    list.forEach(([x, z], i) => {
      const place = on(x, z),
        top = options => [options[0], ground(...options) + 1, options[1]];
      add('cylinder', [place[0], place[1] + 0.5, place[2]], [0, 0, 0], [0.16, 0.16, 1.4], 'log', { sides: 5 });
      if (i) beam(top(list[i - 1]), top([x, z]), 0.07, 'rope');
    });
  const pair = (x, z, offX, offZ) => {
    for (const side of [-1, 1]) {
      const [spotX, body] = beside(x, z, offX * side, offZ * side, 0.32);
      if (Math.hypot(spotX - x, body - z) < 7.5) torch(spotX, body);
    }
  };
  const planks = (start, body, count) => {
    const yaw = Math.atan2(body[1] - start[1], body[0] - start[0]) / DEGREE;
    for (let i = 0; i < count; i++) {
      const up = i / (count - 1),
        place = on(start[0] + (body[0] - start[0]) * up, start[1] + (body[1] - start[1]) * up, 0.06);
      add('box', place, [0, yaw + randomIn(-4, 4), 0], [0.42, 2.3, 0.12], i % 2 ? 'plank' : 'log');
    }
  };
  const steps = (start, body, wide) => {
    const distance = Math.hypot(body[0] - start[0], body[1] - start[1]),
      count = Math.round(distance / 1.2) + 1,
      yaw = Math.atan2(body[1] - start[1], body[0] - start[0]) / DEGREE;
    for (let i = 0; i < count; i++) {
      const up = i / (count - 1),
        x = start[0] + (body[0] - start[0]) * up,
        z = start[1] + (body[1] - start[1]) * up;
      add('box', [x, ground(x, z) - 0.05, z], [0, yaw, 0], [0.5, wide, 0.42], i % 2 ? 'log' : 'plank');
    }
  };
  // A tall standard over the boss's ground, drawn round 0 for what goes away with it. And the floor between the stands that sink, from a to
  // b along x, so wide to each side.
  const standard = (x, z, height) => {
    const tools = thing([x, 0, z], 180);
    tools('cylinder', [0, height / 2, 0], [0, 0, 0], [0.55, 0.55, height], 'log', { sides: 6, top: 0.7 });
    tools('box', [0.2, height - 0.4, 0], [0, 0, 0], [0.3, 4.4, 0.3], 'logDark');
    tools('box', [0.25, height - 3.2, 0], [0, 0, 0], [0.12, 3.4, 5.2], 'clothA');
    for (const [right, length] of [
      [-0.8, 2],
      [0, 2.8],
      [0.8, 2],
    ])
      tools('box', [0.36, height - 3, right], [0, 0, 12], [0.05, 0.34, length], 'bone', { castShadow: false });
    skull(tools, [0, height + 0.6, 0], 1.5);
  };
  const passage = (start, body, half) => {
    const [, y] = on(...body),
      yaw = Math.atan2(body[1] - start[1], body[0] - start[0]) / DEGREE,
      distance = Math.hypot(body[0] - start[0], body[1] - start[1]),
      tools = thing([start[0], y, start[1]], yaw),
      count = Math.round(distance / 0.62);
    for (let i = 0; i < count; i++)
      tools(
        'box',
        [((i + 0.5) * distance) / count, -0.09, 0],
        [0, 0, 0],
        [distance / count - 0.04, 2 * half, 0.2],
        i % 3 ? 'plank' : 'logDark',
      );
  };
  const own = {
    passage: (tools, start, body, half) => passage(tools.put(start, 0), tools.put(body, 0), half),
    pair: (tools, x, z, offX, offZ) => pair(...tools.put(x, z), ...tools.way(offX, offZ)),
    planks: (tools, start, body, count) => planks(tools.put(...start), tools.put(...body), count),
    steps: (tools, start, body, wide) => steps(tools.put(start, 0), tools.put(body, 0), wide),
  };
  return {
    gather,
    idol,
    stakes,
    sign,
    stone,
    icicle,
    flinger,
    flingerArm,
    greatTotem,
    heap,
    rope,
    standard,
    pair,
    planks,
    steps,
    passage,
    own,
    flames,
    fire,
    campfire,
    torch,
    skull,
    head,
    pike,
    gate,
    banner,
    rock,
    boulder,
    hut,
    rack,
    logs,
    post,
    crate,
    barrel,
    bones,
    ribs,
    shrub,
    dead,
    rim,
    edge,
    platform,
    jambs,
    shutter,
    leverBase,
    leverArm,
    placed: PLACED,
  };
};
