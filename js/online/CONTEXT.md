# online/ - fights between browsers

One job: keep the copies of a fight the same in up to four browsers, and write fights down.

## Uses
`js/definitions/`, `js/rules/` and `js/engines/`.

## Open first
- Keeping copies in step, rollback, checking the host's state: `session.js`
- Invites and the connection: `connection.js`
- Fight logs: `fight-log.js`

## Keep true
- Only buttons are sent. Each browser plays the fight itself, and the host mends a copy that drifts
- A new field of the state has to pass the host's check in `session.js`, or a friend's copy is never mended. `test/accepts.test.mjs` finds it
- Browsers with different versions don't fight each other
- A log keeps no names, invite codes or addresses

## Check
`node tools/test-quick.mjs session accepts brawl island-coop`. These join copies through a pretend network, so no second computer is needed.
