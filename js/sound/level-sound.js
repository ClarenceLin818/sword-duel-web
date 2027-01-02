// What a level sounds like where the player stands: loops that belong to a place, single sounds from somewhere near, and a short phrase of
// music now and then. Only for the ears: it never touches the fight. Files are in sounds/level.
// Asked for by Clarence, 29 Dec 2026: every part of a level has its own background sound, and four to six short phrases that play at
// moments and stop when an enemy notices the player. Full music is only for bosses (music.js).
// No loop is a long breath of noise: Clarence heard one as the waves of the sea. What has a sound of its own (a bell, a crow) is never in a
// loop, but comes at odd times, so that nothing is heard to come round again.
// The plan of a level is in <level>-sound.js, which puts it into SOUND_PLANS when the level is fetched. loops: seconds: its length. at:
// places
// [x, z, near, far]: full within near metres, silent from far on. single: any one of files, every [least, most] seconds, heard in parts, or
// from: one place that it always comes from.
// parts: the first whose test fits is where the player is. phrases: which part has which.
import { SOUND_PLANS } from '../definitions/registry.js';
export { SOUND_PLANS };

// after: seconds in a new part before its phrase. rest: at least this long between any two phrases. again: before the same part has its
// phrase once more.
export const PHRASE_RULES = { after: [2, 5], rest: 20, again: [90, 180], fade: 0.35, loud: 1.15 };
const LOOP_MARGIN = 0.5; // each loop's file has half a second of its other end on both sides
const RETRY_SECONDS = 20;
const LONG_AGO = -99;

export const soundPartAt = (plan, x, z) => plan.parts.find(([, isInside]) => isInside(x, z))[0];

// How loud a loop is at a point, 0 to 1: that of its loudest place.
const getNearness = (loop, x, z) =>
  Math.max(
    ...loop.at.map(([placeX, placeZ, near, far]) => {
      const share = Math.min(1, Math.max(0, (far - Math.hypot(x - placeX, z - placeZ)) / (far - near)));
      return share * share;
    }),
  );
const pickBetween = ([least, most]) => least + Math.random() * (most - least);
const pickAny = list => list[Math.floor(Math.random() * list.length)];

// noise and tune: where the sounds and the phrases go. folder: a URL. rest: see PHRASE_RULES; a listening page may be less patient.
export function createLevelSound(ctx, noise, tune, folder, { rest = PHRASE_RULES.rest, onPhrase } = {}) {
  const bank = {};
  const output = ctx.createGain();
  let plan = null;
  let loops = {};
  let singlesDueAt = [];
  let part = '';
  let partsHeard = new Set(); // those whose phrase has been played
  let phraseDueAt = 0;
  let lastPhraseAt = LONG_AGO;
  let playing = null;
  output.connect(noise);

  // The buffer of a file, or nothing while it isn't here. What couldn't be loaded is asked for again a while later.
  const getBuffer = name => {
    const entry = (bank[name] ??= {});
    if (!entry.buffer && !(entry.retryAt > ctx.currentTime)) {
      entry.retryAt = ctx.currentTime + RETRY_SECONDS;
      fetch(new URL(name + '.mp3', folder))
        .then(response => {
          if (!response.ok) throw Error(name);
          return response.arrayBuffer();
        })
        .then(data => ctx.decodeAudioData(data))
        .then(buffer => {
          entry.buffer = buffer;
        })
        .catch(() => {});
    }
    return entry.buffer;
  };

  const playSingle = (name, loudness, pan = 0) => {
    const buffer = getBuffer(name);
    if (!buffer) return false;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 0.96 + Math.random() * 0.08;
    gain.gain.value = loudness;
    let last = gain;
    if (ctx.createStereoPanner) {
      last = ctx.createStereoPanner();
      last.pan.value = pan;
      gain.connect(last);
    }
    source.connect(gain);
    last.connect(output);
    source.start();
    return true;
  };

  const stopPhrase = (fadeSeconds = PHRASE_RULES.fade) => {
    if (!playing) return;
    const now = ctx.currentTime;
    const { source, gain } = playing;
    playing = null;
    gain.gain.setTargetAtTime(0, now, fadeSeconds);
    source.stop(now + fadeSeconds * 7);
    lastPhraseAt = now;
    onPhrase?.('');
  };

  const phrase = name => {
    const buffer = getBuffer('phrase-' + name);
    if (!buffer) return false;
    stopPhrase(0.15);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = PHRASE_RULES.loud;
    source.connect(gain).connect(tune);
    source.start();
    const started = (playing = { source, gain, name });
    source.onended = () => {
      if (playing === started) {
        playing = null;
        lastPhraseAt = ctx.currentTime;
        onPhrase?.('');
      }
    };
    onPhrase?.(name);
    return true;
  };

  const stop = () => {
    stopPhrase(0.1);
    const now = ctx.currentTime;
    for (const name in loops) {
      loops[name].gain.gain.setTargetAtTime(0, now, 0.2);
      loops[name].source.stop(now + 1.5);
    }
    loops = {};
    plan = null;
    part = '';
  };

  const startLoop = (name, seconds, now) => {
    const buffer = getBuffer('bed-' + name);
    if (!buffer) return null;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_MARGIN;
    source.loopEnd = LOOP_MARGIN + seconds;
    gain.gain.value = 0;
    source.connect(gain).connect(output);
    source.start(now, LOOP_MARGIN + Math.random() * seconds);
    return { source, gain, loudness: 0 };
  };

  const updateLoops = (me, now) => {
    for (const name in plan.loops) {
      const loopPlan = plan.loops[name];
      const loudness = loopPlan.loud * getNearness(loopPlan, me.x, me.z);
      if (!loops[name]) {
        if (!loudness) continue;
        const started = startLoop(name, loopPlan.seconds, now);
        if (!started) continue;
        loops[name] = started;
      }
      const loop = loops[name];
      if (Math.abs(loop.loudness - loudness) > 0.004 || (!loudness && loop.loudness)) {
        loop.loudness = loudness;
        loop.gain.gain.setTargetAtTime(loudness, now, 0.4);
      }
    }
  };

  const updateSingles = (me, now, currentPart) => {
    plan.singles.forEach((single, i) => {
      if (now < singlesDueAt[i]) return;
      singlesDueAt[i] = now + pickBetween(single.every);
      let loudness = single.loud;
      let pan = Math.random() * 1.4 - 0.7;
      if (single.from) {
        const dx = single.from[0] - me.x;
        const dz = single.from[1] - me.z;
        const distance = Math.hypot(dx, dz);
        const yaw = me.yaw || 0;
        loudness *= Math.max(0, 1 - distance / single.reach) ** 0.7;
        pan = distance < 1 ? 0 : (0.7 * (dz * Math.sin(yaw) - dx * Math.cos(yaw))) / distance;
      } else if (!single.parts.includes(currentPart)) {
        singlesDueAt[i] = now + Math.random() * single.every[0];
        return;
      }
      if (loudness > 0.01) playSingle(pickAny(single.files), loudness * (0.75 + Math.random() * 0.25), pan);
    });
  };

  const updatePhrase = (now, currentPart, noticed) => {
    if (currentPart !== part) {
      part = currentPart;
      phraseDueAt = now + pickBetween(partsHeard.has(part) ? PHRASE_RULES.again : PHRASE_RULES.after);
      if (plan.phrases[part]) getBuffer('phrase-' + plan.phrases[part]);
    }
    if (noticed) {
      stopPhrase();
      phraseDueAt = Math.max(phraseDueAt, now + 6);
      return;
    }
    if (!playing && plan.phrases[part] && now > phraseDueAt && now > lastPhraseAt + rest && phrase(plan.phrases[part])) {
      partsHeard.add(part);
      phraseDueAt = now + pickBetween(PHRASE_RULES.again);
    }
    if (playing) phraseDueAt = Math.max(phraseDueAt, now + PHRASE_RULES.again[0]);
  };

  return {
    stop,
    phrase,
    single: (name, loudness = 0.5) => playSingle(name, loudness),
    get part() {
      return part;
    },
    get playing() {
      return playing?.name || '';
    },
    // Called every frame. me: { x, z, yaw } the player, yaw as in the fight. noticed: an enemy is after one of the players. boss: a boss
    // fight is on, so all of this is silent. quiet: the menu is open.
    frame(id, me, { noticed = false, boss = false, quiet = false } = {}) {
      if (!SOUND_PLANS[id]) {
        if (plan) stop();
        return;
      }
      const now = ctx.currentTime;
      if (plan !== SOUND_PLANS[id]) {
        stop();
        plan = SOUND_PLANS[id];
        partsHeard = new Set();
        lastPhraseAt = LONG_AGO;
        singlesDueAt = plan.singles.map(single => now + pickBetween(single.every) * Math.random());
      }
      output.gain.setTargetAtTime(boss ? 0 : quiet ? 0.5 : 1, now, 0.5);
      if (boss) {
        stopPhrase();
        return;
      }
      updateLoops(me, now);
      const currentPart = soundPartAt(plan, me.x, me.z);
      updateSingles(me, now, currentPart);
      updatePhrase(now, currentPart, noticed);
    },
  };
}
