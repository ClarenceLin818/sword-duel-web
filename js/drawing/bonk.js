// What it looks like when a thrown weapon brings a fallen friend back, asked for by Clarence: a comic burst with BONK_TIMES! at their head,
// and a
// few stars that circle it while they get up. Only the drawing; the rule is bonks in level-rules.js.
import * as THREE from 'three';
const clamp = (value, least, most) => Math.max(least, Math.min(most, value)),
  flatPaint = color =>
    new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide });
// Times in seconds. pops: the burst has jumped to its largest. rests: it is as big as it stays. holds: until it begins to go. gone: it has.
// circles: how long the stars go round.
export const BONK_TIMES = { pops: 0.07, rests: 0.2, holds: 0.95, gone: 1.15, circles: 2.1 };
export const burstSize = time => {
  const times = BONK_TIMES;
  if (time < 0 || time > times.gone) return 0;
  if (time < times.pops) return 0.35 + (0.95 * time) / times.pops;
  if (time < times.rests) return 1.3 - (0.3 * (time - times.pops)) / (times.rests - times.pops);
  return time < times.holds
    ? 1 + 0.02 * Math.sin((time - times.rests) * 16)
    : Math.max(0, 1 - ((time - times.holds) / (times.gone - times.holds)) ** 2);
};

const mesh = (positions, material, order) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  return mesh;
};

// A jagged star with this many points, wider than high; every point has its own length, always the same.
const spiky = (points, grow, wide = 1.42) => {
  const cornerAt = i => {
      const angle = (i / (2 * points)) * 2 * Math.PI + 0.13,
        radius = (i % 2 ? 0.63 : 1 + 0.16 * Math.sin(i * 4.7)) + grow;
      return [Math.cos(angle) * radius * wide, Math.sin(angle) * radius, 0];
    },
    positions = [];
  for (let i = 0; i < 2 * points; i++) positions.push(0, 0, 0, ...cornerAt(i), ...cornerAt((i + 1) % (2 * points)));
  return positions;
};

// The letters as strokes from place to place, in a box 1 wide and 1.5 high. at: where each one stands, up: how much higher, turn: how it
// leans.
const LETTERS = {
  B: [
    [0, 0, 0, 1.5],
    [0, 1.5, 0.72, 1.42],
    [0.72, 1.42, 0.78, 0.84],
    [0, 0.78, 0.78, 0.8],
    [0.8, 0.8, 0.88, 0.1],
    [0, 0, 0.88, 0.06],
  ],
  O: [
    [0.08, 0.1, 0.08, 1.4],
    [0.08, 1.4, 0.82, 1.4],
    [0.82, 1.4, 0.82, 0.1],
    [0.82, 0.1, 0.08, 0.1],
  ],
  N: [
    [0, 0, 0, 1.5],
    [0, 1.5, 0.85, 0],
    [0.85, 0, 0.85, 1.5],
  ],
  K: [
    [0, 0, 0, 1.5],
    [0.06, 0.7, 0.82, 1.5],
    [0.22, 0.86, 0.9, 0],
  ],
  '!': [
    [0.2, 0.52, 0.2, 1.6],
    [0.2, 0.02, 0.2, 0.12],
  ],
};

const WORD = [
    ['B', -2.55, 0.02, 0.1],
    ['O', -1.35, 0.14, 0.04],
    ['N', -0.18, 0.02, -0.03],
    ['K', 1.05, 0.12, -0.07],
    ['!', 2.28, 0.06, -0.13],
  ],
  stroke = (positions, [x, y, endX, endY], halfWidth, put) => {
    const length = Math.hypot(endX - x, endY - y) || 1,
      alongX = ((endX - x) / length) * halfWidth,
      alongY = ((endY - y) / length) * halfWidth,
      corners = [
        [x - alongX - alongY, y - alongY + alongX],
        [endX + alongX - alongY, endY + alongY + alongX],
        [endX + alongX + alongY, endY + alongY - alongX],
        [x - alongX + alongY, y - alongY - alongX],
      ].map(put);
    positions.push(...corners[0], ...corners[1], ...corners[2], ...corners[0], ...corners[2], ...corners[3]);
  };
const word = (halfWidth, shiftX = 0, shiftY = 0) => {
  const positions = [],
    scale = 0.4;
  for (const [letter, x, up, lean] of WORD)
    for (const letterStroke of LETTERS[letter])
      stroke(positions, letterStroke, halfWidth, ([pointX, pointY]) => {
        const fromMiddleX = pointX - 0.42,
          fromMiddleY = pointY - 0.75,
          cos = Math.cos(lean),
          sin = Math.sin(lean);
        return [
          (x + 0.42 + fromMiddleX * cos - fromMiddleY * sin + shiftX) * scale,
          (up + fromMiddleX * sin + fromMiddleY * cos + shiftY) * scale,
          0,
        ];
      });
  return positions;
};

export class BonkView {
  constructor(view) {
    this.t = -1;
    const group = (this.g = new THREE.Group()),
      ink = '#2a1330';
    group.userData.air = true;
    group.visible = false;
    const big = (this.big = new THREE.Group());
    for (const [positions, color] of [
      [spiky(11, 0.16), ink],
      [spiky(11, 0.03), '#ff7a1a'],
      [spiky(11, -0.12), '#ffd83a'],
      [word(0.27, 0.05, -0.07), ink],
      [word(0.14), '#ffffff'],
    ])
      big.add(mesh(positions, flatPaint(color), 60 + big.children.length));
    group.add(big);
    const starShape = scale => {
      const positions = [];
      for (let i = 0; i < 10; i++) {
        const cornerAt = n => {
          const angle = Math.PI / 2 + (n * Math.PI) / 5,
            radius = (n % 2 ? 0.44 : 1) * scale;
          return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
        };
        positions.push(0, 0, 0, ...cornerAt(i), ...cornerAt((i + 1) % 10));
      }
      return positions;
    };
    this.stars = [...Array(4)].map((_, i) => {
      const star = new THREE.Group();
      star.add(mesh(starShape(0.115), flatPaint(ink), 56), mesh(starShape(0.075), flatPaint(i % 2 ? '#ffffff' : '#ffd83a'), 57));
      group.add(star);
      return star;
    });
    view.S.add(group);
  }
  // head: where the head is now, cam: the camera. The burst stays as big on the screen as it is close by, up to a point. On a computer that
  // draws fewer than ten pictures a second it goes by the clock, or it would hang there for long.
  frame(head, cam, deltaSeconds) {
    const group = this.g,
      now = performance.now() / 1000,
      real = now - (this.was ?? now);
    this.was = now;
    if (this.t < 0) {
      this.was = undefined;
      return (group.visible = false);
    }
    const time = (this.t += real > 0.1 ? real : deltaSeconds);
    if (time > BONK_TIMES.circles) {
      this.t = -1;
      return (group.visible = false);
    }
    group.visible = true;
    const far = head.distanceTo(cam.position),
      size = clamp(far / 6, 0.8, 3.4),
      grown = burstSize(time),
      sign = this.big;
    sign.visible = grown > 0;
    (this.at ??= head.clone()).lerp(head, time < 0.02 ? 1 : 0.25);
    sign.position.copy(this.at);
    sign.position.y += 0.3 + 0.42 * size;
    sign.quaternion.copy(cam.quaternion);
    sign.rotateZ(0.14 + 0.05 * Math.sin(time * 9) * Math.exp(-time * 3));
    sign.scale.setScalar(Math.max(0.001, 0.58 * size * grown));
    const out = clamp((time - 0.12) / 0.2, 0, 1) * clamp((BONK_TIMES.circles - time) / 0.35, 0, 1);
    this.stars.forEach((star, i) => {
      const angle = time * 5.2 + (i * Math.PI) / 2;
      star.visible = out > 0;
      star.position.set(
        head.x + Math.cos(angle) * 0.42 * out,
        head.y + 0.26 + 0.05 * Math.sin(time * 8 + i),
        head.z + Math.sin(angle) * 0.42 * out,
      );
      star.quaternion.copy(cam.quaternion);
      star.rotateZ(time * 4 + i);
      star.scale.setScalar(Math.max(0.001, out * Math.sqrt(size)));
    });
  }
}
