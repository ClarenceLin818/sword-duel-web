// Every mode of the game, and which one a fight between friends has.
import { levelOrRunById } from '../../engines/boss-levels.js';
import { BossMode, SharedBossMode } from './boss-mode.js';
import { BrawlMode } from './brawl-mode.js';
import { DuelMode } from './duel-mode.js';
import { LevelMode } from './level-mode.js';

const ONLINE = { boss: SharedBossMode, pvp: BrawlMode }; // by the kind of the waiting room

export function createModes(table) {
  return {
    duel: () => new DuelMode(table),
    boss: () => new BossMode(table),
    level: () => new LevelMode(table),
    online(kind) {
      const Mode = levelOrRunById(kind) ? LevelMode : (ONLINE[kind] ?? DuelMode);
      return new Mode(table);
    },
  };
}
