// Kingsbell Road, with Kingsbell Square, the knights and wizards and Sir Brightmane: what the menus say about it, and which files belong to it. Everything on a card is there before the menu opens; the files are only fetched once somebody goes there (see catalog.js, which also explains the fields).
export default {
  level:{ id:'kingdom', tier:2, page:'kingdom', friends:'kingdomroom', name:'Kingsbell Road', arena:'kingdom', boss:'Sir Brightmane', others:21, top:'kingdom', start:'the fields', at:'in the fields', ride:'catapult', place:'the road', on:'on the road', in:'in the catapult',
    goal:'Reach the Catapult', after:() => 'Take the Throne', ends:'The throne is yours', short:'Fight your way through the king’s knights to Sir Brightmane.', about:'Follow the road from the fields up to the catapult. It throws you over the walls into Kingsbell Square, where Sir Brightmane waits. Once he is beaten, a drawbridge leads back and the doors of his castle can be opened. The king sits inside: take his throne to finish the level.', land:'You start in the fields below Kingsbell',
    foes:'Knights, Wizards who shoot fire and two Mounted Knights are in the way.', cover:'Houses, walls and towers hide you', treasure:'One chest is on the roof of the wizards’ tower, which a Grand Wizard protects, and one in a hidden garden. What is in them is different every time: a spin attack to learn, a fourth healing pot or Souls. A lever opens a shortcut.', shared:'You climb the road together.', loot:'and there’s something in both chests for each of you',
    finds:['gun'], gets:{ gates:() => 'The gates are open|The shortcut leads back to the first bell shrine', freed:() => 'Sir Brightmane is beaten|Lower the drawbridge to go back, or push open the castle’s doors and take the throne' }, empty:'There may be a special attack to learn in one of the chests on this road.',
    // cast: everybody who stands there, by his id, the boss last; test/maps.test.mjs compares it with the level's list of places. data: the arenas whose models it is drawn from.
    cast:['knight','wizard','grandwizard','mounted','bright'], data:['kingdom'],
    // picture: the part of the level that its picture (img/level-kingdom.jpg) shows, in metres: its corner, how wide and how high; sea: the colour beyond it.
    picture:{ x:-14, z:-60, w:432, h:124, sea:'#6d9a4e' },
    // jumps: places to try the jump in God mode, see jump-spots.js.
    jumps:[
      { name:'The wizards’ tower', hint:'walk or jump off the roof, over its low wall', from:[126,21,Math.PI], up:3 } ],
    rules:() => import('./kingdom.js'), world:() => import('./kingdom-world.js') },
  arenas:[ { id:'kingdom', place:6, name:'Kingsbell Square', picture:'map-kingdom.jpg', across:24, floor:{ arena:12, spawn:5 }, crowd:{ seconds:24 } } ],
  enemies:[
    { id:'knight', name:'Knight', the:'the Knight', weapon:'sword and shield', who:'One of Sir Brightmane’s foot soldiers, your size, in steel, with a sword and a shield. He cuts twice and then thrusts past his shield, blocks and parries. Four hits beat him, and one parry breaks his posture.', bot:true, basic:true,
      rules:() => import('./knight.js'), look:() => import('./knight-look.js') },
    { id:'wizard', name:'Wizard', the:'the Wizard', weapon:'staff', who:'A hooded mage of Sir Brightmane’s kingdom, your size. He shoots fire bolts from his staff, and swings it at you when you come close. You can block and parry both, but fire you only block still burns. He never does either. Hit him while he gathers his fire and it goes out. Three hits beat him, and one parry breaks his posture.',
      rules:() => import('./wizard.js'), look:() => import('./wizard-look.js') },
    { id:'mounted', name:'Mounted Knight', the:'the Mounted Knight', weapon:'cavalry sword', who:'An armoured knight on an armoured horse. You can block and parry his two cuts. When his sword flashes red his horse either rears up and brings its hooves down on you, or rides straight through you, and no guard stops that: roll, dash or run aside. Ten hits beat him, and three parries break his posture.',
      rules:() => import('./mounted.js'), look:() => import('./mounted-look.js') },
    { id:'grandwizard', name:'Grand Wizard', the:'the Grand Wizard', weapon:'staff', who:'The master of the wizards, in red robes and a crown. He shoots lightning, which you can block or parry. When his staff flashes red he calls it out of the sky: get off the marked spots, or keep running ahead of the long stream that follows you. Come too close and he teleports away, but not again for a while, and that’s your chance. Twenty hits beat him, and four parries break his posture.',
      rules:() => import('./grandwizard.js'), look:() => import('./grandwizard-look.js') } ],
  bosses:[
    { id:'bright', name:'Sir Brightmane', arena:'kingdom', place:2, weapon:'a warhammer', who:'a giant paladin in Kingsbell Square', size:'He’s more than twice your size, with nearly five times your health and more than double your posture. One fight decides it.', won:'Sir Brightmane has fallen', lost:'You were hammered',
    parry:'hammer', tips:['The hammer flashes red before the Sunquake, the Whirling hammer, the Sunspears and Dawnfall. Those can’t be blocked or parried: roll or get away.','Sunspears: his hammer glows and spears of light fall from the sky on the spots where you and your friends stand. Leave the ring before it closes.','Dawnfall: he holds the hammer up and calls down a light that hurts everyone inside the ring on the floor and gives him back a quarter of his health. Hit him hard enough before it lands and he drops to one knee instead.'],
      rules:() => import('./paladin.js'), look:() => import('./paladin-look.js') } ]
};
