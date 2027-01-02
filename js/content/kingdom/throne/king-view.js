// Draws the king on his throne on Kingsbell Road and what becomes of him, and the crown, on whoever's head or in whoever's hand it is. When
// and where is in throne.js.
import * as THREE from 'three';
import { solve, FINGER } from '../../../definitions/pose.js';
import { PARTS, PAINT, CROWN, SCEPTRE, MOODS } from './king-model.js';
import { THRONE, LIES, place, kingStands, kingPose, kingFace, crownGoes } from './throne.js';

const MID = new THREE.Vector3(0, -2, 172),
  one = () => ({ at: new THREE.Vector3(), axes: [0, 1, 2].map(() => new THREE.Vector3()) }),
  PLACED = one(),
  BLENDED = one(),
  matrix = new THREE.Matrix4(),
  BACK = new THREE.Matrix4().makeTranslation(-MID.x, -MID.y, -MID.z),
  vector = new THREE.Vector3();
export class King {
  constructor(view) {
    this.view = view;
    const value = (this.v = view.stranger('King', { parts: PARTS, paint: PAINT, held: { sceptre: SCEPTRE }, wood: PAINT, moods: MOODS }));
    value.nod = 2;
    this.root = value.root;
    const paint = view.toon({ vertexColors: true }, value.hit),
      pal = {};
    this.crown = view.mesh(
      CROWN.v,
      CROWN.c.map(colour => (pal[colour] ??= new THREE.Color(PAINT[colour]))),
      null,
      paint,
      1,
    );
    this.crown.matrixAutoUpdate = false;
    this.crown.frustumCulled = false;
    view.S.add(this.crown);
  }
  hide() {
    this.root.visible = this.crown.visible = false;
  }
  free() {
    this.view.scrap(this.v.root, this.v.loose, this.crown);
  }
  // t: seconds since the player began, -1 before that, or -2 once he is no longer there. y: how high the dais is. near: is the player near
  // enough to see him?
  frame(nextTime, y, near, time) {
    const value = this.v;
    this.root.visible = near && nextTime > -2;
    if (!this.root.visible) return;
    const share = kingStands(nextTime),
      [x, z] = place(share.f, share.z),
      pose = kingPose(nextTime);
    if (nextTime < 0) pose.p = [pose.p[0], pose.p[1] + 0.006 * Math.sin(time * 1.7), pose.p[2]]; // he breathes
    const bones = solve(pose, {});
    for (const name in value.bones) value.bones[name].matrix.copy(bones[name]);
    value.hand.matrix.copy(bones.w);
    value.root.position.set(x, y + share.up, z);
    value.root.rotation.y = share.yaw;
    value.root.updateMatrixWorld(true);
    value.face = kingFace(nextTime);
    this.view.express(value);
    value.hit.value =
      nextTime >= THRONE.stab && nextTime < THRONE.stab + 0.3 ? this.view.flashSize * (1 - (nextTime - THRONE.stab) / 0.3) : 0;
  }
  // Where the crown is on somebody's head, or in the left hand: its middle and its three axes, as long as it is large.
  worn(value, thing) {
    thing.axes.forEach((x, index) => x.setFromMatrixColumn(value.bones.head.matrixWorld, index));
    thing.at.copy(MID).applyMatrix4(value.bones.head.matrixWorld);
    return thing;
  }
  held(value, thing) {
    this.worn(value, thing);
    const yaw = value.root.rotation.y;
    vector.setFromMatrixPosition(FINGER.m).applyMatrix4(value.bones.hand_l.matrixWorld);
    thing.at.set(
      vector.x + Math.sin(yaw) * 0.13 - Math.cos(yaw) * 0.13,
      vector.y + 0.05,
      vector.z + Math.cos(yaw) * 0.13 + Math.sin(yaw) * 0.13,
    );
    return thing;
  }
  // On the seat of the empty throne, upright.
  lying(y, thing) {
    this.worn(this.v, thing);
    const [x, z] = place(LIES[0], LIES[1]),
      long = thing.axes.map(axe => axe.length());
    thing.axes[0].set(0, 0, long[0]);
    thing.axes[1].set(long[1], 0, 0);
    thing.axes[2].set(0, long[2], 0);
    thing.at.set(x, y + LIES[2], z);
    return thing;
  }
  // loot: which way it is taken, see crownGoes, and t: seconds since then, or -1 if it stays where it is. old: who wears it before, a
  // player or, without one, the king, or 'seat': it lies on the empty throne. y: how high the dais is. v: the player who takes it.
  crowned(time, near, loot, old, y, value) {
    this.crown.visible = near;
    if (!near) return;
    let [from, to, share, high] = time < 0 || !value ? ['old', 'old', 0, 0] : crownGoes(time, loot);
    const at = (width, thing) =>
      width === 'hand'
        ? this.held(value, thing)
        : width === 'old' && old === 'seat'
          ? this.lying(y, thing)
          : this.worn(width === 'head' ? value : old || this.v, thing);
    at(from, PLACED);
    if (to !== from) {
      at(to, BLENDED);
      const eased = high > 0.2 ? share : share * share * (3 - 2 * share);
      PLACED.at.lerp(BLENDED.at, eased);
      PLACED.at.y += high * 4 * share * (1 - share);
      PLACED.axes.forEach((x, index) => {
        const long = x.length();
        x.lerp(BLENDED.axes[index], eased).setLength(long);
      });
    }
    matrix.makeBasis(...PLACED.axes).setPosition(PLACED.at);
    this.crown.matrix.copy(matrix).multiply(BACK);
    this.crown.matrixWorldNeedsUpdate = true;
  }
}
