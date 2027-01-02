// How a status effect looks on whoever has it, player, mob or boss: its colour comes over them and bubbles rise from them, so that friends
// see it too. What each looks like is written with the effect itself, in effects.js.
import * as THREE from 'three';
import { currentEffect } from '../rules/effects.js';
const easeInOut = share => {
    share = Math.max(0, Math.min(1, share));
    return share * share * (3 - 2 * share);
  },
  BUBBLES = 7;

// For the toon paint of a body (see toon in view.js): how strongly, 0 to 1, and in which colour.
export const newTint = () => ({ value: 0, tint: { value: new THREE.Color() } });
export function updateTint(ill, fighter, now, deltaSeconds) {
  const effect = fighter.state !== 'dead' && currentEffect(fighter);
  if (effect) ill.tint.value.setRGB(...effect.look.tint, THREE.LinearSRGBColorSpace);
  ill.value += ((effect ? 0.5 + 0.1 * Math.sin(now * 5) : 0) - ill.value) * (1 - Math.exp(-deltaSeconds / 0.15));
}

// The bubbles. They are only made once somebody needs them.
export class PoisonBubbles {
  constructor(scene) {
    this.S = scene;
    this.sets = [];
    this.paints = {};
  }
  more() {
    const set = Array.from({ length: BUBBLES }, () => {
      const bubble = new THREE.Mesh((this.ball ??= new THREE.SphereGeometry(0.055, 7, 5)), undefined);
      bubble.visible = false;
      this.S.add(bubble);
      return bubble;
    });
    this.sets.push(set);
    return set;
  }
  paint(hex) {
    return (this.paints[hex] ??= new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }));
  }
  // fighters: those of the state, body: where each is drawn, as { root, giant } with the giant's own body if there is one.
  frame(fighters, body, now) {
    let setNumber = 0;
    fighters.forEach((fighter, i) => {
      const effect = !fighter.hasLeft && fighter.state !== 'dead' && currentEffect(fighter),
        figure = effect && body(i);
      if (!figure) return;
      const set = this.sets[setNumber++] || this.more(),
        place = figure.root.position,
        big = figure.giant ? Math.max(1, (figure.giant.head.y - place.y) / 1.45) : 1,
        seen = (figure.giant?.root || figure.root).visible;
      set.forEach((bubble, j) => {
        const risen = (now * 0.62 + j / BUBBLES) % 1,
          angle = j * 2.39996 + now * 0.8,
          radius = (0.3 + 0.12 * risen) * big;
        bubble.material = this.paint(effect.look.bubbles[j % 2 ? 0 : 1]);
        bubble.visible = seen;
        bubble.position.set(place.x + Math.sin(angle) * radius, place.y + (0.85 + 1.05 * risen) * big, place.z + Math.cos(angle) * radius);
        bubble.scale.setScalar(
          easeInOut(risen / 0.15) * (1 - easeInOut((risen - 0.75) / 0.25)) * (0.8 + 0.5 * ((j * 0.61) % 1)) * Math.sqrt(big),
        );
      });
    });
    for (; setNumber < this.sets.length; setNumber++) for (const bubble of this.sets[setNumber]) bubble.visible = false;
  }
}
