// All bosses, in the order of the menu. To add one: a class that extends BossSim and has its own kit (see boss.js), a look for boss-view.js, and a line here.
// Online and in fight logs a boss goes by his place in this list, so new ones are added at its end.
import { BossSim, TOAST } from './boss.js';
import { PaladinSim, HAMMER } from './paladin.js';
import { OrcSim, AXE } from './orc.js';
export const BOSSES=[
  { Sim:BossSim, kit:TOAST, name:TOAST.spec.name, on:'Ember Isle', weapon:'marshmallow sticks', who:'a giant scout on Ember Isle', size:'He’s three times your size, with four times your health and double your posture. One fight decides it.', won:'Big Toast is down', lost:'You got toasted',
    tips:['Parry his sticks to throw him back and fill his posture bar. When it’s full he drops to one knee: run up and attack for a critical strike.','His sticks flash red before the Cannonball leap and the Campfire spin. Those can’t be parried: roll, block or get away. The leap can also be jumped.'] },
  { Sim:PaladinSim, kit:HAMMER, name:HAMMER.spec.name, on:'Kingsbell Square', weapon:'a warhammer', who:'a giant paladin in Kingsbell Square', size:'He’s more than twice your size, with four times your health and double your posture. One fight decides it.', won:'Sir Brightmane has fallen', lost:'You were hammered',
    tips:['Parry his hammer to throw him back and fill his posture bar. When it’s full he drops to one knee: run up and attack for a critical strike.','The hammer flashes red before the Sunquake, the Whirling hammer and Dawnfall. Those can’t be parried: roll, block or get away.','Dawnfall: he holds the hammer up and calls down a light that hurts everyone inside the ring on the floor and gives him back a quarter of his health. Hit him hard enough before it lands and he drops to one knee instead.'] },
  { Sim:OrcSim, kit:AXE, name:AXE.spec.name, on:'The Bonepit', weapon:'a one-sided axe', who:'a giant orc in The Bonepit', size:'He’s three times your size, with four and a half times your health and double your posture. One fight decides it.', won:'Big Chop is down', lost:'You got chopped',
    tips:['Parry his axe to throw him back and fill his posture bar. When it’s full he drops to one knee: run up and attack for a critical strike.','The axe flashes red before the Earthbreaker and the Red whirlwind. Those can’t be parried: roll, block or get away.','Earthbreaker: he leaps at you and cracks the ground with his foot. It only hurts those who stand on it, so you can jump it.'] },
];
export const bossNo=n => BOSSES[n]?+n:0; // a number from outside
