# Adding a mob, boss or level

Five steps. Each ends at a check, and the next one begins only after it. Do one thing at a time: a level with three new mobs is four rounds.

| Step | You need | You make | Check |
| --- | --- | --- | --- |
| 1. Card | `docs/new-content/card.md` | the filled-in feature card, in the thread | Clarence approves it |
| 2. Build | the card, and one of `mob.md`, `boss.md`, `level.md` | the code | `npm run test:quick` passes |
| 3. Measure | `tools/CONTEXT.md` | balance and weapon reports | the numbers fit the card, no limit went up |
| 4. Preview | `tools/film.mjs` | clips or pictures | Clarence approves them |
| 5. Release | `docs/rules/release.md` | a new version | all checks on GitHub pass |

The card belongs to this one feature, so it stays in the thread and not in the repo. What turned out to be true for everybody goes into the guide of its folder.

## For all three
- Copy the plainest example there is, don't start empty. `mob.md`, `boss.md` and `level.md` name it
- Everything new has an `id`, one lower-case word that never changes
- To see every place where something like it is wired in, search for the example's id: `grep -rl orcaxe js test tools`
- New scripts: `node tools/files.mjs`
