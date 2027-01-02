// Draws a boss: his body, his face, the trails of his weapon and what burns or shines on him. It only reads the state.
import { deathClipFor, isKillingStrike, isDyingClip } from '../definitions/death-clips.js';
import { newTint, updateTint } from './effects-view.js';
import { RED_FLASH, YELLOW_FLASH_COLOR, newWarning, chooseWarningTone, flashPaint, drawAround, WeaponGleam } from './flash-view.js';
import * as THREE from 'three';
import { ShockwaveView } from './shockwave.js';
import { KITS_BY_WEAPON } from '../definitions/registry.js';
import { kitOf, attackPace, shockwaveFlash } from '../engines/boss.js';
import { warningStrength, flashStrength, flashesYellow, attackTypeOf, WEAPON_STATS } from '../rules/sim.js';
import { HAUL_CLIPS } from '../definitions/moves.js';
import { LARGE_ENEMY_LOOKS } from '../definitions/registry.js';
import { ruleShareBetween } from '../definitions/handling.js';
const easeInOut = share => (share <= 0 ? 0 : share >= 1 ? 1 : share * share * (3 - 2 * share)),
  GLOWS = ['flames'];

// How each boss looks stands in his <id>-look.js, by the name of his weapon (LARGE_ENEMY_LOOKS in registry.js). What is in a look: moves: a
// file with
// bossPose, bossWalk, bossBones, weaponLines, mixBossPoses, BODY_SCALE, STRIDE_LENGTH and BODY_SIZES.
// parts, paint, fury: his model, and the colours that change at half health, over the colour in between. eyes, pupils, mouth: how high the
// middle of each is on his head.
// hands: whose weapons leave a trail. chest: how high the middle of his chest is, in metres. brows: seen all the time, or only when he is
// furious.
// glow: the colour of a glow on and around his body from his rage until he is beaten, and when it begins and is full, in seconds of his
// rage.
// blaze: his weapon itself shines during one move, in this colour, from and until these seconds, and flares up at every spear he calls:
// calls(boss, i) is when that is.
// frame: how the locked camera frames him, if he is much smaller than the others: how many times a duel's distance, and how it swings aside
// up close (see camera in view.js).
// gait: a class for a body whose legs aren't in its poses, see mounted-view.js. lands: the bones that raise the dust of a blow, if it isn't
// his weapon. reddens: how red his weapon is besides the flash, from 0 to 1. gleams: what glows in a yellow attack instead of the weapon in
// his hand, as [from, to].
// jaw: his mouth opens as wide as his pose says. juts: how far it comes forward then. calmBrows: brows only while he attacks.
// Before a grab his gloves, the group of that name, flash red together with his weapon. reds, in the clip: from when to when, instead of as
// long as the weapon.
// clasp: how much further away the camera stands while he has a player in his hands.
// flows: when one move follows another, the first goes on while it fades, instead of standing still. extras: classes for what else he
// brings,
// made with (scene, view, giant) and with draw(boss, place, time, deltaSeconds) every frame, after his own body, hide(), and if they want
// it happened(event),
// which gets every event of the fight.
// Red hands before a grab, from and until these seconds, with a slow beat.
export const handRedness = ([from, to], seconds) =>
  seconds < from || seconds > to
    ? 0
    : Math.min(1, (seconds - from) / 0.05, (to - seconds) / 0.14) * (0.86 + 0.14 * Math.cos((seconds - from) * 14));
// How long the weapon of a critical strike stays in him after the pause.
const HAULED = 0.35;
// How hard he shudders: a light hit, more for every point of damage, and the most.
const SHUDDER = { least: 0.55, damage: 0.022, most: 1.5 };
// Out within 0.04 s, then back and forth, less and less.
const swing = seconds =>
  seconds <= 0 || seconds > 0.6
    ? 0
    : seconds < 0.04
      ? Math.sin(((seconds / 0.04) * Math.PI) / 2)
      : Math.exp(-(seconds - 0.04) / 0.14) * Math.cos(((seconds - 0.04) * 2 * Math.PI) / 0.19);
export class LargeEnemyView {
  // view lends its toon paint, outline and scene
  constructor(view, arms) {
    this.view = view;
    this.arms = arms;
    const look = (this.is = LARGE_ENEMY_LOOKS[arms]);
    const skin = view.toon({ vertexColors: true }, (this.hit = { value: 0, ill: newTint() }), look.glow && (this.shine = { value: 0 })),
      weapon = view.toon({ vertexColors: true }, (this.warn = newWarning()), look.blaze && (this.blaze = { value: 0 })),
      glove = view.toon({ vertexColors: true }, (this.glove = { value: 0 })),
      glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.root = new THREE.Group();
    this.bones = {};
    this.groups = {};
    this.phase = 0;
    this.now = null;
    this.from = null;
    this.blend = 1;
    this.id = '';
    this.head = new THREE.Vector3();
    this.pull = 0;
    this.paints = [];
    this.fury = 0;
    this.halo = look.glow
      ? [
          [0.045, 0.5],
          [0.1, 0.28],
        ].map(([fat, opacity]) => ({
          fat,
          opacity,
          material: new THREE.MeshBasicMaterial({
            color: look.glow.color,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
          all: [],
        }))
      : [];
    this.flare = look.blaze
      ? [
          [0.05, 0.75],
          [0.12, 0.42],
          [0.21, 0.22],
        ].map(([fat, opacity]) => ({
          fat,
          opacity,
          material: new THREE.MeshBasicMaterial({
            color: look.blaze.color,
            side: THREE.BackSide,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          }),
          all: [],
        }))
      : [];
    for (const part of look.parts) {
      const bone = (this.bones[part.bone] ??= (() => {
          const group = new THREE.Group();
          group.matrixAutoUpdate = false;
          this.root.add(group);
          return group;
        })()),
        positions = [],
        colours = [];
      // right becomes minus x, so the corners go round the other way
      for (let i = 0; i < part.c.length; i++) {
        for (const j of [0, 2, 1]) {
          const k = i * 9 + j * 3;
          positions.push(-part.v[k], part.v[k + 1], part.v[k + 2]);
        }
        colours.push(new THREE.Color(look.paint[part.c[i]]));
      }
      const mesh = view.mesh(
        positions,
        colours,
        null,
        GLOWS.includes(part.group)
          ? glow
          : ['wood', 'mallow', 'burning', 'axe', 'arms', 'spear', 'staff', 'nails', 'knife'].includes(part.group)
            ? weapon
            : part.group === 'gloves'
              ? glove
              : skin,
        part.line || 0.011,
      );
      if (GLOWS.includes(part.group)) (mesh.remove(mesh.children[1]), (mesh.children[0].castShadow = false));
      part.c.forEach((colourNumber, i) => {
        if (look.fury[colourNumber]) {
          const mad = new THREE.Color(look.fury[colourNumber]);
          this.paints.push({
            at: mesh.children[0].geometry.attributes.color,
            i: i * 3,
            calm: colours[i],
            mad,
            mid: look.between ? new THREE.Color(look.between) : colours[i].clone().lerp(mad, 0.5),
          });
        }
      });
      if (part.group === 'body')
        for (const shell of this.halo) {
          const outline = view.mesh(positions, colours, null, skin, shell.fat).children[1];
          outline.material = shell.material;
          outline.visible = false;
          bone.add(outline);
          shell.all.push(outline);
        }
      if (part.group === 'mallow' && part.bone === 'hammer')
        for (const shell of this.flare) {
          const outline = view.mesh(positions, colours, null, skin, shell.fat).children[1];
          outline.material = shell.material;
          outline.visible = false;
          bone.add(outline);
          shell.all.push(outline);
        }
      bone.add(mesh);
      (this.groups[part.group] ??= []).push(mesh);
    }
    this.blows = [];
    this.fresh = [];
    this.trails = look.hands.map(() => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 18), 3));
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
      );
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.root.add(mesh);
      return mesh;
    });
    this.lit0 = new THREE.Vector3();
    this.lit1 = new THREE.Vector3();
    this.gleams = look.hands.map(() => new WeaponGleam(view.S));
    this.base = new THREE.Group();
    this.far = new THREE.Group();
    view.S.add(this.base, this.far);
    this.extras = (look.extras?.() || []).map(Extra => new Extra(Extra.absolute ? this.far : this.base, view, this));
    const spec = KITS_BY_WEAPON[arms].spec;
    if (spec.hot) this.extras.push(new ShockwaveView(this.base, view, spec.shock));
    // base: lies as high as the floor he stands on. An extra that is absolute knows about heights itself
    if (look.gait) this.gait = new look.gait(view, this);
  }
  pose(sim, boss, deltaSeconds, extra) {
    const { bossPose, bossWalk, mixBossPoses, STRIDE_LENGTH } = this.is.moves,
      kit = kitOf(boss),
      clips = (boss.enraged && (kit.clips2 || kit.wild)) || kit.clips,
      state = sim.state,
      time = boss.stateTime + extra,
      speed = Math.hypot(boss.velocityX, boss.velocityZ),
      sinFace = Math.sin(boss.facing),
      cosFace = Math.cos(boss.facing),
      won = (state.phase === 'end' || state.phase === 'over') && sim.team.every(player => player.state === 'dead');
    let pose,
      clipId = boss.state;
    // In the levels he only holds his weapon ready while he is after somebody or alarmed, and he bends down to a dead ally. Not all of them
    // have a second way to stand (bossWalk). idle comes from view.js.
    const near = (value, isOn, time) => Math.max(0, Math.min(1, value + (isOn ? deltaSeconds : -deltaSeconds) / time));
    this.calm = near(this.calm || 0, this.idle, 0.35);
    this.stoop = near(this.stoop || 0, boss.state === 'free' && boss.mood === 'alert' && boss.alertTask === 3 && boss.heardTime < 0, 0.4);
    const foot = Math.floor(this.phase * 2);
    this.phase =
      (this.phase + (deltaSeconds / STRIDE_LENGTH.cycle) * Math.min(1.4, speed / STRIDE_LENGTH.speed + Math.min(0.5, speed))) % 1;
    if (Math.floor(this.phase * 2) !== foot && speed > 0.5 && boss.state === 'free' && !this.gait) this.onStep?.();
    if (boss.state === 'attack') {
      pose = this.gait?.attack(boss, time) || bossPose(kit.M[boss.move], time, boss.stepScale);
      clipId = boss.move;
    } else if (boss.state === 'dead') {
      // a critical strike that kills looks different from in front and from behind
      if (!isDyingClip(this.id)) {
        const player = sim.team.find(player => player.move === 'critical' && sim.executes(player));
        this.end = deathClipFor(
          { behind: boss.struckFromBehind, by: player ? WEAPON_STATS[player.weapon].type : '', cause: boss.hurtBy },
          name => !!clips[name],
        );
      }
      clipId = this.end;
      pose = bossPose(clips[clipId], Math.min(clips[clipId].total, time));
    } else if (boss.state === 'recoil') pose = bossPose(clips.recoil, (time * clips.recoil.total) / boss.lockDuration);
    else if (boss.state === 'stagger' && boss.struckFromBehind && clips.seized) {
      clipId = 'seized';
      pose = bossPose(clips.seized, Math.min(clips.seized.total, time));
    } else if (boss.state === 'stagger')
      pose = bossPose(
        clips.stagger,
        (Math.min(time, sim.team.some(player => sim.executes(player)) ? 2.5 : 9) * clips.stagger.total) / kit.spec.kneel,
      );
    else if (boss.state === 'hit') pose = bossPose((boss.struckFromBehind && clips.pierced) || clips.struck, time);
    else if (boss.state === 'ignite') pose = bossPose(clips.ignite, time);
    else if (won) {
      const since = state.phase === 'over' ? 9 : state.phaseTime + extra - 0.4;
      clipId = since > 0 ? 'victory' : 'free';
      pose = bossPose(since > 0 ? clips.victory : clips.guard, Math.max(0, since));
    } else if (this.gait) pose = this.gait.rides(boss, deltaSeconds);
    else
      ((pose = bossWalk(
        this.phase,
        speed > 0.05 ? (boss.velocityX * sinFace + boss.velocityZ * cosFace) / speed : 0,
        0,
        Math.min(1, speed / 1.2),
        easeInOut(this.calm),
        easeInOut(this.stoop),
        boss.weapon === 'witchnails' ? +boss.enraged : boss,
      )),
        (pose.p[1] += 0.008 * Math.sin(this.view.time * 2.2)),
        (pose.r[1] += 0.012 * Math.sin(this.view.time * 2.2)),
        (pose.l[1] += 0.012 * Math.sin(this.view.time * 2.2 + 0.5)));
    if (this.id !== clipId || this.move !== boss.move + boss.attackBegan + (boss.state === 'attack' && time < this.last)) {
      this.from = this.now;
      this.on = this.is.flows && this.playing;
      this.blend = 0;
      this.fade =
        clipId === 'struck' || clipId === 'hit' || clipId === 'stagger' || clipId === 'seized' || isKillingStrike(clipId)
          ? 0.05
          : clipId === 'free'
            ? 0.25
            : this.is.flows
              ? 0.2
              : 0.12;
      if (this.from)
        ((this.from.spin = Math.abs(this.from.spin) < 1 ? this.from.spin : (((this.from.spin % 360) + 540) % 360) - 180),
          (this.from.spin = Math.abs(this.from.spin) > 90 ? pose.spin : this.from.spin));
    }
    this.playing = boss.state === 'attack' && { clip: kit.M[boss.move], t: time, far: boss.stepScale };
    this.id = clipId;
    this.last = time;
    this.move = boss.move + boss.attackBegan + false;
    this.blend += deltaSeconds;
    let was = this.from;
    if (was && this.on && this.blend < this.fade) {
      const previous = this.on,
        spin = was.spin;
      was = bossPose(previous.clip, Math.min(previous.clip.total, previous.t + this.blend), previous.far);
      was.spin = spin;
    }
    if (was && this.blend < this.fade) {
      const goal = pose,
        share = easeInOut(this.blend / this.fade);
      pose = mixBossPoses(was, goal, share);
      pose.led = ruleShareBetween(was, goal, share);
      pose.low = (was.low ?? 1) + ((goal.low ?? 1) - (was.low ?? 1)) * share;
    }
    this.now = pose;
    return boss.state === 'hit' || isKillingStrike(clipId) ? this.hauled(sim, boss, pose, time) : this.shaken(sim, boss, pose);
  }
  // A critical strike: as long as the weapon is in him it drags his hips along, by the way that weapon goes (HAUL_CLIPS in moves.js), and
  // lets go
  // of them when it is torn out.
  hauled(sim, boss, pose, time) {
    const player = sim.team.find(player => player.move === 'critical' && player.state === 'attack');
    if (!player || time <= 0 || time > HAULED + 0.2) return pose;
    const type = WEAPON_STATS[player.weapon].type,
      [side, up, away] = HAUL_CLIPS[type](Math.min(time, HAULED)),
      share = (time < HAULED ? 1 : 1 - easeInOut((time - HAULED) / 0.2)) / this.is.moves.BODY_SCALE,
      sinFace = Math.sin(boss.facing),
      cosFace = Math.cos(boss.facing),
      x = boss.x - player.x,
      z = boss.z - player.z,
      distance = Math.hypot(x, z) || 1,
      right = (z * sinFace - x * cosFace) / distance,
      ahead = (x * sinFace + z * cosFace) / distance;
    const from = type === 'axe' ? 0 : 1,
      far = Math.min(0, away) * share;
    return {
      ...pose,
      p: [
        pose.p[0] + (right * far + ahead * side * share * from),
        pose.p[1] + Math.max(0, up) * share * from,
        pose.p[2] + (ahead * far - right * side * share * from),
      ],
    };
  } // the axe's own way down is the chop, not a pull
  // A hit that doesn't stop him makes him shudder: the part that was struck gives way from the blow, the rest of him follows a little
  // later, and it dies out within half a second. Only what is drawn:
  // his feet stay planted, and his weapon and the times of his attack stay as they are.
  shaken(sim, boss, pose) {
    const now = this.view.time,
      blows = this.blows;
    for (const event of this.fresh.splice(0)) {
      const player = sim.state.fighters[event.who ?? 0] || sim.state.fighters[0],
        x = boss.x - player.x,
        z = boss.z - player.z,
        distance = Math.hypot(x, z) || 1;
      if (boss.state !== 'hit')
        blows.push({
          t: now,
          x: x / distance,
          z: z / distance,
          high: /^jump|^throw/.test(event.move),
          size: Math.min(SHUDDER.most, SHUDDER.least + (event.damage || 0) * SHUDDER.damage),
          way: (this.way = -(this.way || 1)),
        });
    }
    while (blows.length && (now - blows[0].t > 0.6 || now < blows[0].t || blows.length > 4)) blows.shift();
    if (!blows.length || boss.state === 'hit') return pose;
    const shaken = { ...pose, p: [...pose.p], c: [...pose.c] },
      sinFace = Math.sin(boss.facing),
      cosFace = Math.cos(boss.facing),
      sinSpin = Math.sin((pose.spin * Math.PI) / 180),
      cosSpin = Math.cos((pose.spin * Math.PI) / 180),
      chest = pose.hips ? 0.6 : 1;
    let turn = 0; // a boss whose arms are drawn from his chest takes his weapon along: less of it
    for (const blow of blows) {
      const right = blow.z * sinFace - blow.x * cosFace,
        ahead = blow.x * sinFace + blow.z * cosFace,
        sideways = right * cosSpin + ahead * sinSpin,
        lengthways = ahead * cosSpin - right * sinSpin; // where the blow pushes him, as he stands
      const shareAt = late => blow.size * swing(now - blow.t - late),
        low = blow.high ? 0.5 : 1,
        hipsShare = shareAt(0),
        chestShare = shareAt(0.035),
        headShare = shareAt(0.06),
        side = Math.abs(sideways) > 0.35 ? -Math.sign(sideways) * Math.sign(-lengthways || 1) : blow.way;
      shaken.p[0] += 0.065 * low * sideways * hipsShare;
      shaken.p[2] += 0.065 * low * lengthways * hipsShare;
      shaken.p[1] -= 0.018 * blow.size * Math.abs(swing(now - blow.t));
      turn -= 10 * low * side * hipsShare;
      shaken.c[0] += chest * (blow.high ? 8 * lengthways : -6 * lengthways) * chestShare;
      shaken.c[1] -= chest * 6 * side * chestShare;
      shaken.c[2] += chest * (blow.high ? 7 : -4) * sideways * chestShare;
      shaken.look += (lengthways < 0 ? -8 : 5) * headShare;
    }
    if (pose.hips) shaken.hips = [pose.hips[0], pose.hips[1] + turn];
    else shaken.turn = pose.turn + turn;
    return shaken;
  }
  draw(sim, boss, place, deltaSeconds, extra, flashSize) {
    const quick = attackPace(boss),
      { bossBones, BODY_SCALE, BODY_SIZES } = this.is.moves,
      look = this.is,
      clips = kitOf(boss).clips;
    extra *= quick;
    this.sim = sim;
    updateTint(this.hit.ill, boss, this.view.time, deltaSeconds);
    this.gait?.start(boss, place, deltaSeconds);
    const stance = (this.shown = this.pose(sim, boss, deltaSeconds, extra)),
      pose = this.gait ? this.gait.treads(stance, deltaSeconds) : stance,
      bones = bossBones(pose),
      root = this.root,
      state = sim.state;
    root.visible = true;
    const shake = (sim.opts.pair || state.pauseLeft > 0) && boss.sinceHit < 0.14 ? Math.sin(this.view.time * 190) * 0.03 : 0;
    root.position.set(place.x + shake, place.y || 0, place.z);
    this.yaw = boss.facing;
    root.rotation.y = boss.facing;
    const set = (group, bone) => {
      const scale = BODY_SCALE;
      group.matrix.fromArray([
        bone.x[0] * scale,
        -bone.x[1] * scale,
        -bone.x[2] * scale,
        0,
        -bone.y[0] * scale,
        bone.y[1] * scale,
        bone.y[2] * scale,
        0,
        -bone.z[0] * scale,
        bone.z[1] * scale,
        bone.z[2] * scale,
        0,
        -bone.at[0] * scale,
        bone.at[1] * scale,
        bone.at[2] * scale,
        1,
      ]);
      group.matrixWorldNeedsUpdate = true;
    };
    for (const boneName in this.bones) {
      let bone = bones[boneName];
      if (!bone && boneName.startsWith('flame')) {
        const arm = bones['stick_' + boneName.slice(-1)];
        bone = { at: arm.at.map((value, i) => value + arm.y[i] * BODY_SIZES.mallow), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
      }
      set(this.bones[boneName], bone);
    }
    const lit = boss.enraged && (boss.state !== 'ignite' || boss.stateTime > clips.ignite.burst) && boss.state !== 'dead',
      groups = this.groups,
      show = (groupName, isOn) => {
        for (const mesh of groups[groupName]) mesh.visible = isOn;
      };
    if (groups.burning) {
      show('mallow', !lit);
      show('burning', lit);
      show('flames', lit);
    }
    if (lit && groups.flames)
      groups.flames.forEach((mesh, i) => {
        const beatTime = this.view.time * 9 + i * 2;
        mesh.scale.set(
          1 + 0.12 * Math.sin(beatTime * 1.3),
          1 + 0.22 * Math.sin(beatTime) + 0.1 * Math.sin(beatTime * 2.7),
          1 + 0.12 * Math.cos(beatTime * 1.7),
        );
        mesh.rotation.y = beatTime * 0.35;
      });
    // he turns red while he hunches up, and stays red
    const burst = clips.ignite.burst,
      fury = !boss.enraged ? 0 : boss.state === 'ignite' ? easeInOut((boss.stateTime + extra - 0.1) / (burst - 0.1)) : 1;
    if (fury !== this.fury) {
      this.fury = fury;
      const colour = new THREE.Color();
      for (const paint of this.paints) {
        fury < 0.5 ? colour.lerpColors(paint.calm, paint.mid, fury * 2) : colour.lerpColors(paint.mid, paint.mad, fury * 2 - 1);
        for (let j = 0; j < 3; j++) paint.at.setXYZ(paint.i + j, colour.r, colour.g, colour.b);
        paint.at.needsUpdate = true;
      }
    }
    if (look.glow) {
      const [a, b] = look.glow.times,
        time = boss.stateTime + extra,
        strength = !boss.enraged
          ? 0
          : boss.state === 'ignite'
            ? easeInOut((time - a) / (b - a))
            : boss.state === 'dead'
              ? 1 - easeInOut(time)
              : 1,
        share = strength * (0.95 + 0.05 * Math.sin(this.view.time * 4));
      this.shine.value = 0.62 * share;
      for (const shell of this.halo) {
        shell.material.opacity = shell.opacity * share;
        for (const mesh of shell.all) mesh.visible = share > 0.001;
      }
    }
    if (look.blaze) {
      const blaze = look.blaze,
        time = boss.stateTime + extra,
        strength =
          boss.state === 'attack' && boss.move === blaze.move
            ? easeInOut((time - blaze.from) / 0.35) * (1 - easeInOut((time - blaze.until) / 0.45))
            : 0,
        beat = strength
          ? Math.max(
              0,
              ...Array.from({ length: boss.strikeCount }, (_, i) => blaze.calls(boss, i))
                .filter(beat => time > beat - 0.08)
                .map(beat => (time < beat ? (time - beat + 0.08) / 0.08 : Math.exp(-(time - beat) / 0.16))),
            )
          : 0;
      this.blaze.value = strength * (0.62 + 0.3 * beat);
      for (const shell of this.flare) {
        shell.material.opacity = shell.opacity * strength * (0.62 + 0.38 * beat);
        for (const mesh of shell.all) mesh.visible = strength > 0.001;
      }
    }
    // face
    const stateName = boss.state,
      caught = stateName === 'stagger' && boss.struckFromBehind,
      dizzy = stateName === 'stagger' && !caught,
      dead = stateName === 'dead',
      ouch = boss.sinceHit < 0.25 || stateName === 'hit' || caught,
      mad = fury > 0.5 && !dizzy && !dead,
      roar = stateName === 'ignite' && boss.stateTime + extra > burst - 0.05 && boss.stateTime < 1.9,
      angry = (stateName === 'attack' || mad) && !roar,
      blink = this.view.time % 3.7 < 0.12;
    for (const mesh of groups.eyes) this.squash(mesh, look.eyes, dead ? 0.1 : ouch ? 0.45 : blink ? 0.12 : angry ? 0.86 : 1);
    for (const mesh of groups.pupils) {
      this.squash(mesh, look.pupils, dead || blink ? 0.08 : ouch ? 0.5 : 1);
      mesh.position.x = dizzy ? 0.02 * Math.sin(this.view.time * 9) : 0;
      if (dizzy) mesh.position.y += 0.02 * Math.cos(this.view.time * 9);
    }
    show('brows', (mad || look.brows || (look.calmBrows && angry)) && !blink);
    const jaw = look.jaw && !ouch && !dizzy && !dead && pose.jaw > 0.25;
    show('grit', angry && !ouch && !jaw);
    show('mouth', !angry || ouch || jaw);
    for (const mesh of groups.mouth) {
      this.squash(mesh, look.mouth, jaw ? 0.6 + 3 * pose.jaw : roar ? 3.2 : ouch || dizzy ? 1.7 : dead ? 0.4 : 0.8);
      if (look.jaw) {
        const out = 1 + (jaw ? (look.juts ?? 0.75) * pose.jaw : 0);
        mesh.scale.z = out;
        mesh.position.z = 0.1 * (1 - out);
      }
    }
    this.hit.value = boss.sinceHit < 0.35 ? flashSize * Math.max(0, Math.min(1, 1 - (boss.sinceHit - 0.1) / 0.25)) : 0;
    const hit = WEAPON_STATS[this.arms].M[boss.move]?.hit;
    const early = WEAPON_STATS[this.arms].M[boss.move]?.alarm != null;
    const sooner = early || quick === 1 ? boss.stateTime + extra : hit - (hit - boss.stateTime - extra) / quick;
    this.flash = warningStrength(boss, sooner, quick);
    this.warn.value = flashPaint(this.flash, flashStrength(boss, sooner, quick));
    if (boss.state === 'ignite') this.warn.value = shockwaveFlash(boss, boss.stateTime + extra);
    if (look.reddens) this.warn.value = Math.max(this.warn.value, look.reddens(boss, boss.stateTime + extra));
    this.glove.value = Math.max(
      this.hit.value,
      attackTypeOf(boss) !== 'grab'
        ? 0
        : kitOf(boss).M[boss.move].reds
          ? handRedness(kitOf(boss).M[boss.move].reds, boss.stateTime + extra)
          : this.warn.value,
    );
    chooseWarningTone(this.warn, boss);
    if (groups.arms && this.hit.value > this.warn.value) this.warn.tone.value = RED_FLASH;
    if (groups.arms)
      // before an attack that can't be parried his weapon turns red, never the body; as long before the blow when he is fast
      this.warn.value = Math.max(this.warn.value, this.hit.value); /* bare arms turn red with the rest of him when he is hit */
    root.updateMatrixWorld(true);
    this.head.set(0, 0.72, 0).applyMatrix4(this.bones.head.matrixWorld);
    this.trail(boss, boss.stateTime + extra);
    this.shines(boss, pose, bones, flashStrength(boss, sooner, quick));
    this.base.position.y = place.y || 0;
    for (const extraPart of this.extras) extraPart.draw(boss, root.position, boss.stateTime + extra, deltaSeconds);
  }
  // The glow of a yellow attack, along each weapon that strikes in it (what he throws strikes by itself: then it is whatever he holds), or
  // along what the look names in gleams instead.
  shines(boss, pose, bones, share) {
    const move = share > 0 && kitOf(boss).M[boss.move],
      struck = move && this.is.hands.filter(hand => move.hits.some(hit => hit.by === 'both' || hit.by === hand));
    this.is.hands.forEach((hand, i) => {
      const glow = this.gleams[i],
        own = move && this.is.gleams?.(pose, bones),
        way = move && (own ? i === 0 && own : (!struck.length || struck.includes(hand)) && this.is.moves.weaponLines(pose)[hand]);
      if (!way) return glow.hide();
      const [a, b] = way.map(([x, y, z], j) => this['lit' + j].set(-x, y, z).applyMatrix4(this.root.matrixWorld));
      glow.show(share, this.flash, a, b);
    });
  }
  free() {
    this.view.scrap(this.root, this.base, this.far, ...this.gleams.map(gleam => gleam.mesh));
  }
  hide() {
    this.root.visible = false;
    for (const gleam of this.gleams) gleam.hide();
    for (const extraPart of this.extras) extraPart.hide();
  }
  happened(event) {
    if (event.kind === 'hit' && event.by !== 1) this.fresh.push({ who: event.who ?? event.by, move: event.move, damage: event.damage });
    for (const extraPart of this.extras) extraPart.happened?.(event);
  }
  squash(mesh, y, share) {
    mesh.scale.y = share;
    mesh.position.y = y * (1 - share);
  }
  // Where the head of his weapon is, or his hand.
  mallow(i) {
    if (this.is.lands) return new THREE.Vector3().setFromMatrixPosition(this.bones[this.is.lands[i]].matrixWorld);
    return new THREE.Vector3(0, this.is.moves.BODY_SIZES.mallow ?? 0.12, 0).applyMatrix4(
      (
        this.bones.hammer ||
        this.bones.axe ||
        this.bones.spear ||
        this.bones.staff ||
        this.bones.log ||
        this.bones['stick_' + 'rl'[i]] ||
        this.bones['hand_' + 'rl'[i]]
      ).matrixWorld,
    );
  }
  trail(boss, time) {
    const { bossPose, weaponLines } = this.is.moves,
      move =
        boss.state === 'attack' &&
        (!kitOf(boss).steady?.includes(boss.move) || kitOf(boss).streaks?.includes(boss.move)) &&
        kitOf(boss).M[boss.move],
      stroke = move && move.hits.find(stroke => time > stroke.at - 0.08 && time < stroke.end + 0.06);
    this.is.hands.forEach((hand, i) => {
      const trail = this.trails[i],
        isOn = stroke && (stroke.by === 'both' || stroke.by === hand);
      trail.visible = !!isOn;
      if (!isOn) return;
      const positions = trail.geometry.attributes.position.array;
      let next = 0,
        last = null;
      trail.material.color.set(flashesYellow(boss) ? YELLOW_FLASH_COLOR : this.is.trail[+boss.enraged]);
      drawAround(trail.material, flashesYellow(boss));
      for (let j = 0; j <= 12; j++) {
        const share = j / 12,
          [start, end] = weaponLines(bossPose(move, time - 0.12 * (1 - share), boss.stepScale))[hand],
          width = 0.35 + 0.65 * (1 - share) * 0.0,
          pointAt = x => [-(start[0] + (end[0] - start[0]) * x), start[1] + (end[1] - start[1]) * x, start[2] + (end[2] - start[2]) * x],
          edge = [pointAt(1.08 - 0.55 * share * 1), pointAt(1.08)];
        if (last)
          for (const point of [last[0], last[1], edge[1], last[0], edge[1], edge[0]]) {
            positions[next++] = point[0];
            positions[next++] = point[1];
            positions[next++] = point[2];
          }
        last = edge;
      }
      trail.geometry.attributes.position.needsUpdate = true;
    });
  }
}
