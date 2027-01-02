// What Orc Canyon looks like: the orcs' things (orc-props.js), the colours of its ground, and what lies about on its walls and far away.
// The rules use it too, because what is drawn also stands in the way. No drawing here.
import { orcProps, PAINT_COLORS } from './orc-props.js';
import { placeAlongLine } from '../../engines/areas/area-props.js';
import { fortressProps, FORTRESS_PAINT } from './fortress-props.js';
export const LEVEL_LOOK = {
  lacks: ['storeys'],
  things: [orcProps, fortressProps],
  paint: { ...PAINT_COLORS, ...FORTRESS_PAINT, bank: { hex: '#8A5239' } },
  sea: '#c98b62',
  thin: ['sage', 'sage2', 'rope'],
  haze: ['#F0B98A', 45, 520],
  floor: '#8A5239',
  puffs: ['#A47F78', '#93716E'],
  dust: ['#D9A57C', '#B9774C'],
  soil: {
    path: '#C08153',
    pad: '#B9774C',
    ring: '#96593A',
    side: '#A4694A',
    bank: '#8A5239',
    den: '#6E4A40',
    bands: ['#8A4835', '#753E30', '#9A5539', '#683629'],
    tops: ['#985A3E', '#8E5138', '#A5834F'],
    low: '#C98A62',
    roof: ['#6B4640', '#5B3B39'],
  },
  // Along a road: pairs of torches and pikes, as far along it as the map says.
  road: (entry, { p: path }, areaProps) => {
    const at = share => placeAlongLine(path, share);
    for (const torch of areaProps.torches || []) entry.pair(...at(torch));
    for (const pike of areaProps.pikes || []) {
      const [x, z, offX, offZ] = at(pike);
      for (const side of [-1, 1]) entry.pike(...entry.beside(x, z, offX * side, offZ * side, 0.6), -60 * side, 3.2, 0.8);
    }
  },
  // Loose things on the walls and beside the ways.
  scatter: (tools, { land, box: [fromX, fromZ] }) => {
    const { rr: randomIn } = tools,
      far = land.FAR - 18,
      free = (x, z, margin) =>
        land.floorAt(x, z).d > margin &&
        land.shore(x, z) > 4.5 &&
        !land.CAVES.some(cave => {
          const pose = cave.at(x, z);
          return pose.r < pose.edge + 1;
        }),
      drop = (count, margin, place) => {
        for (let i = 0, index = 0; i < count && index < count * 40; index++) {
          const x = randomIn(fromX + 20, far),
            z = randomIn(fromZ + 16, 34);
          if (free(x, z, margin)) {
            place(x, z);
            i++;
          }
        }
      };
    drop(70, 2.4, (x, z) => tools.rock(x, z, randomIn(0.6, 1.9)));
    drop(120, 1.2, (x, z) => tools.shrub(x, z, randomIn(0.7, 1.3)));
    drop(16, 4, (x, z) => tools.dead(x, z, randomIn(2.6, 4.4)));
    drop(18, 1, (x, z) => tools.bones(x, z));
    drop(22, 3, (x, z) => tools.pike(x, z, randomIn(0, 360), randomIn(2.2, 3.6), 0.7));
    for (let i = 0; i < 150; i++) {
      const x = randomIn(-2, far),
        z = randomIn(-24, 28),
        place = land.floorAt(x, z);
      if (place.d < -0.4 && place.d > -1.6) {
        const path = tools.on(x, z);
        tools.add(
          'box',
          [x, path[1] + 0.05, z],
          [0, randomIn(0, 90), 0],
          [randomIn(0.18, 0.4), randomIn(0.18, 0.34), 0.16],
          tools.pick(['rockA', 'rockB', 'bank']),
          { castShadow: false },
        );
      }
    }
  },
  // Mesas far out on the plain.
  far: tools => {
    for (const [x, z, areaProps, height, margin] of [
      [60, -260, 38, 46, 'mesa2'],
      [210, -300, 52, 60, 'mesa2'],
      [400, -190, 40, 54, 'mesa'],
      [470, 60, 48, 62, 'mesa2'],
      [330, 250, 42, 44, 'mesa'],
      [120, 280, 50, 50, 'mesa2'],
      [-120, 190, 40, 42, 'mesa'],
      [-190, -60, 46, 56, 'mesa2'],
      [-60, -220, 30, 36, 'mesa'],
    ]) {
      tools.add(
        'cylinder',
        [x, tools.land.LOW + height * 0.22, z],
        [0, x % 50, 0],
        [areaProps * 2.7, areaProps * 2.5, height * 0.44],
        margin,
        { sides: 9, top: 0.82, castShadow: false },
      );
      tools.add(
        'cylinder',
        [x, tools.land.LOW + height * 0.68, z],
        [0, x % 70, 0],
        [areaProps * 2, areaProps * 1.8, height * 0.62],
        margin,
        { sides: 8, top: 0.84, castShadow: false },
      );
    }
  },
};
