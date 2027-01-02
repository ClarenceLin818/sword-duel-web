// Two against each other: in practice against the opponent chosen in the menu, or online against a friend.
// It is also what stands behind the title, and where most lessons of the tutorial take place.
import { Sim, TICK_SECONDS, WEAPON_IDS, packInput, packBotInput } from '../../rules/sim.js';
import { Bot } from '../../rules/bot.js';
import { mobById } from '../../engines/mobs.js';
import { FightRecorder } from '../../online/fight-log.js';
import { botSettings } from '../settings.js';
import { FightMode } from './fight-mode.js';

export class DuelMode extends FightMode {
  usesRival = true;
  bot = null; // the AI, unless the opponent decides for himself

  createSim(options) {
    return new (options.mob ? mobById(options.mob).Sim : Sim)(options);
  }
  get opponentWeapon() {
    return this.settings.botw === 'Same as yours' ? this.getWeapon() : WEAPON_IDS.indexOf(this.settings.botw.toLowerCase());
  }
  // The AI's settings, for the opponent of the practice fight.
  get botSettings() {
    const { bot } = this.game.mob;
    return bot ? bot(botSettings(this.settings)) : {};
  }
  settingsChanged() {
    const { bot } = this;
    if (!bot) return;
    const settings = this.botSettings;
    if (bot.set.mode !== settings.mode) bot.string = bot.seen = null;
    Object.assign(bot.set, settings);
    bot.next = null;
  }
  restart(text) {
    const { game, settings } = this;
    game.once({ enemy: game.rival.id, arena: settings.map }, game.rival.name, () => {
      game.mob = game.rival;
      const seed = game.mob.bot ? undefined : Math.floor(Math.random() * 1e9),
        weapons = [this.getWeapon(), this.opponentWeapon];
      game.fresh(
        { practice: true, endless: settings.endless === 'On', mob: game.mob.id, ...(seed != null && { seed }) },
        weapons,
        settings.map,
      );
      this.bot = game.mob.bot ? new Bot(this.botSettings) : null;
      game.enterFight(new FightRecorder(game.sim, weapons, settings.map, seed), text);
    });
  }
  get opponentRecord() {
    return { is: this.game.mob.id, ...this.botSettings };
  }

  lessonInputs(own) {
    return [own, packInput({ weapon: 0 })];
  }
  tick(own) {
    const { bot, sim } = this;
    if (!bot) return super.tick(own);
    const foe = packInput({ weapon: this.opponentWeapon }),
      said = [];
    sim.tick([own, foe], null, () => {
      const input = packInput(bot.step(sim, sim.state.fighters[1]));
      said.push(input);
      return packBotInput(input);
    });
    this.game.log.tick(own, foe, said);
    if (sim.state.phase === 'count' && sim.state.phaseTime < TICK_SECONDS) bot.reset();
  }
  afterTicks() {
    if (this.bot) this.bot.logAt = 0;
  }

  tag() {
    const { game, settings } = this,
      { mob } = game;
    if (game.mode !== 'ai') return this.ping();
    if (game.hosting) return 'Practice. Your invite is open';
    const name = mob.id === 'duelist' ? '' : mob.name + (mob.bot ? ', ' : '');
    return `Practice: ${name}${mob.bot ? `${settings.beh}, ${settings.diff}` : ''}`;
  }
  get foeWords() {
    const { game } = this;
    return game.mode === 'ai' && !game.tutor && game.mob.id !== 'duelist' ? game.mob.the : super.foeWords;
  }
}
