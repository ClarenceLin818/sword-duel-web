// Levelling on Scout Island and in Orc Canyon, asked for by Clarence after Dark Souls and Sekiro: beaten mobs give Souls, and Souls buy levels in the menu. Falling costs nothing: Souls and levels stay until the game starts again (Clarence). Every number of it is here.
// Everything a player has is plain numbers on their own fighter, so it is copied, sent and wound back with the rest of the state. Duels, practice and the boss fights know nothing of it.
import { NUMBERS as ENEMIES } from './numbers.js';
import { RULES } from './sim.js';

export const LEVELS={
  earns:Object.fromEntries(Object.entries(ENEMIES).map(([id,n]) => [id,n.souls])), // for everyone who beats him with the others, once
  // What a new level costs in each level of the game. There is no limit to how many can be bought (Clarence), only to how many Souls there are to collect. first: the price of the first one. more: how much more each further one costs than the one before (Clarence: prices rise with every level).
  // Beating about two thirds of what the enemies before the boss are worth pays for two.
  // The enemies before the boss are worth 2700 Souls on Scout Island, 4400 on Kingsbell Road, 3850 on the Road to the Shogun, 1000 of them for the witch, whom one can leave alone, and 3100 in Orc Canyon, where a hidden chest holds 500 more.
  costs:{ isle:{ first:600, more:600 }, canyon:{ first:800, more:900 }, kingdom:{ first:1000, more:900 }, castle:{ first:900, more:800 } },
};
// The four stats, in the order of the menu and of the buttons that buy them. gives: what one point adds. Damage and speed are shares of what the weapon has.
export const STATS=[
  { id:'health', field:'upHealth', name:'Health', gives:25 },
  { id:'posture', field:'upPosture', name:'Posture', gives:25 },
  { id:'damage', field:'upDamage', name:'Weapon damage', gives:.15 },
  { id:'speed', field:'upSpeed', name:'Attack speed', gives:.08 } ];
// The numbers a fighter has because of all this, for the check of a state that comes over the network.
export const NUMBERS=['souls','buys','most','brim','force','fast',...STATS.map(s => s.field)];
const [HEALTH,POSTURE,DAMAGE,SPEED]=STATS, KEPT=NUMBERS.filter(n => !['most','brim','force','fast'].includes(n));

export const points=(p, stat) => p[stat.field]||0, bought=p => STATS.reduce((n,s) => n+points(p,s),0), level=p => 1+bought(p);
// costs: the prices of the level of the game somebody is in. What the next level costs.
export const price=(p, costs) => costs.first+costs.more*bought(p);
// What a stat is worth with this many points: health and posture in points, damage and speed as a factor.
export const worth=(stat, n) => stat===HEALTH?RULES.health+n*stat.gives:stat===POSTURE?RULES.posture+n*stat.gives:1+n*stat.gives;
// Works out what the fighter's points give them. most, brim: full health and posture. force: how much harder the weapon hits. fast: how much faster it swings.
const settle=p => Object.assign(p,{ most:worth(HEALTH,points(p,HEALTH)), brim:worth(POSTURE,points(p,POSTURE)), force:worth(DAMAGE,points(p,DAMAGE)), fast:worth(SPEED,points(p,SPEED)) });

// A new fighter for a player: nothing learnt yet, or everything the one before had. souls: not spent. buys: the button that is down.
export const outfit=(p, was) => { for (const k of KEPT) p[k]=was?.[k]||0; settle(p); p.health=p.most; return p; };
// Why no level can be bought now, or ''.
export const refuses=(p, costs) => p.souls<price(p,costs)?'poor':'';
// A new level, whichever stat it goes to, also fills the health (Clarence).
export const buy=(p, stat, costs) => { if (refuses(p,costs)) return false; p.souls-=price(p,costs); p[stat.field]++; settle(p); p.health=p.most; return true; };
// The same blow from somebody whose weapon hits harder. Whole tenths, so that every point counts and nothing is lost in the sum. Fists and the shotgun stay as they are.
export const harder=(p, m, move) => !(p.force>1)||m.punch||move==='shotgun'?m:{ ...m, damage:Math.round(m.damage*p.force*10)/10, posture:Math.round(m.posture*p.force*10)/10 };
