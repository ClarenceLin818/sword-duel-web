// Draws one moment of the duel: fighters, weapons, effects and camera. It only reads the state and never changes it.
import * as THREE from 'three';
import {
  MOVES,
  EXTRA_CLIPS,
  DEFENCE_CLIPS,
  REACTION_CLIPS,
  ROUND_END_CLIPS,
  MOVE_SETS,
  WALK,
  RUN,
  SPRINT,
  walkPose,
  runPose,
  sprintPose,
  samplePose,
  hurtClipFor,
  bounceSpan,
  bounceBack,
  carryPoseOn,
  poseSpeed,
  swingRound,
} from '../definitions/moves.js';
import { flight as spun } from '../definitions/throw-rules.js';
import {
  WEAPON_STATS,
  currentAttackSpeed,
  FIGHT_RULES,
  ARENA_FLOORS,
  WEAPON_IDS,
  DODGE_MOVES,
  WAYS,
  JUMP,
  DASH,
  THROW_RULES,
  OTHER_ATTACKS,
  IMPACT,
  STRUCK_MOVES,
  SPECIAL,
  SPECIAL_ATTACKS,
  CHARGES,
  CRITICAL,
  heightOf,
  RETICLE_RULES,
  diveDistanceLeft,
  heightAfterJump,
  clipStandsStill,
  flashesWarning,
  warningStrength,
  flashStrength,
} from '../rules/sim.js';
import { kitOf, eruptionAt } from '../engines/boss.js';
import { solvePose, stowedWeapon, VICTORY_FINGER, mixPoses } from '../definitions/pose.js';
import { createLights, buildArena, crowdUniforms } from './arena.js';
import { pushPose } from '../rules/gate-pushing.js';
import { FLASK_MODEL, flaskRaised, drinkingPose } from './flask-view.js';
import { CameraWalls, CAMERA_RULES } from './camera-walls.js';
import { aimThrow, aimLeap, landingPlace } from '../rules/aim.js';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
import { DEEP_LANDING } from '../rules/landing.js';
import { ShotgunView, GiftView, shootingPose } from './shotgun-view.js';
import { ChestView } from './chest-view.js';
import { hasItem } from '../definitions/items.js';
import { PortalView, TeleportBeams } from './portal.js';
import { BonkView, BONK_TIMES, burstSize } from './bonk.js';
import { SightCones } from './sight-view.js';
import { BarrierView } from './barrier-view.js';
import { CrowdMood } from './crowd.js';
import { LargeEnemyView } from './boss-view.js';
import { currentEffect } from '../rules/effects.js';
import { newTint, updateTint, PoisonBubbles } from './effects-view.js';
import { RED_FLASH, YELLOW_FLASH_COLOR, newWarning, chooseWarningTone, flashPaint, markSolid, WeaponGleam } from './flash-view.js';
import { deathClipFor, criticalClipFor } from '../definitions/death-clips.js';
import { ENEMY_LOOKS, GRAB_VIEWS, LEVEL_WORLDS, LAND_FORGETTERS } from '../definitions/registry.js';
import { ARENAS } from '../definitions/catalog.js';
import { PLAYER_WEAPONS } from '../definitions/weapons.js';
import { ARENA_MODELS, modelsNeededBy, isReady, loadFor, drawnArena } from './file-loader.js';
// The feet of somebody who goes further, less far or backwards than his attack is drawn: one takes its step in the first half of that, the
// other in the second. gone, all: metres so far, and when he is there.
const stepped = (pose, gone, all) => {
  const share = clamp(gone / all, 0, 1),
    foot = (place, delay) => {
      const eased = easeInOut(clamp(share * 2 - delay, 0, 1)),
        isMoving = eased > 0 && eased < 1;
      return [
        place[0],
        place[1] + (isMoving ? Math.min(0.1, Math.abs(all) * 0.35) * Math.sin(eased * Math.PI) : 0),
        place[2] + all * eased - gone,
      ];
    };
  return { ...pose, fr: foot(pose.fr, all < 0 ? 1 : 0), fl: foot(pose.fl, all < 0 ? 0 : 1) };
};

const CINE = 0.1; // the black bars of a cutscene, each this much of the screen, see #ui.cine in style.css

export { ENEMY_LOOKS };
const MOST = 26,
  FACE = { focus: 0, shout: 1, grit: 2, strain: 3, smirk: 4, dizzy: 5, happy: 6, sad: 7, ouch: 8, out: 9, roar: 10 };
// The inspect mode's colours, the same on the floor and in its panel.
const WARN = SPECIAL.unparryable;
export const RANGE_COLORS = { wind: '#ffc93c', hit: '#ff4a4a', safe: '#4db8ff', guard: '#58d68d', parry: '#ffffff', busy: '#a89bb8' };
// the glow under a lying weapon; the point a thrown one spins about, metres along the shaft from the right hand
const PIVOT = { sword: 0.4, axe: 0.35, spear: 0.35 };
// clips that start in the struck pose, so they fade in at once, also while the blow stops the fight
const SUDDEN = ['felled', 'hitS', ...STRUCK_MOVES];
const blowOf = id => WEAPON_STATS[id].blow || WEAPON_STATS[id].type; // whose reactions a weapon causes
const lerp = (from, to, share) => from + (to - from) * share,
  easeInOut = share => share * share * (3 - 2 * share),
  clamp = (value, lowest, highest) => Math.min(highest, Math.max(lowest, value));
const linear = (keys, time) => {
  if (time <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (time <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (time - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys.at(-1)[1];
};

// The pose on bent knees, leaning forwards, hands and weapon low. share: how far down, from 0 to 1.
const crouching = (pose, share) => {
  const sink = point => point && [point[0], point[1] - 0.27 * share, point[2] + 0.13 * share],
    wide = (point, side) => [point[0] + side * 0.05 * share, point[1] * (1 - 0.35 * share), point[2] + side * 0.07 * share];
  return {
    ...pose,
    p: [pose.p[0], pose.p[1] - 0.27 * share, pose.p[2] - 0.07 * share],
    c: [pose.c[0] + 24 * share, pose.c[1], pose.c[2]],
    look: (pose.look || 0) - 13 * share,
    g: sink(pose.g),
    ...(pose.l && { l: sink(pose.l) }),
    fr: wide(pose.fr, 1),
    fl: wide(pose.fl, -1),
  };
};

// Which moment of getting up after a hard landing (landing.js) somebody shows who was dropped on the ground: share from 0 to 1 while they
// lie
// there and get up, in much less time.
const floored = share => (share < 0.45 ? 0.02 + (share / 0.45) * 1.08 : 1.1 + ((share - 0.45) / 0.55) * 2.5);
// The numbers of a hold that says so in the kit (holds in boss.js), such as a place of its own for the camera.
const gripOf = giant => (giant?.isBoss && giant.state === 'attack' ? kitOf(giant).holds?.[giant.move] : undefined);
export class FightView {
  constructor(canvas, figures, faces) {
    this.take(figures);
    this.map = '';
    this.shakeSize = 1;
    this.flashSize = 1;
    this.shake = 0;
    this.sparks = [];
    this.time = 0;
    this.snap = true;
    this.mood = new CrowdMood();
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const renderer = (this.R = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    const scene = (this.S = new THREE.Scene()),
      lightSetup = createLights();
    this.ramp = lightSetup.ramp;
    this.sun = lightSetup.sun;
    scene.add(lightSetup.sun, lightSetup.ambient);
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
    this.camPos = new THREE.Vector3();
    this.dir = 0;
    this.look = new THREE.Vector3();
    faces.colorSpace = THREE.SRGBColorSpace;
    faces.magFilter = THREE.NearestFilter;
    faces.minFilter = THREE.LinearFilter;
    faces.generateMipmaps = false;
    this.faces = faces;
    this.ink = new THREE.MeshBasicMaterial({ color: '#2b2636', side: THREE.BackSide });
    this.worn = {};
    this.F = [this.wear(0), this.wear(1)]; // more of them once they are needed
    this.effects();
    this.quality('High');
  }
  // ---------- set up ----------
  // figures: what figure-files.js has loaded. weapons: each weapon's shape by its id, with the line it strikes along.
  // Those of the enemies join them in stranger().
  take({ skeleton, body, models, palette }) {
    this.bones = skeleton.bones;
    this.body = body;
    this.palette = palette;
    this.weapons = Object.fromEntries(WEAPON_IDS.map(id => [id, { ...models.weapons[id], hit: PLAYER_WEAPONS[id].hitLine }]));
  }
  // red: a uniform from 0 to 1 that turns it red. The body has one for being hit, the weapon one for the warning before an attack that
  // can't be blocked or parried.
  // red.tone: a uniform with the colour in place of red, for a weapon that can flash yellow too.
  // shine: the same for a golden glow, under the red. red.ill: the same for the colour of a status effect, such as poison
  // (effects-view.js).
  toon(options, red, shine) {
    const material = new THREE.MeshToonMaterial({ gradientMap: this.ramp, ...options }),
      ill = red?.ill,
      tone = red?.tone;
    if (shine || ill || tone) material.customProgramCacheKey = () => (shine ? 'shine' : '') + (ill ? 'ill' : '') + (tone ? 'tone' : '');
    if (red)
      material.onBeforeCompile = shader => {
        shader.uniforms.red = red;
        if (shine) shader.uniforms.shine = shine;
        if (tone) shader.uniforms.tone = tone;
        if (ill) {
          shader.uniforms.ill = ill;
          shader.uniforms.tint = ill.tint;
        }
        shader.fragmentShader =
          (shine ? 'uniform float shine;\n' : '') +
          (ill ? 'uniform float ill;\nuniform vec3 tint;\n' : '') +
          (tone ? 'uniform vec3 tone;\n' : '') +
          'uniform float red;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            '#include <opaque_fragment>\n' +
              (shine
                ? 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.62,.03)*(.55+.9*max(gl_FragColor.r,gl_FragColor.g)),shine);\n'
                : '') +
              (ill ? 'gl_FragColor.rgb=mix(gl_FragColor.rgb,tint*(.25+1.1*max(gl_FragColor.r,gl_FragColor.g)),ill);\n' : '') +
              'gl_FragColor.rgb=mix(gl_FragColor.rgb,' +
              (tone ? 'tone' : 'vec3(1.,.0052,.0194)') +
              ',red);',
          );
      };
    return material;
  }
  // flat triangles in, a mesh with a dark outline out
  mesh(positions, colours, uvs, material, fat = 1.3) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    else
      geometry.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(
          colours.flatMap(colour => [colour.r, colour.g, colour.b, colour.r, colour.g, colour.b, colour.r, colour.g, colour.b]),
          3,
        ),
      );
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material),
      sum = new Map(),
      normals = geometry.attributes.normal,
      count = positions.length / 3,
      near = fat < 0.1 ? 3 : 1,
      key = i => positions[i * 3].toFixed(near) + ',' + positions[i * 3 + 1].toFixed(near) + ',' + positions[i * 3 + 2].toFixed(near),
      outlinePositions = new Float32Array(positions),
      point = new THREE.Vector3();
    mesh.castShadow = mesh.receiveShadow = true;
    for (let i = 0; i < count; i++) {
      const place = key(i);
      if (!sum.has(place)) sum.set(place, new THREE.Vector3());
      sum.get(place).add(point.fromBufferAttribute(normals, i));
    }
    for (let i = 0; i < count; i++) {
      point.copy(sum.get(key(i))).normalize();
      outlinePositions[i * 3] += point.x * fat;
      outlinePositions[i * 3 + 1] += point.y * fat;
      outlinePositions[i * 3 + 2] += point.z * fat;
    }
    const outlineGeometry = new THREE.BufferGeometry();
    outlineGeometry.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3));
    const group = new THREE.Group();
    group.add(mesh, new THREE.Mesh(outlineGeometry, this.ink));
    return group;
  }
  // The figure for one look. Each is made once and worn by one fighter at a time. copyNumber: how many others wear the same one.
  wear(look, copyNumber = 0) {
    return (this.worn[look + '/' + copyNumber] ??= this.fighter(ENEMY_LOOKS[look]));
  }
  fighter({ team, coat, body }) {
    if (body) return this.stranger(team, body);
    const palette = this.palette,
      parts = { ...this.body.shared, ...this.body.teams[team] },
      hit = { value: 0, ill: newTint() },
      warn = newWarning(),
      faceTexture = this.faces.clone(),
      colours = { ...palette.shared, ...palette.team[team], ...coat },
      swatchColours = palette.swatches.map(swatch => new THREE.Color('#' + colours[swatch]));
    const paint = this.toon({ vertexColors: true }, hit),
      steel = this.toon({ vertexColors: true }, warn),
      face = this.toon({ map: faceTexture }, hit);
    const root = new THREE.Group(),
      upright = new THREE.Group();
    upright.rotation.x = -Math.PI / 2;
    upright.scale.setScalar(0.01);
    root.add(upright);
    this.S.add(root);
    const bones = {};
    this.bones.forEach(boneName => {
      const bone = (bones[boneName] = new THREE.Group());
      bone.matrixAutoUpdate = false;
      upright.add(bone);
      const part = parts[boneName];
      if (!part) return;
      const flesh = [],
        boneColours = [],
        skin = [];
      part.c.forEach((colourIndex, j) => {
        const corners = part.v.slice(j * 9, j * 9 + 9);
        if (colourIndex < 0) skin.push(...corners);
        else {
          flesh.push(...corners);
          boneColours.push(swatchColours[colourIndex]);
        }
      });
      if (flesh.length) bone.add(this.mesh(flesh, boneColours, null, paint));
      if (skin.length) bone.add(this.mesh(skin, null, part.uv, face));
    });
    const finger = new THREE.Mesh(new THREE.BoxGeometry(...VICTORY_FINGER.size), this.toon({ color: '#' + colours.light }, hit));
    finger.matrixAutoUpdate = false;
    finger.matrix.copy(VICTORY_FINGER.m);
    bones.hand_l.add(finger);
    const hand = new THREE.Group(),
      loose = new THREE.Group(),
      out = {};
    loose.visible = false;
    this.S.add(loose);
    hand.matrixAutoUpdate = false;
    upright.add(hand);
    const held = {};
    for (const id of WEAPON_IDS) {
      const weapon = this.weapons[id];
      held[id] = this.mesh(
        weapon.f.flatMap(i => [weapon.v[i * 3], weapon.v[i * 3 + 1], weapon.v[i * 3 + 2]]),
        weapon.c.map(colourIndex => swatchColours[colourIndex]),
        null,
        steel,
        1,
      );
      hand.add(held[id]);
      const looseModel = (out[id] = held[id].clone());
      looseModel.scale.setScalar(0.01);
      looseModel.position.y = -PIVOT[WEAPON_STATS[id].type];
      loose.add(looseModel);
    }
    return {
      team,
      root,
      up: upright,
      bones,
      hand,
      held,
      loose,
      out,
      kit: '',
      fade: 0.07,
      finger,
      hit,
      warn,
      struck: false,
      tex: faceTexture,
      phase: 0,
      relax: 1,
      vr: 0,
      vf: 0,
      id: '',
      blend: 1,
      now: null,
      from: null,
      err: new THREE.Vector3(),
      head: new THREE.Vector3(),
    };
  }
  // A figure that isn't made of the fighters' data: flat triangles by bone. Its face is made of groups that are closed, squashed and
  // swapped.
  stranger(team, { parts, paint, held: things, wood, moods, pair, top, reds, draws, flag }) {
    Object.assign(this.weapons, things);
    const hit = { value: 0, ill: newTint() },
      warn = newWarning(),
      skin = this.toon({ vertexColors: true }, hit),
      steel = this.toon({ vertexColors: true }, warn),
      root = new THREE.Group(),
      upright = new THREE.Group();
    upright.rotation.x = -Math.PI / 2;
    upright.scale.setScalar(0.01);
    root.add(upright);
    this.S.add(root);
    const make = (part, colours, material, fat) => {
        const madeColours = {};
        return this.mesh(
          part.v,
          part.c.map(colourIndex => (madeColours[colourIndex] ??= new THREE.Color(colours[colourIndex]))),
          null,
          material,
          fat,
        );
      },
      bones = {},
      face = {};
    for (const boneName of this.bones) {
      const bone = (bones[boneName] = new THREE.Group());
      bone.matrixAutoUpdate = false;
      upright.add(bone);
    }
    for (const part of parts) {
      const mesh = make(part, paint, part.bone === reds ? steel : skin, part.group === 'body' ? 1.3 : 0.6);
      if (part.group === 'body') {
        bones[part.bone].add(mesh);
        continue;
      }
      part.mid ??= [0, 1, 2].map(axis => {
        let low = 1e9,
          high = -1e9;
        for (let i = axis; i < part.v.length; i += 3) {
          low = Math.min(low, part.v[i]);
          high = Math.max(high, part.v[i]);
        }
        return (low + high) / 2;
      });
      const faceGroup = (face[part.group] = new THREE.Group());
      faceGroup.position.set(...part.mid);
      mesh.position.set(...part.mid.map(value => -value));
      faceGroup.add(mesh);
      bones[part.bone].add(faceGroup);
    }
    const hand = new THREE.Group(),
      loose = new THREE.Group(),
      held = {};
    loose.visible = false;
    hand.matrixAutoUpdate = false;
    upright.add(hand);
    this.S.add(loose);
    for (const id in things) hand.add((held[id] = make(things[id].part, wood, steel, 1)));
    const left = pair?.v ? new THREE.Group().add(make(pair, wood, steel, 1)) : pair ? hand.clone() : null;
    if (left) left.matrixAutoUpdate = false;
    if (left) upright.add(left); // the second weapon
    return {
      team,
      top,
      draws,
      flag,
      root,
      up: upright,
      bones,
      hand,
      left,
      held,
      loose,
      out: {},
      kit: '',
      fade: 0.07,
      finger: new THREE.Group(),
      hit,
      warn,
      struck: false,
      parts: face,
      moods,
      phase: 0,
      relax: 1,
      vr: 0,
      vf: 0,
      id: '',
      blend: 1,
      now: null,
      from: null,
      err: new THREE.Vector3(),
      head: new THREE.Vector3(),
    };
  }
  // His face: how open the eyes and the mouth are, and teeth instead of the mouth when he strains.
  express(figure) {
    const faceParts = figure.parts,
      [open, wide, mouth, teeth] = {
        focus: [0.92, 1, 0.35, 0],
        shout: [1, 1, 1.7, 0],
        roar: [0.75, 1, 2.3, 0],
        grit: [0.6, 1, 0, 1],
        strain: [0.5, 1, 0, 1],
        smirk: [0.8, 1, 0.7, 0],
        dizzy: [0.45, 1, 1, 0],
        happy: [1, 1, 1.5, 0],
        sad: [0.6, 1, 0.4, 0],
        ouch: [0.16, 1.1, 0, 1],
        out: [0.08, 1.1, 0.5, 0],
        ...figure.moods,
      }[figure.face] || [1, 1, 0.6, 0],
      blink = this.time % 3.4 < 0.11 ? 0.08 : 1,
      openness = Math.min(open, blink);
    faceParts.eyes.scale.set(wide, 1, openness);
    faceParts.pupils.scale.set(1, 1, Math.min(1, openness * 1.15));
    faceParts.pupils.visible = openness > 0.2;
    faceParts.mouth.visible = mouth > 0;
    faceParts.mouth.scale.set(1, 1, mouth || 1);
    faceParts.grit.visible = !!teeth;
    if (faceParts.lids) {
      const isTired = figure.face === 'tired',
        time = (this.time + figure.nod) % 4.6,
        shut = easeInOut(clamp(time / 0.22, 0, 1)) * (1 - easeInOut(clamp((time - 0.45) / 0.4, 0, 1)));
      faceParts.lids.visible = faceParts.slack.visible = isTired;
      if (isTired) {
        faceParts.lids.scale.set(1, 1, 1 + 0.95 * shut);
        faceParts.eyes.scale.z = faceParts.pupils.scale.z = 1;
        faceParts.pupils.visible = true;
      }
    } // slow, heavy blinks of its own
  }
  // The Hatamoto's standard blows in the wind, and streams out behind him when he moves or swings round. Each strip hangs on the one before
  // it.
  wave(figure, fighter, i, deltaSeconds) {
    const calm = this.calm.matches,
      down = fighter.state === 'dead',
      stripCount = figure.flag.strips,
      step = figure.flag.wide / stripCount,
      turn = figure.wasYaw == null ? 0 : Math.atan2(Math.sin(figure.yaw - figure.wasYaw), Math.cos(figure.yaw - figure.wasYaw));
    figure.wasYaw = figure.yaw;
    figure.phaseF = (figure.phaseF || 0) + deltaSeconds * (5 + 1.4 * Math.hypot(figure.vf, figure.vr));
    const share = 1 - Math.exp(-deltaSeconds / 0.16);
    figure.swept =
      (figure.swept || 0) +
      ((deltaSeconds > 0 ? clamp(0.1 * figure.vf + (0.1 * turn) / deltaSeconds, -1.1, 1.1) : figure.swept || 0) - (figure.swept || 0)) *
        share;
    let x = figure.parts.flag0.position.x,
      y = figure.parts.flag0.position.y,
      angle = -figure.swept * 0.5;
    for (let stripIndex = 0; stripIndex < stripCount; stripIndex++) {
      const strip = figure.parts['flag' + stripIndex],
        big = (calm || down ? 0 : 0.1 + 0.05 * stripIndex) * (1 + 0.25 * Math.min(4, Math.abs(figure.vf)));
      angle += stripIndex ? -figure.swept * 0.1 : 0;
      const tilt = angle + big * Math.sin(figure.phaseF - stripIndex * 1.05 + i);
      if (stripIndex) strip.position.set(x, y, strip.position.z);
      strip.rotation.z = tilt;
      x -= Math.cos(tilt) * step;
      y -= Math.sin(tilt) * step;
    }
  }
  effects() {
    const scene = this.S,
      star = new THREE.OctahedronGeometry(0.05, 0),
      UP = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < 3; k++) {
      const group = new THREE.Group(),
        material = new THREE.MeshBasicMaterial();
      group.visible = false;
      scene.add(group);
      for (let i = 0; i < 14; i++) {
        const ray = new THREE.Mesh(star, material),
          angle = i * 2.4,
          height = 1 - (2 * (i + 0.5)) / 14,
          radius = Math.sqrt(1 - height * height);
        ray.userData.v = new THREE.Vector3(radius * Math.cos(angle), height, radius * Math.sin(angle));
        ray.quaternion.setFromUnitVectors(UP, ray.userData.v);
        group.add(ray);
      }
      this.sparks.push({ g: group, m: material, t: 1 });
    }
    this.lit = new THREE.Vector3();
    this.lit2 = new THREE.Vector3();
    this.giantOf = [];
    const each = [...Array(MOST).keys()];
    this.glint = each.map(() => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13 * WARN.glint.size, 0),
        new THREE.MeshBasicMaterial({ color: RED_FLASH }),
      );
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
    this.gleams = each.map(() => new WeaponGleam(scene));
    this.trails = each.map(() => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 18), 3));
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }),
      );
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
    const size = 64,
      pixels = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const distance = Math.hypot((i % size) - 31.5, ((i / size) | 0) - 31.5) / 31.5;
      pixels.set([255, 255, 255, 255 * Math.max(0, 1 - distance) ** 1.5], i * 4);
    }
    const soft = new THREE.DataTexture(pixels, size, size);
    soft.magFilter = soft.minFilter = THREE.LinearFilter;
    soft.needsUpdate = true;
    const pad = new THREE.BufferGeometry();
    pad.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1.2, 0, 1.2, 1.2, 0, 1.2, 1.2, 0, -1.2, -1.2, 0, 1.2, 1.2, 0, -1.2, -1.2, 0, -1.2], 3),
    );
    pad.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    this.glow = each.map(() => {
      const mesh = new THREE.Mesh(pad, new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }));
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
  }
  // Rings on the floor for the inspect mode: body size, and how far the current attack reaches.
  marks(sim, places) {
    if (!this.inspect) {
      if (this.rings) for (const ring of this.rings.flat()) ring.visible = false;
      return;
    }
    const ring = (innerRadius, outerRadius) => {
      const positions = [];
      for (let i = 0; i < 64; i++) {
        const pointAt = (k, radius) => [Math.sin((k * Math.PI) / 32) * radius, 0, Math.cos((k * Math.PI) / 32) * radius];
        positions.push(
          ...pointAt(i, innerRadius),
          ...pointAt(i + 1, outerRadius),
          ...pointAt(i, outerRadius),
          ...pointAt(i, innerRadius),
          ...pointAt(i + 1, innerRadius),
          ...pointAt(i + 1, outerRadius),
        );
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      mesh.visible = false;
      this.S.add(mesh);
      return mesh;
    };
    this.rings ??= [...Array(MOST)].map(() => [ring(0.4, 0.56), ring(0.975, 1), ring(0.965, 1)]);
    sim.state.fighters.forEach((fighter, i) => {
      const [body, reach, near] = this.rings[i],
        move =
          !fighter.isBoss && fighter.state === 'attack' && fighter.move !== 'throw' && fighter.move !== 'critical'
            ? WEAPON_STATS[fighter.weapon].M[fighter.move]
            : null,
        safe = DODGE_MOVES[fighter.state]?.safe,
        isHitting = move && fighter.stateTime >= (move.ahead ?? move.hit) - 1e-6 && fighter.stateTime <= move.end + 1e-6 && !fighter.hasHit;
      for (const ring of [body, reach, near]) {
        ring.position.set(places[i].x, places[i].y + 0.03 + i * 0.004, places[i].z);
        ring.visible = false;
      }
      if (fighter.hasLeft) return;
      body.visible = true;
      const arc = (ring, low, high) => {
        ring.rotation.y = fighter.facing + low;
        ring.geometry.setDrawRange(0, Math.round(((high - low) * 32) / Math.PI) * 6);
      }; // only as wide as the attack or the guard is
      body.material.color.set(
        safe && fighter.stateTime >= safe[0] && fighter.stateTime <= safe[1]
          ? RANGE_COLORS.safe
          : sim.guarding(fighter)
            ? sim.state.fightTime - fighter.blockPressedAt <= fighter.parryWindow
              ? RANGE_COLORS.parry
              : RANGE_COLORS.guard
            : isHitting
              ? RANGE_COLORS.hit
              : sim.free(fighter)
                ? '#fff6e0'
                : RANGE_COLORS.busy,
      );
      if (move && fighter.stateTime <= move.end) {
        reach.visible = true;
        arc(reach, ...move.arc);
        reach.scale.setScalar(move.reach);
        reach.material.color.set(isHitting ? RANGE_COLORS.hit : RANGE_COLORS.wind);
        if (move.near > 1) {
          near.visible = true;
          arc(near, ...move.arc);
          near.scale.setScalar(move.near);
          near.material.color.set(RANGE_COLORS.busy);
        }
      } else if (sim.guarding(fighter)) {
        near.visible = true;
        arc(near, -FIGHT_RULES.guardArc, FIGHT_RULES.guardArc);
        near.scale.setScalar(0.8);
        near.material.color.set(RANGE_COLORS.guard);
      }
    });
  }
  quality(level) {
    const settings = { Low: [1, 1024, false, 6], Medium: [1.5, 2048, true, 8], High: [2, 4096, true, 12] }[level] || [2, 4096, true, 12];
    this.shots = settings[3];
    this.ratio = settings[0];
    this.sun.shadow.mapSize.set(settings[1], settings[1]);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.sun.castShadow = settings[2];
    this.size = '';
  }
  // mapIndex: the number of an arena. sim: only on the way to a boss, where the arena is just the end of the way.
  // Only one place is kept at a time: the last one is let go of with everything in it. If the models of the new one aren't here yet, which
  // happens when the host of a duel changes the map, the old one stays until they are.
  setMap(mapIndex, sim) {
    const key = sim ? sim.road : ARENAS[mapIndex].id,
      what = sim ? { level: key } : { arena: mapIndex };
    if (this.map === key) return;
    if (!isReady(what)) {
      if (this.wants !== key) {
        this.wants = key;
        const again = () => {
          this.wants = '';
        };
        loadFor(what).then(again, () => setTimeout(again, 3000));
      }
      if (this.map && !!this.world === !!sim) return;
    }
    this.leave();
    if (!isReady(what)) return;
    this.map = drawnArena.map = key;
    this.land = sim ? sim.land : null;
    const isle = !!sim;
    // the last level stays, it is often played again
    if (isle) for (const id in LAND_FORGETTERS) if (id !== sim.road) LAND_FORGETTERS[id]();
    const model = ARENA_MODELS[key],
      world = isle ? (this.world = this.inland(sim)) : null;
    this.play = world?.play || null;
    this.arena = world ? world.group : buildArena(model, this.ramp);
    this.soil = world ? world.floor : model.materials[model.floor].hex;
    // they are fetched again from the browser's store when somebody comes back
    for (const id of modelsNeededBy(what)) delete ARENA_MODELS[id];
    // These levels have a haze and a time of day of their own, and the sun goes along with the player.
    const [hue, near, far] = isle ? world.haze : [];
    this.S.fog = isle ? { isFog: true, isFogExp2: false, name: '', color: new THREE.Color(hue), near, far } : null;
    this.cam.far = isle ? 1300 : 900;
    this.noon ??= this.sun.position.clone();
    if (!isle) {
      this.sun.position.copy(this.noon);
      this.sun.target.position.set(0, 0, 0);
      this.sun.target.updateMatrixWorld();
    }
    this.fired = -1;
    this.lens = new CameraWalls(this.arena);
    this.lens.reset();
    this.S.add(this.arena);
    this.snap = true;
  }
  // Lets go of the place and of everybody who isn't a player, so that the graphics card has its memory back.
  leave() {
    this.map = drawnArena.map = '';
    if (this.arena) this.scrap(this.arena);
    this.play?.free();
    this.barriers?.free();
    this.arena = this.world = this.land = this.play = this.lens = null;
    for (const id in this.giants) {
      this.giants[id].free();
      delete this.giants[id];
    }
    this.giantOf = [];
    this.giant = null;
    for (const id in this.worn)
      if (ENEMY_LOOKS[id.split('/')[0]].body) {
        const figure = this.worn[id];
        this.scrap(figure.root, figure.loose);
        delete this.worn[id];
      }
  }
  // Takes these out of the scene for good. What everybody shares stays: the light's steps and the dark outline.
  scrap(...all) {
    const free = resource => {
      if (resource && resource !== this.ramp && resource !== this.ink) resource.dispose?.();
    };
    for (const object of all) {
      object.removeFromParent();
      object.traverse(mesh => {
        free(mesh.geometry);
        if (mesh.isInstancedMesh) free(mesh);
        for (const material of [mesh.material].flat())
          if (material) {
            for (const name in material) if (material[name]?.isTexture) free(material[name]);
            for (const name in material.uniforms) if (material.uniforms[name].value?.isTexture) free(material.uniforms[name].value);
            free(material);
          }
      });
    }
  }
  // A whole level: { group, haze, floor, frame, chests }.
  inland(sim) {
    const world = LEVEL_WORLDS[sim.road](ARENA_MODELS, this.ramp);
    world.play &&= new world.play(this);
    world.chests = sim.stock.map(chest => new ChestView(this, world.group, sim.land, chest.spot, sim.road));
    return world;
  }
  blast(i, fighter, cone) {
    this.F[i]?.gun?.fire(fighter.facing, cone);
  }
  // big: 1 for a jump attack, 2 for a critical strike
  spark(kind, from, to, big = 0) {
    const spark = this.sparks.reduce((first, second) => (second.t > first.t ? second : first)),
      wide = big || kind === 'parry' || kind === 'break' || kind === 'heal';
    spark.t = 0;
    spark.far = big === 2 ? 0.9 : big ? 0.75 : wide ? 0.7 : 0.3;
    spark.size = big === 2 ? 1.1 : wide ? 1 : 0.55;
    spark.life = big === 2 ? 0.4 : 0.3;
    spark.g.position.set((from.x + to.x) / 2, 1.15 + this.floor((from.x + to.x) / 2, (from.z + to.z) / 2), (from.z + to.z) / 2);
    spark.m.color.set({ parry: '#ffd02e', break: '#ff7a1a', hit: '#ff1026', block: '#fff', heal: '#63e07a' }[kind]);
  }
  // dip: how many degrees the view nods down and back. Players who asked their system for less movement get neither.
  // A shake that goes on: full at first, then dying away over about a second and a half.
  rumble(size, dip = 0) {
    this.bump(size, dip);
    if (!this.calm.matches) this.rumbling = { t: 0, size: size * this.shakeSize };
  }
  bump(size, dip = 0) {
    if (this.calm.matches) return;
    this.shake = Math.max(this.shake, size * this.shakeSize);
    if (dip) this.dips = [...(this.dips || []).filter(nod => nod.t < 0.6), { t: 0, by: dip * this.shakeSize }];
  }
  // How high the floor is. Only the levels have hills, and a tower has floors above each other: then it is the one the player is on.
  floor(x, z) {
    return this.land ? this.land.ground(x, z, this.storey) : 0;
  }
  // Dust where fighter i's weapon meets the floor: chunks thrown outwards, and a flat ring.
  puff(i, weaponId) {
    if (!this.F[i]) return;
    const dustNumbers = IMPACT.dust,
      floor = new THREE.Color(this.soil).lerp(new THREE.Color('#fff'), 0.3);
    this.dust ??= [...Array(MOST)].map(() => {
      const group = new THREE.Group(),
        rock = this.toon({ color: '#fff' }),
        positions = [];
      for (let k = 0; k < 20; k++) {
        const pointAt = (n, radius) => [Math.sin((n * Math.PI) / 10) * radius, 0, Math.cos((n * Math.PI) / 10) * radius];
        positions.push(
          ...pointAt(k, 0.8),
          ...pointAt(k, 1),
          ...pointAt(k + 1, 1),
          ...pointAt(k, 0.8),
          ...pointAt(k + 1, 1),
          ...pointAt(k + 1, 0.8),
        );
      }
      for (let n = 0; n < dustNumbers.chunks; n++) {
        const share = (n * 0.618) % 1,
          mesh = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), rock);
        mesh.castShadow = true;
        mesh.userData = {
          a: (n * 2 * Math.PI) / dustNumbers.chunks + share * 0.4,
          out: lerp(...dustNumbers.out, share),
          size: lerp(...dustNumbers.size, (n * 0.382) % 1),
          up: dustNumbers.up * (0.6 + 0.4 * ((n * 0.75) % 1)),
        };
        group.add(mesh);
      }
      const flat = new THREE.BufferGeometry();
      flat.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const ring = new THREE.Mesh(
        flat,
        new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.position.y = 0.02;
      group.visible = false;
      this.S.add(group);
      return { g: group, rock, ring: (group.add(ring), ring), t: 9 };
    });
    const dust = this.dust[i],
      tip = new THREE.Vector3(0, this.weapons[weaponId].hit[1], 0).applyMatrix4(this.F[i].hand.matrixWorld);
    dust.g.position.set(tip.x, this.floor(tip.x, tip.z), tip.z);
    dust.g.scale.setScalar(dustNumbers.scale[weaponId]);
    dust.rock.color.copy(floor);
    dust.ring.material.color.copy(floor).lerp(new THREE.Color('#fff'), 0.3);
    dust.t = 0;
  }
  // Dust where a player hits the ground after the flight.
  thud(i, weaponId) {
    this.puff(i, weaponId);
    const dust = this.dust?.[i],
      place = this.F[i]?.root.position;
    if (!dust || !place) return;
    dust.g.position.set(place.x, this.floor(place.x, place.z), place.z);
    dust.g.scale.setScalar(1.7);
  }
  // Somebody falls into the sea: white water thrown up where they went in. who: which fighter it was.
  splash(who, x, z) {
    this.puff(who, 'quillblade');
    const dust = this.dust?.[who];
    if (!dust) return;
    dust.g.position.set(x, -0.25, z);
    dust.g.scale.setScalar(3.2);
    dust.rock.color.set('#e6fbff');
    dust.ring.material.color.set('#fff');
  }
  // Dust where a giant's weapon meets the floor, or all round him after his leap. giantIndex: which fighter he is.
  quake(leap, giantIndex = this.gi) {
    const giant = this.giantOf[giantIndex];
    if (!giant) return;
    for (const i of [0, 1]) {
      this.puff(i, this.F[0].kit && this.F[0].kit !== 'bare' ? this.F[0].kit : 'quillblade');
      const dust = this.dust[i],
        place = leap ? this.F[giantIndex].root.position : giant.mallow(i);
      dust.g.position.set(place.x, this.floor(place.x, place.z), place.z);
      dust.g.scale.setScalar(leap ? 3.4 - i : 1.9);
    }
  }
  drift(dust, deltaSeconds) {
    const dustNumbers = IMPACT.dust;
    dust.t += deltaSeconds;
    const share = dust.t / dustNumbers.life;
    dust.g.visible = share < 1;
    if (share >= 1) return;
    for (const mesh of dust.g.children) {
      if (mesh === dust.ring) continue;
      const chunk = mesh.userData,
        distance = 0.12 + chunk.out * (1 - (1 - share) ** 2.2);
      mesh.position.set(Math.cos(chunk.a) * distance, 0.03 + chunk.up * 4 * share * (1 - share), Math.sin(chunk.a) * distance);
      mesh.rotation.set(share * 4 + chunk.a, chunk.a, 0);
      mesh.scale.setScalar(chunk.size * (share < 0.15 ? 0.6 + share * 2.7 : 1.001 - ((share - 0.15) / 0.85) ** 2));
    }
    const ringShare = Math.min(1, dust.t / dustNumbers.ringLife);
    dust.ring.scale.setScalar(lerp(...dustNumbers.ring, 1 - (1 - ringShare) ** 2));
    dust.ring.material.opacity = 0.8 * (1 - ringShare);
  }
  // the other player's late input moved a fighter: slide there instead of jumping
  nudge(i, dx, dz) {
    const offset = this.F[i]?.err;
    if (!offset) return;
    if (Math.hypot(dx, dz) < 1.5) ((offset.x += dx), (offset.z += dz));
    if (offset.length() > 1.5) offset.set(0, 0, 0);
  }

  // ---------- which pose ----------
  // The clip for fighter i, who was just hit: whoever has just landed a blow on them is the nearest one in an attack that has landed, or
  // whose
  // weapon has just stopped flying. '' for a boss and a jump attack, which have reactions of their own.
  struckBy(sim, i) {
    const state = sim.state,
      fighter = state.fighters[i];
    if (STRUCK_MOVES.includes(fighter.hitClip)) {
      const attacker = state.fighters.find(
        (other, k) =>
          k !== i && !other.hasLeft && sim.executes(other) && other.hasHit && Math.hypot(other.x - fighter.x, other.z - fighter.z) < 3,
      );
      return attacker
        ? (fighter.struckFromBehind ? 'back_' : 'struck_') + blowOf(attacker.weapon)
        : fighter.struckFromBehind
          ? 'back_sword'
          : '';
    }
    if (!/^hit[LRH]$/.test(fighter.hitClip)) return '';
    let best = 9,
      id = '';
    const own = sim.opts.island ? sim.side(i) : -1;
    state.fighters.forEach((other, k) => {
      if (k === i || other.hasLeft || other.isBoss || (own >= 0 && sim.side(k) === own)) return;
      const distance = Math.hypot(other.x - fighter.x, other.z - fighter.z),
        type = blowOf(other.weapon);
      if (other.state === 'attack' && other.hasHit && other.move !== 'throw') {
        if (distance < best) {
          best = distance;
          id = hurtClipFor(
            WEAPON_STATS[other.weapon].M[other.move].punch ? 'bare' : type,
            WEAPON_STATS[other.weapon].M[other.move].as || other.move,
          );
        }
      } else if (!other.armed && other.restAt > state.fightTime && best === 9) id = hurtClipFor(type, 'throw') || id;
    });
    if (!id && state.fighters.length === 2 && !state.fighters[1].isBoss) {
      const other = state.fighters[1 - i],
        swing = this.F[1 - i].swing;
      id =
        swing &&
        swing.type &&
        hurtClipFor(other.armed ? swing.blow : 'bare', EXTRA_CLIPS[swing.clip]?.as || swing.clip.replace(/^[a-z]+_/, ''));
    } // both hit at once
    return id || '';
  }
  // The clip for fighter i, who is dead, see death-clips.js. '' for the one everybody has.
  fatal(sim, i, pre) {
    const state = sim.state,
      fighter = state.fighters[i],
      figure = this.F[i];
    if (figure.end && figure.end.since <= fighter.stateTime + 0.02) {
      figure.end.since = fighter.stateTime;
      return figure.end.id;
    }
    const attacker = state.fighters.find(
        (other, k) =>
          k !== i && !other.hasLeft && sim.executes(other) && other.hasHit && Math.hypot(other.x - fighter.x, other.z - fighter.z) < 3,
      ),
      blowKind = blowOf(attacker ? attacker.weapon : 'quillblade'),
      id = deathClipFor(
        { behind: fighter.struckFromBehind, by: fighter.struckFromBehind || attacker ? blowKind : '', cause: fighter.hurtBy },
        id => !!EXTRA_CLIPS[pre + id],
      );
    figure.end = { since: fighter.stateTime, id: id === 'defeat' ? '' : id };
    return figure.end.id;
  }
  // The clip of a critical strike on this one, see death-clips.js.
  strike(clip, foe) {
    return criticalClipFor(clip, { giant: foe.isBoss, id: foe.isBoss ? kitOf(foe).id : '' }, id => !!EXTRA_CLIPS[id]);
  }
  // real is the time that passed for the player, which goes on while a blow stops the fight.
  pose(sim, i, deltaSeconds, extra, real = deltaSeconds) {
    const state = sim.state,
      fighter = state.fighters[i],
      figure = this.F[i],
      type = fighter.armed || fighter.state === 'pickup' ? WEAPON_STATS[fighter.weapon].type : 'bare',
      prefix = type === 'sword' ? '' : type + '_',
      clip = (id, time) => samplePose(prefix + id, time),
      moveSet = type === 'sword' ? { walkPose, runPose, sprintPose } : MOVE_SETS[type];
    const mob = !!sim.opts.island && sim.playerAt(i) < 0,
      bends = mob && fighter.mood === 'alert' && fighter.alertTask === 3 && fighter.heardTime < 0;
    // a mob bends down to a dead ally
    figure.low = clamp(
      (figure.low || 0) + (fighter.crouching ? deltaSeconds / 0.16 : bends ? deltaSeconds / 0.4 : -deltaSeconds / 0.16),
      0,
      1,
    );
    const sinFace = Math.sin(fighter.facing),
      cosFace = Math.cos(fighter.facing),
      share = 1 - Math.exp(-deltaSeconds / 0.06);
    figure.vf += (fighter.velocityX * sinFace + fighter.velocityZ * cosFace - figure.vf) * share;
    figure.vr += (-fighter.velocityX * cosFace + fighter.velocityZ * sinFace - figure.vr) * share;
    const speed = Math.hypot(figure.vr, figure.vf),
      run = moveSet.walks ? 0 : easeInOut(clamp((speed - 1.3) / 2.2, 0, 1)) * (1 - figure.low),
      dart = easeInOut(clamp((speed - RUN.speed) / (SPRINT.full - RUN.speed), 0, 1)),
      guard = sim.guarding(fighter),
      team = state.fighters[1].isBoss ? 0 : sim.side(i),
      won =
        !(sim.beams >= 0) &&
        ((state.phase === 'end' && state.winner === team) || (state.phase === 'over' && state.lastWinner === team)) &&
        !(sim.opts.island && sim.playerAt(i) < 0),
      prey = state.fighters[fighter.sureTarget > 0 ? fighter.sureTarget : 1] || state.fighters[1];
    const foot = Math.floor(figure.phase * 2);
    figure.phase =
      (figure.phase +
        (deltaSeconds / lerp(lerp(WALK.cycle, RUN.cycle, run), SPRINT.cycle, dart)) *
          Math.min(1, speed / 0.3) *
          lerp(1, Math.max(1, speed / 1.6), figure.low)) %
      1;
    figure.relax +=
      ((((mob ? !sim.ready(i) : sim.dist(i) > 5) && fighter.state === 'free' && !fighter.blockHeld && state.phase !== 'count') ||
      (figure.draws && state.phase === 'count' && state.phaseTime < FIGHT_RULES.count - figure.draws)
        ? 1
        : 0) -
        figure.relax) *
      (1 - Math.exp(-deltaSeconds / 0.12));
    if (Math.floor(figure.phase * 2) !== foot && speed > 0.6 && fighter.state === 'free' && fighter.airTime < 0) this.onStep?.(i);
    if (fighter.state !== 'dead') figure.end = null;
    const time = clipStandsStill(fighter) ? fighter.stateTime : fighter.stateTime + extra * currentAttackSpeed(fighter);
    let pose,
      id = fighter.state,
      turns = {};
    if (won && fighter.state === 'free') {
      const since = state.phase === 'over' ? 9 : state.phaseTime + extra - 0.5;
      if (since > 0) {
        pose = clip('victory', Math.min(0.9, since));
        id = 'victory';
        figure.point = since > 0.4;
      }
    }
    if (!pose) {
      figure.point = false;
      if (fighter.state === 'attack') {
        const move = WEAPON_STATS[fighter.weapon].M[fighter.move];
        pose = samplePose(fighter.move === 'critical' ? this.strike(move.clip, prey) : move.clip, time * move.speed);
        if (pose.go && !move.falls) pose.go = [0, 0, 0];
        id = fighter.move;
        figure.swing = {
          clip: move.clip,
          at: time * move.speed,
          type: WEAPON_STATS[fighter.weapon].type,
          blow: blowOf(fighter.weapon),
          span: -1,
        };
      } else if (fighter.state === 'pickup') pose = clip('pickup', time);
      else if (fighter.state === 'hit' && fighter.hitClip === 'floored') {
        id = 'floored';
        pose = clip('landing', floored(time / fighter.hitDuration));
      } // dropped, and getting up again
      else if (fighter.state === 'hit') {
        // a reaction that fits the weapon and the way it was travelling
        if (figure.id !== figure.hurt?.id || time < figure.hurt.t - 0.05 || fighter.hitClip !== figure.hurt.from)
          figure.hurt = { id: this.struckBy(sim, i) || fighter.hitClip, from: fighter.hitClip };
        figure.hurt.t = time;
        id = figure.hurt.id;
        pose = clip(id, id === fighter.hitClip ? time : (time * EXTRA_CLIPS[id].total) / fighter.hitDuration);
      } else if (fighter.state === 'recoil' && !guard) {
        pose = clip(fighter.hitClip === 'parryL' ? 'recoilR' : 'recoilL', (time * REACTION_CLIPS.recoilR.total) / fighter.lockDuration);
        const swing = figure.swing;
        if (swing && type === swing.type) {
          const swingPose = moment => samplePose(swing.clip, moment);
          if (swing.span < 0)
            swing.span = bounceSpan(
              swing.blow,
              EXTRA_CLIPS[swing.clip]?.left
                ? moment => {
                    const sampled = swingPose(moment);
                    return { ...sampled, g: sampled.l, d: sampled.ld };
                  }
                : swingPose,
              swing.at,
            );
          pose = bounceBack(swing.blow, swingPose, swing.at, swing.span, time, pose);
        }
      } // as long as the lock, which depends on the winner's weapon
      else if (fighter.state === 'stagger' && fighter.struckFromBehind) {
        pose = clip('seized', Math.min(0.85, time));
        id = 'seized';
      } else if (fighter.state === 'stagger') pose = clip('stagger', time);
      else if (fighter.state === 'held') {
        const holder = this.holder(state, fighter),
          heldPose = GRAB_VIEWS[holder.weapon].pose({
            clip,
            walk: moveSet.walkPose,
            g: holder,
            t: holder.stateTime + extra,
            time: this.time,
          });
        id = heldPose.id || 'held';
        pose = heldPose;
      } else if (fighter.state === 'rise') {
        pose = clip('landing', time);
        const share = easeInOut(clamp((time - DEEP_LANDING.total) / DEEP_LANDING.easy + 1, 0, 1));
        if (share > 0) pose = mixPoses(pose, moveSet.walkPose(figure.phase, 0, 0, 1, this.time + i * 2.3), share);
        figure.relax = 1;
      } // after the landing
      else if (fighter.state === 'push')
        // against the castle's doors
        pose = pushPose(fighter.pushTime + extra, figure.phase, moveSet.walkPose(figure.phase, 0, Math.min(speed, 1.6), 1), this.land);
      else if (this.play && (pose = this.play.pose(sim, i, time, extra, moveSet.walkPose))); // what only this level has
      else if (fighter.state === 'shot') {
        pose = clip('jump', 0.3);
        pose.go = [0, 0, 0];
      } // on the way out of the cannon
      else if (fighter.state === 'dead' && !fighter.prone && (id = this.fatal(sim, i, prefix))) {
        pose = clip(id, Math.min(EXTRA_CLIPS[prefix + id].total, time));
      } else if (fighter.state === 'dead') {
        id = 'dead';
        pose = clip(fighter.prone ? 'slump' : 'defeat', Math.min(1.1, time));
        const bones = ROUND_END_CLIPS.defeat.bones[figure.team.toLowerCase()];
        for (const boneName in bones) turns[boneName.slice(0, -3)] = linear(bones[boneName], time);
      } else if (DODGE_MOVES[fighter.state] && !(guard && fighter.stateTime >= DODGE_MOVES[fighter.state].block)) {
        pose = clip(fighter.state === 'jump' ? 'jump' : fighter.state + WAYS[fighter.dodgeDirection], time);
        pose.go = [0, 0, 0];
      } // the fighter itself is moved by the rules, not the clip
      else if (fighter.armed && fighter.clip.startsWith('parry') && fighter.clipTime < FIGHT_RULES.parryMove) {
        pose = clip(fighter.clip, fighter.clipTime + extra);
        id = fighter.clip;
      } else if (fighter.clip.startsWith('jolt') && fighter.clipTime < FIGHT_RULES.jolt && guard) {
        pose = clip(fighter.clip, fighter.clipTime + extra);
        id = fighter.clip;
      } else if (guard && speed < 0.05) {
        pose = clip('block', 0.08);
        id = 'guard';
      } else {
        const cap = Math.min(1, 1.6 / (speed || 1));
        pose = moveSet.walkPose(figure.phase, figure.vr * cap, figure.vf * cap, figure.relax, this.time + i * 2.3);
        if (run > 0) {
          const factor = RUN.speed / speed,
            fast = moveSet.runPose(figure.phase, figure.vr * Math.min(1, factor), figure.vf * Math.min(1, factor));
          pose = mixPoses({ ...fast, ...pose }, { ...pose, ...fast }, run);
        }
        if (dart > 0) {
          const factor = Math.min(1, SPRINT.speed / speed);
          pose = mixPoses(pose, moveSet.sprintPose(figure.phase, figure.vr * factor, figure.vf * factor), dart);
        }
        if (guard) {
          const guardPose = clip('block', 0.08);
          pose = { ...guardPose, p: [guardPose.p[0], guardPose.p[1] + pose.p[1] * 0.3, guardPose.p[2]], fr: pose.fr, fl: pose.fl };
          id = 'guard';
        }
      }
    }
    if (type === 'bare') {
      pose.led = 1;
      pose.low = 0;
      pose.bare = true;
    } // no rule about how a weapon is held for bare fists, which guard the chin
    if (figure.low > 0 && fighter.state === 'free') pose = crouching(pose, easeInOut(figure.low)); // so is this
    if (fighter.drinkTime >= 0) pose = drinkingPose(pose, fighter.drinkTime + extra); // only on Scout Island
    if (fighter.armTime >= 0 && fighter.state === 'free') pose = shootingPose(pose, fighter.armTime + extra);
    const rootShift = pose.root || 0;
    if (rootShift)
      pose = { ...pose, fr: [pose.fr[0], pose.fr[1], pose.fr[2] - rootShift], fl: [pose.fl[0], pose.fl[1], pose.fl[2] - rootShift] };
    pose.root = 0;
    if (fighter.state === 'attack' && fighter.strays) pose = stepped(pose, fighter.stray, fighter.strays);
    figure.down = fighter.state === 'rise' ? clamp(-pose.p[1] / 0.5, 0, 1) : 0;
    if (id === 'rise' && figure.id === 'shot') figure.from = figure.now = null; // nobody stands up on the way from the flight to the floor
    const kit = fighter.armed ? fighter.weapon : 'bare',
      swap = figure.kit !== kit && fighter.state !== 'attack' && fighter.state !== 'pickup';
    if (figure.id !== id || swap) {
      const was = figure.id;
      figure.from = figure.now;
      figure.speed = figure.now && figure.before && !figure.now.go ? poseSpeed(figure.now, figure.before, figure.took) : {};
      figure.id = id;
      figure.blend = 0;
      figure.fade =
        id === 'rise'
          ? 0.45
          : swap
            ? 0.12
            : SUDDEN.includes(id) || /^(hurt|struck|back|felled|slain)_/.test(id)
              ? 0.03
              : SPECIAL_ATTACKS.includes(id)
                ? SPECIAL.blend
                : SPECIAL_ATTACKS.includes(was) && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'dead'
                  ? SPECIAL.leave
                  : 0.07;
    }
    figure.kit = kit;
    figure.blend += SUDDEN.includes(id) || /^(hurt|struck|back|felled|slain)_/.test(id) ? real : deltaSeconds;
    const tumbled = figure.from?.go && !pose.go;
    if (tumbled)
      pose = {
        ...pose,
        go: [0, 0, 0],
        rise: 0,
        turn: Math.round(figure.from.turn / 360) * 360,
        flip: Math.round(figure.from.flip / 360) * 360,
      }; // get up out of a dash or roll
    // Held, the throw is drawn back further, and trembles once it is as far as it goes.
    if (pose && fighter.state === 'attack' && fighter.move === 'throw' && fighter.armed && fighter.drawPower > 0) {
      const share =
          easeInOut(fighter.drawPower) *
          clamp((THROW_RULES.release - fighter.stateTime) / (THROW_RULES.release - THROW_RULES.draw.at), 0, 1),
        shake = fighter.drawPower >= 1 ? Math.sin(this.time * 46) * 0.006 : 0;
      pose = {
        ...pose,
        g: [pose.g[0] + 0.04 * share + shake, pose.g[1] - 0.06 * share, pose.g[2] - 0.2 * share],
        c: [pose.c[0] - 7 * share, pose.c[1] * (1 + 0.18 * share), pose.c[2]],
        p: [pose.p[0], pose.p[1] - 0.05 * share, pose.p[2] - 0.05 * share],
      };
    }
    // the weapon goes back at once from where it was stopped, and only the hips and feet fade
    const thrown = id === 'recoil' && figure.swing && type === figure.swing.type;
    const end = pose;
    if (thrown && figure.from && figure.blend < figure.fade) {
      const share = easeInOut(figure.blend / figure.fade),
        faded = partName => pose[partName].map((value, j) => lerp(figure.from[partName][j], value, share)),
        hipsPlace = faded('p'),
        carried = partName => pose[partName] && pose[partName].map((value, j) => value + hipsPlace[j] - pose.p[j]);
      pose = { ...pose, g: carried('g'), l: carried('l'), p: hipsPlace, fr: faded('fr'), fl: faded('fl') };
    } else if (figure.from && figure.blend < figure.fade && !(tumbled && Math.abs(figure.from.flip - pose.flip) > 60)) {
      const share = easeInOut(figure.blend / figure.fade),
        hips = figure.from.hy;
      pose = mixPoses(carryPoseOn(figure.from, figure.speed, figure.blend), pose, share);
      if (hips && pose.hy === undefined) pose.hy = lerp(hips, 0, share);
    }
    // A weapon that hangs far behind the back comes round the side, and takes a little longer than the body.
    if (
      figure.from &&
      fighter.armed &&
      type === 'axe' &&
      figure.blend < 0.14 &&
      figure.from.g &&
      !pose.go &&
      figure.from.d[2] < -0.3 &&
      end.d[2] > figure.from.d[2] + 0.6
    ) {
      const share = easeInOut(figure.blend / 0.14),
        side = figure.from.g[0] < 0 ? -1 : 1;
      pose = {
        ...pose,
        d: swingRound(figure.from.d, end.d, side, share),
        e: end.e.map((value, j) => lerp(figure.from.e[j], value, share)),
        g: end.g.map((value, j) => lerp(figure.from.g[j], value, share)),
      };
    }
    if (deltaSeconds > 0) {
      figure.before = figure.now;
      figure.took = deltaSeconds;
    }
    figure.now = pose;
    const over = state.phase === 'end' || state.phase === 'over';
    figure.face =
      this.play?.face(sim, fighter) ||
      (id === 'victory'
        ? 'smirk'
        : {
            attack:
              fighter.move === 'jumpAttack' && fighter.sinceHit < 0.3
                ? 'ouch'
                : CHARGES.includes(fighter.move) || fighter.move === 'throw'
                  ? 'grit'
                  : 'shout',
            hit: 'ouch',
            recoil: 'strain',
            stagger: fighter.sinceHit < 0.3 || fighter.struckFromBehind ? 'ouch' : 'dizzy',
            held: fighter.state === 'held' ? this.suffers(fighter, this.holder(state, fighter)) : '',
            dead: 'out',
            dash: 'focus',
            roll: 'shout',
            jump: 'focus',
            shot: 'shout',
            rise: fighter.stateTime < 0.5 ? 'ouch' : fighter.stateTime < 1.2 ? 'out' : fighter.stateTime < 2.9 ? 'dizzy' : 'focus',
          }[fighter.state] ||
          (fighter.clip.startsWith('parry') && fighter.clipTime < 0.5
            ? 'smirk'
            : guard
              ? 'strain'
              : over
                ? 'happy'
                : currentEffect(fighter)
                  ? 'sad'
                  : figure.moods?.tired && figure.relax > 0.5 && fighter.state === 'free'
                    ? 'tired'
                    : 'focus'));
    figure.nod = i * 1.3;
    return { q: pose, turns };
  }
  // Turns a whole figure about its middle, for someone who is thrown.
  tips(figure, flight, floor = 0) {
    figure.flung = !!flight;
    const root = figure.root;
    root.rotation.order = 'YXZ';
    root.rotation.x = 0;
    if (!flight) return;
    const degree = Math.PI / 180,
      angle = figure.yaw + flight.aside * degree,
      tip = flight.tip * degree;
    root.rotation.set(tip, angle, 0, 'YXZ');
    root.position.y = floor + flight.high - 0.9 * Math.cos(tip);
    root.position.x -= 0.9 * Math.sin(tip) * Math.sin(angle);
    root.position.z -= 0.9 * Math.sin(tip) * Math.cos(angle);
  }
  holder(state, fighter) {
    return state.fighters[this.land ? fighter.lastHitBy : this.gi];
  } // whose hands the fighter is in
  // The face of somebody in the hands of the holder.
  suffers(fighter, holder) {
    const grip = GRAB_VIEWS[holder?.weapon];
    return grip?.face
      ? grip.face(fighter, holder)
      : holder?.stateTime > (typeof grip?.hurts === 'function' ? grip.hurts(holder) : grip?.hurts)
        ? 'ouch'
        : 'strain';
  }
  // ---------- one frame ----------
  // alpha is how far we are between the previous state and this one. me is the fighter the camera follows, or -1 for the title.
  draw(sim, prev, alpha, me, deltaSeconds, frozen) {
    const state = sim.state,
      held = i => frozen || sim.still(i),
      late = i => (held(i) ? 0 : (alpha - 1) / 60);
    this.time += deltaSeconds;
    const isle = !!sim.opts.island;
    this.setMap(state.map, isle && sim);
    if (!this.map) return;
    this.gi = isle ? sim.giant : 1;
    this.storey = (isle && sim.p.storey) || 0;
    const you = isle ? (sim.kinged >= 0 ? sim.kinged : sim.me) : 0,
      seen = isle
        ? i =>
            i === you ||
            Math.hypot(state.fighters[i].x - state.fighters[you].x, state.fighters[i].z - state.fighters[you].z) <
              (state.fighters[i].isBoss && state.fighters[i].maxHealth >= 300
                ? 400
                : state.fighters[i].cannonTime >= 0
                  ? 160
                  : state.fighters[i].isBoss
                    ? 100
                    : 75)
        : () => true;
    const cheer = this.mood.tick(deltaSeconds);
    if (!this.calm.matches) {
      crowdUniforms.uTime.value += deltaSeconds;
      crowdUniforms.uCheer.value += (cheer - crowdUniforms.uCheer.value) * (1 - Math.exp(-deltaSeconds * 9));
    }
    const fit = 1 - Math.exp(-deltaSeconds / 0.08);
    const worn = {};
    state.fighters.forEach((_, i) => {
      const look = sim.look(i),
        copyNumber = (worn[look] = (worn[look] ?? -1) + 1),
        figure = this.wear(look, copyNumber);
      if (this.F[i] === figure) return;
      this.F[i] = figure;
      this.glow[i].material.color.set(ENEMY_LOOKS[look].glow);
    });
    this.F.length = state.fighters.length;
    for (const figure of Object.values(this.worn)) if (!this.F.includes(figure)) figure.root.visible = figure.loose.visible = false;
    const places = state.fighters.map((fighter, i) => {
      const previous = prev?.fighters[i] || fighter,
        far = Math.hypot(previous.x - fighter.x, previous.z - fighter.z) > 1,
        figure = this.F[i];
      figure.err.multiplyScalar(1 - fit);
      return {
        x: (far ? fighter.x : lerp(previous.x, fighter.x, alpha)) + figure.err.x,
        z: (far ? fighter.z : lerp(previous.z, fighter.z, alpha)) + figure.err.z,
        y: 0,
      };
    });
    if (isle) {
      this.rise(sim, prev, alpha, places, deltaSeconds);
      for (const i of sim.mobs) {
        const time = sim.startled(i),
          hop = sim.hop;
        if (time >= 0 && time < hop.lasts) {
          const share = clamp((time + late(i)) / hop.lasts, 0, 1);
          places[i].y += hop.high * 4 * share * (1 - share);
        }
      }
    }
    // The campfires erupt when the boss does, and die down over a second when the fight ends. A new fight starts with small ones.
    const [isErupting, since] = eruptionAt(state.fighters[this.gi], late(this.gi)),
      eruption = crowdUniforms.uErupt;
    if (isErupting) {
      eruption.value = 1;
      crowdUniforms.uSince.value = this.calm.matches ? 99 : since;
    } else {
      eruption.value =
        state.phase === 'count' || !state.fighters[this.gi].isBoss || this.snap ? 0 : Math.max(0, eruption.value - deltaSeconds);
      crowdUniforms.uSince.value = 99;
    }
    // Every giant has a body of his own, by his weapon and how many with the same one come before him.
    this.giants ??= {};
    this.giantOf = [];
    const count = {},
      used = new Set();
    state.fighters.forEach((fighter, i) => {
      if (!fighter.isBoss) return;
      const copyNumber = (count[fighter.weapon] = (count[fighter.weapon] ?? -1) + 1),
        giantId = copyNumber ? fighter.weapon + copyNumber : fighter.weapon,
        there = seen(i);
      if (!there && !this.giants[giantId]) return;
      const giant = (this.giants[giantId] ??= (giant => {
        this.S.add(giant.root);
        return giant;
      })(new LargeEnemyView(this, fighter.weapon)));
      if (!there) return;
      used.add(giantId);
      giant.onStep = loud => this.onGiantStep?.(i, loud);
      giant.root.visible = true;
      this.giantOf[i] = giant;
    });
    for (const giantId in this.giants) if (!used.has(giantId)) this.giants[giantId].hide();
    this.giant = this.giantOf[this.gi] || null;
    for (let i = 0; i < MOST; i++)
      if (state.fighters[i]?.isBoss) this.F[i].root.visible = false;
      else if (!(this.F[i] && (this.F[i].root.visible = !state.fighters[i].hasLeft && seen(i)))) this.unseen(i);
    if (this.rings) for (const ring of this.rings.slice(state.fighters.length).flat()) ring.visible = false;
    state.fighters.forEach((fighter, i) => {
      if (fighter.hasLeft || !seen(i)) return;
      const extra = late(i);
      if (fighter.isBoss) return this.big(sim, fighter, i, places[i], held(i) ? 0 : deltaSeconds, extra);
      const figure = this.F[i],
        { q: pose, turns } = this.pose(sim, i, held(i) ? 0 : deltaSeconds, extra, deltaSeconds),
        bones = solvePose(pose, turns);
      const deep = fighter.state === 'hit' && STRUCK_MOVES.includes(fighter.hitClip),
        jolt =
          sim.still(i) && fighter.sinceHit < (deep ? 0.25 : 0.12)
            ? Math.sin(this.time * 190) * (deep ? 0.02 * (1 - fighter.sinceHit / 0.25) : 0.014)
            : 0;
      const holder = fighter.state === 'held' ? this.holder(state, fighter) : null,
        grip = holder && GRAB_VIEWS[holder.weapon],
        flung = grip?.whole?.(holder, holder.stateTime + extra);
      if (flung) figure.lift = 0;
      else if (holder) figure.lift = grip.lift(holder, holder.stateTime + extra);
      else figure.lift = Math.max(0, (figure.lift || 0) - (this.snap ? 9 : 3.2 * deltaSeconds));
      const heightAbove =
        figure.lift +
        (isle && figure.floats != null
          ? figure.floats
          : fighter.airTime >= 0
            ? heightOf(fighter, Math.max(0, fighter.airTime + extra))
            : 0);
      figure.root.position.set(places[i].x + jolt, heightAbove + places[i].y, places[i].z);
      figure.yaw =
        this.snap || figure.yaw == null
          ? fighter.facing
          : figure.yaw +
            Math.atan2(Math.sin(fighter.facing - figure.yaw), Math.cos(fighter.facing - figure.yaw)) * (1 - Math.exp(-deltaSeconds * 32));
      figure.root.rotation.y = figure.yaw;
      if (flung || figure.flung) this.tips(figure, flung, places[i].y);
      if (isle && !flung && sim.playerAt(i) >= 0) {
        const tilt = this.soar[i];
        figure.root.rotation.order = 'YXZ';
        figure.root.rotation.x = tilt ? tilt[0] : 0;
        figure.root.rotation.z = tilt ? tilt[1] : 0;
        if (tilt?.[2]) figure.root.visible = false;
      }
      for (const boneName in figure.bones) figure.bones[boneName].matrix.copy(bones[boneName]);
      figure.hand.matrix.copy(fighter.state === 'haul' && sim.felled.length > 1 ? stowedWeapon(bones, fighter.weapon) : bones.w);
      if (figure.left && bones.w2) figure.left.matrix.copy(bones.w2);
      for (const id in figure.held) figure.held[id].visible = fighter.armed && id === fighter.weapon && fighter.state !== 'push';
      figure.finger.visible = figure.point;
      if (fighter.drinkTime !== undefined && !fighter.isBoss && (!isle || sim.playerAt(i) >= 0))
        this.pot(figure, bones, fighter.drinkTime + extra);
      else if (figure.flask) figure.flask.visible = false;
      if (hasItem(fighter, 'gun') || figure.gun)
        (figure.gun ??= new ShotgunView(this)).hold(
          figure,
          bones,
          fighter.armTime >= 0 && fighter.state === 'free' ? fighter.armTime + extra : -1,
          hasItem(fighter, 'gun'),
        );
      figure.root.updateMatrixWorld(true);
      figure.head.set(0, 0, 131.4).applyMatrix4(figure.bones.head.matrixWorld);
      figure.hit.value = fighter.sinceHit < 0.35 ? this.flashSize * clamp(1 - (fighter.sinceHit - 0.1) / 0.25, 0, 1) : 0;
      if (fighter.state === 'held' && gripOf(this.holder(state, fighter))?.eye)
        figure.hit.value = clamp(
          1 - (fighter.sinceHit - 0.04) / 0.09,
          0,
          1,
        ); /* blow upon blow: red only for a blink, so that the one below stays visible */
      if (figure.hit.ill) updateTint(figure.hit.ill, fighter, this.time, deltaSeconds);
      figure.struck = flashesWarning(fighter) && (figure.struck || fighter.sinceHit < 0.35);
      chooseWarningTone(figure.warn, fighter);
      figure.warn.value = figure.struck
        ? 0
        : // a hit ends the warning for the rest of the attack
          flashPaint(
            warningStrength(fighter, fighter.stateTime + extra * currentAttackSpeed(fighter)),
            flashStrength(fighter, fighter.stateTime + extra * currentAttackSpeed(fighter)),
          );
      const faceIndex = FACE[figure.face];
      if (figure.parts) {
        this.express(figure);
        if (figure.flag) this.wave(figure, fighter, i, deltaSeconds);
      } else figure.tex.offset.set(0.25 * (faceIndex % 4), -0.25 * (faceIndex >> 2));
      this.trail(sim, i, extra, deltaSeconds);
      this.toss(state, i, extra);
    });
    const gift = state.fighters[isle ? you : Math.max(0, me)];
    if (gift.giftWaiting || this.boon)
      (this.boon ??= new GiftView(this)).frame(
        gift.giftWaiting && !hasItem(gift, 'gun'),
        gift.giftX,
        isle ? (this.land.stand ? this.land.stand({ storey: 0 }, gift.giftX, gift.giftZ) : this.land.ground(gift.giftX, gift.giftZ)) : 0,
        gift.giftZ,
        deltaSeconds,
      );
    for (const figure of Object.values(this.worn))
      figure.gun?.frame(sim.still(Math.max(0, this.F.indexOf(figure))) ? deltaSeconds * 0.35 : deltaSeconds);
    if (isle) {
      sim.stock.forEach((chest, k) => {
        const chestView = this.world.chests[k],
          chestPlace = chestView.root.position,
          takingTime = i => (chest.owns(state.fighters[i]) ? -1 : chest.taking(state.fighters[i])),
          open = chest.open(state),
          mine = !chest.owns(state.fighters[you]),
          taker = mine ? you : sim.crew.find(i => takingTime(i) >= 0),
          take = taker === undefined ? -1 : takingTime(taker);
        chestView.frame(
          open < 0 ? -1 : open + late(you),
          Math.hypot(places[you].x - chestPlace.x, places[you].z - chestPlace.z) < 60,
          mine,
          take <= 0 ? take : take + late(taker),
          places[taker],
          deltaSeconds,
          chest.gift(state.fighters[you]),
        );
      });
      this.scene(sim, places[you], deltaSeconds, late(you));
      this.play?.frame(sim, places[you], late(you));
      this.leaves(sim, places, you);
    } else {
      if (this.portal) this.portal.root.visible = false;
      this.beams?.frame(-1);
    }
    (this.bubbles ??= new PoisonBubbles(this.S)).frame(
      state.fighters,
      i => this.F[i] && { root: this.F[i].root, giant: this.giantOf[i] },
      this.time,
    );
    this.marks(sim, places);
    (this.cones ??= new SightCones(this.S)).frame(sim, places, you, deltaSeconds);
    (this.barriers ??= new BarrierView(this.S)).frame(sim, places[you], this.trial, isle ? sim.road : '');
    for (const spark of this.sparks) {
      if (spark.t >= 1) {
        spark.g.visible = false;
        continue;
      }
      spark.t += deltaSeconds / spark.life;
      const share = Math.min(1, spark.t),
        size = spark.size * (1 - share);
      spark.g.visible = share < 1;
      for (const ray of spark.g.children) {
        ray.position.copy(ray.userData.v).multiplyScalar(spark.far * Math.sqrt(share) + 0.03);
        ray.scale.set(size * 0.6, size * 2.6, size * 0.6);
      }
    }
    if (this.dust) for (const dust of this.dust) this.drift(dust, deltaSeconds);
    this.course(sim, me);
    this.star_(deltaSeconds);
    this.camera(sim, places, me, deltaSeconds);
    (this.bonked || []).forEach((bonk, i) => {
      if (!this.F[i] || state.fighters[i]?.state === 'dead') bonk.t = BONK_TIMES.circles;
      bonk.frame(this.F[i]?.head || this.cam.position, this.cam, deltaSeconds);
    });
    const canvas = this.R.domElement,
      canvasWidth = canvas.clientWidth,
      canvasHeight = canvas.clientHeight,
      size = canvasWidth + 'x' + canvasHeight + 'x' + this.ratio;
    if (this.size !== size && canvasWidth && canvasHeight) {
      this.size = size;
      this.R.setPixelRatio(Math.min(devicePixelRatio || 1, this.ratio));
      this.R.setSize(canvasWidth, canvasHeight, false);
    }
    this.time2 = (this.time2 || 0) + deltaSeconds;
    const moved = state.fighters.map((fighter, i) => !fighter.isBoss && this.remember(this.F[i], fighter.state === 'dash'));
    {
      const big = Object.values(this.giants),
        lit = this.gleams.some(gleam => gleam.mesh.visible) || big.some(giant => giant.gleams.some(gleam => gleam.mesh.visible));
      if (lit) for (const figure of [...this.F, ...big]) markSolid(figure.root);
    } // no yellow light over a figure
    if (moved.some(isMoved => isMoved)) {
      if (this.blurred && deltaSeconds > 0.04) this.shots = Math.max(5, Math.floor(this.shots * 0.7));
      this.blur(moved);
    } else this.R.render(this.S, this.cam);
    this.blurred = moved.some(isMoved => isMoved);
  }
  // The boss, in place of the second fighter. Whatever else asks where that fighter stands gets the boss's place.
  big(sim, fighter, i, place, deltaSeconds, extra) {
    const figure = this.F[i],
      giant = this.giantOf[i];
    giant.idle = !!sim.opts.island && fighter.state === 'free' && !sim.ready(i);
    giant.draw(sim.opts.island ? sim.judge(i) : sim, fighter, place, deltaSeconds, extra, this.flashSize);
    figure.root.position.set(place.x, place.y, place.z);
    figure.head.copy(giant.head);
    this.unseen(i);
  }
  // ---------- the levels ----------
  // The healing pot in the player's left hand. It is drawn beside the body and not in the hand's own frame, so that its neck always points
  // at the mouth.
  pot(figure, bones, time) {
    if (time < 0.06 || time > LEVEL_ENGINE_RULES.pot.total - 0.04) {
      if (figure.flask) figure.flask.visible = false;
      return;
    }
    if (!figure.flask) {
      figure.flask = this.mesh(FLASK_MODEL.tris, FLASK_MODEL.cols, null, this.toon({ vertexColors: true }, figure.hit));
      figure.up.add(figure.flask);
    }
    figure.flask.visible = true;
    figure.flask.position.setFromMatrixPosition(VICTORY_FINGER.m).applyMatrix4(bones.hand_l);
    figure.flask.rotation.x = -flaskRaised(time) * (1.8 + 0.12 * Math.sin(time * 19));
  }
  // How high everyone stands, and the players' flight out of the cannon or off the catapult, which can be seen throwing them. A step up or
  // down is taken smoothly.
  rise(sim, prev, alpha, places, deltaSeconds) {
    const state = sim.state,
      { ground, stand, flight, ride, SHOT } = this.land;
    this.soar = {};
    places.forEach((place, i) => {
      const figure = this.F[i],
        height = stand ? stand(state.fighters[i], place.x, place.z) : ground(place.x, place.z);
      figure.stand =
        this.snap || figure.stand == null || Math.abs(figure.stand - height) > 2
          ? height
          : figure.stand + (height - figure.stand) * (1 - Math.exp(-deltaSeconds * 20));
      place.y = figure.stand;
      // In a jump the feet follow the rules exactly, and the camera only goes along where they fall below the ground they left. floats: how
      // far the feet are over a.y.
      const fighter = state.fighters[i];
      figure.floats = null;
      if (fighter.overLedges && fighter.airTime >= 0) {
        const jumpHeight = heightAfterJump(fighter, Math.max(0, fighter.airTime + (sim.still(i) ? 0 : (alpha - 1) / 60))),
          footHeight = fighter.jumpedFromHeight + jumpHeight;
        place.y = fighter.climbTime >= 0 ? footHeight : Math.max(this.land.DEEP, Math.min(fighter.jumpedFromHeight, footHeight));
        figure.floats = footHeight - place.y;
        figure.stand = footHeight;
      }
    });
    if (this.play && state.crowningTime >= 0) for (const i of sim.crew) places[i].y += this.play.up(sim, state.fighters[i]);
    for (const i of sim.crew) {
      const fighter = state.fighters[i],
        shotBefore = prev?.fighters[i]?.cannonTime;
      if (fighter.cannonTime < 0) continue;
      const time = lerp(shotBefore >= 0 ? shotBefore : fighter.cannonTime, fighter.cannonTime, alpha),
        flightTime = time - SHOT.load,
        place = places[i];
      if (flightTime < 0 && ride) {
        [place.x, place.y, place.z] = ride(time, [
          fighter.cannonFromX,
          ground(fighter.cannonFromX, fighter.cannonFromZ),
          fighter.cannonFromZ,
        ]);
        this.soar[i] = [0, 0, false];
      } else if (flightTime < 0) {
        const share = easeInOut(clamp(time / 0.55, 0, 1));
        place.y = lerp(ground(fighter.cannonFromX, fighter.cannonFromZ), SHOT.mouth[1] - 0.6, share) + Math.sin(share * Math.PI) * 2.2;
        this.soar[i] = [0, 0, time > 0.6];
      } else {
        const [x, y, z, speedX, speedY] = flight(flightTime);
        place.x = x;
        place.z = z + LEVEL_ENGINE_RULES.rows[sim.playerAt(i)] * Math.min(1, flightTime / SHOT.fly);
        place.y = y - 0.9;
        const share = easeInOut(clamp((flightTime - SHOT.fly) / 0.4 + 1, 0, 1));
        place.x -= 0.7 * share;
        place.y += 1.12 * share;
        this.soar[i] = [
          lerp(Math.PI / 2 - Math.atan2(speedY, speedX) - 0.1, Math.PI / 2, share),
          Math.sin(flightTime * 2) * 0.3 * (1 - share),
          false,
        ];
      }
      this.F[i].stand = place.y;
    }
  }
  // The sun and its shadows go along with the player. sprung: the catapult's arm goes back down after the player has left it.
  scene(sim, place, deltaSeconds, late) {
    if (this.fired >= 0) this.fired += deltaSeconds;
    const sun = this.sun,
      way = (this.noonThere ??= (pitch =>
        new THREE.Vector3(
          -Math.cos(-pitch) * Math.cos((-52 * Math.PI) / 180),
          Math.sin(pitch),
          -Math.cos(-pitch) * Math.sin((-52 * Math.PI) / 180),
        ))((50 * Math.PI) / 180));
    sun.target.position.set(
      Math.round(place.x + Math.sin(this.dir) * 10),
      Math.round(place.y),
      Math.round(place.z + Math.cos(this.dir) * 10),
    );
    sun.position.copy(sun.target.position).addScaledVector(way, 75);
    sun.target.updateMatrixWorld();
    const state = sim.state,
      shot = Math.max(-1, ...sim.crew.map(i => state.fighters[i].cannonTime));
    if (this.land.swing) this.sprung = shot >= 0 ? shot + late : this.sprung >= 0 && this.sprung < 4 ? this.sprung + deltaSeconds : -1;
    this.world.frame(this.calm.matches ? 0 : deltaSeconds, this.cam.position, this.calm.matches ? -1 : this.fired, {
      x: place.x,
      y: place.y,
      z: place.z,
      top: sim.p.onBossIsland,
      lever: state.leverTime,
      ride: this.sprung,
      after: sim.freed,
      now: sim.shows,
    });
  }
  // In a Run: the portal to the next map, and everybody who is taken there.
  leaves(sim, places, you) {
    const portalSpot = this.land.PORTAL,
      time = sim.beams,
      open = sim.state.portalTime;
    if (portalSpot && (open >= 0 || this.portal)) {
      const [x, z] = this.land.at(...portalSpot.at);
      (this.portal ??= new PortalView(this)).frame(
        open,
        x,
        this.land.ground(x, z),
        z,
        (portalSpot.looks * Math.PI) / 180,
        Math.hypot(places[you].x - x, places[you].z - z) < 90,
        this.time,
      );
    } else if (this.portal) this.portal.root.visible = false;
    if (!(time >= 0) && !this.beams) return;
    const who = time >= 0 ? sim.crew.filter(i => this.F[i] && !sim.state.fighters[i].hasLeft) : [];
    (this.beams ??= new TeleportBeams(this)).frame(
      time,
      who.map(i => this.F[i]),
      who.map(i => places[i].y),
      this.time,
    );
    this.play?.leaves(sim, who);
  }
  // A shot of a scene. at, look: [x, z, up], up over y.
  films({ at: [x, z, up], look: [lookX, lookZ, to], knees, high }, floorHeight, deltaSeconds) {
    // knees, high: see haulShotAt in throne.js
    const cam = this.cam,
      tall = cam.aspect < 1;
    this.shake *= Math.exp(-deltaSeconds * 11);
    cam.position.set(x, floorHeight + up, z);
    cam.fov = tall ? Math.min(82, (2 * Math.atan(Math.tan((23 * Math.PI) / 180) / cam.aspect) * 180) / Math.PI) : 42;
    if (high) {
      const far = Math.hypot(x - lookX, z - lookZ),
        half = (high / 2 / (1 - 2 * CINE)) * (tall ? 1.1 / cam.aspect : 1);
      up = to = knees + half * (1 - 2 * CINE);
      cam.position.y = floorHeight + up;
      cam.fov = (2 * Math.atan(half / far) * 180) / Math.PI;
    }
    cam.lookAt(lookX, floorHeight + to, lookZ);
    cam.rotation.x += Math.sin(this.time * 71) * this.shake * 0.012;
    cam.updateProjectionMatrix();
    this.snap = true;
  }
  unseen(i) {
    if (this.F[i]) this.F[i].loose.visible = false;
    this.glow[i].visible = this.trails[i].visible = this.glint[i].visible = false;
    this.gleams[i].hide();
  } // what is drawn apart from the body
  // ---------- blur on a dashing fighter ----------
  // Keeps the last few poses as they were really drawn. True while the fighter is dashing, or did so a moment ago, and moved.
  remember(figure, dashing) {
    const now = this.time2,
      past = (figure.past ??= []),
      place = figure.root.position,
      last = past.at(-1),
      all = [...Object.values(figure.bones), figure.hand];
    if (dashing) figure.dashed = now;
    if (last && (this.snap || Math.hypot(last.x - place.x, last.z - place.z) > 1)) past.length = 0;
    if (!past.length || past.at(-1).t < now)
      past.push({
        t: now,
        x: place.x,
        y: place.y,
        z: place.z,
        face: figure.root.rotation.y,
        m: all.map(group => group.matrix.elements.slice()),
      });
    while (past.length > 2 && past[1].t < now - DASH.blur) past.shift();
    return now - (figure.dashed ?? -9) < DASH.blur && Math.hypot(past[0].x - place.x, past[0].z - place.z) > 0.03;
  }
  recall(figure, ago) {
    const past = figure.past,
      time = Math.max(past[0].t, this.time2 - ago);
    let i = past.length - 1;
    while (i > 0 && past[i - 1].t >= time) i--;
    const after = past[i],
      before = past[Math.max(0, i - 1)],
      share = after.t > before.t ? (time - before.t) / (after.t - before.t) : 1;
    figure.root.position.set(lerp(before.x, after.x, share), lerp(before.y, after.y, share), lerp(before.z, after.z, share));
    figure.root.rotation.y = after.face;
    [...Object.values(figure.bones), figure.hand].forEach((group, j) => {
      const elements = group.matrix.elements;
      for (let n = 0; n < 16; n++) elements[n] = lerp(before.m[j][n], after.m[j][n], share);
      group.matrixWorldNeedsUpdate = true;
    });
  }
  // Averages pictures of the fighter over the last DASH.blur seconds, 40% of it the present moment. Nothing else moves between them, so it
  // stays sharp.
  blur(moved) {
    const renderer = this.R,
      pictureCount = this.shots,
      NOW = 0.4,
      width = renderer.domElement.width,
      height = renderer.domElement.height;
    if (!this.film) {
      const quad = new THREE.BufferGeometry();
      quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      const material = new THREE.ShaderMaterial({
        uniforms: { map: { value: null }, k: { value: 1 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 v; void main() { v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader:
          'uniform sampler2D map; uniform float k; varying vec2 v; void main() { gl_FragColor=vec4(texture2D(map,v).rgb,k); }',
      });
      const scene = new THREE.Scene(),
        mesh = new THREE.Mesh(quad, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.film = { S: scene, u: material.uniforms };
    }
    const film = this.film;
    if (film.w !== width || film.h !== height) {
      film.shot?.dispose();
      film.sum?.dispose();
      film.w = width;
      film.h = height;
      film.shot = new THREE.FramebufferTexture(width, height);
      film.sum = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false });
    }
    let total = 0;
    for (let i = 0; i < pictureCount; i++) {
      if (i)
        this.F.forEach((figure, j) => {
          if (moved[j]) this.recall(figure, (i / (pictureCount - 1)) * DASH.blur);
        });
      renderer.render(this.S, this.cam);
      renderer.copyFramebufferToTexture(film.shot);
      renderer.shadowMap.autoUpdate = false;
      const part = i ? (1 - NOW) / (pictureCount - 1) : NOW;
      total += part;
      film.u.map.value = film.shot;
      film.u.k.value = part / total;
      renderer.autoClear = false;
      renderer.setRenderTarget(film.sum);
      renderer.render(film.S, this.cam);
      renderer.setRenderTarget(null);
      renderer.autoClear = true;
    }
    film.u.map.value = film.sum.texture;
    film.u.k.value = 1;
    renderer.render(film.S, this.cam);
    renderer.shadowMap.autoUpdate = true;
    this.F.forEach((figure, j) => {
      if (moved[j]) this.recall(figure, 0);
    });
  }
  edge(id, pose, hand = 'w') {
    const [low, high, x] = this.weapons[id].hit,
      matrix = solvePose(pose)[hand];
    return [
      [x, low],
      [x, high],
    ]
      .map(([across, along]) => new THREE.Vector3(across, along, 0).applyMatrix4(matrix).multiplyScalar(0.01))
      .map(point => new THREE.Vector3(point.x, point.z, -point.y));
  }
  trail(sim, i, extra, deltaSeconds = 0) {
    const fighter = sim.state.fighters[i],
      figure = this.F[i],
      streak = this.trails[i],
      star = this.glint[i],
      arm = WEAPON_STATS[fighter.weapon],
      move = fighter.state === 'attack' && arm.M[fighter.move],
      time = fighter.stateTime + extra * currentAttackSpeed(fighter);
    // the star at the tip, once for red, with each flash for yellow
    const starSize =
      !move || figure.struck
        ? 0
        : move.yellow
          ? warningStrength(fighter, time)
          : move.glint && time > move.glint && time < move.glint + WARN.glint.time
            ? Math.sin(((time - move.glint) / WARN.glint.time) * Math.PI)
            : 0;
    star.visible = starSize > 0.01;
    if (star.visible) star.material.color.copy(move.yellow ? YELLOW_FLASH_COLOR : RED_FLASH);
    {
      const shine = figure.struck ? 0 : flashStrength(fighter, time),
        model = this.weapons[fighter.weapon];
      if (shine > 0)
        this.gleams[i].show(
          shine,
          starSize,
          this.lit.set(0, model.hit[0], 0).applyMatrix4(figure.hand.matrixWorld),
          this.lit2.set(0, model.tip, 0).applyMatrix4(figure.hand.matrixWorld),
        );
      else this.gleams[i].hide();
    }
    if (star.visible) {
      star.position.set(0, this.weapons[fighter.weapon].tip, 0).applyMatrix4(figure.hand.matrixWorld);
      star.scale.set(starSize * 0.6, starSize * 2.2, starSize * 0.6);
    }
    const deep = !!move && fighter.move === 'critical',
      lead = deep ? CRITICAL.streak.from[fighter.weapon] : 0.06;
    streak.visible =
      !!move && !OTHER_ATTACKS.includes(fighter.move) && !fighter.attackStopped && time > move.hit - lead && time < move.end + 0.05;
    if (!streak.visible) {
      figure.halt = -1;
      return;
    }
    const positions = streak.geometry.attributes.position.array,
      steps = 8,
      endTime = Math.min(time, move.end),
      from = Math.max(move.hit - lead, endTime - (deep ? 0.11 : move.turns ? 0.1 : 0.075));
    let startTime = from,
      next = 0,
      last = null;
    // The blade stops in a critical strike's long pause: the streak runs out behind it, and afterwards shows only the rest of the way.
    if (deep && sim.still(i)) {
      if (!(figure.halt >= 0)) {
        figure.halt = time;
        figure.halted = 0;
      }
      figure.halted += deltaSeconds;
      startTime = lerp(from, endTime, Math.min(1, figure.halted / CRITICAL.streak.fade));
    } else if (deep && figure.halt >= 0) startTime = Math.max(from, figure.halt);
    if (deep && endTime - startTime < 0.002) {
      streak.visible = false;
      return;
    }

    const clip = EXTRA_CLIPS[move.clip],
      hands = clip?.both ? ['w', 'w2'] : clip?.left ? ['w2'] : ['w'];
    streak.geometry.setDrawRange(0, hands.length * steps * 6); // the hands whose weapons strike
    const root = moment =>
        samplePose(
          deep
            ? this.strike(move.clip, sim.state.fighters[fighter.sureTarget > 0 ? fighter.sureTarget : 1] || sim.state.fighters[1])
            : move.clip,
          moment * move.speed,
        ),
      now = root(time),
      rootShift = now.root || 0;
    for (const hand of hands) {
      last = null;
      for (let j = 0; j <= steps; j++) {
        const pose = root(startTime + ((endTime - startTime) * j) / steps),
          shift = (pose.root || 0) - rootShift;
        pose.fr[2] -= pose.root || 0;
        pose.fl[2] -= pose.root || 0;
        if (pose.go) pose.go = [0, pose.go[1] - now.go[1], 0];
        const edgePoints = this.edge(fighter.weapon, pose, hand).map(point => {
          point.z += shift;
          return point.applyMatrix4(figure.root.matrixWorld);
        });
        if (last) {
          const tailBefore = last[0].clone().lerp(last[1], 0.75 * (1 - (j - 1) / steps)),
            tailNow = edgePoints[0].clone().lerp(edgePoints[1], 0.75 * (1 - j / steps));
          for (const point of [tailBefore, last[1], edgePoints[1], tailBefore, edgePoints[1], tailNow]) {
            positions[next++] = point.x;
            positions[next++] = point.y;
            positions[next++] = point.z;
          }
        }
        last = edgePoints;
      }
    }
    streak.geometry.attributes.position.needsUpdate = true;
  }
  // ---------- a weapon out of the hand ----------
  // A gold star over whoever a thrown weapon struck on the head. It is drawn over everything and stays as big on the screen however far
  // away they are. y: how high the head is.
  headshot(x, y, z) {
    const star = (this.star ??= (() => {
      const group = new THREE.Group();
      for (const [color, width, order] of [
        ['#4a2a00', 0.16, 50],
        ['#ffd02e', 0.08, 51],
      ]) {
        const paint = new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false });
        for (let k = 0; k < 4; k++) {
          const angle = Math.PI / 4 + (k * Math.PI) / 2,
            ray = new THREE.Mesh(new THREE.BoxGeometry(0.38 + width - 0.08, width, 0.001), paint);
          ray.position.set(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0);
          ray.rotation.z = angle;
          ray.renderOrder = order;
          ray.frustumCulled = false;
          group.add(ray);
        }
      }
      group.userData.air = true;
      this.S.add(group);
      return group;
    })());
    star.position.set(x, y, z);
    star.userData.t = 0;
    star.visible = true;
  }
  bonking(i) {
    const isShowing = bonk => !!bonk && bonk.t >= 0 && burstSize(bonk.t) > 0;
    return i === undefined ? !!this.bonked?.some(isShowing) : isShowing(this.bonked?.[i]);
  } // nothing is drawn over the burst
  // BONK_TIMES! at the head of fighter i, whom a friend has brought back.
  bonk(i) {
    const bonk = ((this.bonked ??= [])[i] ??= new BonkView(this));
    bonk.t = 0;
    bonk.at = null;
  }
  star_(deltaSeconds) {
    const star = this.star;
    if (!star?.visible) return;
    const time = (star.userData.t += deltaSeconds),
      size = 0.05 * (1 + 0.9 * Math.max(0, 1 - time / 0.12));
    if (time > 0.7) {
      star.visible = false;
      return;
    }
    for (const ray of star.children) ray.material.opacity = clamp((0.7 - time) / 0.25, 0, 1);
    star.quaternion.copy(this.cam.quaternion);
    star.scale.setScalar(size * Math.max(1.5, star.position.distanceTo(this.cam.position)));
  }
  // Where a weapon is, this many seconds after it left the hand of the fighter, and how it is tilted.
  flies(fighter, time) {
    const grip = this.grip(fighter.weapon),
      flight = spun(fighter.weapon, time, fighter.flyLift, fighter.flyPower),
      share = easeInOut(Math.min(1, time / THROW_RULES.join)),
      sinAim = Math.sin(fighter.flyAngle),
      cosAim = Math.cos(fighter.flyAngle),
      far = lerp(grip.p.z, flight.along, share),
      side = grip.p.x * (1 - share),
      x = fighter.flyX + sinAim * far + cosAim * side,
      z = fighter.flyZ + cosAim * far - sinAim * side;
    return {
      x,
      z,
      y: Math.max(this.floor(fighter.flyX, fighter.flyZ) + lerp(grip.p.y, flight.y, share), this.floor(x, z) + THROW_RULES.rest.lie),
      tilt: ((flight.turn + flight.fall) * Math.PI) / 180 + grip.tilt * (1 - share),
    };
  } // its height is counted from where it was thrown, not from the ground under it: off a bridge or a ledge it flies on level
  // The streak behind a flying weapon: a thin one along its way, wider the further it was drawn back, and for one that spins also the arc
  // of its blade. until: how long after the release it ends, since: how long ago that was.
  wake(fighter, i, until, since = 0) {
    const streak = this.trails[i],
      long = 0.15 * (1 + 0.5 * fighter.flyPower),
      startTime = Math.max(0.02, until - long + since),
      steps = 8;
    if (until - startTime < 0.005) return;
    streak.visible = true;
    const positions = streak.geometry.attributes.position.array,
      sinAim = Math.sin(fighter.flyAngle),
      cosAim = Math.cos(fighter.flyAngle),
      radius = this.weapons[fighter.weapon].tip / 100 - PIVOT[WEAPON_STATS[fighter.weapon].type];
    let next = 0,
      last = null;
    const strip = edgePoints => {
      if (last)
        for (const point of [last[0], last[1], edgePoints[1], last[0], edgePoints[1], edgePoints[0]]) {
          positions[next++] = point.x;
          positions[next++] = point.y;
          positions[next++] = point.z;
        }
      last = edgePoints;
    };
    for (let j = 0; j <= steps; j++) {
      const time = startTime + ((until - startTime) * j) / steps,
        place = this.flies(fighter, time),
        placeAfter = this.flies(fighter, time + 0.01),
        centre = new THREE.Vector3(place.x, place.y, place.z),
        across = new THREE.Vector3(placeAfter.x - place.x, placeAfter.y - place.y, placeAfter.z - place.z)
          .cross(this.cam.position.clone().sub(centre))
          .setLength(((0.03 + 0.03 * fighter.flyPower) * j) / steps + 0.001);
      strip([centre.clone().add(across), centre.sub(across)]);
    }
    last = null;
    if (THROW_RULES[fighter.weapon].spin)
      for (let j = 0; j <= steps; j++) {
        const time = Math.max(startTime, until - 0.06) + ((until - Math.max(startTime, until - 0.06)) * j) / steps,
          place = this.flies(fighter, time),
          pointAt = distance =>
            new THREE.Vector3(
              place.x + sinAim * Math.cos(place.tilt) * distance,
              place.y - Math.sin(place.tilt) * distance,
              place.z + cosAim * Math.cos(place.tilt) * distance,
            );
        strip([pointAt(radius * lerp(0.95, 0.45, j / steps)), pointAt(radius)]);
      }
    streak.geometry.setDrawRange(0, next / 3);
    streak.geometry.attributes.position.needsUpdate = true;
  }
  // Where it is at the moment of the throw, seen from the thrower: so that it leaves the hand without a jump. tilt 0 points it forwards, 90
  // straight down.
  grip(weaponId) {
    if ((this.grips ??= {})[weaponId]) return this.grips[weaponId];
    const arm = WEAPON_STATS[weaponId],
      pose = samplePose(arm.M.throw.clip, THROW_RULES.release),
      rootShift = pose.root || 0;
    pose.fr[2] -= rootShift;
    pose.fl[2] -= rootShift;
    pose.root = 0;
    const matrix = solvePose(pose).w,
      pointAt = along => {
        const point = new THREE.Vector3(0, along, 0).applyMatrix4(matrix).multiplyScalar(0.01);
        return new THREE.Vector3(point.x, point.z, -point.y);
      },
      hand = pointAt(PIVOT[arm.type] * 100),
      direction = pointAt(100).sub(pointAt(0));
    return (this.grips[weaponId] = { p: hand, tilt: Math.atan2(-direction.y, direction.z) });
  }
  // A dotted line along the way the player's own throw would fly now, from the moment the weapon is drawn back. Nobody else sees it.
  course(sim, me) {
    const dotCount = 48,
      dots = (this.dots ??= (() => {
        const group = new THREE.Group(),
          shape = new THREE.OctahedronGeometry(0.05, 1),
          paint = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
        for (let n = 0; n < dotCount; n++) group.add(new THREE.Mesh(shape, paint));
        group.visible = false;
        group.userData.air = true;
        this.S.add(group);
        return group;
      })());
    const state = sim.state,
      fighter = state.fighters[me],
      isAiming = !!fighter && fighter.state === 'attack' && fighter.move === 'throw' && fighter.armed && state.phase === 'fight',
      ring = (this.ring ??= this.hoop());
    dots.visible = ring.visible = isAiming;
    if (!isAiming) {
      this.short = false;
      this.drop(sim, me, ring);
      return;
    }
    const foe = state.fighters[sim.facing(me)],
      lift = fighter.freeCamera || !foe ? fighter.throwLift : sim.chest({ ...fighter, flyX: fighter.x, flyZ: fighter.z }, foe),
      sinFace = Math.sin(fighter.facing),
      cosFace = Math.cos(fighter.facing),
      gap = 0.5,
      end = (this.end = landingPlace(sim, me, lift));
    let next = 0,
      time = 0;
    dots.children[0].material.opacity = ring.material.opacity = fighter.freeCamera && this.short ? 0.4 : 0.9;
    for (let distance = THROW_RULES.ahead + 0.4 + ((this.time * 1.6) % 1) * gap; next < dotCount && distance < end.along;) {
      let flight = spun(fighter.weapon, time, lift, fighter.drawPower);
      while (flight.along < distance && time < 8) {
        time += 0.004;
        flight = spun(fighter.weapon, time, lift, fighter.drawPower);
      }
      const dot = dots.children[next++];
      dot.visible = true;
      dot.position.set(end.x0 + sinFace * flight.along, end.y0 + flight.y, end.z0 + cosFace * flight.along);
      distance = flight.along + gap * Math.max(0.35, Math.cos(lift));
    }
    dots.dotted = next;
    for (; next < dotCount; next++) dots.children[next].visible = false;
    // The ring where it ends: flat on the ground, upright on somebody or on an edge. Far away it grows a little, or it would be too thin to
    // see.
    const flat = end.on === 'ground';
    ring.visible = end.on !== 'air';
    ring.position.set(end.x, end.y + (flat ? 0.05 : 0), end.z);
    ring.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : fighter.facing, 0, 'YXZ');
    ring.scale.setScalar(Math.max(1, ring.position.distanceTo(this.cam.position) / 9));
  }
  // A flat ring, a quarter of a metre in radius. three.min.js here has no ready-made one. It is drawn over everything, or it would be
  // inside a broad enemy.
  hoop() {
    const positions = [],
      steps = 36,
      pointAt = (k, radius) => [Math.cos((k / steps) * 2 * Math.PI) * radius, Math.sin((k / steps) * 2 * Math.PI) * radius, 0];
    for (let k = 0; k < steps; k++)
      for (const point of [
        pointAt(k, 0.2),
        pointAt(k, 0.25),
        pointAt(k + 1, 0.25),
        pointAt(k, 0.2),
        pointAt(k + 1, 0.25),
        pointAt(k + 1, 0.2),
      ])
        positions.push(...point);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData.air = true;
    this.S.add(mesh);
    return mesh;
  }
  // In a jump the same ring shows where the weapon would come down if the player pressed attack now, limits and all. Without it nobody
  // could see how far a dive goes.
  drop(sim, me, ring) {
    const state = sim.state,
      fighter = state.fighters[me],
      press = SPECIAL.press;
    if (
      !fighter ||
      fighter.state !== 'jump' ||
      fighter.airTime < 0 ||
      !fighter.freeCamera ||
      !fighter.armed ||
      fighter.stateTime > press[1] ||
      state.phase !== 'fight'
    )
      return;
    const aim = this.diving(sim, me);
    if (!aim) return;
    const distance = Math.min(aim.far, diveDistanceLeft(fighter, Math.max(fighter.stateTime, press[0]))) + aim.tip,
      x = fighter.x + Math.sin(aim.yaw) * distance,
      z = fighter.z + Math.cos(aim.yaw) * distance;
    ring.visible = true;
    ring.material.opacity = 0.9;
    ring.position.set(x, sim.liesAt(fighter, x, z) + 0.05, z);
    ring.rotation.set(-Math.PI / 2, 0, 0, 'YXZ');
    ring.scale.setScalar(1);
  }
  // Where a jump attack that begins now has to go for the reticle.
  diving(sim, me, later = 0) {
    return this.seenFrom ? aimLeap(sim, me, this.seenFrom, later) : null;
  }
  // Where the player's throw has to go for the reticle, as the camera stood in the last picture. short: it is out of reach, and the line is
  // drawn fainter.
  throwing(sim, me) {
    if (!this.seenFrom) return null;
    const aim = aimThrow(sim, me, this.seenFrom);
    this.short = !aim.reaches;
    return aim;
  }
  toss(state, i, extra) {
    const fighter = state.fighters[i],
      figure = this.F[i],
      weapon = figure.loose,
      glow = this.glow[i],
      out = !fighter.armed && fighter.flyTime >= 0;
    weapon.visible = out;
    glow.visible = false;
    if (!out) return;
    for (const id in figure.out) figure.out[id].visible = id === fighter.weapon;
    if (fighter.stuckIn && this.lodged(state, fighter, weapon, extra)) {
      glow.visible = true;
      glow.position.set(fighter.restX, 0.025 + i * 0.004 + this.floor(fighter.restX, fighter.restZ), fighter.restZ);
      glow.material.opacity = 0.6 + 0.2 * Math.sin(this.time * 4);
      return;
    }
    const down = fighter.restAt >= 0,
      now = state.fightTime + extra,
      flownTime = Math.max(0, fighter.flyTime + (down ? 0 : extra)),
      type = WEAPON_STATS[fighter.weapon].type,
      sinAim = Math.sin(fighter.flyAngle),
      cosAim = Math.cos(fighter.flyAngle),
      place = this.flies(fighter, flownTime);
    let { tilt } = place;
    if (!down) {
      weapon.position.set(place.x, place.y, place.z);
      this.wake(fighter, i, flownTime);
    } else {
      // it bounces off what it hit and tumbles down, or comes straight out of its flight, and sticks in the floor. Its tip is where the
      // owner has to go, its handle points back to where it came from
      const stick = THROW_RULES.stick,
        since = now - fighter.restAt + THROW_RULES.fall,
        floor = this.floor(fighter.restX, fighter.restZ),
        struck = fighter.landingY + this.floor(fighter.flyX, fighter.flyZ) - this.floor(fighter.landingX, fighter.landingZ) > 0.2,
        time = struck ? THROW_RULES.fall : stick.in,
        share = clamp(since / time, 0, 1),
        steep = (stick.tilt[type] * Math.PI) / 180,
        radius = this.weapons[fighter.weapon].tip / 100 - PIVOT[type],
        back = radius * Math.cos(steep),
        full = 2 * Math.PI,
        turnsLeft = (tilt - steep) / full,
        end = steep + full * (struck ? Math.ceil(turnsLeft + 0.3) : Math.round(turnsLeft));
      const height = floor + radius * Math.sin(steep) - stick.deep;
      weapon.position.set(
        lerp(place.x, fighter.restX - sinAim * back, share),
        lerp(place.y, height, struck ? share * share : share) + (struck ? 0.35 * Math.sin(Math.PI * share) * (1 - 0.4 * share) : 0),
        lerp(place.z, fighter.restZ - cosAim * back, share),
      );
      tilt = lerp(tilt, end, share);
      if (share < 1) this.wake(fighter, i, flownTime, since);
      else tilt += stick.shakes * Math.exp(-7 * (since - time)) * Math.sin(42 * (since - time));
      if (now >= fighter.restAt) {
        glow.visible = true;
        glow.position.set(fighter.restX, 0.025 + i * 0.004 + floor, fighter.restZ);
        glow.material.opacity = 0.6 + 0.2 * Math.sin(this.time * 4);
      }
    }
    weapon.rotation.set(Math.PI / 2 + tilt, fighter.flyAngle, 0, 'YXZ');
    figure.out[fighter.weapon].rotation.y = -Math.PI / 2; // the edge leads while it spins
  }
  // The weapon that killed somebody stays in their chest or head and goes wherever the falling body goes. False if that body
  // isn't drawn, and then it lies on the floor like any other.
  // It is placed on the body as it stands upright, and the bone it is in carries it from there.
  lodged(state, fighter, weapon, extra) {
    const j = fighter.stuckIn - 1,
      victim = state.fighters[j],
      giant = this.giantOf[j],
      figure = this.F[j];
    if (!victim || victim.state !== 'dead' || victim.hasLeft || !(giant ? giant.root.visible : figure?.root.visible)) return false;
    const stick = THROW_RULES.stick,
      since = Math.max(0, state.fightTime + extra - fighter.restAt),
      radius = this.weapons[fighter.weapon].tip / 100 - PIVOT[WEAPON_STATS[fighter.weapon].type],
      way = fighter.flyAngle - victim.facing,
      fall = (clamp(spun(fighter.weapon, fighter.flyTime, fighter.flyLift, fighter.flyPower).fall, -30, 40) * Math.PI) / 180,
      tilt = fall + stick.shakes * Math.exp(-7 * since) * Math.sin(42 * since),
      long = [Math.sin(way) * Math.cos(tilt), -Math.sin(tilt), Math.cos(way) * Math.cos(tilt)];
    const matrix = new THREE.Matrix4(),
      size = new THREE.Vector3(),
      body = giant?.is.moves.BODY_SIZES,
      scale = giant ? giant.is.moves.BODY_SCALE : 1,
      head = giant ? fighter.stuckHeight >= body.neck * scale : fighter.stuckHeight >= THROW_RULES.headFrom * 1.9,
      thick = giant ? (head ? 0.16 : 0.2) * scale : head ? 0.13 : 0.15,
      heightOnBody = giant
        ? head
          ? clamp(fighter.stuckHeight - body.neck * scale, 0.1 * scale, 0.32 * scale)
          : clamp(fighter.stuckHeight - body.spine * scale, 0.05 * scale, 0.4 * scale)
        : head
          ? clamp(fighter.stuckHeight, 1.4, 1.62)
          : clamp(fighter.stuckHeight, 0.95, 1.28);
    if (giant) matrix.copy(giant.bones[head ? 'head' : 'chest'].matrixWorld).scale(size.setScalar(1 / scale));
    // a big one's parts are drawn round their own joints, a fighter's where they are when he stands
    else matrix.copy(figure.bones[head ? 'head' : 'spine_03'].matrixWorld).multiply(figure.up.matrix.clone().invert());
    const far = stick.deep - thick - radius;
    weapon.rotation.set(Math.PI / 2 + tilt, way, 0, 'YXZ');
    weapon.position.set(long[0] * far, heightOnBody + long[1] * far, long[2] * far);
    weapon.updateMatrix();
    matrix.multiply(weapon.matrix).decompose(weapon.position, weapon.quaternion, size);
    this.F[state.fighters.indexOf(fighter)].out[fighter.weapon].rotation.y = -Math.PI / 2;
    return true;
  }
  // How far the free camera stands to the right of the fighter.
  get shoulder() {
    const canvas = this.R.domElement;
    return canvas.clientWidth < canvas.clientHeight ? 0.75 : RETICLE_RULES.side;
  }
  // The camera for a fighter at from that has the enemy at to behind the reticle, or null if they are too close for that.
  facing(from, to) {
    const distance = Math.hypot(to.x - from.x, to.z - from.z),
      share = this.shoulder / distance;
    return share < 0.9 ? Math.atan2(to.x - from.x, to.z - from.z) + Math.asin(share) : null;
  }
  // The lock was let go of: turns the camera over to the enemy, so that the reticle is on them.
  release(place, enemyPlace) {
    const yaw = this.facing(place, enemyPlace);
    this.slew = 0;
    if (yaw === null) return;
    const turn = yaw - this.aim.yaw;
    this.slew = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.aim.yaw += this.slew;
  }
  camera(sim, places, me, deltaSeconds) {
    const state = sim.state,
      cam = this.cam,
      canvas = this.R.domElement,
      aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    cam.aspect = aspect;
    const tall = aspect < 1;
    if (me < 0) {
      const angle = this.time * 0.05 + 2.3;
      cam.fov = 42;
      cam.position.set(Math.cos(angle) * 7.5, 2.3, Math.sin(angle) * 7.5);
      cam.lookAt(tall ? 0 : Math.sin(angle) * 1.9, 1.15, tall ? 0 : -Math.cos(angle) * 1.9);
      cam.updateProjectionMatrix();
      this.snap = true;
      return;
    }
    if (sim.kinged >= 0) {
      const [shot, floorHeight] = this.play.shot(sim);
      return this.films(shot, floorHeight, deltaSeconds);
    } // somebody takes his throne
    const aim = this.aim,
      place = places[me],
      isle = !!sim.opts.island,
      enemyPlace = places[!isle && state.fighters[1].isBoss ? 1 : sim.facing(me)],
      want = aim.locked
        ? Math.atan2(enemyPlace.x - place.x, enemyPlace.z - place.z)
        : aim.yaw - (this.slew || 0) * (this.snap ? 0 : (this.hold ?? 0)),
      distance = Math.hypot(enemyPlace.x - place.x, enemyPlace.z - place.z);
    let turn = want - this.dir;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.dir += this.snap || !aim.locked ? turn : turn * (1 - Math.exp(-deltaSeconds * 10));
    if (aim.locked) aim.yaw = this.dir;
    this.hold = this.snap ? +aim.locked : (this.hold ?? 1) + ((aim.locked ? 1 : 0) - (this.hold ?? 1)) * (1 - Math.exp(-deltaSeconds * 9));
    // Arena design's lock-on camera. Up close it swings further right and turns inward, so your own fighter doesn't cover the opponent.
    const big = isle ? state.fighters[sim.facing(me)].isBoss && aim.locked : state.fighters[1].isBoss,
      frame = big && (this.giantOf[isle ? sim.facing(me) : 1]?.is.frame || { long: 2.1, from: 1, near: 0.4, tilt: -2 }),
      near = (1 - clamp((distance - (big ? frame.from : 1.8)) / 3, 0, 1)) * this.hold * (big ? frame.near : 1),
      set =
        ((big ? frame.tilt : -14 - 3 * near) * Math.PI) / 180 +
        (isle ? 0.7 * Math.atan2(enemyPlace.y - place.y, Math.max(2, distance)) : 0);
    if (aim.locked) aim.pitch += (set - aim.pitch) * (this.snap ? 1 : 1 - Math.exp(-deltaSeconds * 10));
    const drop = isle && state.fighters[me].overLedges ? clamp((state.fighters[me].jumpedFromHeight - place.y - 1) / 3, 0, 1) : 0,
      plunge = (this.plunge = this.snap
        ? 0
        : (this.plunge || 0) + (drop - (this.plunge || 0)) * (1 - Math.exp(-deltaSeconds * (drop ? 9 : 5)))),
      pitch = aim.pitch - 0.3 * plunge,
      high = 1.65 + 0.15 * near + place.y - (isle ? 0.3 * easeInOut(this.F[me].low || 0) + 0.45 * (this.F[me].down || 0) : 0),
      long = (tall ? 5.4 : 4) * (big ? frame.long : 1),
      arm = pitch > 0 ? Math.min(long, (high - place.y - 0.3) / Math.sin(pitch)) : long,
      side = lerp(this.shoulder, tall ? 2.7 : 2.35, near),
      inward = (tall ? 0.4 : 0.2) * near,
      aheadX = Math.sin(this.dir),
      aheadZ = Math.cos(this.dir),
      cosPitch = Math.cos(pitch);
    // plunge: in a fall the camera keeps up and looks down at where the player will land.
    const share = this.snap ? 1 : 1 - Math.exp(-deltaSeconds * (state.fighters[me].cannonTime >= 0 ? 40 : 14));
    {
      const x = place.x - this.look.x,
        z = place.z - this.look.z,
        off = (z * aheadX - x * aheadZ) * (1 - share) * (1 - this.hold);
      const height = lerp(this.look.y, high, lerp(share, 1 - Math.exp(-deltaSeconds * 45), plunge));
      this.look.lerp(new THREE.Vector3(place.x, high, place.z), share);
      this.look.y = height;
      this.look.x -= off * aheadZ;
      this.look.z += off * aheadX;
    }
    const fresh = this.snap;
    this.snap = false; // without the lock it never lags to the side, or the middle of the screen would point past where attacks go
    const flies = state.fighters[me].cannonTime >= 0,
      who = this.bodies(state, places, me),
      eye = this.lens.place({
        chest: [place.x, place.y + 1.05, place.z],
        head: [place.x, high, place.z],
        knees: [place.x, place.y + 0.45, place.z],
        look: this.look.toArray(),
        dir: this.dir,
        pitch,
        long: arm,
        side,
        bodies: who,
        dt: deltaSeconds,
        snap: fresh,
      });
    cam.position.set(...eye.at);
    let yaw = this.dir + inward * eye.side,
      tip = pitch + eye.tilt;
    if (flies) {
      const [x, y, z] = this.look,
        target = [x - aheadX * cosPitch * arm - aheadZ * side, y - Math.sin(pitch) * arm, z - aheadZ * cosPitch * arm + aheadX * side];
      cam.position.set(...this.lens.straight([x, y, z], target, deltaSeconds, fresh, 2.6));
      yaw = this.dir + inward;
      tip = pitch;
    } // out of the cannon or off the catapult, which the player is still inside of
    // While he holds you, the camera comes round to the side, so that both faces are seen.
    const caught = state.fighters[me].state === 'held',
      clasp = (this.clasp = caught
        ? Math.min(1, (this.clasp || 0) + deltaSeconds / 0.45)
        : Math.max(0, (this.clasp || 0) - deltaSeconds / 0.55));
    if (caught) {
      const holder = this.holder(state, state.fighters[me]),
        over = GRAB_VIEWS[holder.weapon]?.over,
        eye = gripOf(holder)?.eye,
        holderPlace = eye && places[state.fighters.indexOf(holder)],
        from = this.claspedAt;
      // eye: a hold with a place of its own for the camera, in front of the one who holds and to one side: the side where the camera
      // already is.
      if (eye) {
        const aheadX = Math.sin(holder.facing),
          aheadZ = Math.cos(holder.facing),
          left =
            clasp > deltaSeconds / 0.45 + 1e-6 && from?.eye === eye
              ? from.left
              : Math.sign((cam.position.x - holderPlace.x) * aheadZ - (cam.position.z - holderPlace.z) * aheadX) || 1;
        this.claspedAt = {
          eye,
          left,
          start: from?.eye === eye && clasp > deltaSeconds / 0.45 + 1e-6 ? from.start : this.seenFrom,
          x: holderPlace.x + aheadX * eye.mid,
          z: holderPlace.z + aheadZ * eye.mid,
          dir: holder.facing + (left * eye.turn * Math.PI) / 180 + Math.PI,
        };
        const then = eye.then;
        if (then) {
          const share = easeInOut(clamp((holder.stateTime - then.from) / then.over, 0, 1)),
            numbers = {};
          for (const name of ['turn', 'away', 'up', 'look', 'mid']) numbers[name] = lerp(eye[name], then[name], share);
          Object.assign(this.claspedAt, {
            now: numbers,
            x: holderPlace.x + aheadX * numbers.mid,
            z: holderPlace.z + aheadZ * numbers.mid,
            dir: holder.facing + (left * numbers.turn * Math.PI) / 180 + Math.PI,
          });
        }
      } else
        this.claspedAt = {
          x: (place.x + enemyPlace.x) / 2,
          z: (place.z + enemyPlace.z) / 2,
          dir: over ? holder.throwAngle + over(holder.stateTime) : Math.atan2(enemyPlace.x - place.x, enemyPlace.z - place.z),
          far: over ? 1 : 0,
        };
    } // over his shoulder: the camera keeps its side, and comes round behind the player as they get up
    if (clasp > 0) {
      const clasped = this.claspedAt,
        numbers = clasped.now || clasped.eye,
        share = easeInOut(clasp),
        away = numbers ? numbers.away * (tall ? 1.35 : 1) : (tall ? 4.6 : 3.5) + (this.giant?.is.clasp || 0) + (clasped.far || 0),
        yawThere = numbers ? clasped.dir : clasped.dir + (56 * Math.PI) / 180,
        up = numbers ? numbers.up * (tall ? 1.2 : 1) : 1.45,
        target = new THREE.Vector3(clasped.x - Math.sin(yawThere) * away, up + place.y, clasped.z - Math.cos(yawThere) * away);
      if (numbers && caught && clasped.start) {
        cam.position.fromArray(clasped.start);
        yaw = clasped.start[3];
        tip = clasped.start[4];
      }
      /* from where the camera was when she caught them */ cam.position.lerp(target, share);
      yaw += Math.atan2(Math.sin(yawThere - yaw), Math.cos(yawThere - yaw)) * share;
      tip = lerp(tip, numbers ? Math.atan2(numbers.look - up, away) : (6 * Math.PI) / 180, share);
    }
    if (clasp > 0)
      cam.position.set(...this.lens.straight([this.look.x, this.look.y, this.look.z], cam.position.toArray(), deltaSeconds, false));
    this.seenFrom = [...cam.position.toArray(), yaw, tip];
    // So close that the camera would be inside the player's own body: it isn't drawn then.
    {
      const cameraPlace = cam.position,
        height = cameraPlace.y - place.y;
      if (Math.hypot(cameraPlace.x - place.x, cameraPlace.z - place.z) < CAMERA_RULES.body && height > -0.2 && height < 2.05)
        this.F[me].root.visible = false;
    }
    // how far to the right of the fighter the middle of the screen is
    this.side = aim.locked || clasp > 0 ? this.shoulder : (cam.position.z - place.z) * aheadX - (cam.position.x - place.x) * aheadZ;
    this.shake *= Math.exp(-deltaSeconds * 11);
    if (this.rumbling) {
      const rumble = this.rumbling;
      rumble.t += deltaSeconds;
      this.shake = Math.max(this.shake, rumble.size * Math.exp(-rumble.t / 0.55));
      if (rumble.t > 1.8) this.rumbling = null;
    }
    let dip = 0;
    for (const nod of this.dips || []) {
      nod.t += deltaSeconds;
      dip += nod.by * (nod.t / 0.05) * Math.exp(1 - nod.t / 0.05);
    }
    {
      const fighter = state.fighters[me],
        pull = fighter.state === 'attack' && fighter.move === 'throw' && fighter.armed ? fighter.drawPower : 0;
      this.zoom = fresh ? 0 : (this.zoom || 0) + (pull - (this.zoom || 0)) * (1 - Math.exp(-deltaSeconds * (pull ? 7 : 10)));
    } // drawing a throw back brings the camera in a little
    cam.fov = (tall ? 62 : (2 * Math.atan((Math.tan((40 * Math.PI) / 180) * 9) / 16) * 180) / Math.PI) * (1 - 0.14 * easeInOut(this.zoom));
    cam.rotation.set(
      tip - (dip * Math.PI) / 180 + Math.sin(this.time * 71) * this.shake * 0.012,
      yaw + Math.PI + Math.sin(this.time * 83) * this.shake * 0.012,
      0,
      'YXZ',
    );
    cam.updateProjectionMatrix();
  }
  // Everybody else who can be seen, as upright cylinders the camera stays out of. The big ones also stop it when they stand behind the
  // player.
  bodies(state, places, me) {
    const out = [];
    state.fighters.forEach((fighter, i) => {
      if (i === me || fighter.hasLeft || fighter.state === 'dead' || fighter.state === 'held') return;
      const giant = this.giantOf[i];
      if (giant ? giant.root.visible : this.F[i]?.root.visible) {
        const tall = giant ? Math.max(1.9, (giant.head.y - places[i].y) * 1.15) : 1.9;
        out.push({ x: places[i].x, y: places[i].y, z: places[i].z, r: giant ? clamp(tall * 0.25, 0.42, 1.7) : 0.42, tall, big: tall > 3 });
      }
    });
    if (this.play) out.push(...this.play.bodies());
    return out;
  }
  // where to put the opponent's bar: 62 cm above the head joint, or more over a tall helmet, in fractions of the screen
  above(i) {
    const giant = this.giantOf[i];
    if (giant) return this.onScreen(giant.head.clone(), 0.35);
    return this.onScreen(this.F[i].head.clone(), this.F[i].top || 0.62);
  }
  // Half a metre above fighter i's weapon while it lies on the floor, else null. side: which way to turn to see it, -1 left or 1 right.
  lost(state, i) {
    const fighter = state.fighters[i];
    if (fighter.armed || fighter.restAt < 0 || state.fightTime < fighter.restAt) return null;
    const point = new THREE.Vector3(fighter.restX, this.floor(fighter.restX, fighter.restZ), fighter.restZ),
      spot = this.onScreen(point.clone(), 0.5);
    spot.side = point.applyMatrix4(this.cam.matrixWorldInverse).x < 0 ? -1 : 1;
    return spot;
  }
  // The middle of the body as it is now, also on one knee.
  middle(i) {
    const figure = this.F[i],
      giant = this.giantOf[i];
    return this.onScreen(
      giant
        ? figure.root.position.clone().lerp(giant.head, 0.44)
        : new THREE.Vector3(0, 0, 92).applyMatrix4(figure.bones.spine_03.matrixWorld),
      0,
    );
  }
  spot(i) {
    const giant = this.giantOf[i];
    if (giant) return this.onScreen(this.F[i].root.position.clone(), giant.is.chest);
    return this.onScreen(this.F[i].root.position.clone(), 1.02);
  } // the middle of the chest
  onScreen(point, up) {
    point.y += up;
    const distance = point.distanceTo(this.cam.position);
    this.cam.updateMatrixWorld();
    point.project(this.cam);
    return { x: (point.x + 1) / 2, y: (1 - point.y) / 2, d: distance, front: point.z < 1, seen: point.z < 1 && Math.abs(point.x) < 1.1 };
  }
}

export { FACE };
