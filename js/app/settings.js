// What the player can set and what is saved of it, and the choices there are for the opponent in practice.
import { ARENAS } from '../definitions/catalog.js';
import { PRESETS } from '../rules/bot.js';
import { BOSSES } from '../engines/bosses.js';
import { MOBS, mobCalled } from '../engines/mobs.js';
import { DEFAULT_KEYS } from './input.js';
import { WEAPON_IDS } from '../rules/sim.js';

export const MAPS = ARENAS.map(a => [a.name, a.picture, a.across]);
export const wname = id => id[0].toUpperCase() + id.slice(1);
export const BEHAVE = {
  'Stand still': ['idle', 'Does nothing. Good for testing attacks and damage.'],
  'Block only': ['block', 'Always holds block. Good for testing posture breaks. Attacks that flash yellow or red still hit it.'],
  'Parry only': ['parry', 'Tries to parry every attack that can be parried, at the chance set below.'],
  'Dodge only': ['dodge', 'Tries to dodge every attack and does nothing else. Good for chasing a moving target.'],
  'Attack only': ['attack', 'Attacks and never defends. Good for practising your parry.'],
  'Full duel': ['full', 'Attacks, blocks, parries, dodges and dashes like a player.'],
};
export const ATTACK = { Any: 'any', 'One attack': 1, 'Two attacks': 2, 'Three attacks': 3, 'Five attacks': 5, 'Charged attack': 'thrust' };
export const RARE = ['Five attacks']; // choices only for an opponent who has them (adds in mobs.js)
export const offers = (mob, k, x) => !mob.lacks?.[k]?.includes(x) && (!RARE.includes(x) || !!mob.adds?.[k]?.includes(x));
export const TUNE = ['react', 'parry', 'blockc', 'pause', 'combo', 'thrust', 'dodge', 'dash'];
export const levelSettings = n => {
  const p = PRESETS[n.toLowerCase()];
  return {
    react: p.reaction,
    parry: p.parry * 100,
    blockc: p.block * 100,
    pause: p.pause,
    combo: p.combo,
    thrust: p.thrust * 100,
    dodge: p.dodge * 100,
    dash: p.dash * 100,
  };
};
export const defaults = () => ({
  name: '',
  map: 0,
  wep: 'quillblade',
  boss: BOSSES[0].name,
  god: 'Off',
  rival: MOBS[0].name,
  botw: 'Same as yours',
  beh: 'Full duel',
  diff: 'Normal',
  atk: 'Any',
  ...levelSettings('Normal'),
  hold: 'Off',
  endless: 'Off',
  master: 80,
  fx: 90,
  music: 80,
  place: 80,
  qual: matchMedia('(pointer:coarse)').matches ? 'Medium' : 'High',
  ret: 'On',
  lockUsed: 'Off',
  aim: 'Locked on',
  mouse: 1.5,
  stick: 1,
  invert: 'Off',
  fell: {},
  shake: 100,
  flash: 'Full',
  hud: 100,
  ping: 'On',
  pvp: 'Free-for-all',
  inspect: 'Off',
  keyset: 4,
  keys: structuredClone(DEFAULT_KEYS),
});
// Settings saved by an older version. New buttons get their usual key, or none if the player already uses that key for something else.
export function restore(old) {
  const S = defaults();
  if (!old || typeof old !== 'object') return S;
  // Fights used to start with a free camera, and that was saved for everyone, so only a choice made since then counts.
  for (const k in S) if (k !== 'keys' && k !== 'keyset' && (k !== 'aim' || old.keyset >= 4) && typeof old[k] === typeof S[k]) S[k] = old[k];
  // a weapon that has been taken out
  if (S.botw !== 'Same as yours' && !WEAPON_IDS.includes(S.botw.toLowerCase())) S.botw = 'Same as yours';
  if (!BOSSES.some(b => b.name === S.boss)) S.boss = BOSSES[0].name;
  S.rival = mobCalled(S.rival).name;
  if (!('dodge' in old) && PRESETS[S.diff.toLowerCase()]) Object.assign(S, levelSettings(S.diff));
  const mine = old.keys && typeof old.keys === 'object' ? { ...old.keys } : {};
  if (!(old.keyset >= 2)) for (const k of ['Dash', 'Roll', 'Jump']) delete mine[k]; // their usual keys changed
  // dash was on Tab for a short while
  if (old.keyset === 2 && mine.Dash?.[0] === 'Tab') mine.Dash = [Object.values(mine).some(x => x?.[0] === 'V') ? '' : 'V', mine.Dash[1]];
  const ok = k =>
    Array.isArray(mine[k]) && mine[k].length === 2 && mine[k].every(x => typeof x === 'string') && mine[k][1] !== 'Left stick press';
  for (const k in S.keys) if (ok(k)) S.keys[k] = [...mine[k]];
  for (const k in S.keys)
    if (!ok(k))
      S.keys[k] = S.keys[k].map((n, j) =>
        k !== 'Interact' && Object.keys(mine).some(x => x !== 'Interact' && ok(x) && mine[x][j] === n && n !== 'Left stick') ? '' : n,
      ); // the one for the chest may share its button, because it only counts there
  return S;
}
export const botSettings = S => {
  const p = PRESETS[S.diff.toLowerCase()] || PRESETS.normal;
  return {
    ...p,
    mode: BEHAVE[S.beh][0],
    attackChoice: ATTACK[S.atk],
    hold: S.hold === 'On',
    reaction: +S.react,
    parry: S.parry / 100,
    block: S.blockc / 100,
    pause: +S.pause,
    combo: +S.combo,
    thrust: S.thrust / 100,
    dodge: S.dodge / 100,
    dash: S.dash / 100,
  };
};
