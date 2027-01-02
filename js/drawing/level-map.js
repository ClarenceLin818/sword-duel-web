// The map of every level, on its own page of the menu, and the minimap at the top left. Asked for by Clarence.
// Both draw on a picture of the level from straight above, made by tools/level-maps.html, and show only the players and the places, never
// the enemies.
import { BARRIER_COLORS as BARRIER, barrierLinesOf } from '../engines/barrier-lines.js';
import { LEVELS } from '../definitions/catalog.js';

// The part of a level that its picture shows, in metres: its corner, how wide and how high, and the colour of what is beyond it; from the
// cards. DOT_SIZE: how many pixels a metre has.
export const MAP_PICTURES = Object.fromEntries(LEVELS.map(level => [level.id, level.picture])),
  DOT_SIZE = 10;
// how many times larger the big map can get, and by how much one notch of the wheel changes it
export const ZOOM_RULES = { most: 5, step: 1.25 };
// how many metres the minimap shows in every direction, and how many pixels a metre has in its own, smaller copy of the picture: shrinking
// the large one every time would make it flicker
export const MINIMAP_RULES = { sees: 64, dots: 3 };
const INK = '#2b2636',
  CREAM = '#f4e8cf',
  FONT = 'Rubik,sans-serif';

const upper = text => text[0].toUpperCase() + text.slice(1);
// The places with a name: where one starts, what takes one to the boss, and his arena. Clarence didn't want the campfires on either map.
export function namedPlaces(level, land) {
  const { at } = land,
    spot = (kind, name, place) => ({ kind, name, x: at(...place)[0], z: at(...place)[1] });
  return [
    spot('start', upper(level.start), land.SPAWN.at),
    spot('ride', upper(level.ride), land.CANNON?.at || [land.DOOR.x, 0]),
    spot('boss', level.boss, land.BOSS.at),
  ];
}

// Where someone is and which way he faces. In the air between the two islands that is not in his place in the rules.
export function placeOfFighter(land, fighter) {
  const time = fighter.cannonTime >= 0 ? fighter.cannonTime - land.SHOT.load : -1;
  if (!(time > 0)) return { x: fighter.x, z: fighter.z, face: fighter.facing };
  const [x, , z] = land.flight(time);
  return { x, z, face: Math.PI / 2 };
}

// Where a place is on the minimap, in metres to the right of its middle and down from it, when up is the direction the player looks in.
// rim: it is further away than the minimap shows, and is moved to the edge.
export function placeOnMinimap(place, me, dir, most = MINIMAP_RULES.sees) {
  const x = place.x - me.x,
    z = place.z - me.z,
    sin = Math.sin(dir),
    cos = Math.cos(dir),
    right = -x * cos + z * sin,
    down = -x * sin - z * cos,
    distance = Math.hypot(right, down),
    factor = distance > most ? most / distance : 1;
  return { right: right * factor, down: down * factor, rim: distance > most };
}

// How the big map lies in a space of width by height: how many of its units a metre has, and where the corner of the picture is. In a high,
// narrow
// space only a part fits, with the player in it.
// look: { zoom, x, z }, how far the player has zoomed in and which place they have moved to the middle. Without x that is the player.
export function mapLayout(extent, width, height, me, look = { zoom: 1 }) {
  const all = Math.min(width / extent.w, height / extent.h),
    tall = Math.min(height / extent.h, (2.6 * width) / extent.w),
    scale = (tall > all * 1.5 ? tall : all) * look.zoom,
    mid = look.x === undefined ? me : look,
    along = (size, room, target) => (size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, room / 2 - target)));
  return {
    k: scale,
    left: along(extent.w * scale, width, (mid.x - extent.x) * scale),
    top: along(extent.h * scale, height, (mid.z - extent.z) * scale),
  };
}

// The same map after the place at x, y of the space has moved by dx, dy and everything has become by times larger, seen from there.
export function moveMap(extent, width, height, me, look, x, y, shiftX = 0, shiftY = 0, factor = 1) {
  const was = mapLayout(extent, width, height, me, look),
    zoom = Math.min(ZOOM_RULES.most, Math.max(1, look.zoom * factor)),
    scale = (was.k * zoom) / look.zoom,
    pictureX = (x - was.left) / was.k,
    pictureY = (y - was.top) / was.k,
    target = {
      zoom,
      x: extent.x + pictureX + (width / 2 - x - shiftX) / scale,
      z: extent.z + pictureY + (height / 2 - y - shiftY) / scale,
    };
  const now = mapLayout(extent, width, height, me, target);
  return { zoom, x: extent.x + (width / 2 - now.left) / scale, z: extent.z + (height / 2 - now.top) / scale };
} // as far as the edge of the picture and no further

// Zooming and dragging: the wheel and the left mouse button, or one finger and two. get and set: where the player looks, see mapLayout.
// at():
// where the player is.
export function handleMapInput(canvas, extent, playerPlace, get, set) {
  const pointers = new Map(),
    spot = event => {
      const box = canvas.getBoundingClientRect(),
        scale = canvas.clientWidth / box.width;
      return { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale };
    },
    change = (...args) => set(moveMap(extent, canvas.clientWidth, canvas.clientHeight, playerPlace(), get(), ...args));
  canvas.addEventListener(
    'wheel',
    event => {
      event.preventDefault();
      if (!event.deltaY) return;
      const point = spot(event),
        notch = Math.max(-1, Math.min(1, (event.deltaY * (event.deltaMode ? 33 : 1)) / 100));
      change(point.x, point.y, 0, 0, ZOOM_RULES.step ** -notch);
    },
    { passive: false },
  ); // a touchpad sends many small steps
  canvas.addEventListener('pointerdown', event => {
    if (event.button) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, spot(event));
    canvas.classList.add('held');
  });
  canvas.addEventListener('pointermove', event => {
    const was = pointers.get(event.pointerId);
    if (!was) return;
    const point = spot(event),
      other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    pointers.set(event.pointerId, point);
    if (!other) return change(was.x, was.y, point.x - was.x, point.y - was.y);
    const far = place => Math.max(20, Math.hypot(place.x - other.x, place.y - other.y));
    change((was.x + other.x) / 2, (was.y + other.y) / 2, (point.x - was.x) / 2, (point.y - was.y) / 2, far(point) / far(was));
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(eventName, event => {
      pointers.delete(event.pointerId);
      if (!pointers.size) canvas.classList.remove('held');
    });
}

const pictures = {};
const picture = levelId => {
  if (!pictures[levelId]) {
    const image = (pictures[levelId] = new Image());
    image.src = `img/level-${levelId}.jpg`;
  }
  const image = pictures[levelId];
  return image.complete && image.naturalWidth ? image : null;
};

const smaller = {};
const copyOf = (levelId, extent) => {
  const image = picture(levelId);
  if (!image) return null;
  if (!smaller[levelId]) {
    const canvas = (smaller[levelId] = document.createElement('canvas')),
      context = canvas.getContext('2d');
    canvas.width = extent.w * MINIMAP_RULES.dots;
    canvas.height = extent.h * MINIMAP_RULES.dots;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  return smaller[levelId];
};

// Gets a canvas ready for drawing in its own units, however large it is on the screen.
function begin(canvas) {
  const box = canvas.getBoundingClientRect(),
    width = canvas.clientWidth,
    height = canvas.clientHeight,
    scale = (box.width / width) * Math.min(2, devicePixelRatio || 1),
    pixelsWide = Math.round(width * scale),
    pixelsHigh = Math.round(height * scale);
  if (!pixelsWide || !pixelsHigh) return null;
  if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }
  const context = canvas.getContext('2d');
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineJoin = 'round';
  return { context, width, height };
}

const shape = (context, fill, path, wide = 5) => {
  context.beginPath();
  path();
  context.closePath();
  context.strokeStyle = INK;
  context.lineWidth = wide;
  context.stroke();
  context.fillStyle = fill;
  context.fill();
};

const poly = (context, points) => points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
// An arrow that points up, turned by a, for whoever this screen belongs to.
const arrow = (context, x, y, angle, size, colour) => {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(size, size);
  const points = [
    [0, -1.25],
    [0.95, 1],
    [0, 0.5],
    [-0.95, 1],
  ];
  context.beginPath();
  poly(context, points);
  context.closePath();
  context.strokeStyle = INK;
  context.lineWidth = 0.85;
  context.stroke();
  context.strokeStyle = '#fff';
  context.lineWidth = 0.4;
  context.stroke();
  context.fillStyle = colour;
  context.fill();
  context.restore();
};

const dot = (context, x, y, radius, colour, down) => {
  context.globalAlpha = down ? 0.55 : 1;
  shape(context, '#fff', () => context.arc(x, y, radius + 2, 0, 7), 4);
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fillStyle = colour;
  context.fill();
  if (down) {
    context.beginPath();
    context.moveTo(x - radius * 0.55, y - radius * 0.55);
    context.lineTo(x + radius * 0.55, y + radius * 0.55);
    context.moveTo(x + radius * 0.55, y - radius * 0.55);
    context.lineTo(x - radius * 0.55, y + radius * 0.55);
    context.strokeStyle = '#fff';
    context.lineWidth = 3;
    context.stroke();
  }
  context.globalAlpha = 1;
};

const SIGNS = {
  start: (context, x, y, radius) =>
    shape(context, CREAM, () =>
      poly(context, [
        [x - radius * 0.7, y - radius],
        [x + radius, y - radius * 0.45],
        [x - radius * 0.3, y + radius * 0.1],
        [x - radius * 0.3, y + radius],
        [x - radius * 0.7, y + radius],
      ]),
    ),
  ride: (context, x, y, radius) =>
    shape(context, '#ffc93c', () =>
      poly(
        context,
        [...Array(10)].map((_, i) => {
          const angle = (i * Math.PI) / 5,
            reach = i % 2 ? radius * 0.55 : radius * 1.2;
          return [x + Math.sin(angle) * reach, y - Math.cos(angle) * reach];
        }),
      ),
    ),
  boss: (context, x, y, radius) => {
    shape(context, '#d8412f', () => context.arc(x, y, radius, 0, 7));
    context.fillStyle = '#fff';
    for (const side of [-1, 1]) {
      context.beginPath();
      poly(context, [
        [x + side * radius * 0.65, y - radius * 0.35],
        [x + side * radius * 0.12, y - radius * 0.02],
        [x + side * radius * 0.6, y + radius * 0.12],
      ]);
      context.fill();
    }
    context.fillRect(x - radius * 0.4, y + radius * 0.4, radius * 0.8, radius * 0.18);
  },
};

// The gates of the shortcut in Orc Canyon and on Kingsbell Road, as long as they are shut.
const gates = (context, sim) => {
  const land = sim.land;
  if (!land.GATES || sim.through) return;
  for (const {
    at: [x, z],
    dir: [directionX, directionZ],
  } of land.GATES) {
    context.beginPath();
    context.moveTo(x - directionZ * 2.6, z + directionX * 2.6);
    context.lineTo(x + directionZ * 2.6, z - directionX * 2.6);
    context.strokeStyle = INK;
    context.lineWidth = 1.7;
    context.stroke();
    context.strokeStyle = '#e9b44c';
    context.lineWidth = 0.8;
    context.stroke();
  }
};

const ground = (context, levelId, extent, sim, image = picture(levelId)) => {
  if (image) context.drawImage(image, extent.x, extent.z, extent.w, extent.h);
  gates(context, sim);
};

// The invisible barriers, only in God mode, asked for by Clarence. In metres like the picture, and scale: how many units of the map a metre
// has, so that the lines stay thin however large the map is.
const paths = {};
const barriers = (context, levelId, sim, scale) => {
  if (!sim.god) return;
  const shapes = (paths[levelId] ??= Object.fromEntries(
    Object.entries(barrierLinesOf(levelId, sim.land)).map(([kind, lines]) => {
      const path = new Path2D();
      for (const line of lines)
        for (let i = 0; i < line.length; i += 3) i ? path.lineTo(line[i], line[i + 2]) : path.moveTo(line[i], line[i + 2]);
      return [kind, path];
    }),
  ));
  for (const [ink, wide] of [
    [INK, 5],
    [null, 2.6],
  ])
    for (const kind of ['hill', 'edge']) {
      context.strokeStyle = ink || BARRIER[kind];
      context.lineWidth = wide / scale;
      context.stroke(shapes[kind]);
    }
};

// The big map. mates: the numbers of the friends, colour(i): the colour of fighter i.
export function drawLevelMap(canvas, game, colour, look) {
  const started = begin(canvas);
  if (!started) return;
  const { context, width, height } = started,
    sim = game.sim,
    land = sim.land,
    levelId = game.land.id,
    extent = MAP_PICTURES[levelId],
    fighters = sim.state.fighters,
    me = placeOfFighter(land, fighters[game.me]),
    { k: scale, left, top } = mapLayout(extent, width, height, me, look),
    screenX = x => left + (x - extent.x) * scale,
    screenY = z => top + (z - extent.z) * scale,
    seen = place => screenX(place.x) > 0 && screenX(place.x) < width && screenY(place.z) > 0 && screenY(place.z) < height;
  context.save();
  context.translate(left - extent.x * scale, top - extent.z * scale);
  context.scale(scale, scale);
  ground(context, levelId, extent, sim);
  barriers(context, levelId, sim, scale);
  context.restore();
  const taken = [],
    label = (text, x, y, size, fill) => {
      context.font = `700 ${size}px ${FONT}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const textWidth = context.measureText(text).width + 8,
        textHeight = size * 1.15;
      x = Math.min(width - textWidth / 2, Math.max(textWidth / 2, x));
      const hits = () =>
        taken.find(other => Math.abs(other.x - x) < (other.w + textWidth) / 2 && Math.abs(other.y - y) < (other.h + textHeight) / 2);
      for (let tries = 0, hit; tries < 8 && (hit = hits()); tries++) y = hit.y + (hit.h + textHeight) / 2 + 1;
      taken.push({ x, y, w: textWidth, h: textHeight });
      context.strokeStyle = INK;
      context.lineWidth = size * 0.32;
      context.strokeText(text, x, y);
      context.fillStyle = fill;
      context.fillText(text, x, y);
    };
  const spots = namedPlaces(game.land, land);
  for (const place of spots) SIGNS[place.kind](context, screenX(place.x), screenY(place.z), place.kind === 'boss' ? 15 : 12);
  const mates = game.mates.map(i => ({ i, down: fighters[i].state === 'dead', ...placeOfFighter(land, fighters[i]) }));
  for (const place of [...mates, me]) taken.push({ x: screenX(place.x), y: screenY(place.z), w: 30, h: 30 });
  for (const mate of mates) dot(context, screenX(mate.x), screenY(mate.z), 9, colour(mate.i), mate.down);
  arrow(context, screenX(me.x), screenY(me.z), Math.PI - me.face, 15, colour(game.me));
  for (const place of spots) if (seen(place)) label(place.name, screenX(place.x), screenY(place.z) + 28, 20, CREAM);
  for (const mate of mates) if (seen(mate)) label(game.nameOf(mate.i), screenX(mate.x), screenY(mate.z) + 24, 19, '#fff');
}

// The minimap. dir: the way the player's camera looks, which is always up here. key: the button that opens the big map, shown at the edge.
export function drawMinimap(canvas, game, dir, colour, key = '') {
  const started = begin(canvas);
  if (!started) return;
  const { context, width } = started,
    middle = width / 2,
    edge = middle - 5,
    scale = edge / MINIMAP_RULES.sees,
    sim = game.sim,
    land = sim.land,
    levelId = game.land.id,
    fighters = sim.state.fighters,
    me = placeOfFighter(land, fighters[game.me]);
  context.save();
  context.beginPath();
  context.arc(middle, middle, edge, 0, 7);
  context.clip();
  context.fillStyle = MAP_PICTURES[levelId].sea;
  context.fillRect(0, 0, width, width);
  context.translate(middle, middle);
  context.scale(scale, scale);
  context.rotate(dir - Math.PI);
  context.translate(-me.x, -me.z);
  ground(context, levelId, MAP_PICTURES[levelId], sim, copyOf(levelId, MAP_PICTURES[levelId]));
  context.restore();
  context.beginPath();
  context.arc(middle, middle, edge, 0, 7);
  context.strokeStyle = INK;
  context.lineWidth = 8;
  context.stroke();
  context.strokeStyle = CREAM;
  context.lineWidth = 2.5;
  context.stroke();
  // What is too far away waits at the edge if it matters: the way to the boss, and friends.
  const put = (place, size, draw) => {
      const shown = placeOnMinimap(place, me, dir, (edge - size) / scale);
      return draw(middle + shown.right * scale, middle + shown.down * scale, shown.rim);
    },
    signSize = Math.max(7, width / 22),
    top = fighters[game.me].onBossIsland;
  for (const place of namedPlaces(game.land, land))
    if (place.kind !== 'boss')
      put(place, signSize, (x, y, rim) => {
        if (!rim || (place.kind === 'ride' && !top)) SIGNS[place.kind](context, x, y, signSize);
      });
  for (const i of game.mates)
    put(placeOfFighter(land, fighters[i]), signSize, (x, y) =>
      dot(context, x, y, signSize * 0.75, colour(i), fighters[i].state === 'dead'),
    );
  arrow(context, middle, middle, dir - me.face, signSize * 0.85, colour(game.me));
  if (key) {
    context.font = `700 18px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const keyWidth = Math.max(26, context.measureText(key).width + 14),
      x = width - keyWidth / 2 - 2,
      y = width - 16;
    context.fillStyle = INK;
    context.fillRect(x - keyWidth / 2 - 2, y - 15, keyWidth + 4, 30);
    context.fillStyle = CREAM;
    context.fillRect(x - keyWidth / 2, y - 13, keyWidth, 26);
    context.fillStyle = INK;
    context.fillText(key, x, y + 1);
  }
}
