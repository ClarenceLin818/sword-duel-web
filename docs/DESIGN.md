# Design: what this game is

One page. Read it before proposing or building a feature. Clarence confirmed the pillars below on 29 Dec 2026. An idea that serves none of them is reshaped or dropped before anyone builds it.

## The game in one line

An online sword game with a chunky low-poly look and demanding parry-based fights: duels, boss fights and levels with mobs, alone or with up to three friends.

## Pillars

1. **Read, then react.** Every attack shows itself before it lands. A red flash means it can't be blocked or parried, so move. A yellow flash means a charged attack: a parry stops it, a block doesn't. Anything else can be blocked or parried. Nobody should be hit without knowing why: if a playtester says "I couldn't have seen that coming", the attack is fixed.
2. **The parry is the best answer.** A parry guarantees a hit back and fills the enemy's posture bar. A full bar is a stagger and a critical strike. Blocking is safe but costs posture; dodging is for red attacks, and an answer to yellow ones for whoever doesn't dare to parry.
3. **Friendly look, serious fights.** Round faces and toy-like shapes, with fights that take skill. Humour lives in the look and the names, never in sloppy rules.
4. **Better with friends.** Every mode works alone and for up to four, and enemies stay interesting when they are outnumbered.
5. **Each enemy teaches one thing.** A mob is one clear idea (the Peasant only walks, the Wizard never guards, the Mounted Knight rides through you). A boss is an exam on what the level taught.

## Core rules in short (numbers: docs/ROSTER.md)

- Attack with a three-hit combo; hold to charge at any point of it. Block, parry (0.20 s window), dash, roll (both briefly invincible), jump, sprint, crouch.
- Health and posture. Blocked hits cost double posture; posture doesn't recover while blocking. A full posture bar staggers; it never kills.
- Charged attacks, which are regular ones held for longer, flash yellow: no block, but a parry stops them. Jump attacks flash red: no block, no parry. Critical strike on a staggered enemy or from behind (backstab); the striker is invincible during it.
- Weapon throw, weak punch while unarmed, spin attack (from level chests), shotgun (from the Gods' offer after five deaths to one boss).
- Bosses: two phases, a shockwave at half health, automatic lock-on, music. Levels: sight and hearing, pots, chests, Souls and four stats.
- No automatic lock-on except for bosses. Full music only in boss fights. A level has sounds tied to where one stands and a few short phrases of music, which stop when an enemy notices the player (`js/level-sound.js`).

## How a feature gets made

1. An idea goes into the inbox (any message from Clarence).
2. Anything bigger than a number change gets a feature card (`docs/FEATURE_CARD.md`), checked against the pillars.
3. Looks, sounds, maps and enemies get a preview first.
4. Built from the kits: `docs/NEW_MOB.md`, `docs/NEW_BOSS.md`, `docs/NEW_LEVEL.md`.
5. Numbers are tuned in passes, with `npm run balance` before and after, and with friends' answers (`docs/PLAYTEST.md`).

## Port

The game is built for the web first and ported to an engine once it is complete. Keep numbers in data or in one spec object per enemy, and behaviour in code, so that the port can read the same numbers.
