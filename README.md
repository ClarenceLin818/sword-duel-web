# Sword Duel, browser version

A test build of the 1v1 sword duel for play testing with friends. Three.js, no build step, no server of its own.

- **Tutorial**: one short lesson for each move, against a dummy.
- **Practice** against the AI, or **duel a friend**: make an invite link in the menu and send it. First to three rounds.
- **Free-for-all and teams** for up to four players: the invite opens a waiting room, where the host picks the mode and everyone their team. Last one, or last team, standing wins the round.
- **Fight the boss**, Big Toast, Sir Brightmane, Big Chop or The Shogun, alone or with up to three friends: the invite opens a waiting room, and the host starts the fight. Alone, **God mode** can be switched on in the menu: nothing hurts or stops you, and one hit beats the boss.
- **Scout Island**, a level for one player or for up to four friends together: from the beach up to the cannon at the top, past nine Scouts, two Depraved Scouts, a Scout Sergeant and the Scoutmaster in his cave, and then over to Big Toast's island. Each of them only comes for you once he sees you himself, up to ten metres in front of him with nothing in the way, or once you hit him. You can lock on to anyone you see within 18 metres, and he won't notice that. All who noticed you may attack at once. He also hears footsteps within two metres, even behind him, and turns round a moment later. **Crouch** with C and you make no sound, but you are slower. Three healing pots give back half your health each. A chest behind the Scoutmaster, opened with E, holds a **shotgun**, a second weapon for the left hand: it hits everyone in a cone in front of you, can't be blocked, never runs out, and needs ten seconds between shots. The middle of the reticle is red when it is ready and a shot would hit someone. Alone, **God mode** works here too: a grab still holds you but does no damage, one hit beats anyone, and the cannon or catapult takes you even while enemies are after you. It also shows on the ground where each enemy sees you: in yellow, or in red once he is after you. In every place with God mode, walls of purple light show the invisible barriers, and low orange ones where a hill is too steep to walk straight up. The map shows the same lines. In both levels, Respawn in the menu then takes the player back to the start with everything they have; without God mode it is greyed out. If you fall, you start again on the beach, and whoever you beat stays beaten. With friends, each enemy goes for whoever he sees or whoever hits him, everyone has their own pots and shotgun, whoever falls goes back to the beach alone while the others play on, and Big Toast is stronger the more of you there are.
- **Orc Canyon**, a second level in the same way: from a dry ford up through the orcs' camps to a catapult, past eleven Orcs, four Trolls and two Bullhorns, and over the wall into The Bonepit to Big Chop. It starts fresh, without anything from Scout Island. A fourth healing pot and Souls are in two chests, and a lever opens a shortcut.
- **Kingsbell Road**, a third level in the same way: from the fields over a bridge into a walled town, past twelve Knights, six Wizards, two Mounted Knights and a Grand Wizard, who guards the shotgun's chest on the roof of a tower with three floors. A small chest with a healing pot is in a hidden garden, and a lever opens a shortcut. A catapult throws the player to Sir Brightmane. Once he is beaten, a lever lowers the drawbridge back to the town and raises it again, and the castle's heavy doors can be pushed open. The king sits on his throne inside. One press in front of him, or any attack on him, begins a cutscene in which the player stabs him, throws him aside, sits down and puts on his crown. It can't be skipped, and it ends with a shot from the new king's face slowly back through the hall. With friends, everyone watches it, and then the others choose within 10 seconds, which a countdown at the top of the screen shows: "TAKE THE THRONE" or "Bend the Knee". Those who want the throne fight each other in the hall with full health, with their weapons and the shotgun if they have found it, but without healing pots, and the last one standing takes the crown and the throne in a second cutscene. Those who bend the knee kneel beside it.
- Keyboard and mouse, controller, or touch.
- Locked on to the opponent from the start, or a free camera. Without the lock, moves follow the camera's direction, which is sent with the buttons so that both browsers agree, and attacks, blocks, throws and shots go to the reticle in the middle of the screen (`sight` in js/sim.js). With several enemies, aiming the mouse at another one moves the lock to them.
- **The camera** is never inside anything and never looks through a wall. It takes the drawn scenery itself (`js/lens.js`), so new arenas need no list of walls: things that move sit in a group with `userData.moves`, and what doesn't count has `userData.air`. With little room behind the player it goes up and looks over them. Checked by `test/camera.test.mjs`.
- A full posture bar puts a fighter on one knee. Attack close to them is then a critical strike that can't miss, and until it is over nothing can hurt, stop or push whoever does it.
- **Ledges and falling**: in all levels a player who walks, runs, dashes, rolls or jumps over an edge, or over the open side of stairs and ramps, really falls (`p.aloft`, `p.base`) and comes down on the ground below, about 15 m out from the highest cliff and never faster than 22 m/s (`AIR` in `js/sim.js`). Falls never hurt; after more than 3 m the landing takes twice as long. Whoever falls into the sea or the abyss (`DEEP`), or can't stay where they came down, is put back near the edge. An attack, a blow or a push stops at the edge (`dares` in `js/island.js`), and a jump pressed up to 0.12 s late still counts. What is a ledge says `js/edges.js`. Cave walls, trees, rocks, palisades, ropes and shut gates also stop everyone: every map exports `bars(x,z,y)` and `DEEP` for that. Mobs never fall: one who is cut off by a ledge goes round or gives up (`ISLAND.cut`). Checked by `test/fall.test.mjs`.
- **God mode menu**: while God mode is on in a level played alone, the menu has one more tab with Respawn and Jump Testing. The places are in `js/jump-spots.js`. The game being played waits meanwhile and goes on where it was (`G.trial` in `js/main.js`).
- **Dead allies**: in all levels a mob who sees a dead ally goes to the body, looks at it, searches a few places near it and then goes home. He tells nobody, and each body alarms him once. A mob who sees an ally go after a player looks at him and walks after him slowly once he is 8 m away (`ISLAND.follow`), but only fights once he sees the player himself. Whoever gives up keeps his eyes on the player and backs away slowly until he loses sight of them (`ISLAND.parts`). Whoever is startled, by any of this, by footsteps or by the sight of a player, jumps a little and needs a moment (`ISLAND.startle`) before he acts. Mobs stand relaxed until they have noticed a player or a body. The numbers are in `ISLAND.alarm` in `js/island.js`.
- **Backstab**: an attack from close behind an enemy is a critical strike too, except on bosses. A red circle on an enemy means that attacking now would be a critical strike.
- Block held for a moment and then attack throws the weapon. Until it is picked up again there are only punches.
- **Inspect the fight** (in the menu) shows reach, timing windows, why hits landed or missed and the online delay. Against the AI it can pause, step and slow down. It can also save a **fight log**: a JSON file with readable lines and every button press, with no names, invite links or addresses.

## Run it on your computer
The page needs a web server, even locally: `npx serve` or `python -m http.server` in this folder, then open the address it prints.

## Put it online
Any static host works. On GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`. Raise `VERSION` in `js/net.js` whenever the rules, moves or stats change, so that two different versions can't be matched. Change the same number after every `?v=` in `index.html`, so that nobody's browser mixes old and new files; a test checks this.

## How online play works
- Two browsers connect directly (WebRTC). The free public [PeerJS](https://peerjs.com) service introduces them, and its relay is the fallback when a network blocks direct links. It has no uptime guarantee. To use your own, pass its address to `new Peer` in `js/net.js`.
- Players who connect directly can see each other's internet address.
- Both browsers run the whole duel (`js/session.js`): your buttons act at once, the other player's are predicted, and late ones are replayed. The host's copy settles any difference. With more than two players everyone is connected to the host, who passes the buttons on. This is for friends and does nothing against cheating.

## Files
| File | What it does |
|---|---|
| `js/sim.js` | Combat rules. No drawing, no network |
| `js/brawl.js` | What changes with three or four players against each other |
| `js/bot.js` | The AI opponent |
| `js/session.js`, `js/net.js` | Online play |
| `js/inspect.js`, `js/log.js` | The inspect mode, and the fight log. `read` and `replay` in `log.js` play a saved log again |
| `js/moves.js`, `js/pose.js` | Move data, and the solver that turns it into bone positions |
| `js/view.js`, `js/arena.js`, `js/geom.js` | Drawing |
| `js/lens.js` | Keeps the camera out of walls, terrain and things |
| `js/bosses.js`, `js/boss*.js`, `js/paladin*.js` | The bosses: the list of them, their rules, moves, models and drawing. How to add one is at the top of `bosses.js` |
| `js/island-map.js`, `js/island.js`, `js/island-world.js` | Scout Island: heights, places and who stands where; the rules, for one to four players; the drawing. Each mob fights with the rules of his own practice duel |
| `js/canyon-map.js`, `js/canyon.js`, `js/canyon-world.js`, `js/canyon-objects.js` | The same for Orc Canyon, on the rules in `island.js`. The last one is made by `tools/canyon-objects.mjs`: run it after changing what stands there |
| `js/kingdom-map.js`, `js/kingdom.js`, `js/kingdom-world.js`, `js/kingdom-objects.js` | The same for Kingsbell Road, with floors above each other (`up`), the drawbridge, the castle doors and the end at the throne. The last one is made by `tools/kingdom-objects.mjs`; `tools/kingdom-clips.mjs` finds things that stick into walls: run both after changing what stands there |
| `js/throne.js`, `js/throne-fight.js`, `js/king-model.js`, `js/king-view.js` | The end of Kingsbell Road: when and where everything happens in its cutscenes and how the camera shows it, the fight for the throne by the rules of a free-for-all (`js/brawl.js`), and the king's body and crown. What follows what (`ACT`) is in `js/kingdom.js` |
| `js/push.js` | How a player pushes the castle doors open |
| `js/level-map.js`, `img/level-*.jpg` | The map (M) and the minimap in the levels. The pictures are made by `tools/level-maps.html`: run it after changing how a level looks |
| `js/lands.js` | What the menus and the fight screen say about the levels |
| `js/shotgun.js` | How the shotgun and its chest look, and the arm that fires it. The numbers are in `ISLAND.gun` in `island.js` |
| `js/gift.js` | The Gods' offer: after five deaths to the same boss a player is asked whether they want help. Yes lays the shotgun in front of them. All its numbers and words |
| `js/boss-gun.js` | The shotgun in a boss fight, put round every boss's rules in `js/bosses.js` |
| `js/ui.js`, `js/input.js`, `js/audio.js` | Menu and fight screen, controls and sounds (files in `sounds/`) |
| `js/music.js` | The boss fights' music: which piece, when it changes, how it ends (files in `sounds/music/`) |
| `data/` | Fighters, weapons, weapon stats and arena layouts, exported from the game's design files |

Tests: `node --test "test/*.test.mjs"`

## Other people's work in here
The music is our own, played on recordings of single notes from VSCO 2 Community Edition and VCSL by Versilian Studios (CC0, no conditions). three.js and PeerJS (MIT) and the Rubik font (OFL). Licences are in `vendor/`.
