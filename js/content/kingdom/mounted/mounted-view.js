// What a rider needs besides his poses: the horse's legs, how he stands at ease and on his guard, and the dust under the hooves. It only
// reads the state.
import * as THREE from 'three';
import {
  RIDING_POSE,
  RESTING_POSE,
  SNIFFING_POSE,
  HOOF_NAMES,
  MOUNTED_MOVES,
  MOUNTED_CLIPS,
  bossPose,
  mixBossPoses,
  hoovesAt,
  stepsPerSecond,
} from './mounted-moves.js';
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)),
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle)),
  PAIR = [3, 2, 1, 0]; // PAIR: the hoof across from each

// The horse's legs. Riding, they go by its gait; standing, turning and in a blow each hoof stays where it trod, and takes a step once it is
// too far from where it belongs. So none of them ever slides.
export class Gait {
  constructor(view, giant) {
    this.view = view;
    this.giant = giant;
    this.phase = 0;
    this.ease = 0;
    this.sniff = 0;
    this.w = 0;
    this.v = 0;
    this.face = null;
    this.hoof = null;
    this.felt = [0, 0];
  }
  // How fast it goes forwards and turns, measured from what is drawn. dt is 0 while a blow holds the fight.
  start(fighter, at, dt) {
    this.ground = (x, z) => this.view.floor(x, z) - this.view.floor(at.x, at.z);
    this.at = at;
    this.f = fighter;
    if (dt <= 0) return;
    if (this.face === null || Math.hypot(at.x - this.x, at.z - this.z) > 2) {
      this.face = fighter.facing;
      this.hoof = null;
    } else {
      const width = wrap(fighter.facing - this.face) / dt,
        value = ((at.x - this.x) * Math.sin(fighter.facing) + (at.z - this.z) * Math.cos(fighter.facing)) / dt,
        loudness = 1 - Math.exp(-dt / 0.05);
      this.w += (clamp(width, -5, 5) - this.w) * loudness;
      this.v += (clamp(value, -14, 14) - this.v) * loudness;
      this.face = fighter.facing;
    }
    this.x = at.x;
    this.z = at.z;
    this.phase = (this.phase + dt * stepsPerSecond(this.v, this.w)) % 1;
  }
  // How he rides and stands while he does nothing else. ready: on his guard, because he has seen an enemy or a dead ally. bends: he is
  // looking at one.
  rides(fighter, dt) {
    const ready = fighter.mood === undefined || fighter.mood === 'after' || fighter.mood === 'alert',
      bends = fighter.mood === 'alert' && fighter.alertTask === 3; // mood: only in a level (level-rules.js)
    this.ease += ((ready ? 0 : 1) - this.ease) * (1 - Math.exp(-dt / 0.16));
    this.sniff += ((bends ? 1 : 0) - this.sniff) * (1 - Math.exp(-dt / 0.28));
    let pose = mixBossPoses(RIDING_POSE, RESTING_POSE, ease(this.ease));
    if (this.sniff > 0.002) pose = mixBossPoses(pose, SNIFFING_POSE, ease(this.sniff));
    const value = Math.abs(this.v),
      fast = ease((value - 3.6) / 2.4),
      time = this.view.time,
      still = 1 - clamp(value / 1.2, 0, 1),
      calm = still * (1 - this.sniff);
    pose.c[0] += 16 * fast;
    pose.n[0] -= 16 * fast;
    pose.n[1] -= 8 * fast;
    pose.tl[0] += 34 * fast + 8 * clamp(value / 3, 0, 1);
    pose.look -= 5 * fast;
    pose.n[0] += calm * (2 * Math.sin(time * 1.1) + (1 + 2 * this.ease) * Math.sin(time * 0.43));
    pose.n[2] += calm * 5 * Math.sin(time * 0.37);
    pose.tl[1] += still * (9 * Math.sin(time * 1.7) + 7 * Math.sin(time * 0.9));
    pose.r[1] += 0.006 * Math.sin(time * 2.2);
    pose.l[1] += 0.006 * Math.sin(time * 2.2 + 0.4);
    pose.c[0] += 0.8 * Math.sin(time * 2.2);
    pose.n[2] -= clamp(this.w, -2.5, 2.5) * 9;
    pose.lean -= clamp(this.w * this.v, -14, 14) * 0.75;
    pose.side -= clamp(this.w, -2.5, 2.5) * 8;
    return pose;
  } // it looks into a turn, and leans into a fast one
  // The charge: how long it lasts depends on where everybody is.
  attack(fighter, time) {
    if (fighter.move !== 'ridedown') return null;
    const ridedown = MOUNTED_MOVES.ridedown,
      pose = bossPose(ridedown, Math.min(time, 1.1));
    if (fighter.brakedAt < 0) return pose;
    const share = time - fighter.brakedAt,
      halt = MOUNTED_CLIPS.halt;
    return mixBossPoses(pose, bossPose(halt, Math.min(halt.total, share)), ease(share / 0.16));
  }
  // Puts the hooves on the floor, and lets the body go up and down with them. q is his pose without them.
  treads(pose, dt) {
    const fighter = this.f,
      at = this.at,
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      place = (x, z) => [at.x + sin * z - cos * x, at.z + cos * z + sin * x],
      local = (placeX, placeZ) => {
        const x = placeX - at.x,
          z = placeZ - at.z;
        return [z * sin - x * cos, x * sin + z * cos];
      },
      value = Math.abs(this.v),
      down = fighter.state === 'dead',
      slides = fighter.brakedAt >= 0;
    const go = down || slides ? 0 : ease((value - 0.35) / 0.7),
      treadNow = hoovesAt(this.phase, this.v, this.w),
      hooves = (this.hoof ??= HOOF_NAMES.map(hoof => {
        const [placeX, placeZ] = place(RIDING_POSE[hoof][0], RIDING_POSE[hoof][2]);
        return { x: placeX, z: placeZ, t: -1, fx: placeX, fz: placeZ, on: true };
      })),
      feet = [];
    HOOF_NAMES.forEach((hoof, loudness) => {
      const height = hooves[loudness],
        home = RIDING_POSE[hoof],
        [handX, handZ] = place(home[0] + clamp(this.w * home[2] * 0.1, -0.14, 0.14), home[2] + clamp(this.v * 0.1, -0.2, 0.2));
      if (go > 0.98 || slides) {
        const point = slides ? [pose[hoof][0], 0, pose[hoof][2]] : treadNow.feet[loudness];
        [height.x, height.z] = place(point[0], point[2]);
        height.t = -1;
      } // in step with the gait, so that it can take over again anywhere
      else if (
        height.t < 0 &&
        Math.hypot(handX - height.x, handZ - height.z) >
          (hooves[PAIR[loudness]].t >= 0 || hooves.every(lifted => lifted.t < 0) ? 0.12 : 0.24) &&
        hooves.filter(lifted => lifted.t >= 0).length < 2
      ) {
        height.t = 0;
        height.fx = height.x;
        height.fz = height.z;
      }
      let y = 0;
      if (height.t >= 0) {
        height.t += dt / 0.22;
        const eased = ease(height.t);
        height.x = height.fx + (handX - height.fx) * eased;
        height.z = height.fz + (handZ - height.fz) * eased;
        y = 0.11 * Math.sin(Math.PI * Math.min(1, height.t));
        if (height.t >= 1) {
          height.t = -1;
          this.falls(loudness, 0.5);
        }
      }
      const [ahead, aside] = local(height.x, height.z),
        point = [
          ahead + (treadNow.feet[loudness][0] - ahead) * go,
          y + (treadNow.feet[loudness][1] - y) * go,
          aside + (treadNow.feet[loudness][2] - aside) * go,
        ],
        width = pose.hold[loudness > 1 ? 1 : 0],
        groundHeight = down ? 0 : this.ground(...place(point[0], point[2])) * (1 - width);
      point[1] += groundHeight;
      const lifted = pose[hoof].map((x, index) => point[index] + (x - point[index]) * width),
        on = width > 0.5 ? pose[hoof][1] < 0.03 : go > 0.5 ? treadNow.feet[loudness][3] : height.t < 0;
      if (on && !height.on && (go > 0.5 || width > 0.5))
        this.falls(loudness, go > 0.5 ? clamp(value / 6, 0.5, 1.4) * [0.8, 1, 0.75, 0.65][loudness] : 1.3);
      height.on = on;
      feet.push(lifted);
    });
    const lifted = { ...pose, p: [...pose.p], n: [...pose.n], c: [...pose.c] };
    HOOF_NAMES.forEach((hoof, loudness) => {
      lifted[hoof] = feet[loudness];
    });
    lifted.p[1] += treadNow.up * go;
    lifted.rear += treadNow.rear * go;
    lifted.n[0] += treadNow.nod * go;
    lifted.lean += treadNow.sway * go;
    lifted.c[0] -= treadNow.rear * go * 0.4;
    lifted.r[1] -= treadNow.up * go * 0.5;
    lifted.l[1] -= treadNow.up * go * 0.4;
    if (!down) {
      const [frontX, frontZ] = place(0, 0.46),
        [endX, endZ] = place(0, -0.56),
        share = clamp(this.ground(frontX, frontZ), -0.5, 0.5),
        nextShare = clamp(this.ground(endX, endZ), -0.5, 0.5);
      this.felt[0] += ((share + nextShare) / 2 - this.felt[0]) * (1 - Math.exp(-dt / 0.06));
      this.felt[1] += ((Math.atan2(share - nextShare, 1.02) * 180) / Math.PI - this.felt[1]) * (1 - Math.exp(-dt / 0.06));
    } // up and down hills the body lies along the slope
    lifted.p[1] += this.felt[0];
    lifted.rear += this.felt[1];
    return lifted;
  }
  falls(loudness, loud) {
    this.giant.onStep?.(loud);
    this.giant.dust?.kick(loudness, this.v, this.f, this.at);
  }
}

// Lumps of earth under the hooves: a few at a canter, many in a charge and where it ends.
export class Dust {
  constructor(scene, view, giant) {
    giant.dust = this;
    this.view = view;
    this.giant = giant;
    this.t = 0;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.m = view.toon({ color: '#fff' });
    const geometry = new THREE.OctahedronGeometry(1, 0);
    this.bits = Array.from({ length: 36 }, () => {
      const mesh = new THREE.Mesh(geometry, this.m);
      mesh.visible = false;
      mesh.userData = { t: 9, life: 1 };
      this.root.add(mesh);
      return mesh;
    });
    this.next = 0;
  }
  kick(foot, speed, fighter, at, count = Math.abs(speed) > 9 ? 3 : Math.abs(speed) > 4.6 ? 1 : 0) {
    const sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      z = foot > 1 ? -0.6 : 0.4,
      x = foot % 2 ? -0.19 : 0.19;
    for (let i = 0; i < count; i++)
      this.puff(at.x + sin * z - cos * x, at.z + cos * z + sin * x, -sin * Math.sign(speed || 1) * 1.4, -cos * Math.sign(speed || 1) * 1.4);
  }
  puff(x, z, acrossX, acrossZ) {
    const mesh = this.bits[(this.next = (this.next + 1) % this.bits.length)],
      chance = (count => count - Math.floor(count))(Math.sin(this.next * 127.1 + this.t * 31.7) * 4375.5),
      angle = chance * 6.283;
    mesh.userData = {
      t: 0,
      life: 0.42 + 0.3 * chance,
      x,
      z,
      vx: acrossX + Math.cos(angle) * 0.8,
      vz: acrossZ + Math.sin(angle) * 0.8,
      up: 1.0 + 1.3 * chance,
      size: 0.05 + 0.075 * ((chance * 7) % 1),
    };
  }
  draw(fighter, at, time, dt) {
    if (this.map !== this.view.map) {
      this.map = this.view.map;
      const view = this.view;
      this.m.color.set(view.soil).lerp(new THREE.Color('#fff'), 0.3);
    }
    this.t += dt;
    this.root.position.y = 0;
    if (dt > 0 && fighter.move === 'ridedown' && fighter.brakedAt >= 0 && fighter.runSpeed > 1.5)
      this.kick(Math.floor(this.t * 60) % 4, -fighter.runSpeed, fighter, at, 1); // it slides to a stop
    for (const bit of this.bits) {
      const userData = bit.userData;
      if (userData.t > userData.life) {
        bit.visible = false;
        continue;
      }
      userData.t += dt;
      const foot = userData.t / userData.life;
      bit.visible = foot < 1;
      bit.position.set(
        userData.x + userData.vx * userData.t,
        this.view.floor(userData.x, userData.z) + 0.04 + Math.max(0, userData.up * userData.t - 2.6 * userData.t * userData.t),
        userData.z + userData.vz * userData.t,
      );
      bit.scale.setScalar(Math.max(0.001, userData.size * (foot < 0.2 ? 0.6 + 2 * foot : 1.25 * (1 - foot))));
      bit.rotation.set(userData.t * 5, userData.x, userData.t * 3);
    }
    // the horse shuts its eyes when the two are down, and when it is struck
    const shut =
      fighter.state === 'dead' ? 0.12 : fighter.sinceHit < 0.18 || fighter.state === 'hit' ? 0.35 : this.view.time % 4.3 < 0.12 ? 0.1 : 1;
    for (const heye of this.giant.groups.heyes || []) {
      heye.scale.y = shut;
      heye.position.y = 0.012 * (1 - shut);
    }
  }
  hide() {
    for (const bit of this.bits) {
      bit.visible = false;
      bit.userData.t = 9;
    }
  }
}
Dust.absolute = true;
