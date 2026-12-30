// Orc Canyon, with The Bonepit, the orcs and Big Chop: what the menus say about it, and which files belong to it. Everything on a card is there before the menu opens; the files are only fetched once somebody goes there (see catalog.js, which also explains the fields).
export default {
  level:{ id:'canyon', tier:1, page:'canyon', friends:'canyonroom', name:'Orc Canyon', arena:'orcpit', boss:'Big Chop', others:16, top:'orcpit', start:'the dry ford', at:'at the dry ford', ride:'catapult', place:'the canyon', on:'in the canyon', in:'in the catapult',
    goal:'Reach the Catapult', short:'Fight your way up through the orcs to Big Chop.', about:'Climb the canyon to the catapult at the top. It throws you over the wall into The Bonepit, where Big Chop waits. Beat him to win.', land:'You start at the dry ford of Orc Canyon',
    foes:'Orcs, Trolls who throw spears and two huge Bullhorns are in the way. The Troll Chieftain waits in a cave beside it.', cover:'Rocks, huts and hills hide you', treasure:'Three chests glow golden: one behind the Troll Chieftain in his den, one hidden on a ledge, and the best one in the orc fortress behind Big Chop’s arena.', shared:'You climb the canyon together.', loot:'and there’s something in every chest for each of you',
    finds:['pot'], gets:{ portal:() => 'The way to the fortress is open|Climb up through its gate. A chest is waiting before the keep, and the Portal in its yard' },
    // cast: everybody who stands there, by his id, the boss last; test/maps.test.mjs compares it with the level's list of places. data: the arenas whose models it is drawn from.
    cast:['orcclub','orcaxe','troll','chieftain','bullhorn','chop'], data:['orcpit'],
    // picture: the part of the level that its picture (img/level-canyon.jpg) shows, in metres: its corner, how wide and how high; sea: the colour beyond it.
    picture:{ x:-22, z:-61, w:406, h:110, sea:'#c98b62' },
    // jumps: places to try the jump in God mode, see jump-spots.js.
    jumps:[
      { name:'A canyon ledge', hint:'jump down to the canyon floor', from:[158.6,3.6,3.93] },
      { name:'Escape from an Orc', hint:'jump off the ledge ahead', from:[158.1,-7.6,5.5], mob:{ who:1, at:[162.8,-12.4], face:5.5, chases:true } } ],
    rules:() => import('./canyon.js'), world:() => import('./canyon-world.js') },
  arenas:[ { id:'orcpit', place:7, name:'The Bonepit', picture:'map-orcpit.jpg', across:24, floor:{ arena:12, spawn:5, crowd:true }, crowd:{ seconds:18, people:true, voice:'orc' } } ],
  enemies:[
    { id:'orcclub', name:'Orc with a club', the:'the Orc', weapon:'wooden club', who:'One of Big Chop’s people, your size. He swings a wooden club up to three times, slowly but far, blocks and parries. Four hits beat him, and one parry breaks his posture.', bot:true, basic:true,
      rules:() => import('./orcmob.js'), look:() => import('./orcmob-look.js') },
    { id:'orcaxe', name:'Orc with an axe', the:'the Orc', weapon:'small axe', who:'One of Big Chop’s people, your size. His small axe is quick but short, and he leaps at you with the third chop. He blocks and parries. Four hits beat him, and one parry breaks his posture.', bot:true, basic:true,
      rules:() => import('./orcmob.js'), look:() => import('./orcmob-look.js') },
    { id:'troll', name:'Troll', the:'the Troll', weapon:'spears', who:'A stooping hunter, a quarter taller than you, with a long spear. He strikes up to three times, and from further away he throws his spears. He never runs out of them. He never blocks or parries. Four hits beat him, and one parry breaks his posture.',
      rules:() => import('./troll.js'), look:() => import('./troll-look.js') },
    { id:'chieftain', name:'Troll Chieftain', the:'the Troll Chieftain', weapon:'a long war spear', who:'The oldest and strongest of the Trolls, half as tall again as you. He throws three spears in a row and strikes three times up close, and you can parry all of that. He never blocks or parries himself. When his spear flashes red he leaps at you: roll or jump, then hit him while it is stuck. At half health he roars. Hit him before the roar, or he fights in a frenzy with a red fourth blow.',
      rules:() => import('./chieftain.js'), look:() => import('./chieftain-look.js') },
    { id:'bullhorn', name:'Bullhorn', the:'Bullhorn', weapon:'tree log', who:'A bull twice your size who fights with a whole tree log. You can block and parry his three blows. When the log flashes red he is about to slam it down, and nothing stops that: roll, dash or step aside, then hit him while he catches his breath. Ten hits beat him, and three parries break his posture.',
      rules:() => import('./bullhorn.js'), look:() => import('./bullhorn-look.js') } ],
  bosses:[
    { id:'chop', name:'Big Chop', arena:'orcpit', place:3, weapon:'a one-sided axe', who:'a giant orc in The Bonepit', size:'He’s three times your size, with nearly five times your health and more than double your posture. One fight decides it.', won:'Big Chop is down', lost:'You got chopped',
    parry:'axe', tips:['The axe flashes red before the Earthbreaker, the Red whirlwind, the Shoulder charge and the Homing axe. Those can’t be blocked or parried: roll or get away.','Earthbreaker: he leaps at you and cracks the ground with his foot. It only hurts those who stand on it, so you can jump it.','Shoulder charge: he scrapes the ground with his foot, turns his shoulder to you, his whole body and his axe flash red, and he runs right across the arena. Wait until he runs, then roll or dash aside. He needs a moment to stop: that’s your chance.','Homing axe: he throws his axe at you, and it bounces off the edge of the arena and flies back to him. It hurts on both ways, so keep off the red path on the floor. Thrown from over his head it flies in a narrow line, so step aside; from his side it sweeps wide and low, so jump it or roll through. Until he catches it he can’t attack.'],
      rules:() => import('./orc.js'), look:() => import('./orc-look.js') },
    { id:'chieftain', name:'Troll Chieftain', arena:'orcpit', place:7, calm:true, weapon:'a long war spear', who:'a mini-boss in The Bonepit', size:'He’s half as tall again as you, with nearly twice your health and one and a half times your posture. One fight decides it.', won:'The Troll Chieftain is down', lost:'The Trolls have a new trophy',
    parry:'spear', tips:['Up close he strikes three times, and from further away he throws three spears in a row. You can block and parry all of them.','His spear flashes red before he leaps at you. The ground shakes round where he lands: jump, roll or get well away. Then his spear is stuck for a moment, and that’s your chance.','At half health he plants his spear and roars. Hit him before the roar and it stops; otherwise his combo gets a fourth blow that flashes red. Roll away from that one.','Unlike other bosses he can be struck from behind.'],
      rules:() => import('./chieftain.js'), look:() => import('./chieftain-look.js') } ]
};
