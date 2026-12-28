# Playtest loop

## After friends play (copy these three questions to them)

1. Which fight or enemy was the most fun, and which felt unfair or boring?
2. Was there a moment you didn't understand why you were hit or why you died?
3. What is the one thing you would change?

Optional: press I in a fight for the inspect view, and send the fight log of a fight that felt wrong. A log replays exactly.

## What we do with the answers

- Collect them in one list. Sort into: unclear (a readability fix), unfair (a number), boring (a design question for Clarence).
- Numbers go into one tuning pass. Run `npm run balance` before and after, and keep both tables in the release note.
- Anything bigger gets a feature card.

## The balance script

`npm run balance` plays two scripted players against every mob and boss in seconds, at no AI cost. It flags mobs that a button masher nearly always beats (pushover) and mobs neither player can beat (wall). It compares enemies with each other; it does not say how a person will do. Bosses are expected to beat players this simple.

It also runs every night on GitHub (`.github/workflows/balance.yml`, 60 fights each, no AI tokens). The latest report, with what moved since the one before, is [BALANCE.md on the branch `balance`](https://github.com/ClarenceLin818/sword-duel-web/blob/balance/BALANCE.md). Read it with `git fetch origin balance && git show FETCH_HEAD:BALANCE.md`. Nothing is written when nothing changed.
