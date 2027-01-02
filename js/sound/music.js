// Boss fight music: phase 1 loops until the boss loses half his health; then a build-up that fits after any moment of it, and phase 2 loops
// until the end.
// Everything is timed on the audio clock, so a busy picture can't make it stumble. Only for the ears: it never touches the fight.
// The music is our own. How it was made is in the project's files (music/source); it is played on CC0 recordings of single notes by
// Versilian Studios (VSCO 2 CE, VCSL).
import { KITS_BY_WEAPON } from '../definitions/registry.js';

// A boss's kit says which piece is his (music, see boss.js). One without has none.
// loops: length of phase 1 and 2 in seconds, as beats * 60 / beats per minute. rage: how long the boss's rage takes. lead: when phase 1
// begins after the intro. again: where phase 1 may begin on another try, in seconds. loud: how loud it is played, if not 1. crowd: how loud
// the arena's crowd is in his fight, if not 1.
export const MUSIC_PIECES = {
  toast: { loops: [(24 * 240) / 112, (32 * 240) / 132], lead: (8 * 60) / 112, rage: 2.4, again: [0, (16 * 240) / 112] },
  brightmane: { loops: [(20 * 240) / 96, (24 * 240) / 108], lead: (8 * 60) / 96, rage: 2.4, again: [0, (4 * 240) / 96] },
  chop: {
    loops: [(20 * 240) / 104, (28 * 240) / 122],
    lead: (8 * 60) / 104,
    rage: 2.4,
    again: [0, (8 * 240) / 104],
    loud: 1.6,
    crowd: 0.45,
  },
  shogun: { loops: [(20 * 240) / 96, (32 * 240) / 144], lead: (8 * 60) / 96, rage: 3.9, again: [0, 10] },
  witch: { loops: [(32 * 180) / 112, (270 * 60) / 304], lead: (9 * 60) / 112, rage: 2.4, again: [0, (24 * 60) / 112] },
};

const FILES = ['intro', 'p1', 'rise', 'p2', 'win', 'lose'];
const LOOP_MARGIN = 0.5; // each loop file has half a second of its other end on both sides
const OPEN_FILTER = 20000; // hertz: everything can be heard

export function createBossMusic(ctx, out, folder) {
  const bank = {};
  let current = null; // what is on: { phase, playing, main, buffers }. phase: 0 while it loads, 1, 2, and 3 for the last chord
  let pieceName = '';
  const filter = ctx.createBiquadFilter();
  const calm = ctx.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = OPEN_FILTER;
  filter.connect(calm).connect(out);

  const loadFile = async (name, file) => {
    const response = await fetch(new URL(`${name}-${file}.mp3`, folder));
    if (!response.ok) throw Error(file);
    return [file, await ctx.decodeAudioData(await response.arrayBuffer())];
  };
  const load = name =>
    (bank[name] ??= Promise.all(FILES.map(file => loadFile(name, file)))
      .then(Object.fromEntries)
      .catch(error => {
        delete bank[name];
        throw error;
      }));

  // loop: its length in seconds, if it is one. from: where in it to begin. riseSeconds: how long it takes to full volume.
  const startSound = (buffer, startsAt, { loop, from = 0, riseSeconds = 0 } = {}) => {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    if (loop) {
      source.loop = true;
      source.loopStart = LOOP_MARGIN;
      source.loopEnd = LOOP_MARGIN + loop;
    }
    if (riseSeconds) {
      gain.gain.setValueAtTime(0, startsAt);
      gain.gain.linearRampToValueAtTime(1, startsAt + riseSeconds);
    }
    source.connect(gain).connect(filter);
    source.start(startsAt, (loop ? LOOP_MARGIN : 0) + from);
    return { source, gain, startsAt };
  };
  const fadeOut = ({ source, gain, startsAt }, time, fadeSeconds) => {
    gain.gain.cancelScheduledValues(time);
    if (startsAt > time) {
      source.stop();
      return;
    }
    gain.gain.setTargetAtTime(0, time, fadeSeconds);
    source.stop(time + fadeSeconds * 7);
  };
  const fadeOutAll = (time, fadeSeconds) => {
    current?.playing.forEach(sound => fadeOut(sound, time, fadeSeconds));
  };

  return {
    load,
    async start(name, again = false) {
      pieceName = name;
      const started = (current = { phase: 0, playing: [] });
      const buffers = await load(name);
      if (current !== started) return;
      const now = ctx.currentTime + 0.05;
      const piece = MUSIC_PIECES[name];
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setValueAtTime(OPEN_FILTER, now);
      let from = 0;
      let startsAt = now;
      if (again) from = piece.again[Math.floor(Math.random() * piece.again.length)];
      else {
        started.playing.push(startSound(buffers.intro, now));
        startsAt = now + (piece.lead ?? buffers.intro.duration);
      }
      started.playing.push(startSound(buffers.p1, startsAt, { loop: piece.loops[0], from, riseSeconds: again ? 0.05 : 0 }));
      started.phase = 1;
      started.buffers = buffers;
    },
    // The boss is enraged. since: seconds of his rage already gone, when someone sees it late.
    rage(since = 0) {
      if (current?.phase !== 1) return;
      const now = ctx.currentTime + 0.02;
      const piece = MUSIC_PIECES[pieceName];
      const { buffers } = current;
      fadeOutAll(now, 0.12);
      current.playing = [];
      if (since < 0.4) current.playing.push(startSound(buffers.rise, now));
      current.playing.push(startSound(buffers.p2, now + Math.max(0, piece.rage - since), { loop: piece.loops[1] }));
      current.phase = 2;
    },
    end(won) {
      if (!current || current.phase > 2) return;
      if (!current.phase) {
        this.stop();
        return;
      }
      const now = ctx.currentTime + 0.02;
      if (won) fadeOutAll(now, 0.25);
      else {
        filter.frequency.setTargetAtTime(300, now, 0.4);
        fadeOutAll(now, 0.7);
      }
      // The last chord goes past the filter.
      const gain = ctx.createGain();
      const source = ctx.createBufferSource();
      source.buffer = current.buffers[won ? 'win' : 'lose'];
      source.connect(gain).connect(calm);
      source.start(now + (won ? 0 : 0.5));
      current = { phase: 3, playing: [{ source, gain, startsAt: now }], buffers: current.buffers };
    },
    stop(fadeSeconds = 0.2) {
      if (current) fadeOutAll(ctx.currentTime, fadeSeconds);
      current = null;
    },
    quiet(on) {
      calm.gain.setTargetAtTime((on ? 0.5 : 1) * (MUSIC_PIECES[pieceName]?.loud ?? 1), ctx.currentTime, 0.1);
    },
    get ending() {
      return current?.phase === 3;
    },
  };
}

// What should be heard now, from the state of the fight. null: nothing.
// hot: he is in his second phase, since when in seconds (99: long ago). over: '', 'won' or 'lost'. waits: he hasn't started yet. count: the
// countdown runs.
export function musicSceneOf(sim, island) {
  const state = sim.state;
  // tune: a level with more than one boss says itself whose music it is
  const bossNumber = island ? (sim.tune ?? (sim.atTop ? sim.giant : 0)) : 1;
  const boss = state.fighters[bossNumber];
  const piece = bossNumber && boss?.isBoss && KITS_BY_WEAPON[boss.weapon].music;
  if (!piece) return null;
  return {
    piece,
    hot: !!boss.enraged,
    since: boss.state === 'ignite' ? boss.stateTime : 99,
    over: island ? getLevelResult(sim, boss) : getFightResult(state),
    waits: !!island && !sim.after(bossNumber),
    count: state.phase === 'count',
  };
}

function getLevelResult(sim, boss) {
  if (boss.state === 'dead') return 'won';
  return sim.p.state === 'dead' ? 'lost' : '';
}

function getFightResult(state) {
  if (state.phase !== 'end' && state.phase !== 'over') return '';
  return state.winner === 0 ? 'won' : 'lost';
}

// Keeps a player (createBossMusic) in step with musicSceneOf(), called every frame. Online a fight can be wound back a little, so only a
// countdown takes
// phase 2 back to phase 1.
export function createMusicFollower(player) {
  let status = 'off'; // 'off', 'on' or 'over'
  let piece = '';
  let isHot = false;
  const tried = new Set();
  return heard => {
    if (!heard) {
      if (status !== 'off') player.stop();
      status = 'off';
      return;
    }
    if (heard.over) {
      if (status === 'on') player.end(heard.over === 'won');
      if (status !== 'off') status = 'over';
      return;
    }
    const isBackAtStart = isHot && !heard.hot && heard.count;
    if (status !== 'on' || piece !== heard.piece || isBackAtStart) {
      if (heard.waits) return;
      piece = heard.piece;
      isHot = false;
      status = 'on';
      Promise.resolve(player.start(piece, tried.has(piece))).catch(() => {});
      tried.add(piece);
    }
    if (heard.hot) {
      isHot = true;
      player.rage(heard.since);
    }
  };
}
