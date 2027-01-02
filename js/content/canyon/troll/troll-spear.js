// The Troll's spear while it is out of his hand: it flies with its point first, stays in the ground for a moment and then crumbles, or
// breaks on whoever it strikes.
// Only for show: where it is comes from the rules (TrollSim in troll.js).
import * as THREE from 'three';
import { BODY_SCALE, BODY_SIZES } from './troll-moves.js';
import { FLIGHT_ENDINGS, spearPointAt } from '../../../engines/mob-abilities.js';
import { SPEAR_FLIGHT, spearFlightOf, holdsSpear } from './troll.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  DEEP = 0.22;
// The same for anybody who throws like him: his size, his measures, the flight and whether he holds a spear now.
export const makeSpears = ({ SCALE, BODY, FLIGHT, flightOf = () => FLIGHT, armed }) => {
  const REACH = BODY.tip * SCALE;
  return class {
    static absolute = true;
    constructor(scene, view, giant) {
      this.giant = giant;
      this.view = view;
      this.spear = new THREE.Group();
      for (const mesh of giant.bones.spear.children) this.spear.add(mesh.clone());
      this.spear.visible = false;
      this.spear.matrixAutoUpdate = false;
      scene.add(this.spear);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, 0, -3.2, 0, 0, 0, -0.05, 0, 0, 0.05, 0, -3.2, 0], 3),
      );
      this.streak = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
      );
      this.spear.add(this.streak);
      const cols = ['#8B5E3A', '#6A4328', '#C9D4DC'].map(colour => view.toon({ color: colour }));
      this.chips = Array.from({ length: 12 }, (unused, i) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.14 + 0.05 * (i % 4)), cols[i % 3]);
        mesh.visible = false;
        scene.add(mesh);
        return { m: mesh, along: i / 11, a: i * 2.4, v: 0.6 + ((i * 7) % 5) * 0.28, up: 0.6 + ((i * 5) % 7) * 0.32, spin: 5 + (i % 6) };
      });
      this.to = new THREE.Vector3();
      this.q = new THREE.Group().quaternion;
      this.up = new THREE.Vector3(0, 1, 0);
    }
    hide() {
      this.spear.visible = false;
      for (const chip of this.chips) chip.m.visible = false;
    }
    draw(fighter, at, time) {
      this.giant.bones.spear.visible = armed(fighter, time);
      if (fighter.spearTime < 0) return this.hide();
      const now = fighter.spearTime + (fighter.spearEndTime < 0 ? Math.max(0, time - fighter.stateTime) * (fighter.state === 'attack') : 0),
        flown = fighter.spearEndTime >= 0 ? fighter.spearEndTime : now,
        point = spearPointAt(fighter, flown, flightOf(fighter)),
        since = fighter.spearEndTime < 0 ? -1 : fighter.spearTime - fighter.spearEndTime,
        stuck = fighter.spearEnding === FLIGHT_ENDINGS.ground,
        depth = stuck ? DEEP : 0,
        fall = point.fall;
      const dir = this.to
          .set(Math.sin(fighter.spearAngle) * Math.cos(fall), -Math.sin(fall), Math.cos(fighter.spearAngle) * Math.cos(fall))
          .normalize(),
        tip = new THREE.Vector3(point.x, point.y, point.z).addScaledVector(dir, depth),
        breaks = stuck ? FLIGHT.stays - 0.55 : 0,
        gone = since >= 0 ? since - breaks : -1;
      this.spear.visible = gone < 0;
      if (stuck && since < 0.4) {
        const shake = Math.exp(-since / 0.09) * Math.sin(since * 75) * 0.06;
        dir.x += Math.cos(fighter.spearAngle) * shake;
        dir.z -= Math.sin(fighter.spearAngle) * shake;
        dir.y += shake * 0.5;
        dir.normalize();
      }
      if (this.spear.visible) {
        this.q.setFromUnitVectors(this.up, dir);
        this.spear.matrix.compose(tip.clone().addScaledVector(dir, -REACH), this.q, new THREE.Vector3(SCALE, SCALE, SCALE));
        this.spear.matrixWorldNeedsUpdate = true;
        this.streak.visible = since < 0;
        this.streak.material.opacity = (fighter.spearIsCharged ? 0.8 : 0.5) * clamp(now / 0.08);
      }
      // the pieces it breaks into: they fall where it was, and a parried spear is struck up and away
      for (const chip of this.chips) {
        const share = gone;
        chip.m.visible = share >= 0 && share < 0.55;
        if (!chip.m.visible) continue;
        const turned = tip.clone().addScaledVector(dir, -chip.along * REACH * 1.35),
          out = chip.v * (stuck ? 0.5 : 1),
          lift = fighter.spearEnding === FLIGHT_ENDINGS.parried ? 2.2 : stuck ? 0.2 : 1;
        chip.m.position.set(
          turned.x + Math.sin(chip.a) * out * share,
          Math.max(this.view.floor(turned.x, turned.z) + 0.03, turned.y + chip.up * lift * share - 4.9 * share * share),
          turned.z + Math.cos(chip.a) * out * share,
        );
        chip.m.rotation.set(chip.spin * share, fighter.spearAngle + chip.a * share, chip.spin * share * 0.7);
        chip.m.scale.setScalar(1 - clamp((share - 0.3) / 0.25));
      }
    }
  };
};
export const TrollSpears = makeSpears({
  SCALE: BODY_SCALE,
  BODY: BODY_SIZES,
  FLIGHT: SPEAR_FLIGHT,
  flightOf: spearFlightOf,
  armed: holdsSpear,
});
