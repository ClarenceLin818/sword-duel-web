// The sounds of the game, each with its pitch and volume.
import { createBossMusic, createMusicFollower } from './music.js';
import { createLevelSound, SOUND_PLANS } from './level-sound.js';
import { ARENAS, LEVELS } from '../definitions/catalog.js';

let ctx; // the browser's audio device, from the first click on
const outputs = {}; // a volume control for each kind of sound: fx, music, place, phrase
const bank = {}; // what has been loaded: lists of takes by the name of their sound, and loops by theirs
export const volume = { master: 0.8, fx: 0.9, music: 0.8, place: 0.8, near: 1 }; // near: less than 1 while something far away is played

// How many versions of each sound there are.
const TAKES = {
  arrowstick: 2,
  bite: 2,
  blinkin: 1,
  blinkout: 1,
  block: 3,
  bloodlance: 1,
  bloodwave: 2,
  bones: 1,
  bonk: 1,
  bounce: 1,
  bowdraw: 1,
  bowheavy: 1,
  bowshot: 2,
  bowstrain: 1,
  break: 1,
  caught: 1,
  charged: 1,
  chest: 1,
  count: 1,
  crack: 1,
  critical: 1,
  crush: 2,
  drink: 1,
  dry: 1,
  erupt: 1,
  fall: 1,
  firebolt: 1,
  fireburst: 2,
  firegather: 1,
  gather: 1,
  glassburst: 2,
  glide: 1,
  go: 1,
  hagleap: 1,
  hagshriek: 1,
  hagsnarl: 1,
  heal: 1,
  hit: 3,
  hoof: 6,
  iaicut: 1,
  iaiclick: 1,
  knifestick: 2,
  light: 1,
  matchlost: 1,
  matchwon: 1,
  menuback: 1,
  menumove: 1,
  menuselect: 1,
  neigh: 1,
  oath: 1,
  palm: 3,
  palmblock: 2,
  parry: 2,
  reload: 1,
  roar: 1,
  roundlost: 1,
  roundwon: 1,
  scream: 1,
  sheathe: 1,
  shotgun: 2,
  skymark: 1,
  skystrike: 1,
  slam: 2,
  smash: 2,
  splash: 1,
  step: 4,
  stomp: 1,
  sumocall: 1,
  swing: 3,
  throwspear: 1,
  throwspin: 1,
  thunder: 2,
  uncork: 1,
  venomsting: 1,
  venomtick: 2,
  whirr: 1,
  woodblock: 3,
  woodhit: 3,
  woodparry: 3,
  zapbolt: 1,
  zapburst: 2,
  zapgather: 1,
  zapmark: 1,
  zapstream: 2,
};

const load = async file => {
  const response = await fetch(new URL('../../sounds/' + file, import.meta.url));
  if (!response.ok) throw Error(file);
  return ctx.decodeAudioData(await response.arrayBuffer());
};

const canPlay = () => ctx.state === 'running' && !document.hidden;
const pickAny = list => list[Math.floor(Math.random() * list.length)];

function addOutput(name, destination) {
  outputs[name] = ctx.createGain();
  outputs[name].connect(destination);
}

function createAudio(AudioDevice) {
  try {
    navigator.audioSession.type = 'playback'; // iPhones: else the ringer switch silences the whole game
  } catch {}
  ctx = new AudioDevice();
  const compressor = ctx.createDynamicsCompressor();
  compressor.connect(ctx.destination);
  // The music goes round the compressor, or it would pump with every blow.
  addOutput('fx', compressor);
  addOutput('music', ctx.destination);
  addOutput('place', compressor);
  addOutput('phrase', ctx.destination);
  applyVolume();
  for (const name in TAKES) {
    bank[name] = [];
    for (let i = 1; i <= TAKES[name]; i++) {
      load(name + i + '.flac')
        .then(buffer => bank[name].push(buffer))
        .catch(() => {});
    }
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
}

// Browsers only allow sound after a click or key press.
export function wakeAudio() {
  if (!ctx) {
    const AudioDevice = window.AudioContext || window.webkitAudioContext;
    if (!AudioDevice) return;
    createAudio(AudioDevice);
  }
  // iPhones also say 'interrupted', after a call or another app.
  if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume()?.catch?.(() => {});
}

// Sets the outputs to the volumes that the player has chosen.
export function applyVolume() {
  if (!ctx) return;
  outputs.fx.gain.value = volume.master * volume.fx;
  outputs.music.gain.value = volume.master * volume.music * 0.7;
  outputs.place.gain.value = volume.master * volume.place * 1.125;
  outputs.phrase.gain.value = volume.master * volume.place * 0.7;
}

// A buffer with a volume of its own, ready to start.
function createSound(buffer, loudness, output) {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = loudness;
  source.connect(gain).connect(output);
  return { source, gain };
}

const LOOP_MARGIN = 0.5; // seconds of a loop's other end that its file has on each side, so that MP3 padding can't leave a gap

// A loop that is silent at first.
function startLoop(buffer, seconds, output, now) {
  const { source, gain } = createSound(buffer, 0, output);
  source.loop = true;
  source.loopStart = LOOP_MARGIN;
  source.loopEnd = LOOP_MARGIN + seconds;
  source.start(now, LOOP_MARGIN);
  return { source, gain };
}

// pitch 1 is as recorded. Every play is up to 5% higher or lower, unless exact is set.
export function playSound(name, { pitch = 1, loud = 1, exact } = {}) {
  const takes = bank[name];
  if (!takes?.length || !canPlay()) return;
  const { source, gain } = createSound(pickAny(takes), loud * volume.near, outputs.fx);
  source.playbackRate.value = pitch * (exact ? 1 : 0.95 + Math.random() * 0.1);
  source.start();
  return gain;
}

// Ends a sound that playSound() gave back.
export const fadeOut = gain => {
  if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
};

// ---------- the crowd in the two small arenas and the orc pit, the sea and fires round the island, Scout Island's quieter sea without the
// crackle, the bells of the kingdom ----------
// What is heard where, from the cards (catalog.js), by the arena's name or a level's own.
const CROWDS = Object.fromEntries(
  [...ARENAS.map(arena => [arena.id, arena.crowd]), ...LEVELS.map(level => [level.top, level.crowd])].filter(([, crowd]) => crowd),
);
const CHEERS = ['cheersmall', 'cheermiddle', 'cheerbig']; // from the smallest
const CHEER_TAKES = { cheersmall: 3, cheermiddle: 2, cheerbig: 2 };
const RETRY_MILLISECONDS = 2e4;

let stands; // the output of everything that the crowd does
let murmur; // the loop that is on: { name, people, source, gain }
let shout; // the last cheer: { source, gain, rank, startsAt }
let crowdShare = 1; // how loud the crowd and its cheers are in this fight
const requested = {};

// Files are only fetched once such an arena is on. What couldn't be loaded is asked for again a while later, not in every frame.
const fetchOnce = (file, keep) => {
  if (requested[file]) return;
  requested[file] = true;
  load(file)
    .then(keep)
    .catch(() => {
      setTimeout(() => {
        delete requested[file];
      }, RETRY_MILLISECONDS);
    });
};

function fetchCheers(voice) {
  for (const cheerName in CHEER_TAKES) {
    const name = voice + cheerName;
    for (let i = 1; i <= CHEER_TAKES[cheerName]; i++) {
      fetchOnce(name + i + '.flac', buffer => (bank[name] ??= []).push(buffer));
    }
  }
}

// mood runs from 0 to 1 and makes the murmur louder; the menu halves it (quiet). share: see crowdShare.
export function playCrowd(place, mood = 0, quiet = false, share = 1) {
  crowdShare = share;
  if (!ctx) return;
  const now = ctx.currentTime;
  const card = CROWDS[place];
  const people = !!card?.people;
  const name = card ? place : '';
  if (!stands) {
    if (!name) return;
    stands = ctx.createGain();
    stands.connect(outputs.fx);
  }
  if (murmur && murmur.name !== name) {
    murmur.gain.gain.setTargetAtTime(0, now, 0.2);
    murmur.source.stop(now + 1.2);
    murmur = null;
    if (!name) stopShout(0.15);
  }
  if (!name) return;
  if (people) fetchCheers(card.voice || '');
  const loopName = 'crowd-' + name;
  fetchOnce(`${loopName}.mp3`, buffer => {
    bank[loopName] = buffer;
  });
  const buffer = bank[loopName];
  if (!buffer) return;
  if (!murmur) murmur = { name, people, ...startLoop(buffer, card.seconds, stands, now) };
  const isSilent = campfires || now < calmUntil;
  murmur.gain.gain.setTargetAtTime(isSilent ? 0 : (1 + 0.6 * mood) * (quiet ? 0.5 : 1) * crowdShare, now, 0.35);
}

// The campfires round the boss erupt, and from the end of that they burn on until the fight is over. The island's own sound is silent
// meanwhile.
let calmUntil = 0;
let campfires; // the loop of their burning: { source, gain, risenAt }
// The two are blended: the eruption dies away from 2.2 s on, while the fire, a good deal quieter, slowly comes up under it from 1.8 s on.
const ERUPTION_FADES_AFTER = 2.2;
const BURNING = { loud: 0.65, startsAfter: 1.8, riseSeconds: 0.9, loopSeconds: 12 };

export function playEruption() {
  const eruption = playSound('erupt', { exact: true });
  if (!ctx) return;
  const now = ctx.currentTime;
  calmUntil = now + BURNING.startsAfter;
  eruption?.gain.setTargetAtTime(0, now + ERUPTION_FADES_AFTER, 0.6);
}

export function playBurning(on, quiet = false) {
  if (!ctx || (!on && !campfires)) return;
  const now = ctx.currentTime;
  if (!on) {
    campfires.gain.gain.setTargetAtTime(0, now, 0.3);
    campfires.source.stop(now + 2);
    campfires = null;
    return;
  }
  fetchOnce('fireburn.mp3', buffer => {
    bank.fireburn = buffer;
  });
  const buffer = bank.fireburn;
  if (!buffer) return;
  if (!campfires) {
    if (now < calmUntil) return;
    campfires = { ...startLoop(buffer, BURNING.loopSeconds, outputs.fx, now), risenAt: now + 4 * BURNING.riseSeconds };
  }
  // Slow only while it comes up, so that the menu quietens it at once.
  const fadeSeconds = now < campfires.risenAt ? BURNING.riseSeconds : 0.3;
  campfires.gain.gain.setTargetAtTime(BURNING.loud * (quiet ? 0.5 : 1), now, fadeSeconds);
}

function stopShout(fadeSeconds) {
  if (!shout) return;
  const now = ctx.currentTime;
  if (shout.startsAt > now) shout.source.stop();
  else {
    shout.gain.gain.setTargetAtTime(0, now, fadeSeconds / 3);
    shout.source.stop(now + fadeSeconds * 2);
  }
  shout = null;
}

// One cheer at a time. A bigger one takes over; a smaller or equal one is skipped while the last is younger than a second.
// size: 1 to 3. after: seconds until it begins.
export function playCheer(size, { loud = 1, after = 0.18, rank = size } = {}) {
  const takes = bank[(CROWDS[murmur?.name]?.voice || '') + CHEERS[size - 1]];
  if (!murmur?.people || !takes?.length || !canPlay()) return;
  const now = ctx.currentTime;
  if (shout && rank <= shout.rank && now - shout.startsAt < 1) return;
  stopShout(0.15);
  const startsAt = now + after;
  const { source, gain } = createSound(pickAny(takes), loud * crowdShare, stands);
  source.start(startsAt);
  shout = { source, gain, rank, startsAt };
}

// So that blades are heard over the cheering.
export function hushCrowd() {
  if (!stands) return;
  const now = ctx.currentTime;
  stands.gain.cancelScheduledValues(now);
  stands.gain.setTargetAtTime(0.5, now, 0.02);
  stands.gain.setTargetAtTime(1, now + 0.4, 0.12);
}

// ---------- the music of the boss fights ----------
let score;
let followScene;
// heard: what musicSceneOf() in music.js says. With the music turned off nothing is played or fetched.
export function playMusic(heard, quiet = false) {
  if (!ctx) return;
  if (!score) {
    if (!heard) return;
    score = createBossMusic(ctx, outputs.music, new URL('../../sounds/music/', import.meta.url));
    followScene = createMusicFollower(score);
  }
  followScene(volume.master * volume.music ? heard : null);
  score.quiet(quiet);
}

export const hasMusicEnding = () => !!score?.ending; // the music has its own last chord for a win or a defeat

// ---------- what a level sounds like where the player stands, and its short phrases of music ----------
let surroundings;
// id: the level. Only those with a plan in level-sound.js have this, the others still have one loop each (crowd). See frame() there for
// me and options. With its slider at 0 nothing is played or fetched.
export function place(id, me, options) {
  if (!ctx) return;
  const isOn = SOUND_PLANS[id] && volume.master * volume.place;
  if (!surroundings) {
    if (!isOn) return;
    surroundings = createLevelSound(ctx, outputs.place, outputs.phrase, new URL('../../sounds/level/', import.meta.url));
  }
  surroundings.frame(isOn ? id : '', me, options);
}
