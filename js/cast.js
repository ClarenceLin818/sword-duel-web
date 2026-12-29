// Everybody who can stand in a level, by the name that the levels' lists of places use (js/<level>-places.js). A mob or boss with a line here can be put into any level by writing where he stands.
// name: what the screen calls him. Sim: the class with his rules. bot: how he fights, if he does it with buttons. wide: his body's radius, if it isn't a player's. tall: how many times a player's size he is, for where his eyes are.
// mini: a mini-boss, whose name and health stand on the screen like a boss's while he is after somebody near.
// throws: he can reach somebody whom his blows can't, because one of the two stands on a ledge. turns: how fast he can turn at most while he isn't fighting, in radians a second. taste: whom he goes for among several players, see ISLAND.threat in island.js.
// What waits a while once he has noticed somebody is in his kit, see wakes in boss.js.
import { ScoutSim, scoutBot } from './scout.js';
import { DepravedSim, depravedBot } from './depraved.js';
import { SergeantSim, sergeantBot } from './sergeant.js';
import { ScoutmasterSim } from './scoutmaster.js';
import { ClubOrcSim, AxeOrcSim } from './orcmob.js';
import { TrollSim } from './troll.js';
import { BullhornSim } from './bullhorn.js';
import { KnightSim } from './knight.js';
import { WizardSim } from './wizard.js';
import { GrandWizardSim } from './grandwizard.js';
import { MountedSim } from './mounted.js';
import { PeasantSim } from './peasant.js';
import { SamuraiSim } from './samurai.js';
import { HatamotoSim, hatamotoBot } from './hatamoto.js';
import { ArcherSim } from './archer.js';
import { SumoSim } from './sumo.js';
import { WITCH, WitchSim } from './witch.js';
import { BossSim, BOSS } from './boss.js';
import { PALADIN, PaladinSim } from './paladin.js';
import { ORC, OrcSim } from './orc.js';
import { SHOGUN, ShogunSim } from './shogun.js';
const lord=(spec, Sim) => ({ name:spec.name, Sim, wide:spec.radius });
export const CAST={
  scout:{ name:'Scout', Sim:ScoutSim, bot:scoutBot }, depraved:{ name:'Depraved Scout', Sim:DepravedSim, bot:depravedBot, taste:{ hold:2, stays:.4, luck:2 } }, sergeant:{ name:'Scout Sergeant', Sim:SergeantSim, bot:sergeantBot },
  scoutmaster:{ name:'Scoutmaster', Sim:ScoutmasterSim, wide:.55, tall:1.5, mini:true },
  orcclub:{ name:'Orc', Sim:ClubOrcSim, bot:scoutBot }, orcaxe:{ name:'Orc', Sim:AxeOrcSim, bot:scoutBot }, troll:{ name:'Troll', Sim:TrollSim, throws:true, wide:.52, tall:1.25 }, bullhorn:{ name:'Bullhorn', Sim:BullhornSim, wide:.80, tall:2 },
  knight:{ name:'Knight', Sim:KnightSim, bot:scoutBot }, wizard:{ name:'Wizard', Sim:WizardSim, throws:true, taste:{ far:true }, wide:.40, tall:1 }, grandwizard:{ name:'Grand Wizard', Sim:GrandWizardSim, throws:true, taste:{ far:true }, wide:.44, tall:1.15 },
  mounted:{ name:'Mounted Knight', Sim:MountedSim, wide:.75, tall:1.45, turns:2.6 },
  peasant:{ name:'Peasant', Sim:PeasantSim, bot:scoutBot }, samurai:{ name:'Samurai', Sim:SamuraiSim, bot:scoutBot }, hatamoto:{ name:'Hatamoto', Sim:HatamotoSim, bot:hatamotoBot, taste:{ hurt:2 } },
  archer:{ name:'Archer', Sim:ArcherSim, throws:true, taste:{ far:true }, wide:.40, tall:1 }, sumo:{ name:'Sumo', Sim:SumoSim, wide:.66, tall:1.5 }, witch:{ name:WITCH.name, Sim:WitchSim, wide:WITCH.radius, tall:1.5, mini:true },
  // the bosses; the last one in a level's list is the boss of the level
  toast:lord(BOSS,BossSim), chop:lord(ORC,OrcSim), bright:lord(PALADIN,PaladinSim), shogun:lord(SHOGUN,ShogunSim) };
