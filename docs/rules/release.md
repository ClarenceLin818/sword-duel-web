# Releasing a version

A push to `main` publishes the live game within minutes.

1. Changed a file in `js/`, `css/` or `data/`, or `index.html`? Raise `data-version` in `index.html` by one. It stands nowhere else. Guides and tests need no new version.
2. Added, moved or removed a script: `node tools/files.mjs`.
3. Only tidied up? Begin a line of the commit message with `Plays the same`. GitHub then compares the fights with the version before.
4. Push your branch. The three checks on GitHub, tests, browser and same, have to pass for exactly the commit that goes to `main`.
5. Merge.

## Never
- Force push `main`, or push from a clone older than 27 December 2026 12:56. History was rewritten then, to remove a sound that must not return.
- Lower the number. To undo a release, revert it and release that as a new version, because browsers with different versions can't fight each other.

## Needs Clarence first
A new mob, boss or map, a piece of music, and anything that looks or plays differently on purpose.
