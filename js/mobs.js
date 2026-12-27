// Everyone the player can choose to practise against, in the order of the menu. To add one: a class that extends Sim (or BossSim) with its own rules, a look for the view, and a line here.
// id: what fight logs keep, so it never changes. the: his name in a sentence. weapon: what he holds, for the log. Sim: the class that runs the fight; a boss's own class needs no bot.
// kit: his moves, if they are his own like a boss's.
// bot: what the settings for the AI turn into for him, or false if he decides for himself. full: what Full duel means for him. lacks: rows and choices of the menu that mean nothing for him. adds: choices that only he has.
import { Sim } from './sim.js';
import { ScoutSim, scoutBot } from './scout.js';
import { DepravedSim, depravedBot } from './depraved.js';
import { ScoutmasterSim, LONGARMS } from './scoutmaster.js';
import { SergeantSim, sergeantBot } from './sergeant.js';
export const MOBS=[
  { id:'duelist', name:'Duelist', the:'the AI', who:'A fighter like you, with any of the three weapons and every move.', Sim, bot:set => set },
  { id:'scout', name:'Scout', the:'the Scout', weapon:'stick', who:'Your size, with a stick. He swings up to three times, blocks and parries, and that’s all. Three hits beat him, and one parry breaks his posture.', Sim:ScoutSim, bot:scoutBot,
    full:'Attacks, blocks and parries.',
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } },
  { id:'depraved', name:'Depraved Scout', the:'the Depraved Scout', weapon:'broken stick', who:'A Scout who has lost his mind. He never blocks or parries. He rushes in with five wild swings, then trips and falls flat, and that’s your chance.', Sim:DepravedSim, bot:depravedBot,
    full:'Rushes in, swings five times and falls over.',
    lacks:{ rows:['botw','atk','combo','thrust','dodge','dash','parry','blockc'], beh:['Block only','Parry only','Dodge only','Attack only'] } },
  { id:'scoutmaster', name:'Scoutmaster', the:'the Scoutmaster', weapon:'bare hands', who:'Half as tall again as you, unarmed, with very long arms. When they flash red he is about to grab you. You can’t block or parry that: roll, dash or step back.', Sim:ScoutmasterSim, bot:false, kit:LONGARMS },
  { id:'sergeant', name:'Scout Sergeant', the:'the Scout Sergeant', weapon:'sticks', who:'The Scout’s superior, with gold medals and a stick in each hand. He swings up to five times, blocks and parries. He has twice the Scout’s health and posture: six hits beat him, and two parries break his posture.', Sim:SergeantSim, bot:sergeantBot,
    full:'Attacks, blocks and parries.', adds:{ atk:['Five attacks'] },
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] } },
];
export const mobOf=id => MOBS.find(m => m.id===id)||MOBS[0], mobCalled=name => MOBS.find(m => m.name===name)||MOBS[0];
