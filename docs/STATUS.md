# Status of the branches

Made by `npm run status` from git and GitHub. Do not edit by hand. It shows one moment: run it again before relying on it.

Made: 2 Jan 2027, 12:51 am (Brisbane).

## Live

Version 131, `main` at 2345af8. GitHub checks: passed: browser, tests.

## Waiting: not in `main`

Being in this list does not mean a branch should be released. "Inside" names other waiting branches that already hold all of its work.

| Branch | Last commit | Ahead / behind `main` | GitHub checks | Inside | Latest change |
| --- | --- | --- | --- | --- | --- |
| `handling` ab48236 | 2027-01-01 | 7 / 0 | running |  | Tests follow the lower, longer blows |
| `kingdom-areas` ff4567b | 2026-12-31 | 9 / 0 | passed: browser, tests |  | Tests: the camera and the shut gate no longer look for Kingsbell Road's old files |
| `spin-and-throw-extras` af6df0f | 2026-12-29 | 2 / 148 | none ran | `main` has the same changes | A grab catches a player during the spin attack too |
| `shogun-grab-height` 76cade7 | 2026-12-29 | 1 / 148 | none ran |  | Shogun's throw: the player is drawn on the ground of the level, not at height 0 |
| `red-spin` 012a567 | 2026-12-29 | 2 / 149 | none ran |  | Keep a comment as it was, so that the throw changes merge cleanly |
| `shockwave` 80fe8f4 | 2026-12-28 | 1 / 160 | none ran |  | Shockwave when a boss's second phase begins: hurts everyone near and throws them back |
| `mini-fires` 2ce81c9 | 2026-12-28 | 1 / 174 | none ran |  | No campfires on the map and the minimap |
| `zoom` 70925c5 | 2026-12-28 | 1 / 189 | none ran |  | The big map zooms with the wheel and moves with the left mouse button; the minimap shows twice as far, with... |

## Merged: all of it is in the live game

| Branch | Last commit | In since version |
| --- | --- | --- |
| `release-131` 2345af8 | 2026-12-31 | 131 |
| `clubs` 10f33e8 | 2026-12-31 | 131 |
| `census` 030b921 | 2026-12-31 | 131 |
| `tests-items` be9f032 | 2026-12-31 | 131 |
| `tests` df8c5cf | 2026-12-31 | 131 |
| `weapon-classes` 93290b7 | 2026-12-31 | 131 |
| `fair-hits` cf5470e | 2026-12-30 | 131 |
| `canyon` 9febcb0 | 2026-12-30 | 130 |
| `charged-yellow` 4af6ada | 2026-12-30 | 130 |
| `items` 16e5384 | 2026-12-30 | 131 |
| `areas` 5707578 | 2026-12-30 | 130 |
| `shared-types` 5f21db0 | 2026-12-30 | 130 |
| `foundation` 18b0d05 | 2026-12-30 | 130 |
| `fix-fight-screen` 0aaf544 | 2026-12-30 | 129 |
| `runs-and-tiers` e22615b | 2026-12-29 | 128 |
| `throne-battle` 1df1405 | 2026-12-29 | 127 |
| `jump-aim` d94fc5b | 2026-12-29 | 127 |
| `no-level-cap` 28841e2 | 2026-12-29 | 127 |
| `throw-aim` 2888c73 | 2026-12-29 | 127 |
| `level-sounds` 45a62df | 2026-12-29 | 126 |
| `kingdom-boss-check-fix` ad90df5 | 2026-12-29 | 126 |
| `shogun-fewer-grabs` a1b8aea | 2026-12-29 | 126 |
| `shogun-draw-sounds` 686b934 | 2026-12-29 | 125 |
| `scoutmaster-mini-boss` d1f19ca | 2026-12-29 | 125 |
| `shogun-grab-red` 64c09f6 | 2026-12-29 | 125 |
| `road-music` 5a841de | 2026-12-29 | 123 |
| `update` 0daa817 | 2026-12-28 | 118 |
| `pair` 64af810 | 2026-12-27 | 31 |
| `boss` dc03036 | 2026-12-27 | 20 |
| `island` 539e225 | 2026-12-27 | 19 |

## Reports only, never merged

- `balance` 66c26d1, 2026-12-31: Balance report for 2345af8
