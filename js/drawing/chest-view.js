// Draws the chests (chests.js): one model for each shape a look can have, the lid, the pulse, and the treasure that comes up out of it and
// goes to the player.
// It faces its front to z, in metres. The lid turns about its back edge.
import * as THREE from 'three';
import { CHEST_RULES, chestLookOf } from '../rules/chests.js';
import { ITEM_MODELS } from './item-view.js';
import { roundPiece, ringOfPoints } from './shotgun-view.js';
const easeInOut = share => {
  share = Math.min(1, Math.max(0, share));
  return share * share * (3 - 2 * share);
};

// ---------- the shapes ----------
// Each builds one into root and gives back { wide: how wide it is as built, lid: what turns when it opens }. mat: the material of a colour.
// All of them pulse.
// box(to, w, h, d, x, y, z, colour): a box of that size with its middle there.
const SHAPE = {
  // Boards with iron bands, and a lid like half of an eight-cornered barrel.
  barrel(root, materialOf, paint) {
    const addBox = (parent, width, height, depth, x, y, z, colour) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materialOf(colour));
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const chestWidth = 1.25,
      chestDepth = 0.78,
      chestHeight = 0.52,
      { wood, back, iron, brass, dark, hole } = paint;
    addBox(root, chestWidth, 0.09, chestDepth, 0, 0.045, 0, back);
    for (const side of [-1, 1]) {
      addBox(root, chestWidth, chestHeight, 0.09, 0, chestHeight / 2, side * (chestDepth / 2 - 0.045), side > 0 ? wood : back);
      addBox(root, 0.09, chestHeight, chestDepth - 0.18, side * (chestWidth / 2 - 0.045), chestHeight / 2, 0, back);
    }
    for (const x of [-0.44, 0.44]) addBox(root, 0.13, chestHeight + 0.02, chestDepth + 0.05, x, chestHeight / 2, 0, iron);
    addBox(root, chestWidth - 0.2, 0.02, chestDepth - 0.2, 0, 0.4, 0, dark); // iron bands, and the dark inside
    addBox(root, chestWidth + 0.04, 0.07, 0.05, 0, chestHeight - 0.03, chestDepth / 2 + 0.01, iron);
    addBox(root, chestWidth + 0.04, 0.07, 0.05, 0, chestHeight - 0.03, -chestDepth / 2 - 0.01, iron);
    const lid = new THREE.Group();
    lid.position.set(0, chestHeight, -chestDepth / 2);
    root.add(lid);
    const addArch = (bandWidth, radius, colour, x = 0) => {
      const mesh = new THREE.Mesh(
        roundPiece(
          [-bandWidth / 2, bandWidth / 2].map(x =>
            [0, 1, 2, 3, 4].map(i => [x, Math.sin((i * Math.PI) / 4) * radius * 0.86, -Math.cos((i * Math.PI) / 4) * radius]),
          ),
        ),
        materialOf(colour),
      );
      mesh.position.set(x, 0, chestDepth / 2);
      mesh.castShadow = mesh.receiveShadow = true;
      lid.add(mesh);
    };
    addArch(chestWidth, chestDepth / 2, wood);
    for (const x of [-0.44, 0.44]) addArch(0.13, chestDepth / 2 + 0.035, iron, x);
    addBox(lid, 0.24, 0.26, 0.09, 0, -0.02, chestDepth + 0.02, brass);
    addBox(lid, 0.07, 0.1, 0.03, 0, -0.03, chestDepth + 0.07, hole);
    return { wide: chestWidth, lid };
  },
};

// ---------- one chest ----------
export class ChestView {
  // land: where it stands. spot: its line in the map's CHESTS. road: the map's id.
  constructor(view, group, land, spot, road) {
    this.view = view;
    const look = (this.look = chestLookOf(spot, road)),
      root = (this.root = new THREE.Group()),
      mats = {},
      { wide, lid } = SHAPE[look.shape](root, hex => (mats[hex] ??= view.toon({ color: hex })), look.paint);
    this.lid = lid;
    const gold = (this.gold = new THREE.Mesh(
      roundPiece([ringOfPoints(0.18, -0.55, 8), ringOfPoints(0.42, 0.55, 8)]),
      new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    ));
    gold.position.set(0, 1.0, 0);
    root.add(gold);
    this.holder = new THREE.Group();
    this.things = {};
    this.holder.visible = false;
    root.add(this.holder);
    this.clock = 0;
    const [x, z] = land.at(...spot.at),
      [faceX, faceZ] = land.at(...spot.face);
    root.scale.setScalar((spot.size[0] / wide) * look.scale);
    this.mats = Object.values(mats);
    for (const material of this.mats) material.emissive?.set(look.glow.color);
    root.position.set(x, land.ground(x, z, spot.up || 0), z);
    root.rotation.y = Math.atan2(faceX - x, faceZ - z);
    group.add(root);
  }
  // time: seconds since it was opened, or -1. isNear: is it worth drawing. isWaiting: what is in it is still there for this player.
  // takenFor: seconds
  // since somebody picked it up, or -1. you: where they stand.
  // holds: what is in it for this player, which another game on the same map can change.
  frame(time, isNear, isWaiting, takenFor, you, deltaSeconds, holds) {
    this.root.visible = isNear;
    if (!isNear) return;
    const { glow, opens } = this.look,
      model = ITEM_MODELS[holds];
    if (!this.things[holds]) this.holder.add((this.things[holds] = model.make(this.view)));
    for (const key in this.things) this.things[key].visible = key === holds;
    for (const material of this.mats)
      material.emissiveIntensity = isWaiting
        ? glow.from + (glow.to - glow.from) * (0.5 + 0.5 * Math.sin((this.clock * 2 * Math.PI) / glow.every))
        : 0;
    const openShare = time < 0 ? 0 : easeInOut(time / opens.takes),
      overshoot = time < 0 ? 0 : Math.sin(Math.min(1, Math.max(0, (time - 0.35) / 0.35)) * Math.PI) * opens.over;
    this.lid.rotation.x = -(opens.far * openShare - overshoot);
    // It comes up out of the chest and hovers there in a faint light until it is picked up. Then it goes to whoever did that.
    const rise = time < 0 ? 0 : easeInOut((time - 0.12) / (CHEST_RULES.shows - 0.12)),
      isShown = time > 0.12 && (isWaiting || takenFor >= 0) && takenFor < CHEST_RULES.gives;
    this.gold.material.opacity = Math.max(
      time < 0 || time > 1.6 ? 0 : 0.3 * easeInOut((time - 0.1) / 0.3) * (1 - easeInOut((time - 1.0) / 0.6)),
      isShown && takenFor < 0 ? 0.11 * rise : 0,
    );
    this.gold.rotation.y = this.clock += deltaSeconds;
    const group = this.holder;
    group.visible = isShown;
    if (!isShown) return;
    const toPlayer = takenFor < 0 ? 0 : easeInOut(takenFor / CHEST_RULES.gives),
      playerPlace = this.root.worldToLocal(new THREE.Vector3(you.x, you.y + 1.1, you.z));
    group.position.set(
      playerPlace.x * toPlayer,
      0.35 + rise * (0.85 + 0.04 * Math.sin(this.clock * 2.4)) + (playerPlace.y - 1.2) * toPlayer,
      playerPlace.z * toPlayer,
    );
    group.rotation.set(model.tilt || 0, this.clock * (model.turns || 1.6), model.lies ? -Math.PI / 2 + 0.35 : 0);
    group.scale.setScalar(1 - 0.6 * toPlayer);
  }
}
