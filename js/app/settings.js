// What the player can set and what is saved of it, and the choices there are for the opponent in practice.
import { ARENAS } from '../definitions/catalog.js';
import { BOT_PRESETS } from '../rules/bot.js';
import { BOSSES } from '../engines/bosses.js';
import { MOBS, mobByName } from '../engines/mobs.js';
import { DEFAULT_KEYS } from './input.js';
import { WEAPON_IDS } from '../rules/sim.js';

export const ARENA_CHOICES = ARENAS.map(arena => [arena.name, arena.picture, arena.across]);
export const weaponLabel = id => id[0].toUpperCase() + id.slice(1);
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
export const offers = (mob, key, x) => !mob.lacks?.[key]?.includes(x) && (!RARE.includes(x) || !!mob.adds?.[key]?.includes(x));
export const TUNE = ['react', 'parry', 'blockc', 'pause', 'combo', 'thrust', 'dodge', 'dash'];
export const levelSettings = name => {
  const preset = BOT_PRESETS[name.toLowerCase()];
  return {
    react: preset.reaction,
    parry: preset.parry * 100,
    blockc: preset.block * 100,
    pause: preset.pause,
    combo: preset.combo,
    thrust: preset.thrust * 100,
    dodge: preset.dodge * 100,
    dash: preset.dash * 100,
  };
};
export const defaultSettings = () => ({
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
export function restoreSettings(old) {
  const settings = defaultSettings();
  if (!old || typeof old !== 'object') return settings;
  // Fights used to start with a free camera, and that was saved for everyone, so only a choice made since then counts.
  for (const key in settings)
    if (key !== 'keys' && key !== 'keyset' && (key !== 'aim' || old.keyset >= 4) && typeof old[key] === typeof settings[key])
      settings[key] = old[key];
  // a weapon that has been taken out
  if (settings.botw !== 'Same as yours' && !WEAPON_IDS.includes(settings.botw.toLowerCase())) settings.botw = 'Same as yours';
  if (!BOSSES.some(boss => boss.name === settings.boss)) settings.boss = BOSSES[0].name;
  settings.rival = mobByName(settings.rival).name;
  if (!('dodge' in old) && BOT_PRESETS[settings.diff.toLowerCase()]) Object.assign(settings, levelSettings(settings.diff));
  const mine = old.keys && typeof old.keys === 'object' ? { ...old.keys } : {};
  if (!(old.keyset >= 2)) for (const key of ['Dash', 'Roll', 'Jump']) delete mine[key]; // their usual keys changed
  // dash was on Tab for a short while
  if (old.keyset === 2 && mine.Dash?.[0] === 'Tab') mine.Dash = [Object.values(mine).some(x => x?.[0] === 'V') ? '' : 'V', mine.Dash[1]];
  const isValid = key =>
    Array.isArray(mine[key]) &&
    mine[key].length === 2 &&
    mine[key].every(x => typeof x === 'string') &&
    mine[key][1] !== 'Left stick press';
  for (const key in settings.keys) if (isValid(key)) settings.keys[key] = [...mine[key]];
  for (const key in settings.keys)
    if (!isValid(key))
      settings.keys[key] = settings.keys[key].map((name, device) =>
        key !== 'Interact' &&
        Object.keys(mine).some(x => x !== 'Interact' && isValid(x) && mine[x][device] === name && name !== 'Left stick')
          ? ''
          : name,
      ); // the one for the chest may share its button, because it only counts there
  return settings;
}
export const botSettings = settings => {
  const preset = BOT_PRESETS[settings.diff.toLowerCase()] || BOT_PRESETS.normal;
  return {
    ...preset,
    mode: BEHAVE[settings.beh][0],
    attackChoice: ATTACK[settings.atk],
    hold: settings.hold === 'On',
    reaction: +settings.react,
    parry: settings.parry / 100,
    block: settings.blockc / 100,
    pause: +settings.pause,
    combo: +settings.combo,
    thrust: settings.thrust / 100,
    dodge: settings.dodge / 100,
    dash: settings.dash / 100,
  };
};
