// What the Sumo stirs up besides his own body: dust under his feet when he stamps and runs, and round whoever he drops. It only reads the
// state.
import { FootDust } from '../../../drawing/foot-dust.js';
import { SUMO_MOVES, RUN_STEPS } from './sumo-moves.js';
const STAMPS = [
  ['victory', 1.1],
  ['tackle', 0.66],
];
export class Stamps extends FootDust {
  was = 0;
  id = '';
  happened(event) {
    if (event.kind === 'drop') this.fell = true;
  }
  draw(fighter, at, time, dt) {
    const view = this.view;
    this.tint();
    this.time += dt;
    const giant = this.giant,
      id = giant.id,
      now = id === 'victory' ? (this.id === id ? this.was + dt : 0) : time;
    if (dt > 0) {
      for (const [index, when] of STAMPS)
        if (id === index && this.id === index && this.was < when && now >= when) {
          this.ring(...this.foot(at, fighter, index === 'victory' ? 'r' : 'l'), 9, 1.6, 1.2);
          view.bump?.(index === 'victory' ? 0.9 : 0.35);
        }
      if (id === 'tackle' && time > SUMO_MOVES.tackle.run) {
        const beat = Math.floor(((time - SUMO_MOVES.tackle.run) / RUN_STEPS.cycle) * 2);
        if (beat !== this.beat) {
          this.beat = beat;
          const [x, z] = this.foot(at, fighter, beat % 2 ? 'l' : 'r');
          for (let i = 0; i < 3; i++) this.puff(x, z, -Math.sin(fighter.facing) * 1.6, -Math.cos(fighter.facing) * 1.6, 1.25);
          giant.onStep?.(1);
        }
      }
      if (id === 'skid' && fighter.runSpeed > 1)
        for (const side of ['r', 'l']) {
          const [x, z] = this.foot(at, fighter, side);
          this.puff(x, z, Math.sin(fighter.facing) * 1.8, Math.cos(fighter.facing) * 1.8, 1.3);
        }
      if (this.fell) this.ring(at.x + Math.sin(fighter.facing) * 1.2, at.z + Math.cos(fighter.facing) * 1.2, 8, 1.3, 1);
    }
    this.fell = false;
    this.id = id;
    this.was = now;
    this.fly(dt);
  }
}
