// Levelling on Scout Island, asked for by Clarence after Dark Souls and Sekiro: beaten mobs give Merit, and Merit buys levels in the menu. Every number of it is here.
// Everything a player has is plain numbers on their own fighter, so it is copied, sent and wound back with the rest of the state. Duels, practice and the boss fights know nothing of it.
import { RULES } from './sim.js';

export const LEVELS={
  earns:{ scout:100, depraved:250, sergeant:500, scoutmaster:800, toast:2000 }, // for everyone who beats him with the others, once
  most:5, price:n => 200+50*n, // points in each stat, and what the next level costs after n of them, whichever stat it goes to
  // What dying does to the Merit that isn't spent. drop: it lies where you fell until you touch it, but falling again first destroys it, as in Dark Souls. half: half of it is gone, as in Sekiro. keep: nothing happens.
  dying:'drop',
  near:1.5, // how close to the pile you have to come, in metres
};
// The four stats, in the order of the menu and of the buttons that buy them. gives: what one point adds. Damage and speed are shares of what the weapon has.
export const STATS=[
  { id:'health', field:'upHealth', name:'Health', gives:10 },
  { id:'posture', field:'upPosture', name:'Posture', gives:10 },
  { id:'damage', field:'upDamage', name:'Weapon damage', gives:.06 },
  { id:'speed', field:'upSpeed', name:'Attack speed', gives:.03 } ];
// The numbers a fighter has because of all this, for the check of a state that comes over the network.
export const NUMBERS=['merit','pile','pileX','pileZ','buys','most','brim','force','fast',...STATS.map(s => s.field)];
const [HEALTH,POSTURE,DAMAGE,SPEED]=STATS, KEPT=NUMBERS.filter(n => !['most','brim','force','fast'].includes(n));

export const points=(p, stat) => p[stat.field]||0, bought=p => STATS.reduce((n,s) => n+points(p,s),0), level=p => 1+bought(p), price=p => LEVELS.price(bought(p));
// What a stat is worth with this many points: health and posture in points, damage and speed as a factor.
export const worth=(stat, n) => stat===HEALTH?RULES.health+n*stat.gives:stat===POSTURE?RULES.posture+n*stat.gives:1+n*stat.gives;
// Works out what the fighter's points give them. most, brim: full health and posture. force: how much harder the weapon hits. fast: how much faster it swings.
const settle=p => Object.assign(p,{ most:worth(HEALTH,points(p,HEALTH)), brim:worth(POSTURE,points(p,POSTURE)), force:worth(DAMAGE,points(p,DAMAGE)), fast:worth(SPEED,points(p,SPEED)) });

// A new fighter for a player: nothing learnt yet, or everything the one before had. merit: not spent. pile: how much lies at pileX, pileZ, or 0. buys: the button that is down. lost: this fall has already cost what it costs.
export const outfit=(p, was) => { for (const k of KEPT) p[k]=was?.[k]||0; settle(p); p.health=p.most; p.lost=false; return p; };
export const falls=p => { p.lost=true; if (LEVELS.dying==='drop') Object.assign(p,{ pile:p.merit, pileX:p.x, pileZ:p.z, merit:0 }); else if (LEVELS.dying==='half') p.merit-=Math.ceil(p.merit/2); };
// Takes the pile back if the player stands at it, and says how much it was.
export const finds=p => { if (!p.pile||p.state==='dead'||Math.hypot(p.x-p.pileX,p.z-p.pileZ)>LEVELS.near) return 0; const n=p.pile; p.merit+=n; p.pile=0; return n; };
// Why this stat can't be bought now, or ''.
export const refuses=(p, stat) => points(p,stat)>=LEVELS.most?'full':p.merit<price(p)?'poor':'';
export const buy=(p, stat) => { if (refuses(p,stat)) return false; p.merit-=price(p); p[stat.field]++; settle(p); if (stat===HEALTH) p.health+=stat.gives; return true; };
// The same blow from somebody whose weapon hits harder. Whole tenths, so that every point counts and nothing is lost in the sum. Fists and the shotgun stay as they are.
export const harder=(p, m, move) => !(p.force>1)||m.punch||move==='shotgun'?m:{ ...m, damage:Math.round(m.damage*p.force*10)/10, posture:Math.round(m.posture*p.force*10)/10 };
