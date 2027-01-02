// Scout Island, with Ember Isle, the Scouts and Big Toast: what the menus say about it, and which files belong to it. Everything on a card is there before the menu opens; the files are only fetched once somebody goes there (see catalog.js, which also explains the fields).
export default {
  level:{ id:'isle', tier:0, page:'island', friends:'isle', name:'Scout Island', arena:'emberisle', boss:'Big Toast', others:13, top:'scoutisland', crowd:{ seconds:24 }, start:'the beach', at:'on the beach', ride:'cannon', place:'the island', on:'on the island', in:'in the cannon',
    goal:'Reach the Cannon', short:'Fight your way from the beach to Big Toast.', about:'Climb the island to the cannon at the top. It shoots you across to Big Toast’s arena. Beat him to win.', land:'You land on Scout Island',
    foes:'Scouts, Depraved Scouts, the Scout Sergeant and the Scoutmaster are in the way.', cover:'Trees, rocks and hills hide you', treasure:'Something useful is in the chest behind the Scoutmaster, and it’s different every time. It stays yours when you fall.', shared:'You climb the island together.', loot:'and there’s something in the chest for each of you',
    empty:'There may be a special attack to learn in the chest on this island. Somebody big stands in front of it.',
    // cast: everybody who stands there, by his id, the boss last; test/maps.test.mjs compares it with the level's list of places. data: the arenas whose models it is drawn from.
    cast:['scout','depraved','sergeant','scoutmaster','toast'], data:['emberisle'],
    // picture: the part of the level that its picture (img/level-isle.jpg) shows, in metres: its corner, how wide and how high; sea: the colour beyond it.
    picture:{ x:-12, z:-22, w:305, h:122, sea:'#1d86ae' },
    // jumps: places to try the jump in God mode, see jump-spots.js.
    jumps:[
      { name:'The cliff by the cannon', hint:'sprint and jump into the sea', from:[191,37.1,1.5] },
      { name:'A high terrace', hint:'jump down to the path', from:[172.3,34.2,5.5] },
      { name:'Attack from above', hint:'sprint, jump and attack on the way down', from:[172.3,34.2,5.5], mob:{ who:4, at:[159.3,47.2], face:5.5 } },
      { name:'The beach', hint:'jump standing, running and sprinting', from:[15,32,1.57] } ],
    rules:() => import('../../engines/level-rules.js'), world:() => import('./isle-world.js') },
  arenas:[ { id:'emberisle', place:5, name:'Ember Isle', picture:'map-emberisle.jpg', across:24, floor:{ arena:12, spawn:5 }, crowd:{ seconds:24 } } ],
  enemies:[
    { id:'scout', name:'Scout', the:'the Scout', weapon:'stick', who:'Your size, with a stick. He swings up to three times, blocks, parries and may step aside from a jump attack. Three hits beat him, and one parry breaks his posture.', bot:true,
    full:'Attacks, blocks and parries.',
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] },
      rules:() => import('./scout/scout.js'), look:() => import('./scout/scout-look.js') },
    { id:'depraved', name:'Depraved Scout', the:'the Depraved Scout', weapon:'broken stick', who:'A Scout who has lost his mind. He never blocks or parries. He rushes in with five wild swings, then trips and falls flat, and that’s your chance.', bot:true,
    full:'Rushes in, swings five times and falls over.',
    lacks:{ rows:['botw','atk','combo','thrust','dodge','dash','parry','blockc'], beh:['Block only','Parry only','Dodge only','Attack only'] },
      rules:() => import('./depraved/depraved.js'), look:() => import('./depraved/depraved-look.js') },
    { id:'scoutmaster', name:'Scoutmaster', the:'the Scoutmaster', weapon:'bare hands', who:'Half as tall again as you, unarmed, with very long arms. When they flash red he is about to grab you. You can’t block or parry that: roll, dash or step back.',
      rules:() => import('./scoutmaster/scoutmaster.js'), look:() => import('./scoutmaster/scoutmaster-look.js') },
    { id:'sergeant', name:'Scout Sergeant', the:'the Scout Sergeant', weapon:'sticks', who:'The Scout’s superior, with gold medals and a stick in each hand. He swings up to five times, blocks and parries. He has twice the Scout’s health: six hits beat him, and two parries break his posture.', bot:true,
    full:'Attacks, blocks and parries.', adds:{ atk:['Five attacks'] },
    lacks:{ rows:['botw','combo','thrust','dodge','dash'], beh:['Dodge only'], atk:['Charged attack'] },
      rules:() => import('./sergeant/sergeant.js'), look:() => import('./sergeant/sergeant-look.js') } ],
  bosses:[
    { id:'toast', name:'Big Toast', arena:'emberisle', place:1, weapon:'marshmallow sticks', who:'a giant scout on Ember Isle', size:'He’s three times your size, with nearly four times your health and double your posture. One fight decides it.', won:'Big Toast is down', lost:'You got toasted',
    parry:'sticks', tips:['His sticks flash red before the Cannonball leap and the Campfire spin. Those can’t be blocked or parried: roll or get away. The leap can also be jumped.','Double smash: he leans far back with both sticks over his head, and they flash yellow before they come down. That goes through a block: parry it or roll.'],
      rules:() => import('../../engines/boss.js'), look:() => import('./big-toast/big-toast-look.js') },
    { id:'scoutmaster', name:'Scoutmaster', arena:'emberisle', place:6, calm:true, weapon:'bare hands', who:'a mini-boss on Ember Isle', size:'He’s half as tall again as you and unarmed, with very long arms, with half as much health again as you and a little more posture. He has no second phase. One fight decides it.', won:'The Scoutmaster is down', lost:'You were screamed at',
    parry:'arms', tips:['Three blows: a long swipe, one with the other hand, then both arms down. You can parry all three. Before the third he stands there for a while with his arms behind his head, and they flash yellow: a block doesn’t help against that one.','His arms flash red before he grabs you. That can’t be blocked, parried or jumped: roll, dash or step back. If he catches you, his scream takes half your health.','Unlike other bosses he can be struck from behind: get round him while he’s busy with a blow or a friend.'],
      rules:() => import('./scoutmaster/scoutmaster.js'), look:() => import('./scoutmaster/scoutmaster-look.js') } ]
};
