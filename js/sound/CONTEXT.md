# sound/ - what one hears

One job: play sounds, places and music. It never touches the fight.

## Uses
`js/definitions/` only.

## Open first
- Single sounds, and how many takes each has: `audio.js`. The files are `sounds/<name><take>.flac`
- Which event of a fight makes which sound: `js/app/event-sounds.js`
- Music of the boss fights: `music.js`, the files in `sounds/music/`
- How the sound of a level works: `level-sound.js`. Each map's own plan is its `<map>-sound.js`

## Keep true
- Every sound is our own, computed or played by us
- Full music only in boss fights, and each piece only after Clarence has heard it
- No loop in a level may sound like a long breath of noise. Single things such as a bell come at odd times, never in the loop

## Check
`node tools/test-quick.mjs music level-sound`. Nobody can hear a test, so give Clarence the file to listen to.
