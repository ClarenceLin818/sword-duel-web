# Roster: every number that decides a fight

Made by `node tools/roster.mjs` from the game's code. Do not edit by hand: change the number where the last column says, then run the tool again.

A player has 100 health and 100 posture. A blocked hit costs 2x the posture below, a clean hit 1x. Parry window 0.2 s.

## Weapons

| Weapon | Damage of slash 1, 2, 3, thrust | Posture cost | Time to hit (s) | Where |
| --- | --- | --- | --- | --- |
| quillblade | 9 / 8 / 12 / 25 | 12 / 12 / 12 / 24 | 0.4 / 0.3 / 0.45 / 0.8 | js/weapons.js |
| broadwing | 16 / 16 / 24 / 36 | 19 / 19 / 25 / 38 | 0.6 / 0.5 / 0.7 / 1.1 | js/weapons.js |
| longbill | 8 / 7 / 11 / 22 | 12 / 14 / 17 / 26 | 0.45 / 0.35 / 0.4 / 0.9 | js/weapons.js |

## Weapon classes

Who carries which weapon, and when its basic blows land, in seconds from their start. The blows, their rhythm, side and sound are the class’s; a weapon only makes all of them faster or slower. Change them in js/weapon-classes.js, never for one enemy.

How fast enemies use a weapon beside a player, by role: weak 0.9, basic 0.9, inter 0.9, tank 0.9, boss 0.9, ranged 1, mini 1.

### Sword

| Who | Weapon | Speed | Shoulder cut | Backhand | Overhead cut | Charged thrust | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Players | Quillblade | 1 | 0.4 | 0.3 | 0.45 | 0.8 |  |
| Knight | Knight’s sword | 0.9 | 0.44 | 0.33 | 0.5 |  | a thrust past his shield |
| Mounted Knight | Cavalry sabre | 0.72 | 0.56 | 0.42 |  |  |  |
| Hatamoto | Long sword | 0.83 | 0.48 | 0.36 | 0.54 |  | a rising cut |
| Samurai | Katana | 0.95 | 0.42 | 0.32 | 0.48 |  | a rising cut |
| The Shogun | Katana | 0.95 | 0.42 | 0.32 | 0.48 |  | a rising cut |

### Axe

| Who | Weapon | Speed | Side chop | Backhand hook | Overhead chop | Charged leaping chop | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Players | Broadwing | 1 | 0.6 | 0.5 | 0.7 | 1.1 |  |
| Orc with an axe | Small axe | 1.35 | 0.44 | 0.37 | 0.52 |  | a leaping chop |
| Big Chop | Great axe | 0.86 | 0.7 | 0.58 |  |  |  |

### Spear

| Who | Weapon | Speed | Thrust | High thrust | Wide sweep | Charged lunge | Backhand sweep | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Players | Longbill | 1 | 0.45 | 0.35 | 0.4 | 0.9 |  |  |
| Troll | Troll’s spear | 1 | 0.45 |  | 0.4 |  |  |  |
| Troll Chieftain | War spear | 1 | 0.45 |  | 0.4 |  | 0.26 |  |

### Stick

| Who | Weapon | Speed | Swat | Back swat | Bonk | Follow-up from the right | Follow-up from the left | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scout | Stick | 0.9 | 0.45 | 0.35 | 0.55 |  |  |  |
| Depraved Scout | Stick, broken off | 1.26 | 0.32 |  | 0.39 | 0.19 | 0.19 |  |
| Scout Sergeant | Two sticks | 0.9 | 0.45 |  | 0.55 | 0.27 | 0.27 |  |
| Big Toast | Two long sticks with marshmallows on their ends | 0.72 | 0.56 | 0.44 |  |  |  |  |

### Club

| Who | Weapon | Speed | Club swing | Back swing | Club overhead | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- |
| Orc with a club | Wooden club | 0.9 | 0.56 | 0.44 | 0.69 | he jumps and flattens you |

### Hoe

| Who | Weapon | Speed | Hoe sweep | Back sweep | Hoe overhead | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- |
| Peasant | Hoe | 0.77 | 0.66 | 0.51 | 0.81 | he breaks the ground, and it sticks |

### Log

| Who | Weapon | Speed | Log sweep | Back sweep | Log overhead | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- |
| Bullhorn | Tree log | 0.9 | 0.66 | 0.51 |  |  |

### Hammer

| Who | Weapon | Speed | Hammer swing | Back swing | Hammer overhead | A shape of its own |
| --- | --- | --- | --- | --- | --- | --- |
| Sir Brightmane | War hammer | 1.03 | 0.63 | 0.49 |  |  |

## Mobs

| Mob | Health | Posture | Attacks and damage | Where |
| --- | --- | --- | --- | --- |
| Scout | 24 | 40 | blow 1 8, blow 2 8, blow 3 12 | scout in js/numbers.js; rules in js/scout.js |
| Depraved Scout | 24 | 40 | blow 1 6, blow 2 6, blow 3 6, blow 4 6, blow 5 12 | depraved in js/numbers.js; rules in js/depraved.js |
| Scoutmaster | 143 | 120 | swipe 12, swipe2 12, slam 18, hold 50 | scoutmaster in js/numbers.js; rules in js/scoutmaster.js |
| Scout Sergeant | 48 | 60 | blow 1 6, blow 2 6, blow 3 6, blow 4 6, blow 5 12 | sergeant in js/numbers.js; rules in js/sergeant.js |
| Orc with a club | 32 | 40 | blow 1 11, blow 2 11, blow 3 16 | orcclub in js/numbers.js; rules in js/orcmob.js |
| Orc with an axe | 32 | 40 | blow 1 8, blow 2 8, blow 3 12 | orcaxe in js/numbers.js; rules in js/orcmob.js |
| Troll | 24 | 40 | stab 12, sweep 12, plunge 18, javelin 12, heave 24 | troll in js/numbers.js; rules in js/troll.js |
| Troll Chieftain | 191 | 160 | gore 16, scythe 16, crash 22, fling1 14, fling2 14, fling3 14, skyfall 30, reaper 16, gore2 16, crash2 22, rain 14 | chieftain in js/numbers.js; rules in js/chieftain.js |
| Bullhorn | 80 | 100 | reap 16, reap2 16, ram 24, timber 36 | bullhorn in js/numbers.js; rules in js/bullhorn.js |
| Knight | 32 | 40 | blow 1 8, blow 2 8, blow 3 12 | knight in js/numbers.js; rules in js/knight.js |
| Wizard | 24 | 40 | bolt 12, crook 12 | wizard in js/numbers.js; rules in js/wizard.js |
| Mounted Knight | 80 | 100 | hew 12, cross 12, trample 18, ridedown 27 | mounted in js/numbers.js; rules in js/mounted.js |
| Grand Wizard | 160 | 140 | zap 18, scepter 18, storm 24, stream 6 | grandwizard in js/numbers.js; rules in js/grandwizard.js |
| Archer | 24 | 40 | arrow 10, longdraw 20, bowswipe 8, bowreturn 8 | archer in js/numbers.js; rules in js/archer.js |
| Hatamoto | 64 | 60 | blow 1 12, blow 2 12, blow 3 18 | hatamoto in js/numbers.js; rules in js/hatamoto.js |
| Samurai | 32 | 60 | blow 1 10, blow 2 10, blow 3 14 | samurai in js/numbers.js; rules in js/samurai.js |
| Peasant | 24 | 40 | blow 1 11, blow 2 11, blow 3 16 | peasant in js/numbers.js; rules in js/peasant.js |
| Sumo | 80 | 100 | palm 10, palm2 10, palm3 16, hold 8, tackle 24 | sumo in js/numbers.js; rules in js/sumo.js |

## Bosses

Health and posture against 1 / 2 / 3 / 4 players.

| Boss | Health | Posture | Second phase from | Attacks and damage | Where |
| --- | --- | --- | --- | --- | --- |
| Big Toast | 384 / 768 / 1152 / 1536 | 200 / 240 / 280 / 320 | 50% health | swat 16, swat2 16, smash 22, drum 8, poke 16, clap 18, behind 14, behindL 14, flop 26, spin 14 | toast in js/numbers.js; rules in js/boss.js |
| Sir Brightmane | 481 / 962 / 1443 / 1924 | 240 / 280 / 320 / 360 | 50% health | swing 16, backswing 16, overhead 26, uppercut 20, butt 9, charge 20, behind 16, behindL 16, quake 24, whirl 18, light 30, spears 16 | bright in js/numbers.js; rules in js/paladin.js |
| Big Chop | 481 / 962 / 1443 / 1924 | 240 / 280 / 320 / 360 | 50% health | chop 16, chop2 16, cleave 28, hook 14, charge 18, short 9, behind 18, behindL 18, rush 22, stomp 30, whirl 20, shoulder 26, halt 26, hurl 14, skim 14 | chop in js/numbers.js; rules in js/orc.js |
| The Shogun | 481 / 962 / 1443 / 1924 | 240 / 280 / 320 / 360 | 50% health | kesa 12, kesa2 12, rise 11, fall 16, still 18, level 13, lunge 13, dashcut 16, gale 7, iai1 26, cast 14, press 13, sidecut 12, needle 12, flow 9, scissor 19, twinrush 14, twingale 7, lance 15, tides 9 | shogun in js/numbers.js; rules in js/shogun.js |
| Mountain Witch | 191 / 382 / 573 / 764 | 160 / 200 / 240 / 280 | 55% health | knives 8, knives2 8, potion 6, cut 9, feed 10, claw1 12, claw2 12, claw3 16, maul 7 | witch in js/numbers.js; rules in js/witch.js |
| Scoutmaster | 143 / 286 / 429 / 572 | 120 / 160 / 200 / 240 | none | swipe 12, swipe2 12, slam 18, hold 50 | scoutmaster in js/numbers.js; rules in js/scoutmaster.js |
| Troll Chieftain | 191 / 382 / 573 / 764 | 160 / 200 / 240 / 280 | none | gore 16, scythe 16, crash 22, fling1 14, fling2 14, fling3 14, skyfall 30, reaper 16, gore2 16, crash2 22, rain 14 | chieftain in js/numbers.js; rules in js/chieftain.js |

## Types of attack

What each type has in common: docs/MOB_RULES.md. ! flashes red: neither a block nor a parry helps. * flashes yellow: a parry helps, a block doesn’t.

| Enemy | combo | charged | heavy | jump | charge | whirl | shot | area | grab | hold | skid | teleport | step | ward |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scout | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Depraved Scout | slash1, slash2, slash3, slash4, slash5 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Scoutmaster | swipe, swipe2 | slam* |  |  |  |  |  |  | grab! | hold |  |  |  |  |
| Scout Sergeant | slash1, slash2, slash3, slash4, slash5 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Orc with a club | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Orc with an axe | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Troll | stab, sweep | heave* |  | plunge |  |  | javelin |  |  |  |  |  | skip |  |
| Troll Chieftain | gore, scythe, reaper, gore2 |  |  | crash, skyfall!, crash2 |  |  | fling1, fling2, fling3, rain |  |  |  |  |  | leapback, warcry |  |
| Bullhorn | reap, reap2 |  | ram! |  |  |  |  | timber! |  |  |  |  |  |  |
| Knight | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Wizard | crook |  |  |  |  |  | bolt |  |  |  |  |  | retreat |  |
| Mounted Knight | hew, cross |  | trample! |  | ridedown! |  |  |  |  |  |  |  |  |  |
| Grand Wizard | scepter |  |  |  |  |  | zap | storm!, stream! |  |  |  | blink |  |  |
| Archer | bowswipe, bowreturn | longdraw* |  |  |  |  | arrow |  |  |  |  |  | hopback |  |
| Hatamoto | slash1, slash2, slash3 | thrust*, charge2*, charge3* |  |  |  |  |  |  | grab! | hold |  |  |  |  |
| Samurai | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Peasant | slash1, slash2, slash3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Sumo | palm, palm2 |  | palm3 |  | tackle! |  |  |  | grab! | hold | skid |  |  |  |
| Big Toast | swat, swat2, drum, poke, behind, behindL | smash* | clap | flop! |  | spin! |  |  |  |  |  |  |  |  |
| Sir Brightmane | swing, backswing, butt, behind, behindL |  | overhead, uppercut |  | charge | whirl! |  | quake!, light!, spears! |  |  |  |  |  | shaftup, shaftheld |
| Big Chop | chop, chop2, hook, short, behind, behindL |  | cleave | stomp! | charge, rush, shoulder! | whirl! | hurl!, skim! |  |  |  | halt |  |  |  |
| The Shogun | kesa, kesa2, rise, fall, level, lunge, press, sidecut, needle, flow | still*, iai1* | scissor |  | dashcut, twinrush | gale, twingale | lance, tides |  | seize! | cast! |  |  |  | bladeup, bladeheld, bladeturn |
| Mountain Witch | cut, claw1, claw2 |  | claw3 |  |  |  | knives, knives2, potion |  | bite!, pounce! | feed, maul |  |  | flit, skitter, sprint | sleeveup, sleeveturn |
