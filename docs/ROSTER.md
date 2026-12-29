# Roster: every number that decides a fight

Made by `node tools/roster.mjs` from the game's code. Do not edit by hand: change the number where the last column says, then run the tool again.

A player has 100 health and 100 posture. A blocked hit costs 2x the posture below, a clean hit 1x. Parry window 0.2 s.

## Weapons

| Weapon | Damage of slash 1, 2, 3, thrust | Posture cost | Time to hit (s) | Where |
| --- | --- | --- | --- | --- |
| quillblade | 9 / 8 / 12 / 25 | 12 / 12 / 12 / 24 | 0.4 / 0.3 / 0.45 / 0.8 | data/weapon-stats.json |
| broadwing | 16 / 16 / 24 / 36 | 19 / 19 / 25 / 30 | 0.6 / 0.5 / 0.7 / 1.1 | data/weapon-stats.json |
| longbill | 9 / 12 / 17 / 35 | 12 / 14 / 17 / 22 | 0.45 / 0.35 / 0.5 / 0.9 | data/weapon-stats.json |

## Mobs

| Mob | Health | Posture | Attacks and damage | Where |
| --- | --- | --- | --- | --- |
| Scout | 23 | 40 | blow 1 8, blow 2 8, blow 3 12 | scout in js/numbers.js; rules in js/scout.js |
| Depraved Scout | 23 | 40 | blow 1 6, blow 2 6, blow 3 6, blow 4 6, blow 5 12 | depraved in js/numbers.js; rules in js/depraved.js |
| Scoutmaster | 104 | 120 | swipe 12, swipe2 12, slam 18, hold 50 | scoutmaster in js/numbers.js; rules in js/scoutmaster.js |
| Scout Sergeant | 46 | 80 | blow 1 6, blow 2 6, blow 3 6, blow 4 6, blow 5 12 | sergeant in js/numbers.js; rules in js/sergeant.js |
| Orc with a club | 23 | 40 | blow 1 8, blow 2 8, blow 3 12 | orcclub in js/numbers.js; rules in js/orcmob.js |
| Orc with an axe | 23 | 40 | blow 1 8, blow 2 8, blow 3 12 | orcaxe in js/numbers.js; rules in js/orcmob.js |
| Troll | 35 | 60 | stab 12, sweep 12, plunge 18, javelin 12 | troll in js/numbers.js; rules in js/troll.js |
| Bullhorn | 46 | 80 | reap 16, reap2 16, ram 24, timber 36 | bullhorn in js/numbers.js; rules in js/bullhorn.js |
| Knight | 23 | 40 | blow 1 8, blow 2 8, blow 3 12 | knight in js/numbers.js; rules in js/knight.js |
| Wizard | 15 | 40 | bolt 12, crook 12 | wizard in js/numbers.js; rules in js/wizard.js |
| Mounted Knight | 69 | 120 | hew 12, cross 12, trample 18, ridedown 27 | mounted in js/numbers.js; rules in js/mounted.js |
| Grand Wizard | 64 | 80 | zap 18, scepter 18, storm 24, stream 6 | grandwizard in js/numbers.js; rules in js/grandwizard.js |
| Archer | 23 | 40 | arrow 10, longdraw 20, bowswipe 8, bowreturn 8 | archer in js/numbers.js; rules in js/archer.js |
| Hatamoto | 48 | 80 | blow 1 12, blow 2 12, blow 3 18 | hatamoto in js/numbers.js; rules in js/hatamoto.js |
| Samurai | 31 | 60 | blow 1 10, blow 2 10, blow 3 14 | samurai in js/numbers.js; rules in js/samurai.js |
| Peasant | 23 | 40 | blow 1 8, blow 2 8, blow 3 12 | peasant in js/numbers.js; rules in js/peasant.js |
| Sumo | 92 | 120 | palm 10, palm2 10, palm3 16, hold 8, tackle 24 | sumo in js/numbers.js; rules in js/sumo.js |

## Bosses

Health and posture against 1 / 2 / 3 / 4 players.

| Boss | Health | Posture | Second phase from | Attacks and damage | Where |
| --- | --- | --- | --- | --- | --- |
| Big Toast | 400 / 800 / 1350 / 1850 | 200 / 300 / 400 / 500 | 50% health | swat 12, swat2 12, smash 22, drum 8, poke 16, clap 18, behind 14, behindL 14, flop 26, spin 14 | toast in js/numbers.js; rules in js/boss.js |
| Sir Brightmane | 400 / 800 / 1350 / 1850 | 200 / 300 / 400 / 500 | 50% health | swing 16, backswing 16, overhead 26, uppercut 20, butt 9, charge 20, behind 16, behindL 16, quake 24, whirl 18, light 30, spears 16 | bright in js/numbers.js; rules in js/paladin.js |
| Big Chop | 450 / 900 / 1500 / 2100 | 200 / 300 / 400 / 500 | 50% health | chop 16, chop2 16, cleave 28, hook 14, charge 18, short 9, behind 18, behindL 18, rush 22, stomp 30, whirl 20, shoulder 26, halt 26, hurl 14, skim 14 | chop in js/numbers.js; rules in js/orc.js |
| The Shogun | 480 / 960 / 1600 / 2250 | 220 / 320 / 430 / 540 | 50% health | kesa 12, kesa2 12, rise 11, fall 16, still 18, still2 18, still3 18, level 13, lunge 13, dashcut 16, check 8, gale 7, iai1 26, cast 14, press 13, sidecut 12, needle 12, flow 9, scissor 19, scissor2 19, twinrush 14, twingale 7, lance 15, tides 9 | shogun in js/numbers.js; rules in js/shogun.js |
| Mountain Witch | 250 / 720 / 1280 / 1800 | 120 / 220 / 320 / 420 | 55% health | knives 8, knives2 8, potion 6, cut 9, feed 10, claw1 12, claw2 12, claw3 16, maul 7 | witch in js/numbers.js; rules in js/witch.js |
| Scoutmaster | 104 / 208 / 351 / 481 | 120 / 180 / 240 / 300 | none | swipe 12, swipe2 12, slam 18, hold 50 | scoutmaster in js/numbers.js; rules in js/scoutmaster.js |
