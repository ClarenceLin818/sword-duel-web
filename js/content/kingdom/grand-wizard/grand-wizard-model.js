// The Grand Wizard's body: the Wizard's (wizard-model.js) in crimson, and on top of it what shows his rank: a crown on his hood, a high
// collar, shoulder pieces and a longer beard.
import { MODEL_PARTS as BASE, PAINT_COLORS as BLUE, ENRAGED_PAINT } from '../wizard/wizard-model.js';
import { build } from '../../../engines/large-body-kit.js';
export { ENRAGED_PAINT };
export const PAINT_COLORS = {
  ...BLUE,
  robe: '#B3242C',
  robe2: '#951B26',
  deep: '#7A1420',
  deep2: '#64101B',
  lining: '#2C0A12',
  cream: '#2B2230',
  leather: '#3F2A2E',
  leather2: '#2B1C20',
  beard: '#F4F5FA',
  beard2: '#CDD2E2',
  wood: '#4A3440',
  wood2: '#35242F',
  crystal: '#8FD0FF',
  crystal2: '#5B8CFF',
  crystal3: '#E6F6FF',
  gem: '#5BB8FF',
  gem2: '#BFE6FF',
};
export const MODEL_PARTS = [
  ...BASE,
  ...build(({ part, loft, ring, box, disc, cone, tube, facing }) => {
    // the crown sits on the hood: a band, seven points, the one in front the highest, and a blue stone
    part('head');
    {
      const y = 0.33,
        back = -0.03,
        ringX = 0.19,
        ringZ = 0.196,
        sides = 14,
        at = (i, corner, height) => {
          const angle = (i / sides) * 2 * Math.PI + Math.PI / 2;
          return [Math.cos(angle) * ringX * corner, y + height - 0.03 * Math.sin(angle), back + Math.sin(angle) * ringZ * corner];
        };
      for (let i = 0; i < sides; i++) {
        const [first, offY, offZ, fourth] = [at(i, 1.03, 0), at(i + 1, 1.03, 0), at(i + 1, 1.1, 0.062), at(i, 1.1, 0.062)],
          [cornerA, cornerB, cornerC, cornerD] = [at(i, 0.94, 0), at(i + 1, 0.94, 0), at(i + 1, 1.02, 0.062), at(i, 1.02, 0.062)],
          out = [first[0], 0, first[2] - back],
          inn = out.map(value => -value);
        facing(first, offY, offZ, out, i % 2 ? 'gold' : 'gold2');
        facing(first, offZ, fourth, out, i % 2 ? 'gold' : 'gold2');
        facing(cornerA, cornerB, cornerC, inn, 'gold2');
        facing(cornerA, cornerC, cornerD, inn, 'gold2');
        if (i % 2 === 0) {
          const high = i === 0 ? 0.165 : 0.115,
            point = at(i, 1.17, high),
            corner = at(i - 0.8, 1.1, 0.06),
            vector = at(i + 0.8, 1.1, 0.06),
            nextLeft = at(i - 0.8, 1.02, 0.06),
            nextRight = at(i + 0.8, 1.02, 0.06);
          facing(corner, vector, point, out, 'gold');
          facing(nextLeft, nextRight, point, inn, 'gold2');
          facing(corner, nextLeft, point, [corner[0] - vector[0], 0, corner[2] - vector[2]], 'gold2');
          facing(vector, nextRight, point, [vector[0] - corner[0], 0, vector[2] - corner[2]], 'gold2');
        }
      }
      disc(0, y + 0.012, back + ringZ * 1.05, 0.026, 0.034, 0.022, 'gem', 6);
      disc(0, y + 0.012, back + ringZ * 1.05 + 0.02, 0.012, 0.016, 0.008, 'gem2', 6);
    }
    // a longer beard, tied with a gold ring
    loft(
      [
        [-0.4, 0.004, 0.006, 0.165],
        [-0.33, 0.026, 0.02, 0.17],
        [-0.255, 0.034, 0.026, 0.165],
        [-0.15, 0.05, 0.034, 0.158],
      ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
      (i, corner) => (corner % 3 ? 'beard' : 'beard2'),
    );
    loft(
      [
        [-0.275, 0.04, 0.032, 0.166],
        [-0.24, 0.042, 0.034, 0.165],
      ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
      'gold',
    );
    // a high collar that stands up behind his head
    part('chest');
    {
      const sides = 8,
        at = (i, corner, height) => {
          const angle = Math.PI * (1.02 + (0.96 * i) / sides);
          return [Math.cos(angle) * (0.185 + corner) * 1.12, 0.3 + height, Math.sin(angle) * (0.15 + corner) - 0.01];
        },
        tall = i => 0.2 + 0.1 * Math.sin((Math.PI * i) / sides) + (i % 2 ? 0 : 0.035);
      for (let i = 0; i < sides; i++) {
        const [first, second, offZ, fourth] = [at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0.085, tall(i + 1)), at(i, 0.085, tall(i))],
          out = [first[0] + second[0], -0.05, first[2] + second[2]],
          inn = out.map(value => -value),
          scale = 0.014,
          up = point => [point[0] * 1.02, point[1] + 0.02, point[2] * 1.02];
        facing(first, second, offZ, out, i % 2 ? 'robe' : 'robe2');
        facing(first, offZ, fourth, out, i % 2 ? 'robe' : 'robe2');
        const [cornerA, cornerB, cornerC, cornerD] = [first, second, offZ, fourth].map(point => [
          point[0] * (1 - scale * 4),
          point[1],
          point[2] * (1 - scale * 4),
        ]);
        facing(cornerA, cornerB, cornerC, inn, 'lining');
        facing(cornerA, cornerC, cornerD, inn, 'lining');
        facing(fourth, offZ, up(offZ), out, 'gold');
        facing(fourth, up(offZ), up(fourth), out, 'gold');
        facing(cornerD, cornerC, up(offZ), inn, 'gold2');
        facing(cornerD, up(offZ), up(fourth), inn, 'gold2');
      }
    }
    // shoulder pieces in three gold-edged layers, each with a spike
    for (const side of [-1, 1]) {
      for (const [x, y, width, depth, col] of [
        [0.17, 0.29, 0.09, 0.12, 'gold'],
        [0.215, 0.262, 0.085, 0.128, 'deep'],
        [0.255, 0.228, 0.075, 0.124, 'gold2'],
      ])
        loft(
          [
            [-0.03, 1],
            [0, 1.04],
            [0.03, 0.72],
            [0.045, 0.3],
          ].map(([height, radius]) => ring(width * radius, depth * radius, y + height, side * x, -0.004, 8)),
          col,
        );
      tube(
        [
          [side * 0.215, 0.3, -0.004, 0.026],
          [side * 0.262, 0.35, -0.004, 0.016],
          [side * 0.285, 0.41, -0.004, 0.003],
        ],
        'gold',
        6,
      );
    }
    // two long stoles with gold ends down the front of his cape
    for (const side of [-1, 1]) {
      box(side * 0.092, 0.105, 0.168, 0.03, 0.11, 0.01, 'gold', 0.2);
      box(side * 0.092, 0.108, 0.176, 0.021, 0.1, 0.008, 'deep', 0.2);
      disc(side * 0.092, 0.04, 0.183, 0.016, 0.016, 0.008, 'gem', 6);
    }
    // a second pair of horns, turned a quarter, makes the head of his staff a cage
    part('staff', 'staff');
    {
      const collar = 0.87;
      for (const side of [-1, 1])
        tube(
          [
            [0, collar - 0.13, side * 0.012, 0.018],
            [0, collar - 0.09, side * 0.078, 0.018],
            [0, collar - 0.01, side * 0.112, 0.016],
            [0, collar + 0.075, side * 0.092, 0.012],
            [0, collar + 0.15, side * 0.04, 0.003],
          ],
          i => (i % 2 ? 'gold' : 'gold2'),
          6,
        );
      cone(0, collar + 0.075, 0, 0.018, 0.1, 'crystal3', 5);
    }
  }),
];
