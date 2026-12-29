// Every number that decides how hard an enemy is, side by side: this is the one file to open for a balance pass. Nothing but numbers, so that an engine can take it over as it stands.
// After a change run: npm run roster (the same as a table in docs/ROSTER.md) and npm run balance (scripted fights against everybody). The players' weapons are in data/weapon-stats.json, their health and the parry in RULES in sim.js, the levels' prices in levels.js.
//
// health, posture: what he has. A player has 100 of each. size: the same for a boss, as [health, posture] against one, two, three and four players.
// parried: the posture he loses when an attack of his is parried.
// basic: for a mob, what every basic hit of a player takes from him, whatever the weapon. dent: the most posture such a hit takes.
// souls: what everyone who helped to beat him gets for it in a level.
// damage, cost: for those built like the Scout, the damage of each blow of the combo, and the posture it takes (twice that from whoever blocks). charge, grab: the same for those two.
// blows: for those built like a boss, [damage, posture] of every attack. drum_2 is a later hit of drum that does something else, and with one number its posture is the first hit's.
// pause: how long he rests between two strings of attacks, at least and at most, in seconds, before and after his second phase. first: the same before his very first.
// waits: seconds from one attack that waits on this to the next, before and after his second phase or always. firsts: none of them sooner than this in a fight. The enemy's own file says which attack each name is for.
const LIFE=23, POSTURE=40; // the Scout's. Many of the others are so many times as much, as Clarence asked for them
const scout={ health:LIFE, posture:POSTURE, parried:40, basic:8, dent:19, souls:100, damage:[8,8,12], cost:[10,10,12] };
const mob={ parried:scout.parried, basic:scout.basic, dent:scout.dent };

export const NUMBERS={
  // ---------- mobs built like the Scout ----------
  scout, // three basic hits beat him, whatever the weapon. A parry fills his posture bar, whatever it held; two blocked hits do too, but clean hits don't before the third
  depraved:{ ...scout, souls:250, damage:[6,6,6,6,12], cost:[6,6,6,6,10] }, // the Scout's health and posture
  sergeant:{ ...scout, souls:500, health:LIFE*2, posture:POSTURE*2, dent:15, damage:[6,6,6,6,12], cost:[8,8,8,8,12] }, // six basic hits, two parries. Blocking all five blows from an empty bar costs 88 of the player's 100 posture
  orcclub:{ ...scout }, orcaxe:{ ...scout }, // the Scout's, asked for by Clarence
  knight:{ ...scout }, // like the Orcs, asked for by Clarence
  peasant:{ ...scout, souls:50 }, // the Scout's, asked for by Clarence
  samurai:{ ...scout, health:31, posture:60, dent:14, damage:[10,10,14], cost:[11,11,14] }, // four basic hits, two parries or three blocked hits
  hatamoto:{ ...scout, souls:300, health:LIFE*2+2, posture:POSTURE*2, dent:15, damage:[12,12,18], cost:[15,15,18], charge:{ damage:26, cost:20 }, grab:{ damage:28, wait:6, first:2.5 } }, // six basic hits, two parries

  // ---------- mobs built like a boss ----------
  troll:{ ...mob, souls:250, health:35, posture:POSTURE*1.5, dent:14, // one and a half times the Scout's: five basic hits, two parries
    blows:{ stab:[12,15], sweep:[12,15], plunge:[18,18], javelin:[12,12], skip:[0,0] },
    pause:[[.45,.95],[.45,.95]], first:.5, waits:{ leapAt:2.6 }, firsts:{ spinAt:0, leapAt:1 } },
  bullhorn:{ ...mob, souls:500, health:LIFE*2, posture:POSTURE*2, // twice an orc's health and damage: six basic hits, two parries
    blows:{ reap:[16,16], reap2:[16,16], ram:[24,24], timber:[36,30] },
    pause:[[.15,.50],[.15,.50]], first:.3, waits:{ leapAt:5 }, firsts:{ spinAt:0, leapAt:2 } },
  wizard:{ ...mob, souls:150, health:15, posture:POSTURE, // less health than the Knight and one and a half times his damage
    blows:{ bolt:[12,12], crook:[12,12], retreat:[0,0] },
    pause:[[.45,1.00],[.45,1.00]], first:.6, waits:{ leapAt:2.3 }, firsts:{ spinAt:0, leapAt:1 } },
  grandwizard:{ ...mob, souls:800, health:64, posture:POSTURE*2, dent:14, // eight basic hits, one and a half times the Wizard's damage. stream: every time it hurts, and it does so ten times
    blows:{ zap:[18,18], scepter:[18,18], storm:[24,18], stream:[6,0], blink:[0,0] },
    pause:[[.35,.80],[.35,.80]], first:.6, waits:{ leapAt:2, stormAt:9, streamAt:11 }, firsts:{ spinAt:0, leapAt:1, stormAt:4, streamAt:7 } },
  archer:{ ...mob, souls:150, health:LIFE, posture:POSTURE,
    blows:{ arrow:[10,12], longdraw:[20,24], bowswipe:[8,12], bowreturn:[8,12], hopback:[0,0] },
    pause:[[.35,.95],[.35,.95]], first:.6, waits:{ leapAt:2.2, spinAt:8 }, firsts:{ leapAt:1, spinAt:4 } },
  mounted:{ ...mob, souls:750, health:LIFE*3, posture:POSTURE*3, dent:13, // three times the Knight's health and one and a half times his damage
    blows:{ hew:[12,12], cross:[12,12], trample:[18,18], ridedown:[27,24] },
    pause:[[.35,.85],[.35,.85]], first:.6, waits:{ leapAt:5.5 }, firsts:{ spinAt:0, leapAt:3 } },
  sumo:{ ...mob, souls:400, health:LIFE*4, posture:POSTURE*3, dent:13,
    blows:{ palm:[10,13], palm2:[10,13], palm3:[16,18], grab:[0,0], hold:[8,0], tackle:[24,22], skid:[0,0] }, squeezes:[8,9,13], // of his hug, one after the other
    pause:[[.20,.60],[.20,.60]], first:.5, waits:{ leapAt:2.8, rushAt:9 }, firsts:{ spinAt:0, leapAt:1.2, rushAt:3 } },
  scoutmaster:{ parried:scout.parried, souls:800, size:[[104,POSTURE*3],[208,180],[351,240],[481,300]], // a mini-boss. More than one only counts in Fight the Boss, and grows as Big Toast's does; on Scout Island he always has the first
    blows:{ swipe:[12,15], swipe2:[12,15], slam:[18,18], grab:[0,0], hold:[50,0] },
    pause:[[.10,.45],[.10,.45]], first:.4, waits:{ leapAt:5 }, firsts:{ spinAt:0, leapAt:2 } },

  // ---------- bosses ----------
  toast:{ souls:2000, size:[[400,200],[800,300],[1350,400],[1850,500]], parried:42, // five parries break him when alone
    blows:{ swat:[12,12], swat2:[12,12], smash:[22,20], drum:[8,7], drum_2:[14,14], poke:[16,16], clap:[18,18], behind:[14,14], flop:[26,22], spin:[14,11] },
    shock:[20,20], // the shockwave at half health, the same for every boss
    pause:[[.70,1.30],[.25,.55]], first:1.2, waits:{ spinAt:[9,6.3], leapAt:[9,9] }, firsts:{ spinAt:0, leapAt:3 } },
  bright:{ souls:2500, size:[[400,200],[800,300],[1350,400],[1850,500]], parried:42,
    blows:{ swing:[16,15], backswing:[16,15], overhead:[26,24], uppercut:[20,18], butt:[9,12], charge:[20,20], behind:[16,15], quake:[24,22], whirl:[18,14], light:[30,24], spears:[16,12] },
    pause:[[.40,.80],[.15,.35]], first:1.2, waits:{ spinAt:[9,6.3], leapAt:[9,9] }, firsts:{ spinAt:0, leapAt:3 } }, // shorter rests than Big Toast's, because his blows take longer
  chop:{ souls:2500, size:[[450,200],[900,300],[1500,400],[2100,500]], parried:42, // more health and shorter rests than Big Toast's, asked for by Clarence
    blows:{ chop:[16,16], chop2:[16,16], cleave:[28,26], hook:[14,18], charge:[18,22], short:[9,12], behind:[18,16], behindL:[18,16], rush:[22,22], stomp:[30,28], whirl:[20,16], shoulder:[26,26], halt:[26,26], hurl:[14,14] },
    pause:[[.55,1.05],[.20,.45]], first:1.2, waits:{ spinAt:[9,6.3], leapAt:[7,7] }, firsts:{ spinAt:0, leapAt:3 } },
  shogun:{ souls:2500, size:[[480,220],[960,320],[1600,430],[2250,540]], parried:42, // the most of all bosses
    blows:{ kesa:[12,13], rise:[11,12], fall:[16,17], still:[18,20], level:[13,14], lunge:[13,13], dashcut:[16,16], check:[8,22], gale:[7,9], gale_2:[10,23], iai:[26,30], seize:[0,0], cast:[14,0], cast_2:[14], cast_3:[12], cast_4:[16],
      press:[13,14], press_2:[6,18], sidecut:[12,13], sidecut_2:[13], needle:[12,12], needle_2:[6,12], needle_3:[18,20], flow:[9,11], flow_2:[6], flow_3:[6], scissor:[19,22], twinrush:[14,15], twinrush_2:[8], lance:[15,14], tides:[9,10] },
    pause:[[.80,1.40],[.35,.70]], first:.9, waits:{ spinAt:[13,13*.7], leapAt:[8,8], grabAt:[6,6*.8], lanceAt:[6,6*.8], tidesAt:[11,11*.8] }, firsts:{ spinAt:0, leapAt:3, grabAt:5, lanceAt:0, tidesAt:0 } },
  witch:{ souls:1000, size:[[250,120],[720,220],[1280,320],[1800,420]], parried:42, thrown:10, // thrown: the posture she loses when it is only a knife that is parried
    blows:{ knives:[8,12], knives2:[8,12], potion:[6,10], cut:[9,14], bite:[0,0], flit:[0,0], feed:[10,0], claw1:[12,14], claw2:[12,14], claw3:[16,18], skitter:[0,0], sprint:[0,0], pounce:[0,0], maul:[7,0] }, // feed, maul: every bite and every slash
    pause:[[.95,1.55],[.45,.90]], first:1.0, waits:{ leapAt:[6.5,5.0], spinAt:[4.6,3.6], flitAt:[4.5,3.0] }, firsts:{ leapAt:5, spinAt:1.5, flitAt:1.5 } },
};

// The attacks of one enemy, for the file his moves are drawn in: { swat:{ damage, posture }, ... }
export const blows=id => Object.fromEntries(Object.entries(NUMBERS[id].blows).map(([k,[damage,posture]]) => [k,posture===undefined?{ damage }:{ damage, posture }]));
