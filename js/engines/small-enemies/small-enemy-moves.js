// The clips of small enemies, who move on the fighters' own skeleton: the basic blows of their class of weapon and the fighters' own
// reactions, with their stance put in. Same format, bones and tools as the fighters' weapons in moves.js.
// An enemy's own file draws what is his alone, and hands everything to enlist.
import {
  BASICS,
  G as READY,
  HOLD,
  REACT,
  FINISH,
  EXTRA,
  MOVE_SETS,
  curve,
  prepare,
  hurt,
  mobility,
  TUCK,
} from '../../definitions/moves.js';
import { ASIDE } from '../../definitions/numbers.js';
import { VARIANTS, beat, blowsWith, timed } from '../../definitions/weapon-classes.js';
import { behind } from '../../rules/backstab.js';
import { FEET, free, from } from './key-poses.js';
import './blunt-blows.js';

// The combo of somebody with a weapon of a class (weapon-classes.js): the players' own clips with his stance put in at both ends, in the
// time of his variant. who: his entry in numbers.js.
// own: the moves that have a shape of their own, as { slash2:swing(…) } drawn in any time; the pose they begin with is put in here. hand:
// changes every key, for somebody who holds the weapon with one hand.
export const wield = (type, variant, who, { guard, own = {}, hand = key => key, fr = FEET.fr, fl = FEET.fl }) => {
  const combo = {};
  const classMoves = BASICS[VARIANTS[variant].of];
  let previous = null;
  for (const name of ['slash1', 'slash2', 'slash3']) {
    const { glint, ...move } = own[name] || classMoves[name];
    const end = move.keys.at(-1);
    const root = end.root;
    // A player's weapon has a key that its first blow shares with the charged one: it is left out.
    const isNeeded = index => own[name] || previous || index || !classMoves.thrust;
    const keys = move.keys
      .slice(1, -1)
      .filter((_, index) => isNeeded(index))
      .map(key => hand({ ...key }));
    const first = previous ? from(previous.keys, previous.chain) : { t: 0, root: 0, ...free, ...guard, fr, fl };
    const last = { t: move.total, root, ...free, ...guard, fr: [fr[0], 0, fr[2] + root], fl: [fl[0], 0, fl[2] + root] };
    previous = { ...move, keys: [first, ...keys, last] };
    const next = name === 'slash3' ? null : `${type}_slash${+name.at(-1) + 1}`;
    combo[name] = { ...timed(previous, beat(variant, name, who)), side: beat(variant, name).side, next };
  }
  return combo;
};

// The same for somebody whose blows are all drawn for him, because he moves unlike everybody else with such a weapon: they keep their shape
// and get the time of the class's moves. falls: the last one ends in a way of his own, so after the blow it keeps its pace.
export const attuned = (type, variant, who, attacks, falls) =>
  Object.fromEntries(
    blowsWith(variant).map((classMove, index, all) => {
      const name = 'slash' + (index + 1);
      const move = attacks[name];
      const times = beat(variant, classMove, who);
      const isLast = index === all.length - 1;
      const later = time => +(time + times.end - move.end).toFixed(4);
      const played =
        falls && isLast
          ? {
              ...timed({ ...move, guard: null, total: null }, { hit: times.hit, end: times.end }),
              guard: later(move.guard),
              total: later(move.total),
            }
          : timed(move, times);
      return [name, { ...played, move: classMove, side: times.side, next: isLast ? null : `${type}_slash${index + 2}` }];
    }),
  );

const isSame = (one, other) => one && other && one.every((value, index) => value === other[index]);
// One of the fighters' clips with another stance in place of theirs. patch: changes to single keys, by the clip's name and the key's time.
export const refit = (clip, id, guard, hold, patch) => ({
  ...clip,
  keys: clip.keys.map(key => {
    const changed = { ...key };
    const stance = isSame(key.g, READY.g) && isSame(key.d, READY.d) ? guard : isSame(key.g, HOLD.g) && isSame(key.d, HOLD.d) ? hold : null;
    if (stance) {
      const theirs = stance === guard ? READY : HOLD;
      for (const channel in stance) if (channel !== 'c' || isSame(key.c, theirs.c)) changed[channel] = stance[channel];
    }
    if (('g' in changed || 'lw' in changed) && !stance) changed.hs = guard.hs;
    return Object.assign(changed, patch[id]?.[key.t]);
  }),
});

const poseOf = clip => time => {
  const pose = {};
  for (const channel in clip.ch) {
    const track = clip.ch[channel];
    pose[channel] = Array.isArray(track[0][0]) ? track.map(axis => curve(axis, time)) : curve(track, time);
  }
  return pose;
};

// The fighters' dash in all directions, as far as a small enemy steps aside and with his own stance. A hand with a shield or a second
// weapon goes along with the body.
const stepsAside = guard => {
  const ownHand = ['l', 'ld', 'le', 'lw'].filter(channel => channel in guard);
  const steps = {};
  for (const [id, clip] of Object.entries(mobility(guard, TUCK, ASIDE))) {
    if (!id.startsWith('dash')) continue;
    const keys = clip.keys.map(key => {
      const changed = { ...key };
      for (const channel of ownHand) {
        changed[channel] = channel === 'l' ? guard.l.map((value, axis) => value + key.g[axis] - guard.g[axis]) : guard[channel];
      }
      return changed;
    });
    steps[id] = { ...clip, name: 'Step aside', keys };
  }
  return steps;
};

// Turns a set of clips into those of a weapon called type: the fighters' reactions and endings with its stance, unless it has its own, and
// all the ways of being hit.
export const enlist = (type, clips, { guard, hold, patch = {} }) => {
  for (const set of [REACT, FINISH]) for (const id in set) if (!(id in clips)) clips[id] = refit(set[id], id, guard, hold, patch);
  for (const id of ['parryL', 'parryR']) {
    if (!clips[id]) continue;
    prepare(clips[id]);
    clips[id] = hurt.giveWay(clips[id], poseOf(clips[id]));
  }
  Object.assign(clips, stepsAside(guard), hurt.hurtMoves(guard, 0.89));
  for (const id in clips) {
    prepare(clips[id]);
    EXTRA[type + '_' + id] = clips[id];
  }
  for (const by of ['sword', 'axe', 'spear']) {
    const strike = EXTRA[(by === 'sword' ? '' : by + '_') + 'critical'];
    const plain = clips[hurt.JOINED[by].clip];
    const struck = hurt.joinedClip(by, strike, poseOf(strike), plain, poseOf(plain));
    prepare(struck);
    EXTRA[type + '_struck_' + by] = struck;
  }
  MOVE_SETS[type] ??= { guard };
  behind(type);
};
