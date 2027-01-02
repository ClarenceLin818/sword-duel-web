// Draws the end of Kingsbell Road: how the players look who take the throne, fight for it and sit on it, the King himself, and where the
// camera stands meanwhile. When and where is in throne.js. The view makes one of these for the level (play in kingdom-world.js) and asks
// it.
import { mixPoses } from '../../../definitions/pose.js';
import { WEAPON_STATS } from '../../../rules/sim.js';
import {
  THRONE_TIMES,
  ROAR_TIMES,
  LOOTING_TIMES,
  DROP_TIMES,
  toWorld,
  playerPoseAt,
  playerFaceAt,
  playerPlaceAt,
  kneelPoseAt,
  roarPoseAt,
  roarFaceAt,
  roarShotAt,
  walkDownAt,
  walkDownPoseAt,
  walkDownShotAt,
  lootPoseAt,
  haulPoseAt,
  draggedPoseAt,
  lootShotAt,
  haulShotAt,
  fromWorld,
  cameraShotAt,
  finalShotAt,
} from './throne.js';
import { King } from './king-view.js';

export class ThroneRoom {
  constructor(view) {
    this.view = view;
    this.king = null;
  }
  // How fighter i stands, or nothing if it is a state that everybody knows. t: how long he has been in it. walk: his own way to walk, for a
  // phase and whatever way: walkPose.
  pose(sim, i, time, extra, walk) {
    const state = sim.state,
      fighter = state.fighters[i],
      steps = share => walk(share, 0, 1.3, 1),
      type = WEAPON_STATS[fighter.weapon].type;
    switch (fighter.state) {
      case 'crown':
        return playerPoseAt(state.crowningTime + extra, type, steps, mixPoses, sim.how); // takes the throne
      case 'reign': {
        const pose = playerPoseAt(THRONE_TIMES.total, type, null, mixPoses, 0);
        return { ...pose, p: [pose.p[0], pose.p[1] + 0.004 * Math.sin(this.view.time * 1.8), pose.p[2]] };
      } // and sits there
      case 'roar':
        return roarPoseAt(time); // before the fight for it
      case 'descend':
        return walkDownPoseAt(time, type, steps, mixPoses); // the first player comes to it
      case 'loot':
        return lootPoseAt(time, steps, mixPoses); // and after it
      case 'haul':
        return haulPoseAt(time, steps, mixPoses, sim.felled.length);
      case 'dragged':
        return draggedPoseAt(
          fighter.stateTime < 0 || fighter.stateTime >= LOOTING_TIMES.haul ? -1 : time,
          sim.upturned(i),
          sim.felled.indexOf(i),
          DROP_TIMES[sim.felled.length - 1]?.[sim.felled.indexOf(i)],
        );
      case 'kneel':
        return kneelPoseAt(time);
    }
  }
  face(sim, fighter) {
    switch (fighter.state) {
      case 'crown':
        return playerFaceAt(sim.state.crowningTime, sim.how);
      case 'reign':
        return 'smirk';
      case 'descend':
        return fighter.stateTime < 1.3 ? 'smirk' : 'focus';
      case 'loot':
        return fighter.stateTime < 2.4 ? 'focus' : 'smirk';
      case 'haul':
        return fighter.stateTime < 2 ? 'grit' : 'smirk';
      case 'dragged':
        return 'out';
      case 'roar':
        return roarFaceAt(fighter.stateTime);
      case 'kneel':
        return 'strain';
    }
  }
  // How much higher than the floor a player stands on the steps and the plate of the throne.
  up(sim, fighter) {
    if (fighter.state === 'crown')
      return playerPlaceAt(
        sim.state.crowningTime,
        [...fromWorld(fighter.actionFromX, fighter.actionFromZ), fighter.actionFromY],
        WEAPON_STATS[fighter.weapon].type,
        sim.how,
      ).up;
    return fighter.state === 'reign' ? THRONE_TIMES.plate : fighter.state === 'descend' ? walkDownAt(fighter.stateTime).up : 0;
  }
  // The king on his throne, and the crown.
  frame(sim, from, late) {
    const state = sim.state,
      figures = this.view.F;
    if (!(state.crowningTime >= -1)) return this.king?.hide();
    const time =
        state.crowningTime < 0
          ? -1
          : Math.min(THRONE_TIMES.total, state.crowningTime + (state.throneAct === 0 || state.throneAct === 3 ? late : 0)),
      near = Math.hypot(from.x - toWorld(0)[0], from.z - toWorld(0)[1]) < 60,
      who = x => {
        const i = sim.crew.find(i => state.fighters[i].state === x);
        return i === undefined ? null : figures[i];
      },
      king = (this.king ??= new King(this.view));
    king.frame(state.throneAct ? THRONE_TIMES.total : time, sim.dais, near, this.view.time);
    const [what, share] = sim.reaping,
      has = i => (i < 0 || state.fighters[i].hasLeft ? 'seat' : figures[i]); // who has the crown now
    if (what === 'loot') king.crowned(share + late, near, 2, has(state.rulerIndex), sim.dais, figures[state.heirIndex]);
    else if (what === 'sits' && state.crownSource === 1) king.crowned(time, near, 1, 'seat', sim.dais, figures[state.heirIndex]);
    else if (state.throneAct) king.crowned(-1, near, 0, has(what && state.crownSource > 1 ? state.heirIndex : state.rulerIndex), sim.dais);
    else king.crowned(time, near, 0, null, sim.dais, who('crown'));
  }
  // In a Run whoever wears the crown takes it along through the portal. who: the players who are being taken there.
  leaves(sim, who) {
    if (this.king && who.some(i => i === sim.state.rulerIndex && !this.view.F[i].root.visible)) this.king.crown.visible = false;
  }
  // The camera while somebody takes his throne, for everyone: what films in view.js wants, and over which height.
  shot(sim) {
    const state = sim.state,
      across = ([fighter, z, up]) => [...toWorld(fighter, z), up],
      film = (film, y) => [{ at: across(film.at), look: across(film.look), knees: film.knees, high: film.high }, y],
      [what, share] = sim.reaping,
      [i, time, count] = state.throneAct === 5 ? sim.roaring : [-1, 0, 0],
      figures = this.view.F;
    if (i >= 0 && i === state.rulerIndex) return film(walkDownShotAt(time + ROAR_TIMES.down), sim.dais);
    if (i >= 0) {
      const fighter = state.fighters[i];
      return [roarShotAt(time, fighter.x, fighter.z, fighter.facing, count), figures[i].stand];
    }
    if (what === 'loot') {
      const fighter = state.fighters[state.rulerIndex],
        [ahead, z] = fromWorld(fighter.x, fighter.z);
      return film(lootShotAt(share, ahead, z, z > 0 ? -1 : 1, sim.upturned(state.rulerIndex)), figures[state.rulerIndex].stand);
    }
    if (what === 'haul') return film(haulShotAt(share), figures[sim.felled[0]].stand);
    return film(
      sim.closing >= 0 ? finalShotAt(sim.closing) : cameraShotAt(Math.min(THRONE_TIMES.total, state.crowningTime), sim.how),
      sim.dais,
    );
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
