// Everyone the player can choose to practise against, in the order of the menu. To add one: a class that extends Sim (or BossSim) with its own rules, a look for the view, and a line here.
// id: what fight logs keep, so it never changes. the: his name in a sentence. weapon: what he holds, for the log. Sim: the class that runs the fight; a boss's own class needs no bot.
// kit: his moves, if they are his own like a boss's.
// bot: what the settings for the AI turn into for him, or false if he decides for himself. full: what Full duel means for him. lacks: rows and choices of the menu that mean nothing for him. adds: choices that only he has.
import { Sim } from './sim.js';
import { ScoutSim, scoutBot } from './scout.js';
import { DepravedSim, depravedBot } from './depraved.js';
import { ScoutmasterSim, LONGARMS } from './scoutmaster.js';
import { SergeantSim, sergeantBot } from './sergeant.js';
import { ClubOrcSim, AxeOrcSim } from './orcmob.js';
import { KnightSim } from './knight.js';
import { HatamotoSim, hatamotoBot } from './hatamoto.js';
import { SamuraiSim } from './samurai.js';
import { PeasantSim } from './peasant.js';
import { TrollSim, SPEARS } from './troll.js';
import { BullhornSim, LOG } from './bullhorn.js';
import { WizardSim, STAFF } from './wizard.js';
import { MountedSim, SABRE } from './mounted.js';
import { GrandWizardSim, GRANDSTAFF } from './grandwizard.js';
import { ArcherSim, YUMI } from './archer.js';
import { SumoSim, PALMS } from './sumo.js';
const THREE={ full:'Attacks, blocks and parries.', lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } }; // for whoever has three blows, a block, a parry and nothing else
export const MOBS=[
  { id:'duelist', name:'Duelist', the:'the AI', who:'A fighter like you, with any of the three weapons and every move.', Sim, bot:set => set },
  { id:'scout', name:'Scout', the:'the Scout', weapon:'stick', who:'Your size, with a stick. He swings up to three times, blocks, parries and may step aside from a jump attack. Three hits beat him, and one parry breaks his posture.', Sim:ScoutSim, bot:scoutBot,
    full:'Attacks, blocks and parries.',
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } },
  { id:'depraved', name:'Depraved Scout', the:'the Depraved Scout', weapon:'broken stick', who:'A Scout who has lost his mind. He never blocks or parries. He rushes in with five wild swings, then trips and falls flat, and that’s your chance.', Sim:DepravedSim, bot:depravedBot,
    full:'Rushes in, swings five times and falls over.',
    lacks:{ rows:['botw','atk','combo','thrust','dodge','dash','parry','blockc'], beh:['Block only','Parry only','Dodge only','Attack only'] } },
  { id:'scoutmaster', name:'Scoutmaster', the:'the Scoutmaster', weapon:'bare hands', who:'Half as tall again as you, unarmed, with very long arms. When they flash red he is about to grab you. You can’t block or parry that: roll, dash or step back.', Sim:ScoutmasterSim, bot:false, kit:LONGARMS },
  { id:'sergeant', name:'Scout Sergeant', the:'the Scout Sergeant', weapon:'sticks', who:'The Scout’s superior, with gold medals and a stick in each hand. He swings up to five times, blocks and parries. He has twice the Scout’s health: six hits beat him, and two parries break his posture.', Sim:SergeantSim, bot:sergeantBot,
    full:'Attacks, blocks and parries.', adds:{ atk:['Five attacks'] },
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } },
  { id:'orcclub', name:'Orc with a club', the:'the Orc', weapon:'wooden club', who:'One of Big Chop’s people, your size. He swings a wooden club up to three times, slowly but far, blocks and parries. Four hits beat him, and one parry breaks his posture.', Sim:ClubOrcSim, bot:scoutBot, ...THREE },
  { id:'orcaxe', name:'Orc with an axe', the:'the Orc', weapon:'small axe', who:'One of Big Chop’s people, your size. His small axe is quick but short, and he leaps at you with the third chop. He blocks and parries. Four hits beat him, and one parry breaks his posture.', Sim:AxeOrcSim, bot:scoutBot, ...THREE },
  { id:'troll', name:'Troll', the:'the Troll', weapon:'spears', who:'A stooping hunter, a quarter taller than you, with a long spear. He strikes up to three times, and from further away he throws his spears. He never runs out of them. He never blocks or parries. Four hits beat him, and one parry breaks his posture.', Sim:TrollSim, bot:false, kit:SPEARS },
  { id:'bullhorn', name:'Bullhorn', the:'Bullhorn', weapon:'tree log', who:'A bull twice your size who fights with a whole tree log. You can block and parry his three blows. When the log flashes red he is about to slam it down, and nothing stops that: roll, dash or step aside, then hit him while he catches his breath. Ten hits beat him, and three parries break his posture.', Sim:BullhornSim, bot:false, kit:LOG },
  { id:'knight', name:'Knight', the:'the Knight', weapon:'sword and shield', who:'One of Sir Brightmane’s foot soldiers, your size, in steel, with a sword and a shield. He cuts twice and then thrusts past his shield, blocks and parries. Four hits beat him, and one parry breaks his posture.', Sim:KnightSim, bot:scoutBot, ...THREE },
  { id:'wizard', name:'Wizard', the:'the Wizard', weapon:'staff', who:'A hooded mage of Sir Brightmane’s kingdom, your size. He shoots fire bolts from his staff, and swings it at you when you come close. You can block and parry both, but fire you only block still burns. He never does either. Hit him while he gathers his fire and it goes out. Four hits beat him, and one parry breaks his posture.', Sim:WizardSim, bot:false, kit:STAFF },
  { id:'mounted', name:'Mounted Knight', the:'the Mounted Knight', weapon:'cavalry sword', who:'An armoured knight on an armoured horse. Two cuts and the horse’s hooves, which you can block and parry. When his sword flashes red he charges and rides straight through you, and no guard stops that: roll, dash or run aside. Ten hits beat him, and three parries break his posture.', Sim:MountedSim, bot:false, kit:SABRE },
  { id:'grandwizard', name:'Grand Wizard', the:'the Grand Wizard', weapon:'staff', who:'The master of the wizards, in red robes and a crown. He shoots lightning, which you can block or parry. When his staff flashes red he calls it out of the sky: get off the marked spots, or keep running ahead of the long stream that follows you. Come too close and he teleports away, but not again for a while, and that’s your chance. Twenty hits beat him, and four parries break his posture.', Sim:GrandWizardSim, bot:false, kit:GRANDSTAFF },

  { id:'archer', name:'Archer', the:'the Archer', weapon:'bow', who:'One of the Shogun’s archers, your size, in samurai armor. He never runs out of arrows, and up close he swings his bow at you. You can block and parry both. When the bow flashes red he shoots a charged arrow with twice the damage, and no guard stops that: roll, dash or step aside. Hit him while he draws and the shot is gone. Four hits beat him, and one parry breaks his posture.', Sim:ArcherSim, bot:false, kit:YUMI },
  { id:'hatamoto', name:'Hatamoto', the:'the Hatamoto', weapon:'katana', who:'One of the Shogun’s own guards, your size, with his standard on his back. A stronger Samurai: he cuts up to three times, blocks and parries. When he flashes red, no guard helps: either he sweeps his sword through you, or he grabs you and throws you over his shoulder. Roll, dash or step back.', Sim:HatamotoSim, bot:hatamotoBot,
    full:'Attacks, charges, grabs, blocks and parries.', lacks:{ rows:['botw','atk','combo','dodge','dash'], beh:['Dodge only'] } },
  { id:'samurai', name:'Samurai', the:'the Samurai', weapon:'katana', who:'One of the Shogun’s soldiers, your size, in laced armour, with a katana. He cuts down, up and straight down again, blocks and parries. Four hits beat him, and two parries break his posture.', Sim:SamuraiSim, bot:scoutBot, ...THREE },
  { id:'peasant', name:'Peasant', the:'the Peasant', weapon:'hoe', who:'A worn out farmer, your size, in torn clothes, with a hoe. He sweeps twice and then breaks the ground in front of you, where the hoe sticks for a moment. He blocks and parries. Three hits beat him, and one parry breaks his posture.', Sim:PeasantSim, bot:scoutBot, ...THREE },
  { id:'sumo', name:'Sumo', the:'the Sumo', weapon:'bare hands', who:'A wrestler half as tall again as you, with no weapon. You can block and parry his palm strikes. When his arms flash red he is about to catch you in a bear hug: roll, dash or step away. After a hug he steps back, puts one hand on the ground and charges, and no guard stops that either. Dodge to the side and hit him while he gets his breath back. Ten hits beat him, and three parries break his posture.', Sim:SumoSim, bot:false, kit:PALMS },
];
export const mobOf=id => MOBS.find(m => m.id===id)||MOBS[0], mobCalled=name => MOBS.find(m => m.name===name)||MOBS[0];
