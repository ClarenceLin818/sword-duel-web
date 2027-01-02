// How Bullhorn looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as bull from './bullhorn-moves.js';
import * as BULL from './bullhorn-model.js';
import { GroundCracks } from '../../../drawing/ground-cracks.js';
import { registerLargeLook } from '../../../definitions/registry.js';

// The ground breaks where the end of Bullhorn's log lands, like under the orc but smaller.
class Split extends GroundCracks {
  constructor(...options) {
    super(...options);
    this.root.scale.setScalar(0.5);
  }
  happened(event) {
    if (event.kind === 'slam' && event.move === 'timber') this.due = true;
  }
  draw(fighter, at, time, dt) {
    const ahead = bull.BULLHORN_MOVES.timber.hits[0].splash.ahead;
    super.draw(fighter, { x: at.x + Math.sin(fighter.facing) * ahead, z: at.z + Math.cos(fighter.facing) * ahead }, time, dt);
  }
}

registerLargeLook('treelog', {
  moves: bull,
  parts: BULL.MODEL_PARTS,
  paint: BULL.PAINT_COLORS,
  fury: BULL.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.215,
  pupils: 0.21,
  mouth: -0.01,
  hands: ['log'],
  chest: 2.0,
  flows: true,
  calmBrows: true,
  frame: { long: 1.5, from: 1.6, near: 0.75, tilt: -5 },
  extras: () => [Split],
});
