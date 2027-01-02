// The things of an orc fortress, on top of those in orc-props.js: palisades with a walkway, a gatehouse between leaning towers,
// watchtowers, banner poles, braziers, war drums, burrows, and the keep with its throne tusks. Our own design, out of the wood, hide, bone
// and red cloth of Orc Canyon.
// What the words mean and how they are turned with their area: area-props.js. Everything that somebody could walk into also stands in the
// way.
const DEGREE = Math.PI / 180;
export const FORTRESS_PAINT = {
  roof: { hex: '#8E2F24' },
  roof2: { hex: '#74261F' },
  wall: { hex: '#7A4A38' },
  wall2: { hex: '#673D30' },
  earth: { hex: '#9A6242' },
  glow: { hex: '#FF9A3C', unlit: true },
};
const PLACED = { gatehouse: 2, watchtower: 2, pole: 2, brazier: -1, drum: 2, burrow: 2, keep: 2, dais: 2, ribring: -1 };
export const fortressProps = tools => {
  const { add, on, thing, block, flames, skull, rr: randomIn } = tools;
  // The way out of a thing's own directions into the world, for what stands in the way.
  const stops = (x, z, yaw) => (ahead, right, width, height) =>
    block(
      x + ahead * Math.cos(yaw * DEGREE) - right * Math.sin(yaw * DEGREE),
      z + ahead * Math.sin(yaw * DEGREE) + right * Math.cos(yaw * DEGREE),
      width,
      height,
    );
  // A log from one place to another, both as [ahead, up, to the right].
  const bar = (tools, start, end, width, mat, options) => {
    const way = end.map((value, i) => value - start[i]),
      length = Math.hypot(...way);
    tools(
      'box',
      start.map((value, i) => value + way[i] / 2),
      [Math.asin(way[1] / length) / DEGREE, Math.atan2(way[2], way[0]) / DEGREE, 0],
      [length, width, width],
      mat,
      options,
    );
  };
  // A tusk that bends: from a to b, sagging out by the third place, in four pieces that get thinner.
  const tusk = (tools, start, end, out, width, mat = 'bone') => {
    let point = start;
    for (let i = 1; i <= 4; i++) {
      const up = i / 4,
        scale = Math.sin(up * Math.PI) * 1,
        spot = start.map((value, axis) => value + (end[axis] - value) * up + out[axis] * scale),
        way = spot.map((value, axis) => value - point[axis]),
        length = Math.hypot(...way);
      tools(
        'box',
        point.map((value, axis) => value + way[axis] / 2),
        [Math.asin(way[1] / length) / DEGREE, Math.atan2(way[2], way[0]) / DEGREE, 0],
        [length + 0.14, width * (1.12 - up * 0.86), width * (1.12 - up * 0.86)],
        i === 4 ? 'tusk' : mat,
      );
      point = spot;
    }
  };
  // The wall: thick logs with cut points, bound with two iron bands, and a walkway on the inside. pts: places in the world it goes along;
  // the inside is to the right of the way. low: how far under the ground beside it the logs begin.
  const palisade = (pts, height = 6) => {
    for (let i = 1; i < pts.length; i++) {
      const [startX, startZ] = pts[i - 1],
        [endX, endZ] = pts[i],
        distance = Math.hypot(endX - startX, endZ - startZ),
        yaw = Math.atan2(endZ - startZ, endX - startX) / DEGREE,
        count = Math.max(1, Math.round(distance / 0.98)),
        y = (on(startX, startZ)[1] + on(endX, endZ)[1]) / 2,
        tools = thing([startX, y, startZ], yaw);
      for (let widthAt = 0; widthAt < count; widthAt++) {
        const ahead = ((widthAt + 0.5) * distance) / count,
          up = height * randomIn(0.93, 1.09),
          material = widthAt % 3 ? 'log' : 'logDark';
        tools(
          'cylinder',
          [ahead, up / 2 - 1, 0],
          [randomIn(-1.5, 1.5), widthAt * 37, randomIn(-1.5, 1.5)],
          [1.06, 1.06, up + 2],
          material,
          { sides: 6 },
        );
        tools('cone', [ahead, up + 0.45, 0], [0, widthAt * 37, 0], [1.04, 1.04, 1.1], material, { sides: 6 });
        block(startX + ((endX - startX) * (widthAt + 0.5)) / count, startZ + ((endZ - startZ) * (widthAt + 0.5)) / count, 0.95, height);
      }
      for (const up of [0.3, 0.72])
        for (const side of [-1, 1])
          tools('box', [distance / 2, height * up, side * 0.56], [0, 0, 0], [distance + 0.2, 0.12, 0.34], 'iron', { castShadow: false });
      tools('box', [distance / 2, height - 1.7, 1.25], [0, 0, 0], [distance + 0.4, 1.5, 0.18], 'plank');
      for (let ahead = 1.2; ahead < distance; ahead += 2.6)
        bar(tools, [ahead, height - 3.3, 0.55], [ahead, height - 1.8, 1.8], 0.2, 'logDark');
    }
  };
  // Two towers of logs that lean against each other over the way, a walkway between them, a gate that is pulled up, two great tusks that
  // cross and a red cloth on either side. One goes through towards yaw. half: how wide the way is to each side.
  function gatehouse(x, z, yaw, half = 2.4) {
    const place = on(x, z),
      tools = thing(place, yaw),
      stop = stops(x, z, yaw),
      height = 9.4,
      at = half + 2.1;
    for (const side of [-1, 1]) {
      for (const ahead of [-1.7, 1.7])
        for (const right of [-1.45, 1.45]) {
          bar(tools, [ahead * 1.15, -1, side * at + right * 1.15], [ahead * 0.86, height, side * (at - 0.55) + right * 0.9], 0.92, 'log');
          tools('cone', [ahead * 0.86, height + 0.55, side * (at - 0.55) + right * 0.9], [0, 0, 0], [0.9, 0.9, 1.3], 'log', { sides: 6 });
        }
      tools('box', [0, height * 0.36 - 0.5, side * (at - 0.18)], [0, 0, side * 3], [3.3, 2.9, height * 0.72 + 1], 'wall');
      for (const up of [0.16, 0.44, 0.72])
        tools(
          'box',
          [0, height * up, side * (at - 0.06 - up * 0.5)],
          [0, 0, side * 3],
          [4.1 - up * 0.6, 3.7 - up * 0.6, 0.42],
          up > 0.5 ? 'iron' : 'logDark',
        );
      tools('box', [0, height * 0.8, side * (at - 0.5)], [0, 0, 0], [4.3, 3.8, 0.34], 'plank');
      for (const end of [-1, 1]) {
        tools('box', [end * 2.02, height * 0.47, side * (at - 0.25)], [end * -3, 0, 0], [0.09, 1.7, 4.1], 'clothA');
        for (const [right, length] of [
          [-0.42, 1],
          [0, 1.5],
          [0.42, 1],
        ])
          tools('box', [end * 2.1, height * 0.52, side * (at - 0.25) + right], [end * -3, 0, 10], [0.05, 0.16, length], 'bone', {
            castShadow: false,
          });
      }
      tools('cylinder', [0, height * 0.8 + 1.9, side * (at - 0.55)], [0, 30, 0], [4.6, 4.6, 1.5], 'roof', { sides: 8, top: 0.35 });
      tools('cylinder', [0, height * 0.8 + 1.22, side * (at - 0.55)], [0, 30, 0], [4.9, 4.9, 0.26], 'iron', { sides: 8 });
      tools('cone', [0, height * 0.8 + 3.2, side * (at - 0.55)], [0, 0, 0], [0.5, 0.5, 1.6], 'tusk', { sides: 5 });
      tusk(tools, [-2.5, 0.2, side * (half + 0.5)], [-2.2, 9.6, -side * 1.5], [-0.5, 0.6, side * 1.5], 0.95);
      tusk(tools, [2.5, 0.2, side * (half + 0.5)], [2.2, 9.6, -side * 1.5], [0.5, 0.6, side * 1.5], 0.95);
      stop(0, side * (half + 1.9), 1.9, 8);
      for (const ahead of [-1.9, 1.9]) stop(ahead, side * (half + 1.6), 1.25, 8);
    }
    tools('box', [0, 6.35, 0], [0, 0, 0], [2.8, 2 * half + 1.4, 0.5], 'logDark');
    tools('box', [0, 7.3, -0], [0, 0, 0], [2.6, 2 * half + 1.2, 0.22], 'plank');
    for (const ahead of [-1.3, 1.3]) tools('box', [ahead, 7.9, 0], [0, 0, 0], [0.2, 2 * half + 1, 0.9], 'log');
    for (let i = 0, count = Math.round((half * 2) / 0.62); i < count; i++) {
      const right = (i - (count - 1) / 2) * 0.62;
      tools('box', [0.2, 5.6, right], [0, 0, 0], [0.26, 0.4, 1.6], i % 2 ? 'log' : 'logDark');
      tools('cone', [0.2, 4.55, right], [180, 0, 0], [0.38, 0.38, 0.7], 'iron', { sides: 5 });
    }
    tools('box', [0.2, 5.5, 0], [0, 0, 0], [0.36, 2 * half, 0.24], 'iron');
    for (const side of [-1, 1])
      for (let scale = 0; scale < 5; scale++)
        tools('box', [-1.55, 6.0 - scale * 0.42, side * (half - 0.35)], [0, scale % 2 ? 90 : 0, 0], [0.09, 0.26, 0.44], 'iron', {
          castShadow: false,
        });
  }
  // A watchtower on four splayed legs, with a low round roof and a banner that hangs from it.
  function watchtower(x, z, yaw, height = 11) {
    const tools = thing(on(x, z), yaw),
      stop = stops(x, z, yaw);
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        bar(tools, [side * 2.5, -1, end * 2.5], [side * 1.45, height, end * 1.45], 0.6, 'log');
        bar(tools, [side * 1.45, height, end * 1.45], [side * 1.45, height + 2.9, end * 1.45], 0.34, 'logDark');
        stop(side * 2.3, end * 2.3, 0.75, height);
      }
    for (const [spotX, spotZ] of [
      [0.12, 0.45],
      [0.45, 0.8],
    ])
      for (const side of [-1, 1]) {
        const scale = up => 2.5 - 1.05 * up;
        bar(
          tools,
          [side * scale(spotX), height * spotX, -scale(spotX)],
          [side * scale(spotZ), height * spotZ, scale(spotZ)],
          0.3,
          'logDark',
        );
        bar(
          tools,
          [-scale(spotX), height * spotZ, side * scale(spotZ)],
          [scale(spotZ), height * spotX, side * scale(spotX)],
          0.3,
          'logDark',
        );
      }
    tools('box', [0, height, 0], [0, 0, 0], [4.3, 4.3, 0.4], 'plank');
    for (const side of [-1, 1]) {
      tools('box', [side * 2.0, height + 0.75, 0], [0, 0, 0], [0.26, 4.3, 1.1], 'log');
      tools('box', [0, height + 0.75, side * 2.0], [0, 0, 0], [4.3, 0.26, 1.1], 'log');
    }
    tools('cylinder', [0, height + 2.95, 0], [0, 0, 0], [6.0, 6.0, 0.28], 'iron', { sides: 9 });
    tools('cylinder', [0, height + 3.75, 0], [0, 0, 0], [5.7, 5.7, 1.6], 'roof', { sides: 9, top: 0.42 });
    tools('cone', [0, height + 5.3, 0], [0, 0, 0], [2.4, 2.4, 1.7], 'roof2', { sides: 9 });
    tools('cone', [0, height + 6.6, 0], [0, 0, 0], [0.45, 0.45, 1.9], 'tusk', { sides: 5 });
    tools('box', [2.25, height - 2.2, 0], [0, 0, 0], [0.08, 1.9, 4.4], 'clothA');
    for (const [right, length] of [
      [-0.5, 1.2],
      [0, 1.8],
      [0.5, 1.2],
    ])
      tools('box', [2.32, height - 1.9, right], [0, 0, 10], [0.05, 0.18, length], 'bone', { castShadow: false });
    skull(tools, [2.25, height + 0.5, 0], 0.8);
  }
  // A banner on a tall pole, for an avenue: one long cloth, a small skull and iron at its foot.
  const pole = (x, z, yaw, height = 7) => {
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, height / 2 - 0.3, 0], [0, 0, 0], [0.34, 0.34, height + 0.6], 'log', { sides: 6, top: 0.7 });
    tools('cylinder', [0, 0.25, 0], [0, 0, 0], [0.9, 0.9, 0.6], 'wall2', { sides: 7, top: 0.8 });
    tools('box', [0.18, height - 0.35, 0], [0, 0, 0], [0.18, 1.7, 0.18], 'logDark');
    tools('box', [0.2, height - 2.25, 0], [0, 0, 0], [0.07, 1.25, 3.6], 'clothA');
    for (const [right, length] of [
      [-0.32, 0.9],
      [0, 1.4],
      [0.32, 0.9],
    ])
      tools('box', [0.26, height - 2, right], [0, 0, 10], [0.04, 0.14, length], 'bone', { castShadow: false });
    skull(tools, [0, height + 0.3, 0], 0.62);
    block(x, z, 0.3, height);
  };
  const brazier = (x, z) => {
    const [, y] = on(x, z);
    for (let i = 0; i < 3; i++) {
      const angle = i * 120 * DEGREE;
      add('box', [x + Math.cos(angle) * 0.42, y + 0.55, z + Math.sin(angle) * 0.42], [0, -i * 120, 0], [0.16, 0.16, 1.3], 'iron');
    }
    add('cylinder', [x, y + 1.3, z], [0, 0, 0], [1.5, 1.5, 0.6], 'iron', { sides: 8, top: 1.25 });
    add('cylinder', [x, y + 1.58, z], [0, 0, 0], [1.5, 1.5, 0.12], 'glow', { sides: 8, castShadow: false });
    flames([x, y + 1.6, z], 1.15);
    block(x, z, 0.75, 2.2);
  };
  const drum = (x, z, yaw) => {
    const tools = thing(on(x, z), yaw),
      stop = stops(x, z, yaw);
    for (const side of [-1, 1]) {
      bar(tools, [-0.9, 0, side * 1.35], [0.2, 2.5, side * 1.35], 0.26, 'logDark');
      bar(tools, [0.9, 0, side * 1.35], [-0.2, 2.5, side * 1.35], 0.26, 'logDark');
    }
    tools('cylinder', [0, 1.75, 0], [90, 0, 0], [2.5, 2.5, 1.5], 'log', { sides: 12 });
    for (const side of [-1, 1]) {
      tools('cylinder', [side * 0.78, 1.75, 0], [90, 0, 0], [2.35, 2.35, 0.08], 'hide', { sides: 12 });
      tools('cylinder', [side * 0.62, 1.75, 0], [90, 0, 0], [2.64, 2.64, 0.2], 'iron', { sides: 12 });
    }
    tools('box', [0.85, 1.75, 0], [0, 0, 40], [0.05, 0.2, 1.2], 'clothA', { castShadow: false });
    tools('box', [0.85, 1.75, 0], [0, 0, -40], [0.05, 0.2, 1.2], 'clothA', { castShadow: false });
    stop(0, 0, 1.4, 3);
  };
  // A mound of earth that somebody lives under.
  const burrow = (x, z, yaw) => {
    const tools = thing(on(x, z), yaw);
    tools('cylinder', [0, 0.7, 0], [0, 10, 0], [6.2, 6.2, 2.4], 'earth', { sides: 10, top: 0.72 });
    tools('cylinder', [0, 2.4, 0], [0, 28, 0], [4.4, 4.4, 1.1], 'earth', { sides: 9, top: 0.45 });
    tools('box', [2.7, 0.9, 0], [-8, 0, 0], [0.6, 1.5, 1.9], 'dark');
    for (const side of [-1, 1]) tusk(tools, [2.95, -0.2, side * 1.15], [2.8, 2.9, -side * 0.35], [0.2, 0.3, side * 0.5], 0.42);
    tools('box', [2.7, 2.05, 0], [0, 0, 0], [0.7, 2.7, 0.34], 'logDark');
    for (const [ahead, right] of [
      [-1.2, 1.2],
      [-0.4, -1.7],
      [-2, -0.4],
    ]) {
      tools('box', [ahead, 2.9, right], [randomIn(-14, 14), 0, randomIn(-14, 14)], [0.16, 0.16, 1.9], 'log');
    }
    block(x, z, 3, 3);
  };
  // Three broad steps of stone. The rules know it as a platform with a ramp (decks in area-land.js), whose measures it gets: the middle of
  // the platform at x, z; one walks up towards yaw.
  const dais = (x, z, yaw, { long, wide, up, ramp }) => {
    const place = [x, tools.floorAt(x, z).h, z],
      piece = thing(place, yaw),
      count = 3;
    piece('box', [0, up / 2 - 0.4, 0], [0, 0, 0], [long, wide, up + 0.8], 'wall');
    piece('box', [0, up - 0.03, 0], [0, 0, 0], [long + 0.1, wide + 0.2, 0.1], 'wall2');
    for (let i = 0; i < count; i++) {
      const ahead = -long / 2 - ramp + (ramp * (i + 0.5)) / count,
        height = (up * (i + 0.62)) / count;
      piece('box', [ahead, height / 2 - 0.3, 0], [0, 0, 0], [ramp / count + 0.04, wide - 0.6, height + 0.6], i % 2 ? 'wall' : 'wall2');
    }
    for (const side of [-1, 1])
      piece('box', [-long / 2 - ramp / 2, up * 0.35, side * (wide / 2 - 0.1)], [0, 0, 0], [ramp + 0.2, 0.5, up * 0.8], 'logDark');
  };
  // The keep: a leaning base of stone, a drum of logs on it, and two low roofs. Its door looks to yaw, between four tusks as high as the
  // drum. k: how many times as big.
  function keep(x, z, yaw, scale = 1) {
    const piece = thing(on(x, z), yaw),
      scaled = stops(x, z, yaw),
      tools = (shape, at, turn, size, mat, options) =>
        piece(
          shape,
          at.map(value => value * scale),
          turn,
          size.map(value => value * scale),
          mat,
          options,
        ),
      stop = (ahead, right, width, height) => scaled(ahead * scale, right * scale, width * scale, height * scale),
      gateZ = -9.5;
    tools('cylinder', [gateZ, 1.6, 0], [0, 15, 0], [21, 21, 5.2], 'wall', { sides: 12, top: 0.88 });
    tools('cylinder', [gateZ, 4.3, 0], [0, 15, 0], [18.9, 18.9, 0.5], 'iron', { sides: 12 });
    tools('cylinder', [gateZ, 7.6, 0], [0, 15, 0], [16.4, 16.4, 7], 'logDark', { sides: 12 });
    for (let i = 0; i < 30; i++) {
      const angle = (i + 0.5) * 12 * DEGREE,
        right = 8.15;
      if (Math.cos(angle) > 0.93) continue;
      tools(
        'cylinder',
        [gateZ + Math.cos(angle) * right, 7.5, Math.sin(angle) * right],
        [0, i * 12, 0],
        [1.35, 1.35, 6.8],
        i % 3 ? 'log' : 'logDark',
        { sides: 6 },
      );
    }
    for (const up of [5.4, 9.7]) tools('cylinder', [gateZ, up, 0], [0, 15, 0], [18.1, 18.1, 0.55], 'iron', { sides: 12 });
    tools('cylinder', [gateZ, 11.2, 0], [0, 15, 0], [23, 23, 0.45], 'logDark', { sides: 12 });
    tools('cylinder', [gateZ, 12.9, 0], [0, 15, 0], [22.4, 22.4, 3.1], 'roof', { sides: 12, top: 0.46 });
    tools('cylinder', [gateZ, 15.2, 0], [0, 15, 0], [8.8, 8.8, 2.6], 'logDark', { sides: 12 });
    tools('cylinder', [gateZ, 16.4, 0], [0, 15, 0], [12.6, 12.6, 0.36], 'logDark', { sides: 12 });
    tools('cylinder', [gateZ, 17.7, 0], [0, 15, 0], [12.2, 12.2, 2.4], 'roof2', { sides: 12, top: 0.34 });
    tools('cone', [gateZ, 20.6, 0], [0, 0, 0], [1.2, 1.2, 4.4], 'tusk', { sides: 6 });
    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.5) * 45 * DEGREE,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      tusk(tools, [gateZ + cos * 10.6, 11.3, sin * 10.6], [gateZ + cos * 11.4, 14.9, sin * 11.4], [cos * 0.9, 0, sin * 0.9], 0.62);
    }
    // the porch and its door
    tools('box', [-0.9, 2.9, 0], [0, 0, 0], [2.6, 8.4, 7.2], 'wall');
    tools('box', [-0.7, 6.75, 0], [0, 0, 0], [3.3, 9.4, 0.7], 'logDark');
    tools('box', [0.46, 2.35, 0], [0, 0, 0], [0.16, 4.0, 5.6], 'dark');
    for (const side of [-1, 1]) {
      tools('box', [0.55, 2.4, side * 2.25], [0, 0, 0], [0.5, 0.55, 6], 'log');
      tools('box', [0.62, 2.2, side * 1.0], [0, 0, 0], [0.16, 1.72, 5], 'plank');
      for (const up of [1, 3.6]) tools('box', [0.72, up, side * 1.0], [0, 0, 0], [0.08, 1.76, 0.3], 'iron', { castShadow: false });
      tools('box', [0.5, 3.6, side * 3.35], [0, 0, 0], [0.1, 1.15, 4.6], 'clothA');
      for (const [right, length] of [
        [-0.26, 1.1],
        [0, 1.7],
        [0.26, 1.1],
      ])
        tools('box', [0.58, 3.9, side * 3.35 + right], [0, 0, 10], [0.05, 0.15, length], 'bone', { castShadow: false });
    }
    tools('cylinder', [-0.6, 8.1, 0], [0, 0, 0], [5.6, 9.8, 2], 'roof', { sides: 4, top: 0.3 });
    for (const side of [-1, 1]) {
      tusk(tools, [2.1, -0.4, side * 4.6], [1.0, 9.2, side * 2.4], [0.9, 0, side * 1.2], 1.25);
      tusk(tools, [0.9, -0.4, side * 7.3], [-0.4, 8.4, side * 5.6], [0.8, 0, side * 1.3], 1.05);
      stop(2, side * 4.7, 0.95, 8);
      stop(0.9, side * 7.4, 0.95, 8);
    }
    for (let right = -9; right <= 9; right += 1.5) stop(-0.6 - Math.max(0, Math.abs(right) - 4.5) * 0.75, right, 1.3, 9);
    stop(gateZ, 0, 9.6, 12);
  }
  // Six ribs in a ring round the portal, open to the front and the back.
  const ribring = (x, z, right = 4.7, height = 4.6) => {
    for (let i = 0; i < 6; i++) {
      const angle = (i * 60 + 30) * DEGREE,
        cos = Math.cos(angle),
        sin = Math.sin(angle),
        tools = thing(on(x, z), 0);
      tools('cylinder', [cos * right, 0.15, sin * right], [0, -i * 60, 0], [1.3, 1.3, 0.7], 'wall2', { sides: 7, top: 0.8 });
      tusk(tools, [cos * right, -0.1, sin * right], [cos * (right - 0.9), height, sin * (right - 0.9)], [cos * 0.8, 0, sin * 0.8], 0.62);
      block(x + cos * right, z + sin * right, 0.5, height);
    }
  };
  const own = {
    palisade: (tools, pts, height) =>
      palisade(
        pts.map(place => tools.put(...place)),
        height,
      ),
  };
  return {
    palisade,
    gatehouse,
    watchtower,
    pole,
    brazier,
    drum,
    burrow,
    dais,
    keep,
    ribring,
    placed: { ...tools.placed, ...PLACED },
    own: { ...tools.own, ...own },
  };
};
