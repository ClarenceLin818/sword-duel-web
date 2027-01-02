// The Scout Sergeant's looks: the Scout's body with a buzz cut and a stern face in place of the cap and the smile, a row of gold medals in
// place of the sash, and a short stick for each hand.
// Real centimetres in the resting pose, as in small-body-kit.js. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { MODEL_PARTS as SCOUT, PAINT_COLORS as HIS } from '../scout/scout-model.js';
export { STICK_PAINT } from '../scout/scout-model.js';
const { part, loft, limb, disc, drawn } = modelKit;
export const PAINT_COLORS = {
  ...HIS,
  gold: '#F7B52C',
  gold2: '#FFE07A',
  red: '#D8483A',
  blue: '#3F6FD0',
  hair: '#4A3A36',
  stubble: '#4A5F7C',
};
export { HEAD };

// The chest is the Scout's up to where his sash begins, and without the pocket flaps, which would show between the medals.
const chest = part => {
  const cut = part.c.indexOf('sash'),
    made = { ...part, v: [], c: [] };
  part.c.slice(0, cut < 0 ? part.c.length : cut).forEach((colour, i) => {
    const value = part.v.slice(i * 9, i * 9 + 9),
      flap = colour === 'shirt2' && Math.max(value[1], value[4], value[7]) < -16.3 && Math.min(value[2], value[5], value[8]) > 101;
    if (!flap) {
      made.v.push(...value);
      made.c.push(colour);
    }
  });
  return made;
};
// How far forward the shirt is at x, on the front of his chest.
const front = x => 17.7 - 0.013 * x * x;
// One medal: a ribbon in two colours, a bar on top of it, and a thick gold disc with a pale star. big: how large.
const star = (x, ahead, z, radius, col) => {
  const at = (angle, scale, group) => [x + Math.sin(angle) * scale, -group, z + Math.cos(angle) * scale];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5,
      count = (2 * Math.PI) / 10;
    loft(
      [
        [at(angle, radius, ahead), at(angle + count, radius * 0.5, ahead), [x, -ahead, z], at(angle - count, radius * 0.5, ahead)],
        [
          at(angle, radius * 0.86, ahead + 0.7),
          at(angle + count, radius * 0.43, ahead + 0.7),
          [x, -ahead - 0.7, z],
          at(angle - count, radius * 0.43, ahead + 0.7),
        ],
      ],
      col,
    );
  }
};
const medal = (x, top, big, firstColour, secondColour) => {
  const width = 2.5 * big,
    long = 6.2 * big,
    ahead = front(x) - 0.4,
    radius = 3.7 * big,
    z = top - long - radius * 0.72;
  for (const [side, above] of [
    [-1, firstColour],
    [0, secondColour],
    [1, firstColour],
  ])
    loft(
      [
        [top, 0.0],
        [top - long, 0.5],
      ].map(([y, offset]) =>
        [
          [side * width * 0.667 - width * 0.334, 0],
          [side * width * 0.667 + width * 0.334, 0],
          [side * width * 0.667 + width * 0.334, 1.7],
          [side * width * 0.667 - width * 0.334, 1.7],
        ].map(([up, depth]) => [x + up, -(ahead + depth + offset), y]),
      ),
      above,
    );
  limb(
    [x - width * 1.25, -ahead - 1.1, top + 0.2],
    [x + width * 1.25, -ahead - 1.1, top + 0.2],
    [
      [0, 1.2],
      [1, 1.2],
    ],
    'gold',
    6,
  );
  disc(x, ahead + 0.3, z, radius, radius, 2.6, 'gold', 14);
  star(x, ahead + 2.7, z, radius * 0.78, 'gold2');
};
const medals = drawn(() => {
  part('spine_03', 'medals');
  medal(-8.6, 113.6, 1.5, 'red', 'white');
  medal(4.4, 113.6, 1.1, 'blue', 'white');
  medal(13.6, 113, 1.1, 'red', 'gold2');
  medal(9, 100.6, 1.0, 'white', 'blue');
});
// His neckerchief has a knot but no long ends, which would hang over the medals.
const collar = part => {
  const made = { ...part, v: [], c: [] };
  part.c.forEach((colour, i) => {
    const value = part.v.slice(i * 9, i * 9 + 9);
    if (Math.min(value[2], value[5], value[8]) >= 112) {
      made.v.push(...value);
      made.c.push(colour);
    }
  });
  return made;
};
// His head is the Scout's up to where the cap begins, without its rosy cheeks. The view closes and squashes the eyes and the mouth, as it
// does the Scout's.
const bald = part => {
  const made = { ...part, v: [], c: [] };
  part.c.slice(0, part.c.indexOf('cap2')).forEach((colour, i) => {
    if (colour !== 'cheek') {
      made.v.push(...part.v.slice(i * 9, i * 9 + 9));
      made.c.push(colour);
    }
  });
  return made;
};
// Hair cut so short that it follows the skull: dark on top, and a paler band that runs out over the ears and the neck. front: 1 at his
// forehead, -1 at the back.
const shell = (low, high, radius, col, rows) =>
  loft(
    Array.from({ length: rows + 1 }, (unused, index) =>
      Array.from({ length: 18 }, (unused, i) => {
        const angle = ((i + 0.5) / 18) * 2 * Math.PI,
          front = Math.sin(angle),
          lift = low(front) + ((high(front) - low(front)) * index) / rows,
          height = (lift * Math.PI) / 180,
          scale = HEAD.r + radius * (index ? 1 : 0.2);
        return [scale * Math.cos(height) * Math.cos(angle), -scale * Math.cos(height) * front, HEAD.z + scale * Math.sin(height)];
      }),
    ),
    col,
  );
const line = front => 14 + 30 * front,
  fade = front => line(front) + 8 - 4 * front;
// The flat upper lids and the brows both run down towards the nose.
const lid = (x, scale) => 3.0 + 0.34 * (x * scale - 8),
  eye = scale =>
    loft(
      [
        [1, 0],
        [1, 0.35],
        [0.82, 1],
      ].map(([middle, offset]) =>
        Array.from({ length: 16 }, (unused, i) => {
          const angle = ((i + 0.5) / 16) * 2 * Math.PI,
            x = scale * 8 + 6.6 * middle * Math.cos(angle);
          return [x, -(17.2 + 6 * offset), HEAD.eyes + Math.min(lid(x, scale) - (1 - middle) * 2, 7.6 * middle * Math.sin(angle))];
        }),
      ),
      'white',
    );
const brow = scale =>
  loft(
    [
      [1.2, 2.5],
      [5, 3.1],
      [10.5, 3.0],
      [16, 1.7],
    ].map(([x, height], i) => {
      const z = HEAD.eyes + lid(x * scale, scale) - 0.5,
        ahead = [25.2, 25.4, 24.2, 19.5][i];
      return [
        [0, -ahead],
        [height, -ahead + 0.5],
        [height, -13],
        [0, -13],
      ].map(([up, y]) => [x * scale, y, z + up]);
    }),
    'hair',
  );
const sulk = (width, height, ahead, depth, z, col) =>
  loft(
    [
      [1, 0],
      [1, 0.35],
      [0.82, 1],
    ].map(([middle, offset]) =>
      Array.from({ length: 12 }, (unused, i) => {
        const angle = ((i + 0.5) / 12) * 2 * Math.PI,
          x = width * middle * Math.cos(angle);
        return [x, -(ahead + depth * offset), z + height * middle * Math.sin(angle) - 0.055 * x * x];
      }),
    ),
    col,
  );
const head = drawn(() => {
  part('head');
  shell(line, fade, 0.35, 'stubble', 2);
  shell(
    front => fade(front) - 1,
    () => 89,
    0.8,
    'hair',
    6,
  );
  for (const side of [-1, 1]) brow(side);
  part('head', 'eyes');
  for (const side of [-1, 1]) eye(side);
  part('head', 'pupils');
  for (const side of [-1, 1]) disc(side * 6.9, 22.6, HEAD.pupils - 0.9, 2.9, 3.1, 1.4, 'ink', 10);
  part('head', 'mouth');
  sulk(5.6, 2.2, 17.2, 3.6, HEAD.mouth + 0.4, 'ink');
});
// How open his eyes and mouth are in each mood, as in express in view.js. He doesn't smile when he wins either.
export const FACE_EXPRESSIONS = {
  focus: [1, 1, 0.55, 0],
  shout: [1, 1, 1.35, 0],
  smirk: [0.9, 1, 0.55, 0],
  happy: [0.95, 1, 0.55, 0],
  sad: [0.8, 1, 0.55, 0],
};
export const MODEL_PARTS = [
  ...SCOUT.filter(part => !['eyes', 'pupils', 'mouth'].includes(part.group)).map(part =>
    part.bone === 'spine_03'
      ? chest(part)
      : part.bone === 'spine_05'
        ? collar(part)
        : part.bone === 'head' && part.group !== 'grit'
          ? bald(part)
          : part,
  ),
  ...head,
  ...medals,
];

// One stick, made for one hand: y runs from the hand to the tip. hit and tip: as for the other weapons.
const [stick] = drawn(() => {
  part('stick');
  const bend = y => 1.1 * Math.sin((y + 10) / 19),
    at = (y, radius) =>
      Array.from({ length: 7 }, (unused, i) => {
        const angle = ((i + 0.5) / 7) * 2 * Math.PI;
        return [bend(y) - bend(0) + Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      });
  loft([at(-15, 2.6), at(-13, 3.5), at(-8, 3.0)], 'wood2');
  loft([at(-8.5, 3.4), at(8.5, 3.4)], 'wrap');
  loft([at(8, 2.9), at(30, 3.3)], 'wood');
  loft([at(29, 3.4), at(52, 4.1)], 'wood');
  loft([at(51, 4.1), at(64, 4.9), at(70, 5.0)], 'wood');
  loft([at(69.5, 5.0), at(73, 4.1)], 'pale');
});
export const TWO_STICKS_MODEL = { name: 'Two sticks', base: 10, hit: [14, 72, 0], tip: 73, butt: -15, part: stick };
