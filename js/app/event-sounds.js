// What a moment in a fight sounds like, and how it shakes the picture: every event of the rules comes through here once.
// It also keeps the music, the crowd and the sounds of the place up to date.
import { effectSound } from '../rules/effects.js';
import { chestLookOf } from '../rules/chests.js';
import { FIGHT_RULES, WEAPON_STATS, ARENA_FLOORS, THROW_RULES, IMPACT, heightOf, warningLead } from '../rules/sim.js';
import { eruptionAt, attackPace } from '../engines/boss.js';
import { foundText } from '../engines/boss-levels.js';
import { TELEPORT_TIMES } from '../rules/run.js';
import { CHEER_LEVELS } from '../drawing/crowd.js';
import { ARENA_CHOICES } from './settings.js';
import * as sound from '../sound/audio.js';
import { MUSIC_PIECES } from '../sound/music.js';
import { showSoulsGained } from './souls-bar.js';

export function createEventSounds({ G: game, view, input, getUi }) {
  const solo = (kit, move, time) => {
    const span = kit?.solo?.[move];
    return !!span && time > span[0] && time < span[1];
  }; // see solo in boss.js
  const jar = (what, suffered) => {
    const who = suffered ? 1 : 0;
    view.bump(IMPACT.shake[what][who], IMPACT.dip[what][who]);
  };
  // What only happens on Scout Island and in Orc Canyon.
  const onIsland = event => {
    const state = game.sim.state,
      fighter = state.fighters[event.by],
      own = event.by === game.me; // own: this player did it, and not a friend
    if (event.kind === 'sip') {
      const gulps = sound.playSound('drink', { exact: true });
      if (own) game.gulps = gulps;
    }
    if (event.kind === 'spare' && own) {
      game.gulps?.gain.setTargetAtTime(0, game.gulps.context.currentTime, 0.03);
      game.gulps = null;
    }
    if (event.kind === 'healed') {
      sound.playSound('heal', { exact: true });
      view.spark('heal', fighter, fighter);
    }
    if (event.kind === 'portal') {
      for (const [after, name, pitch, loud] of OPENS) soon(after, name, { pitch, loud });
      view.rumble(0.7, 1.2);
    }
    if (event.kind === 'through') {
      input.locked = false;
      for (const [after, name, pitch, loud] of AWAY)
        for (let number = 0; number < game.sim.crew.length; number++)
          sounded(after + number * TELEPORT_TIMES.each, name, { pitch: pitch * (1 + 0.06 * number), loud, exact: true });
    }
    if (event.kind === 'bonk') {
      sound.playSound('bonk', { loud: 1.25 });
      soon(0.35, 'heal', { pitch: 1.25, loud: 0.8, exact: true });
      view.bonk(event.vs);
      view.bump(event.vs === game.me ? 1.2 : own ? 0.7 : 0.3);
      if (event.vs === game.me) getUi().shout(`You’re back up|${game.nameOf(event.by)} brought you back`, 2.2);
    }
    if (event.kind === 'open') sound.playSound(chestLookOf(game.sim.stock[event.chest].spot, game.sim.road).sound, { exact: true });
    if (event.kind === 'found') {
      view.spark('heal', fighter, fighter);
      if (event.boon && own) {
        sound.playSound('swing', { pitch: 1.4, loud: 0.6 });
        game.fight.tookGift();
        getUi().shout(
          foundText(event.what, action => getUi().key(action), game.sim),
          game.fight.giftShout,
        );
      }
    }
    if (event.kind === 'boon' && own) sound.playSound('fall', { pitch: 1.5, loud: 0.6 });
    if (event.kind === 'lever') {
      sound.playSound('woodblock', { pitch: 0.6, loud: 1.2 });
      sound.playSound('crack', { pitch: 0.7, loud: 0.8 });
      view.bump(own ? 0.8 : 0);
      if (event.bridge) for (let i = 1; i < 9; i++) soon(i * 0.55, 'crack', { pitch: 0.5 + 0.04 * (i % 3), loud: 0.35 });
    }
    // Kingsbell Road: the drawbridge comes down, the castle's doors groan and give way step by step, and Sir Brightmane is beaten.
    if (event.kind === 'thump') {
      sound.playSound('slam', { pitch: 0.6, loud: 1.2 });
      sound.playSound('woodblock', { pitch: 0.4 });
      view.bump(1.2);
    }
    if (event.kind === 'shuts') {
      soon(0.1, 'crack', { pitch: 0.45, loud: 0.7 });
      soon(1.45, 'slam', { pitch: 0.5, loud: 1.1 });
      soon(1.5, 'woodblock', { pitch: 0.35, loud: 1 });
    }
    if (event.kind === 'doors') {
      for (const [after, name, pitch, loud] of game.land.walks ? GATE : DOORS) soon(after, name, { pitch, loud });
      view.rumble(0.5, game.land.walks ? 6 : 9);
      if (own) {
        input.locked = false;
        input.yaw = Math.PI / 2;
        input.pitch = 0.1;
      }
    }
    if (event.kind === 'crown') {
      input.locked = false;
      input.yaw = Math.PI / 2;
      for (const [after, name, pitch, loud] of [CROWN, CROWN2, CROWN3][event.again || 0]) soon(after, name, { pitch, loud });
    }
    if (event.kind === 'act') {
      view.snap = true;
      input.clear();
      if (event.act === 1) {
        input.yaw = game.me === event.by ? -Math.PI / 2 : Math.PI / 2;
        input.pitch = -0.1;
      }
      if (event.act === 2) {
        for (const after of [0, 1, 2]) soon(after, 'count', { exact: true, loud: 1 });
        soon(3, 'go', { exact: true, loud: 1 });
      }
    }
    if (event.kind === 'roar') {
      sound.playSound('roar', { exact: true, pitch: [1.05, 0.9, 1.18, 0.98][game.sim.playerAt?.(event.by)] || 1 });
      view.bump(1.3);
    }
    if (['descend', 'loot', 'haul', 'drops'].includes(event.kind))
      for (const [after, name, pitch, loud] of REAPS[event.kind]) soon(after, name, { pitch, loud });
    if (event.kind === 'vow') sound.playSound(event.vow === 1 ? 'raise' : 'step', { loud: 0.8 });
    if (event.kind === 'freed') {
      view.bump(1.2);
      setTimeout(() => {
        if (!sound.hasMusicEnding()) sound.playSound('matchwon', { exact: true });
      }, 700);
    }
    if (event.kind === 'raise') sound.playSound('swing', { pitch: 1.5, loud: 0.4 });
    if (event.kind === 'blast') {
      sound.playSound('shotgun');
      sound.hushCrowd();
      if (own && !game.sim.god)
        cues.push({ at: state.fightTime + 0.55, by: event.by, gun: true, name: 'reload', o: { exact: true, loud: 0.7 } });
      view.blast(event.by, fighter, !!game.sim.god);
      view.bump(own ? 2.1 : 0.7 * sound.volume.near, own ? 1.6 : 0);
    }
    if (event.kind === 'souls' && own) {
      showSoulsGained(event.amount);
      sound.playSound('menuselect', { pitch: 1.35, exact: true });
    }
    if (event.kind === 'level' && own) {
      sound.playSound('heal', { pitch: 1.45, exact: true });
      getUi().grew(event.stat);
    }
    if (event.kind === 'click' && own) {
      sound.playSound('dry', { exact: true });
      getUi().empty(event.what);
    }
    if (event.kind === 'dry' && own) getUi().toast(event.full ? 'You’re at full health.' : 'No healing pots left.');
    if (event.kind === 'hit' && event.by && state.fighters[event.by].state === 'dead') sound.playSound('fall');
    if (event.kind === 'load') {
      sound.playSound('step', { loud: 1.6 });
      if (own) {
        input.locked = false;
        input.yaw = Math.PI / 2;
        input.pitch = 0.1;
      }
    }
    if (event.kind === 'fire') {
      if (game.land.ride === 'catapult') {
        sound.playSound('swing', { pitch: 0.45, loud: 1.6 });
        sound.playSound('woodblock', { pitch: 0.45, loud: 1.4 });
      } else {
        sound.playSound('smash', { pitch: 0.6, loud: 1.3 });
        sound.playSound('slam', { pitch: 0.5, loud: 1.3 });
      }
      view.fired = 0;
      view.bump(own ? 2.4 : sound.volume.near, +own);
      if (own) input.pitch = -0.2;
    }
    if (event.kind === 'sink') {
      if (event.sea) {
        sound.playSound('splash');
        view.splash(event.by, fighter.x, fighter.z);
      }
    }
    if (event.kind === 'back' && own) {
      view.snap = true;
    }
    if (event.kind === 'land' && event.hard) {
      sound.playSound('slam', { pitch: 1.2, loud: 0.7 });
      view.puff(event.by, fighter.weapon);
      view.bump(own ? 0.9 : 0, own ? 1.1 : 0);
    }
    if (event.kind === 'touchdown') {
      sound.playSound('slam', { pitch: 0.8 });
      view.thud(event.by, fighter.weapon);
      view.bump(own ? 1.6 : 0.5 * sound.volume.near, +own);
      if (own) game.front();
    }
  };
  const happened = event => {
    game.fight.countResult(event);
    if (!game.fight.hearsByDistance || event.by === game.me || event.vs === game.me) getUi().insp.add(event);
    const state = game.sim.state;
    // big: a giant is part of this. gi: which fighter he is. rules: the ones he fights by.
    const gi = game.fight.giantIn(event),
      big = !!state.fighters[gi]?.isBoss,
      rules = big ? game.fight.rulesOf(gi) : game.sim,
      apart = big ? Math.hypot(state.fighters[gi].x - state.fighters[game.me].x, state.fighters[gi].z - state.fighters[game.me].z) : 0;
    // What happens between a friend and somebody else is quieter the further away it is.
    if (big) view.giantOf[gi]?.happened(game.fight.asGiantSees(event, gi));
    if (game.fight.hearsByDistance) {
      const far = [event.by, event.vs]
          .filter(i => state.fighters[i])
          .map(i =>
            i === game.me
              ? 0
              : Math.hypot(state.fighters[i].x - state.fighters[game.me].x, state.fighters[i].z - state.fighters[game.me].z),
          ),
        distance = ['ko', 'round', 'portal', 'through'].includes(event.kind) ? 0 : Math.min(...far, 99),
        reach = event.kind === 'fire' ? 90 : event.kind === 'blast' ? 45 : 22;
      if (distance >= reach) return;
      sound.volume.near = Math.min(1, 1.25 * (1 - distance / reach));
    }
    try {
      if (game.fight.hasWorldSound(event.kind)) onIsland(event);
      sounds(event, state, gi, big, rules, apart);
    } finally {
      sound.volume.near = 1;
    }
  };
  const sounds = (event, state, gi, big, rules, apart) => {
    const sides = game.fight.sidesOf(event, big),
      { other } = sides,
      firstFighter = state.fighters[sides.first],
      secondFighter = state.fighters[sides.second],
      mine = event.by === game.me,
      // other: whoever this happened with. near: false when it is between two others
      near = !game.fight.hasSeveral || mine || other === game.me;
    const span = Math.hypot(firstFighter.x - secondFighter.x, firstFighter.z - secondFighter.z);
    const moveOf = (by, move) => WEAPON_STATS[state.fighters[by].weapon].M[move],
      pitch = (by, move) =>
        state.fighters[by].isBoss
          ? (big && rules.kit?.pitch) || 0.62
          : // slower weapons sound deeper
            Math.min(1.15, Math.max(0.8, 0.4 / moveOf(by, 'slash1').hit)) * (moveOf(by, move)?.heavy ? 0.88 : 1);
    const own = (holder, kind) => holder.armed && WEAPON_STATS[holder.weapon].sounds?.[kind],
      // a wooden weapon sounds of wood, also against metal
      meets = (kind, by, on) => own(by, kind) || (kind !== 'hit' && own(on, kind)) || kind;
    // A swing is heard just before it can hit, so its sound waits, and stays silent if the swing is stopped or turns into the charged
    // attack.
    const later = (name, after, how) => {
      if (after != null)
        cues.push({
          at: state.fightTime + after,
          by: event.by,
          move: event.move,
          name,
          o: { ...how, loud: (how?.loud ?? 1) * sound.volume.near },
        });
    };
    const at = state.fighters[event.by],
      thrown = event.move === 'throw',
      punch = event.move?.startsWith('punch');
    if (
      event.kind === 'swing' &&
      !thrown &&
      !moveOf(event.by, event.move)?.turns &&
      !(big && event.by === gi && (rules.kit.M[event.move]?.calls || rules.kit.mute?.includes(event.move)))
    ) {
      const attack = moveOf(event.by, event.move);
      later(
        'swing',
        (attack.ahead ?? attack.hit) / attackPace(at) - 0.1 - event.since,
        punch ? { pitch: 1.35, loud: 0.5 } : { pitch: pitch(event.by, event.move) },
      );
    }
    // Once for each time round, the last one the loudest.
    if (event.kind === 'whirl') {
      sound.playSound('swing', { pitch: pitch(event.by, event.move) * (0.92 + 0.1 * event.turn), loud: 1.15 + 0.15 * event.turn });
      if (mine) view.bump(0.35);
    }
    const kit = big && rules.kit,
      his = kit && event.by === gi && kit.M[event.move];
    if (event.kind === 'swing' && his) {
      for (const hit of his.calls ? [] : his.hits.slice(1).filter(hit => !solo(kit, event.move, hit.at)))
        later('swing', hit.at / attackPace(at) - 0.1, { pitch: kit.pitch || 0.62 });
      {
        const attack = moveOf(event.by, event.move);
        if (attack?.red || attack?.yellow)
          later(
            'charged',
            (his.alarm ?? his.hits[0].at) / attackPace(at) - (attack.yellow ? warningLead(attack, attackPace(at)).begins : 0.4),
            {
              pitch: 0.8,
            },
          );
      }
      for (const [name, when] of kit.sounds?.[event.move] || []) later(name, when / attackPace(at), { exact: true });
    }
    if (event.kind === 'ignite') {
      sound.playSound('go', { pitch: 0.6 });
      view.bump(1.2);
      if (kit.sounds?.ignite) sound.playSound(kit.sounds.ignite, { exact: true });
    }
    // The shockwave of his rage, louder and harder the nearer he is.
    if (event.kind === 'ignite')
      cues.push({
        at: state.fightTime + Math.max(0, kit.clips.ignite.burst - 0.4),
        by: event.by,
        move: '',
        name: 'charged',
        o: { pitch: 0.8, loud: sound.volume.near },
      });
    if (event.kind === 'shock') {
      const close = Math.max(0.3, 1 - apart / 16);
      sound.playSound('slam', { pitch: 0.5, loud: 1.4 * close });
      sound.playSound('smash', { pitch: 0.55, loud: 1.1 * close });
      view.rumble(2.6 * close, 1.6);
    }
    if (event.kind === 'tremor') {
      view.rumble(event.burst ? 2.6 : 3.2, 1.4);
    }
    if (event.kind === 'lance') view.bump(0.7);
    if (event.kind === 'wave') view.bump(0.25);
    if (event.kind === 'mark') {
      const giant = state.fighters[gi],
        loud = Math.min(1, Math.sqrt(giant.strikeInterval / 0.5));
      sound.playSound(kit.cries?.mark || 'skymark', { exact: true, loud: 0.8 * loud });
      later(kit.cries?.falls || 'skystrike', kit.M[event.move].falls - 0.2, { pitch: 0.94 + 0.03 * (event.spear % 3), loud });
    }
    if (event.kind === 'strike') {
      const giant = state.fighters[gi],
        me = state.fighters[game.me];
      let nearest = 99;
      for (let index = 0; index < giant.strikeSpots.length; index += 3)
        if (giant.strikeSpots[index] === event.spear)
          nearest = Math.min(nearest, Math.hypot(me.x - giant.strikeSpots[index + 1], me.z - giant.strikeSpots[index + 2]));
      view.bump(1.3 * Math.max(0.15, 1 - nearest / 8), 0.6);
    }
    if (event.kind === 'heal') view.bump(1.4 * Math.max(0.25, 1 - apart / 14), 1);
    // The orc's thrown axe is louder the nearer it is.
    if (['hurl', 'whirr', 'bounce', 'caught'].includes(event.kind)) {
      const giant = state.fighters[gi],
        axe = giant.axeTime >= 0 ? rules.axeAt(giant, giant.axeTime) : giant,
        close = Math.max(0.2, 1 - Math.hypot(axe.x - state.fighters[game.me].x, axe.z - state.fighters[game.me].z) / 18);
      if (event.kind === 'hurl') sound.playSound('swing', { pitch: 0.5, loud: 1.4 });
      else
        sound.playSound(event.kind, {
          exact: event.kind !== 'whirr',
          loud: event.kind === 'whirr' ? 0.9 * close * close + 0.1 : Math.max(0.5, close),
        });
      if (event.kind === 'bounce') view.bump(1.3 * close, 0.6);
      if (event.kind === 'caught') view.bump(0.4 * close);
    }
    // The Troll's spear: when it leaves his hand, and when it strikes the ground or the edge of the floor.
    // The Archer's bow has sounds of its own. The Wizard's bolt of fire instead roars when it leaves the staff, and bursts wherever it
    // ends.
    // A kit can say itself how something of his sounds: a list of [name, how].
    const tells =
      kit?.tells?.(event, at, state.fighters[game.me], other === game.me || mine) ||
      effectSound(event, state.fighters[game.me], other === game.me || mine);
    for (const [name, how] of tells || []) sound.playSound(name, how);
    const fire = !!kit?.fire,
      cries = { out: 'firebolt', ends: 'fireburst', ...kit?.cries },
      shoots = kit?.shoots,
      burns = fire && event.move === kit.fire && ['hit', 'block', 'parry'].includes(event.kind);
    if (event.kind === 'spear' && !tells)
      fire
        ? sound.playSound(cries.out)
        : shoots
          ? sound.playSound(shoots[at.move], { exact: true })
          : sound.playSound('swing', state.fighters[event.by]?.spearIsCharged ? { pitch: 0.66, loud: 1.6 } : { pitch: 0.85, loud: 1.2 });
    if (event.kind === 'stuck' && !tells) {
      const point = rules.point,
        me = state.fighters[game.me],
        close = Math.max(0.25, 1 - Math.hypot(point.x - me.x, point.z - me.z) / 14);
      fire
        ? sound.playSound(cries.ends, { loud: 0.8 * close })
        : shoots
          ? sound.playSound('arrowstick', { loud: close })
          : sound.playSound('woodblock', { pitch: 0.75, loud: 0.7 * close });
    }
    if (burns) sound.playSound(cries.ends);
    if (event.kind === 'burn' && kit && event.move !== kit.fire) {
      sound.playSound(cries.ends, { pitch: 1.35, loud: 0.35 });
      if (other === game.me || mine) view.bump(0.35);
    } // a stream that hurts again and again
    if (event.kind === 'grab') {
      sound.playSound('block', { pitch: 0.55, loud: 0.9 });
      view.bump(0.7);
    }
    if (event.kind === 'drop') sound.playSound('fall');
    if (event.kind === 'hit' && event.move === 'hold') view.rumble(kit?.hugs ? 0.55 : 1.1);
    if (event.kind === 'swing' && (event.move === 'jumpAttack' || event.move === 'spinAttack')) sound.playSound('charged');
    if (event.kind === 'swing' && !big && event.move === 'grab')
      later('charged', moveOf(event.by, 'grab').glint / attackPace(at) - event.since);
    if (event.kind === 'charge') {
      const attack = moveOf(event.by, event.move);
      later('charged', attack.hit / attackPace(at) - warningLead(attack, attackPace(at)).begins - FIGHT_RULES.tapHold);
      later('swing', attack.hit / attackPace(at) - 0.1 - FIGHT_RULES.tapHold, { pitch: pitch(event.by, event.move) });
    }
    // A throw is heard when the weapon leaves the hand, and again when it falls on the floor. If it is stopped before that, it makes no
    // sound.
    if (event.kind === 'release') {
      const spins = THROW_RULES[at.weapon]?.spin;
      sound.playSound('swing', { pitch: pitch(event.by, 'thrust') * 0.9, loud: 1.2 });
      sound.hushCrowd();
      air[event.by] = sound.playSound(spins ? 'throwspin' : 'throwspear', {
        pitch: (spins ? spins / 3.9 : 1) * (1 + 0.2 * at.flyPower),
        loud: 0.8 + 0.4 * at.flyPower,
      });
    }
    if (event.kind === 'bonk') {
      sound.fadeOut(air[event.by]);
      air[event.by] = null;
    }
    if (thrown && ['hit', 'block', 'parry', 'miss'].includes(event.kind)) {
      const thrower = event.kind === 'miss' ? event.by : other;
      sound.fadeOut(air[thrower]);
      air[thrower] = null;
    } // the whoosh of its flight ends where the flight does
    if (thrown && ['hit', 'block', 'parry', 'miss'].includes(event.kind) && !(event.kind === 'hit' && state.fighters[other].stuckIn))
      cues.push({
        at: state.fightTime + (event.kind === 'miss' && at.landingY <= 0.2 ? THROW_RULES.stick.in : THROW_RULES.fall),
        by: event.kind === 'miss' ? event.by : other,
        drop: true,
        name: 'knifestick',
        o: { pitch: 0.62, loud: 0.9 * sound.volume.near },
      }); // it sticks in the floor, unless it stays in whom it killed
    if (event.kind === 'pickup') sound.playSound('swing', { pitch: 1.4, loud: 0.35 });
    if (event.kind === 'return') sound.playSound('swing', { pitch: 1.7, loud: 0.3 });
    if (event.kind === 'hit' && event.head) {
      sound.playSound('critical', { pitch: 1.35, loud: 0.55 });
      view.bump(0.5);
      if (near) view.headshot(at.x, view.floor(at.x, at.z) + heightOf(at) + 0.87 * (at.isBoss ? game.sim.tall(at) : 1.9), at.z);
    }
    if (['dash', 'roll', 'jump'].includes(event.kind)) sound.playSound('swing', { pitch: 1.2, loud: 0.45 });
    if (event.kind === 'land') sound.playSound('step', { loud: 1.6 });
    // A thrown weapon sparks where it struck, not halfway to the thrower.
    if (['hit', 'block', 'parry', 'break'].includes(event.kind)) {
      const leap = event.move === 'jumpAttack',
        sure = event.move === 'critical',
        floored = !big && event.move === 'hold';
      if (floored) view.thud(event.by, 'quillblade');
      if (!(big && other === gi && solo(kit, event.move, state.fighters[gi].stateTime)))
        sound.playSound(
          floored
            ? 'slam'
            : event.kind === 'hit' && leap
              ? 'smash'
              : event.kind === 'hit' && sure
                ? 'critical'
                : burns
                  ? event.kind
                  : meets(event.kind, state.fighters[other], at),
          !sure && (event.kind === 'hit' || event.kind === 'block')
            ? punch
              ? { pitch: 1.25, loud: 0.6 }
              : { pitch: pitch(other, event.move) }
            : { exact: true },
        );
      if (big) {
        const by = event.by === gi,
          direction = Math.atan2(secondFighter.x - firstFighter.x, secondFighter.z - firstFighter.z),
          reach = by ? Math.max(0.6, span - rules.spec.radius) : 0.35,
          place = { x: firstFighter.x + Math.sin(direction) * reach, z: firstFighter.z + Math.cos(direction) * reach };
        view.spark(event.kind, place, place, event.kind === 'hit' && (sure ? 2 : leap || event.heavy ? 1 : 0));
      } else if (thrown || span > 3) {
        const by = state.fighters[other],
          direction = thrown ? by.flyAngle : Math.atan2(at.x - by.x, at.z - by.z);
        view.spark(event.kind, at, { x: at.x - Math.sin(direction) * 0.7, z: at.z - Math.cos(direction) * 0.7 });
      } else view.spark(event.kind, firstFighter, secondFighter, event.kind === 'hit' && (sure ? 2 : leap ? 1 : 0));
      if (event.kind === 'hit' && (leap || sure)) near && jar(sure ? 'critical' : 'jumpHit', mine);
      else
        view.bump(
          { hit: event.heavy ? 1.6 : punch ? 0.4 : 0.9, block: 0.35, parry: 0.8, break: 1.5 }[event.kind] *
            (mine && event.kind !== 'parry' ? 0.6 : 1) *
            (near ? 1 : 0.35),
        );
    }
    // The weapon on the floor after a jump attack, or after the axe's critical strike. The other player feels the first only from close by.
    if (event.kind === 'slam' && his) {
      sound.playSound('slam', { pitch: 0.7 });
      const round = !!his.hits.at(-1).ring;
      view.quake(round, gi);
      view.bump((round ? 2.2 : 1.2) * Math.max(0.25, 1 - apart / 14), round ? 1.5 : 0.7);
    } else if (event.kind === 'slam') {
      const leap = event.move === 'jumpAttack';
      sound.playSound('slam', { pitch: pitch(event.by, 'slash1') });
      view.puff(event.by, state.fighters[event.by].weapon);
      if (leap && (mine || game.fight.distanceTo(event.by) <= IMPACT.slamRange)) jar('slam', !mine);
    }
    if (event.kind === 'pull' && near) jar('pull', !mine);
    if (event.kind === 'ko') {
      sound.playSound('fall');
      if (event.by >= 0) {
        const what =
          (state.phase === 'over' || state.roundsWon[event.side ?? event.by] >= game.sim.goal ? 'match' : 'round') +
          (game.fight.isWonBy(event) ? 'won' : 'lost');
        const crowded = !!(ARENA_FLOORS[state.map].walls || ARENA_FLOORS[state.map].crowd);
        setTimeout(
          () => {
            if (!sound.hasMusicEnding()) sound.playSound(what, { exact: true, loud: crowded ? 1.4 : 1 });
          },
          crowded ? 1800 : 700,
        );
      }
    }
    if (event.kind === 'go') sound.playSound('go', { exact: true });
    view.mood.cheer(
      {
        go: CHEER_LEVELS.start,
        hit: event.move === 'critical' ? CHEER_LEVELS.break : event.heavy ? CHEER_LEVELS.heavy : CHEER_LEVELS.hit,
        parry: CHEER_LEVELS.parry,
        break: CHEER_LEVELS.break,
        ko: CHEER_LEVELS.win,
      }[event.kind] || 0,
    );
    const loudly = {
      go: [2, { loud: 0.6, after: 0 }],
      hit: event.move === 'critical' ? [3, { loud: 0.8 }] : [event.heavy ? 2 : 1],
      parry: [2],
      break: [3, { loud: 0.7 }],
      ko: [3, { after: 0.15, rank: 4 }],
    }[event.kind];
    if (loudly) sound.playCheer(...loudly);
    if (event.kind === 'parry') sound.hushCrowd();
    if (event.kind === 'map' && game.mode === 'net') {
      getUi().close();
      getUi().toast(game.me ? `The host changed the map to ${ARENA_CHOICES[state.map][0]}.` : `Now on ${ARENA_CHOICES[state.map][0]}.`);
    }
    const first = state.roundsWon.every(wins => !wins);
    if (event.kind === 'round' && game.fight.isOwnRound(event)) {
      game.fight.startRound(first);
      game.front();
      input.foe = game.gripped = -1;
    }
    if (event.kind === 'round' && game.mode === 'net' && (game.again || (game.fight.hasRounds && getUi().path[0] === 'main' && first))) {
      game.again = false;
      if (getUi().open) getUi().close();
    }
  };
  // What is heard while somebody pushes the castle's doors open: seconds after their hands are on them, the sound, how high and how loud.
  const DOORS = [
      [0.1, 'woodblock', 0.45, 0.9],
      [0.8, 'crack', 0.45, 0.7],
      [1.5, 'crack', 0.5, 0.8],
      ...[...Array(5)].flatMap((unused, i) => [
        [2.3 + i * 1.4, 'crack', 0.42 + 0.03 * (i % 2), 0.8],
        [2.5 + i * 1.4, 'slam', 0.45, 0.35],
      ]),
      [9.4, 'woodblock', 0.35, 1.1],
      [13.6, 'slam', 0.5, 1],
    ],
    GATE = [
      [0.1, 'woodblock', 0.5, 0.9],
      [0.6, 'crack', 0.48, 0.7],
      [1.1, 'crack', 0.52, 0.8],
      ...[...Array(4)].flatMap((unused, i) => [
        [1.6 + i * 1.1, 'crack', 0.45 + 0.03 * (i % 2), 0.8],
        [1.8 + i * 1.1, 'slam', 0.48, 0.35],
      ]),
      [6.1, 'woodblock', 0.38, 1.1],
      [8.9, 'slam', 0.52, 1],
    ]; // the same for the great gate of the Shogun
  // And while they take the throne, by throne.js: steps, the stab, the throw, the crown on the floor, and the seat.
  const CROWN = [
      [0.25, 'step', 1, 1],
      [0.65, 'step', 1, 1],
      [1.05, 'step', 1, 1],
      [1.88, 'swing', 0.9, 1.2],
      [2.05, 'critical', 1, 1.1],
      [3.0, 'swing', 1.3, 0.6],
      [3.52, 'woodblock', 1.9, 0.6],
      [3.8, 'step', 0.8, 1],
      [4.2, 'swing', 0.6, 1.4],
      [4.92, 'smash', 0.8, 1],
      [4.96, 'fall', 1, 0.9],
      [5.55, 'woodblock', 2.2, 0.5],
      [5.9, 'step', 1, 1],
      [6.25, 'step', 1, 1],
      [6.55, 'step', 1, 1],
      [7.55, 'slam', 0.55, 0.8],
    ],
    // The winner walks up and takes the crown off the empty throne, or wears it already. The first player steps down, the winner takes the
    // crown off the floor and drags somebody.
    CROWN2 = [
      ...[0.2, 0.55, 0.9, 1.25, 1.6, 1.95, 2.3, 2.65, 2.95].map(time => [time, 'step', 1, 1]),
      [3.62, 'woodblock', 1.9, 0.6],
      ...CROWN.filter(([time]) => time > 5.1),
    ],
    CROWN3 = [
      ...[0.2, 0.55, 0.9, 1.25, 1.6, 1.95, 2.3].map(time => [time, 'step', 1, 1]),
      ...CROWN.filter(([time]) => time > 5.7).map(([time, ...rest]) => [time - 3.1, ...rest]),
    ],
    REAPS = {
      descend: [[0.5, 'woodblock', 0.7, 0.4], ...[1.2, 1.55, 1.9, 2.25, 2.6, 2.95, 3.3, 3.65, 4].map(time => [time, 'step', 0.95, 1.1])],
      loot: [...[0.2, 0.5, 0.8, 1.1].map(time => [time, 'step', 1, 1]), [1.87, 'woodblock', 1.9, 0.6], [3.42, 'woodblock', 2.2, 0.5]],
      haul: [
        ...[0.1, 0.55, 1, 1.45, 1.9, 2.35, 2.8, 3.25, 3.7].flatMap((time, i) => [
          [time, 'step', 0.85, 1],
          [time + 0.05, 'swing', 0.38 + 0.03 * (i % 2), 0.5],
        ]),
      ],
      drops: [[0.12, 'fall', 0.8, 0.7]],
    };
  // The portal: stones come out of the ground and into place, and then it lights up. AWAY: one player is taken away in the light.
  const OPENS = [
      [0.0, 'crack', 0.45, 0.9],
      [0.12, 'slam', 0.45, 0.7],
      ...[...Array(6)].map((unused, i) => [0.35 + i * 0.13, 'woodblock', 0.42 + 0.05 * i, 0.7]),
      [1.0, 'swing', 0.45, 1.3],
      [1.35, 'heal', 0.6, 1.2],
    ],
    AWAY = [
      [0, 'heal', 0.75, 0.9],
      [0.25, 'swing', 0.55, 0.9],
      [0.72, 'swing', 1.7, 0.9],
      [0.9, 'menuselect', 1.9, 0.5],
    ];
  const sounded = (after, name, how) => {
    const loud = how.loud;
    setTimeout(() => sound.playSound(name, { ...how, loud }), after * 1000);
  }; // by the clock on the wall, because the fight's own stands still at the end of a map
  const soon = (after, name, how) =>
    cues.push({ at: game.sim.state.fightTime + after, gun: true, name, o: { ...how, loud: how.loud * sound.volume.near } });
  const air = {}; // the whoosh of each fighter's thrown weapon while it flies
  let cues = [],
    beat = 0,
    burning = false;

  // Once per picture or timer step: sounds that go on or are due now, and the music of the place.
  const update = () => {
    const state = game.sim.state,
      [fire, since] = game.mode === 'title' ? [0, 0] : eruptionAt(state.fighters[game.fight.giant]);
    if (fire && !burning && since < 0.5) {
      sound.playEruption();
      view.rumble(2.8, 1.6);
    }
    burning = !!fire;
    sound.playBurning(burning && state.phase === 'fight', getUi().open);
    const tune = game.mode === 'title' ? null : game.fight.tune;
    sound.playMusic(game.left ? null : tune, getUi().open);
    sound.playCrowd(game.mode === 'title' ? '' : game.fight.crowdPlace, view.mood.level, getUi().open, MUSIC_PIECES[tune?.piece]?.crowd);
    const here = game.mode !== 'title' && !game.left && state.fighters[game.me],
      place = here ? game.fight.surroundings : null;
    sound.place(place?.id ?? '', place ? { x: here.x, z: here.z, yaw: input.yaw } : null, {
      noticed: !!place?.hasNoticed,
      boss: !!place && (!!tune || place.isAtTop),
      quiet: getUi().open,
    });
    if (game.mode !== 'title') {
      const count = state.phase === 'count' ? Math.ceil((FIGHT_RULES.count - state.phaseTime) / (FIGHT_RULES.count / 3)) : 0;
      if (count && count !== beat) sound.playSound('count', { exact: true });
      beat = count;
      cues = cues.filter(cue => {
        if (cue.at > state.fightTime + 15 || state.phase !== 'fight') return false;
        if (state.fightTime < cue.at) return true;
        const by = state.fighters[cue.by];
        if (cue.gun) sound.playSound(cue.name, cue.o);
        else if (cue.drop) {
          if (!by.armed) sound.playSound(cue.name, cue.o);
        } else if (by.move === cue.move) {
          sound.playSound(cue.name, cue.o);
          sound.hushCrowd();
        }
        return false;
      });
    }
  };
  return {
    happened,
    update,
    forget() {
      cues = [];
    },
  }; // forget: what was still to be heard, when a lesson begins anew
}
