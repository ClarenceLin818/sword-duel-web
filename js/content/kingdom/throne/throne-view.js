// Draws the end of Kingsbell Road: how the players look who take the throne, fight for it and sit on it, the King himself, and where the
// camera stands meanwhile. When and where is in throne.js. The view makes one of these for the level (play in kingdom-world.js) and asks
// it.
import { mix } from '../../../definitions/pose.js';
import { ARMS } from '../../../rules/sim.js';
import {
  THRONE,
  ROAR,
  REAP,
  DROPS,
  place,
  playerPose,
  playerFace,
  playerStands,
  kneelPose,
  roarPose,
  roarFace,
  roarAt,
  stepsDown,
  downPose,
  downAt,
  lootPose,
  haulPose,
  draggedPose,
  lootShot,
  haulShot,
  front,
  shotAt,
  finaleAt,
} from './throne.js';
import { King } from './king-view.js';

export class Court {
  constructor(view) {
    this.view = view;
    this.king = null;
  }
  // How fighter i stands, or nothing if it is a state that everybody knows. t: how long he has been in it. walk: his own way to walk, for a
  // phase and whatever way: walkPose.
  pose(sim, i, time, extra, walk) {
    const state = sim.s,
      fighter = state.f[i],
      steps = share => walk(share, 0, 1.3, 1),
      type = ARMS[fighter.w].type;
    switch (fighter.state) {
      case 'crown':
        return playerPose(state.crown + extra, type, steps, mix, sim.how); // takes the throne
      case 'reign': {
        const pose = playerPose(THRONE.total, type, null, mix, 0);
        return { ...pose, p: [pose.p[0], pose.p[1] + 0.004 * Math.sin(this.view.time * 1.8), pose.p[2]] };
      } // and sits there
      case 'roar':
        return roarPose(time); // before the fight for it
      case 'descend':
        return downPose(time, type, steps, mix); // the first player comes to it
      case 'loot':
        return lootPose(time, steps, mix); // and after it
      case 'haul':
        return haulPose(time, steps, mix, sim.felled.length);
      case 'dragged':
        return draggedPose(
          fighter.t < 0 || fighter.t >= REAP.haul ? -1 : time,
          sim.upturned(i),
          sim.felled.indexOf(i),
          DROPS[sim.felled.length - 1]?.[sim.felled.indexOf(i)],
        );
      case 'kneel':
        return kneelPose(time);
    }
  }
  face(sim, fighter) {
    switch (fighter.state) {
      case 'crown':
        return playerFace(sim.s.crown, sim.how);
      case 'reign':
        return 'smirk';
      case 'descend':
        return fighter.t < 1.3 ? 'smirk' : 'focus';
      case 'loot':
        return fighter.t < 2.4 ? 'focus' : 'smirk';
      case 'haul':
        return fighter.t < 2 ? 'grit' : 'smirk';
      case 'dragged':
        return 'out';
      case 'roar':
        return roarFace(fighter.t);
      case 'kneel':
        return 'strain';
    }
  }
  // How much higher than the floor a player stands on the steps and the plate of the throne.
  up(sim, fighter) {
    if (fighter.state === 'crown')
      return playerStands(sim.s.crown, [...front(fighter.hx, fighter.hz), fighter.hy], ARMS[fighter.w].type, sim.how).up;
    return fighter.state === 'reign' ? THRONE.plate : fighter.state === 'descend' ? stepsDown(fighter.t).up : 0;
  }
  // The king on his throne, and the crown.
  frame(sim, from, late) {
    const state = sim.s,
      figures = this.view.F;
    if (!(state.crown >= -1)) return this.king?.hide();
    const time = state.crown < 0 ? -1 : Math.min(THRONE.total, state.crown + (state.act === 0 || state.act === 3 ? late : 0)),
      near = Math.hypot(from.x - place(0)[0], from.z - place(0)[1]) < 60,
      who = x => {
        const i = sim.crew.find(i => state.f[i].state === x);
        return i === undefined ? null : figures[i];
      },
      king = (this.king ??= new King(this.view));
    king.frame(state.act ? THRONE.total : time, sim.dais, near, this.view.time);
    const [what, share] = sim.reaping,
      has = i => (i < 0 || state.f[i].gone ? 'seat' : figures[i]); // who has the crown now
    if (what === 'loot') king.crowned(share + late, near, 2, has(state.reign), sim.dais, figures[state.heir]);
    else if (what === 'sits' && state.prize === 1) king.crowned(time, near, 1, 'seat', sim.dais, figures[state.heir]);
    else if (state.act) king.crowned(-1, near, 0, has(what && state.prize > 1 ? state.heir : state.reign), sim.dais);
    else king.crowned(time, near, 0, null, sim.dais, who('crown'));
  }
  // In a Run whoever wears the crown takes it along through the portal. who: the players who are being taken there.
  leaves(sim, who) {
    if (this.king && who.some(i => i === sim.s.reign && !this.view.F[i].root.visible)) this.king.crown.visible = false;
  }
  // The camera while somebody takes his throne, for everyone: what films in view.js wants, and over which height.
  shot(sim) {
    const state = sim.s,
      across = ([fighter, z, up]) => [...place(fighter, z), up],
      film = (film, y) => [{ at: across(film.at), look: across(film.look), knees: film.knees, high: film.high }, y],
      [what, share] = sim.reaping,
      [i, time, count] = state.act === 5 ? sim.roaring : [-1, 0, 0],
      figures = this.view.F;
    if (i >= 0 && i === state.reign) return film(downAt(time + ROAR.down), sim.dais);
    if (i >= 0) {
      const fighter = state.f[i];
      return [roarAt(time, fighter.x, fighter.z, fighter.face, count), figures[i].stand];
    }
    if (what === 'loot') {
      const fighter = state.f[state.reign],
        [ahead, z] = front(fighter.x, fighter.z);
      return film(lootShot(share, ahead, z, z > 0 ? -1 : 1, sim.upturned(state.reign)), figures[state.reign].stand);
    }
    if (what === 'haul') return film(haulShot(share), figures[sim.felled[0]].stand);
    return film(sim.closing >= 0 ? finaleAt(sim.closing) : shotAt(Math.min(THRONE.total, state.crown), sim.how), sim.dais);
  }
  // What of all this the camera stays out of.
  bodies() {
    if (!this.king?.root.visible) return [];
    const position = this.king.root.position;
    return [{ x: position.x, y: position.y, z: position.z, r: 0.45, tall: 1.6, big: false }];
  }
  free() {
    this.king?.free();
    this.king = null;
  }
}
