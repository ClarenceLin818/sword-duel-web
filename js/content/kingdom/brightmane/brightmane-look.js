// How Sir Brightmane looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as THREE from 'three';
import * as paladin from './brightmane-moves.js';
import * as PALADIN from './brightmane-model.js';
import { HEALING_LIGHT, LIGHT_SPEARS, strikeCalledAt } from './brightmane.js';
import { registerLargeLook } from '../../../definitions/registry.js';

const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// A strip once round, from radius a at height y0 to radius b at height y1: a ring on the floor, a disc or an open tube.
const see = (color, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
const strip = (start, end, material, low, high = low, sides = 48) => {
  const positions = [],
    at = (i, row, y) => [Math.sin((i * 2 * Math.PI) / sides) * row, y, Math.cos((i * 2 * Math.PI) / sides) * row];
  for (let i = 0; i < sides; i++)
    positions.push(
      ...at(i, start, low),
      ...at(i, end, high),
      ...at(i + 1, end, high),
      ...at(i, start, low),
      ...at(i + 1, end, high),
      ...at(i + 1, start, low),
    );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Mesh(geometry, material);
};

// The spears he calls out of the sky. Each spot is marked by a dark-edged ring that closes in on its middle until the spear lands there.
class Spears {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.last = [];
    this.t = 0;
    this.fade = 0;
  }
  one() {
    const reach = LIGHT_SPEARS.reach,
      group = new THREE.Group(),
      add = (material, parts = group) => {
        parts.add(material);
        return material;
      },
      parts = { g: group };
    parts.rim = add(strip(reach - 0.05, reach + 0.05, see('#2b2636'), 0.03));
    parts.edge = add(strip(reach - 0.17, reach - 0.05, see('#fff3b0'), 0.034));
    parts.fill = add(strip(0, reach - 0.17, see('#ff9d1e'), 0.026));
    parts.close = add(strip(0.86, 1, see('#fff3b0'), 0.038));
    parts.spear = add(new THREE.Group());
    for (const [scale, material] of [
      [1, see('#fffbe6')],
      [1.45, see('#ffd23c', 0.45)],
    ]) {
      material.depthWrite = scale === 1;
      const width = 0.17 * scale;
      for (const [spotX, spotZ, low, high] of [
        [0.001, width, 0, 0.9],
        [width, width * 0.42, 0.9, 1.25],
        [width * 0.42, width * 0.3, 1.25, 4.2],
        [width * 0.3, 0.001, 4.2, 4.7],
      ])
        add(strip(spotX, spotZ, material, low, high, 6), parts.spear);
    }
    parts.shaft = [
      [0.16, 0.75],
      [0.42, 0.38],
      [0.85, 0.18],
    ].map(([width, opacity]) => {
      const material = add(strip(width * 1.05, width, see('#ffe88a', opacity), 0, 24, 20));
      material.userData.a = opacity;
      return material;
    });
    parts.wave = add(strip(0.8, 1, see('#fff6c8'), 0.045));
    group.visible = false;
    this.scene.add(group);
    return parts;
  }
  hide() {
    for (const parts of this.pool) parts.g.visible = false;
    this.fade = 0;
    this.last = [];
  }
  draw(fighter, at, time, dt) {
    const on = fighter.state === 'attack' && fighter.move === 'spears';
    if (on) {
      this.t = time;
      this.last = fighter.strikeSpots;
      this.of = fighter;
      this.fade = 1;
    } else this.fade = Math.max(0, this.fade - dt / 0.2);
    const lights = this.fade > 0 ? this.last : [],
      count = lights.length / 3;
    while (this.pool.length < count) this.pool.push(this.one());
    this.pool.forEach((parts, i) => {
      const sinceCall = i < count ? this.t - strikeCalledAt(this.of, lights[i * 3]) : -1,
        left = LIGHT_SPEARS.falls - sinceCall,
        scale = this.fade;
      parts.g.visible = sinceCall >= 0 && left > -0.6;
      if (!parts.g.visible) return;
      parts.g.position.set(lights[i * 3 + 1], 0, lights[i * 3 + 2]);
      const seen = scale * Math.min(1, sinceCall / 0.1),
        after = Math.max(0, -left),
        gone = Math.max(0, 1 - after / 0.35),
        before = left > 0;
      parts.rim.material.opacity = 0.85 * seen * gone;
      parts.edge.material.opacity = 0.95 * seen * gone * (before && left < 0.3 ? 0.6 + 0.4 * Math.sin(sinceCall * 50) : 1);
      parts.fill.material.opacity = seen * (before ? 0.22 + (0.3 * sinceCall) / LIGHT_SPEARS.falls : 0.75 * gone);
      parts.close.visible = before;
      {
        const width = LIGHT_SPEARS.reach * (0.08 + (0.92 * left) / LIGHT_SPEARS.falls);
        parts.close.scale.set(Math.max(0.01, width), 1, Math.max(0.01, width));
      }
      parts.close.material.opacity = 0.9 * seen;
      const fall = 0.2;
      parts.spear.visible = left < fall && after < 0.3;
      parts.spear.position.y = Math.max(0, left / fall) * 20 - 0.35 * Math.min(1, after / 0.03);
      const thin = 1 - ease(Math.max(0, after - 0.12) / 0.18);
      parts.spear.scale.set(Math.max(0.01, thin), 1, Math.max(0.01, thin));
      const beam = before ? 0.16 * seen * ease(sinceCall / 0.5) : Math.max(0, 1 - after / 0.45) * scale;
      for (const mesh of parts.shaft) {
        mesh.material.opacity = mesh.userData.a * beam;
        mesh.scale.set(before ? 0.35 : 1, 1, before ? 0.35 : 1);
      }
      const width = after / 0.4;
      parts.wave.visible = !before && width < 1;
      {
        const radius = 0.4 + 2.0 * ease(width);
        parts.wave.scale.set(radius, 1, radius);
      }
      parts.wave.material.opacity = 0.8 * (1 - width) * scale;
    });
  }
}

// The light he calls down. While he holds the hammer up, a ring on the floor shows how far it will reach, and fills up until it comes.
class Light {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.visible = false;
    scene.add(this.root);
    this.edge = strip(HEALING_LIGHT.reach - 0.1, HEALING_LIGHT.reach, see('#ffd23c', 0.9), 0.035);
    this.fill = strip(0, HEALING_LIGHT.reach, see('#ffe88a', 0.25), 0.03);
    this.wave = strip(0.86, 1, see('#fff6c8', 0.8), 0.045);
    this.beam = new THREE.Group();
    this.layers = [
      [1.2, 0.28],
      [2.4, 0.19],
      [HEALING_LIGHT.reach, 0.11],
    ].map(([radius, opacity]) => {
      const material = strip(radius * 1.04, radius, see('#ffe88a', opacity), 0, 26);
      material.userData.a = opacity;
      this.beam.add(material);
      return material;
    });
    this.root.add(this.edge, this.fill, this.wave, this.beam);
    this.shown = 0;
  }
  hide() {
    this.root.visible = false;
    this.shown = 0;
  }
  draw(fighter, at, time, dt) {
    const on = fighter.state === 'attack' && fighter.move === 'light';
    if (on) this.t = time;
    this.shown = on ? Math.min(1, (time - HEALING_LIGHT.raise) / 0.25) : Math.max(0, this.shown - dt / 0.25);
    this.root.visible = this.shown > 0;
    if (!this.root.visible) return;
    this.root.position.set(at.x, 0, at.z);
    const since = this.t - HEALING_LIGHT.at,
      scale = this.shown,
      before = since < 0,
      fade = Math.max(0, 1 - since / 0.9),
      full = Math.max(0, Math.min(1, (this.t - HEALING_LIGHT.raise) / (HEALING_LIGHT.at - HEALING_LIGHT.raise)));
    this.edge.material.opacity = scale * (before ? 0.9 : 0.9 * fade);
    {
      const width = before ? Math.max(0.01, full) : 1;
      this.fill.scale.set(width, 1, width);
    }
    this.fill.material.opacity = scale * (before ? 0.28 : 0.5 * fade);
    const end = before ? Math.max(0, 1 + since / 0.12) : fade;
    this.beam.visible = end > 0;
    this.beam.scale.set(before ? 0.3 + 0.7 * end : 1, 1, before ? 0.3 + 0.7 * end : 1);
    for (const layer of this.layers) layer.material.opacity = layer.userData.a * end * scale;
    const share = since / 0.45;
    this.wave.visible = share > 0 && share < 1;
    {
      const width = Math.max(0.01, HEALING_LIGHT.reach * Math.max(0, Math.min(1, share)));
      this.wave.scale.set(width, 1, width);
    }
    this.wave.material.opacity = 0.8 * (1 - Math.min(1, share)) * scale;
  }
}

registerLargeLook('hammer', {
  moves: paladin,
  parts: PALADIN.MODEL_PARTS,
  paint: PALADIN.PAINT_COLORS,
  fury: PALADIN.ENRAGED_PAINT,
  trail: ['#fff1d6', '#ffe27a'],
  eyes: 0.25,
  pupils: 0.243,
  mouth: 0.066,
  hands: ['r'],
  chest: 2.2,
  brows: true,
  flows: true,
  glow: { color: '#ffd21f', times: [0.4, 0.8] },
  blaze: { color: '#fff3b0', move: 'spears', from: 0.55, until: 3.95, calls: strikeCalledAt },
  extras: () => [Light, Spears],
});
