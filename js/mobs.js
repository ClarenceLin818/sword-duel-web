// Everyone the player can choose to practise against, in the order of the menu. To add one: a class that extends Sim (or BossSim) with its own rules, a look for the view, and a line here.
// id: what fight logs keep, so it never changes. the: his name in a sentence. weapon: what he holds, for the log. Sim: the class that runs the fight; a boss's own class needs no bot.
// bot: what the settings for the AI turn into for him, or false if he decides for himself. full: what Full duel means for him. lacks: rows and choices of the menu that mean nothing for him.
import { Sim } from './sim.js';
import { ScoutSim, scoutBot } from './scout.js';
import { DepravedSim, depravedBot } from './depraved.js';
export const MOBS=[
  { id:'duelist', name:'Duelist', the:'the AI', who:'A fighter like you, with any of the three weapons and every move.', Sim, bot:set => set },
  { id:'scout', name:'Scout', the:'the Scout', weapon:'stick', who:'Your size, with a stick. He swings up to three times, blocks and parries, and that’s all. Three hits beat him, and one parry breaks his posture.', Sim:ScoutSim, bot:scoutBot,
    full:'Attacks, blocks and parries.',
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } },
  { id:'depraved', name:'Depraved Scout', the:'the Depraved Scout', weapon:'broken stick', who:'A Scout who has lost his mind. He never blocks or parries. He rushes in with five wild swings, then trips and falls flat, and that’s your chance.', Sim:DepravedSim, bot:depravedBot,
    full:'Rushes in, swings five times and falls over.',
    lacks:{ rows:['botw','atk','combo','thrust','dodge','dash','parry','blockc'], beh:['Block only','Parry only','Dodge only','Attack only'] } },
];
export const mobOf=id => MOBS.find(m => m.id===id)||MOBS[0], mobCalled=name => MOBS.find(m => m.name===name)||MOBS[0];
