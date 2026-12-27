// The fight screen and the menu. Layout, wording and rules follow the game's menu design; the title and invite pages are new.
import { ARMS, WEAPON_IDS, RULES, THROW, roundNumber } from './sim.js';
import { BOSSES } from './bosses.js';
import { LESSONS } from './tutorial.js';
import { PRESETS } from './bot.js';
import { FACE, LOOKS } from './view.js';
import { Inspector } from './inspect.js';
import { PAD, MOUSE, nice, DEFAULT_KEYS } from './input.js';

const $=s => document.querySelector(s), el=(tag,cls,txt) => { const e=document.createElement(tag); if (cls) e.className=cls; if (txt!=null) e.textContent=txt; return e; };
export const MAPS=[['The Saltworks','map-saltworks.jpg',24],['The Meadow','map-meadow.jpg',24],['The Birdcage','map-birdcage.jpg',12],['The Roost','map-roost.jpg',12],['Ember Isle','map-emberisle.jpg',24],['Kingsbell Square','map-kingdom.jpg',24],['The Bonepit','map-orcpit.jpg',24]];
const SIDES=['Red team','Teal team'];
const LINES={ quillblade:'Fast and even. The best one to start with.', broadwing:'Great axe. Slow, and crushes a block.', longbill:'Long spear. Strikes from furthest away.' };
export const wname=id => id[0].toUpperCase()+id.slice(1);
const BEHAVE={ 'Stand still':['idle','Does nothing. Good for testing attacks and damage.'], 'Block only':['block','Blocks every attack. Good for testing posture breaks.'], 'Parry only':['parry','Tries to parry every attack, at the chance set below.'], 'Dodge only':['dodge','Tries to dodge every attack and does nothing else. Good for chasing a moving target.'], 'Attack only':['attack','Attacks and never defends. Good for practising your parry.'], 'Full duel':['full','Attacks, blocks, parries, dodges and dashes like a player.'] };
const ATTACK={ Any:'any', 'One attack':1, 'Two attacks':2, 'Three attacks':3, 'Charged attack':'thrust' };
const TUNE=['react','parry','blockc','pause','combo','thrust','dodge','dash'], level=n => { const p=PRESETS[n.toLowerCase()]; return { react:p.reaction, parry:p.parry*100, blockc:p.block*100, pause:p.pause, combo:p.combo, thrust:p.thrust*100, dodge:p.dodge*100, dash:p.dash*100 }; };
const touchy=() => matchMedia('(pointer:coarse)').matches;
export const defaults=() => ({ name:'', map:0, wep:'quillblade', boss:BOSSES[0].name, god:'Off', botw:'Same as yours', beh:'Full duel', diff:'Normal', atk:'Any', ...level('Normal'), hold:'Off', endless:'Off', master:80, fx:90, qual:matchMedia('(pointer:coarse)').matches?'Medium':'High', ret:'On', lockUsed:'Off', aim:'Locked on', mouse:1.5, stick:1, invert:'Off', shake:100, flash:'Full', hud:100, ping:'On', pvp:'Free-for-all', inspect:'Off', keyset:4, keys:structuredClone(DEFAULT_KEYS) });
// Settings saved by an older version. New buttons get their usual key, or none if the player already uses that key for something else.
export function restore(old) {
  const S=defaults(); if (!old||typeof old!=='object') return S;
  // Fights used to start with a free camera, and that was saved for everyone, so only a choice made since then counts.
  for (const k in S) if (k!=='keys'&&k!=='keyset'&&(k!=='aim'||old.keyset>=4)&&typeof old[k]===typeof S[k]) S[k]=old[k];
  if (S.botw!=='Same as yours'&&!WEAPON_IDS.includes(S.botw.toLowerCase())) S.botw='Same as yours'; // a weapon that has been taken out
  if (!BOSSES.some(b => b.name===S.boss)) S.boss=BOSSES[0].name;
  if (!('dodge' in old)&&PRESETS[S.diff.toLowerCase()]) Object.assign(S,level(S.diff));
  const mine=old.keys&&typeof old.keys==='object'?{ ...old.keys }:{}; if (!(old.keyset>=2)) for (const k of ['Dash','Roll','Jump']) delete mine[k]; // their usual keys changed
  if (old.keyset===2&&mine.Dash?.[0]==='Tab') mine.Dash=[Object.values(mine).some(x => x?.[0]==='V')?'':'V',mine.Dash[1]]; // dash was on Tab for a short while
  const ok=k => Array.isArray(mine[k])&&mine[k].length===2&&mine[k].every(x => typeof x==='string')&&mine[k][1]!=='Left stick press';
  for (const k in S.keys) if (ok(k)) S.keys[k]=[...mine[k]]; for (const k in S.keys) if (!ok(k)) S.keys[k]=S.keys[k].map((n,j) => Object.keys(mine).some(x => ok(x)&&mine[x][j]===n&&n!=='Left stick')?'':n);
  return S;
}
export const botSettings=S => { const p=PRESETS[S.diff.toLowerCase()]||PRESETS.normal; return { ...p, mode:BEHAVE[S.beh][0], attackChoice:ATTACK[S.atk], hold:S.hold==='On', reaction:+S.react, parry:S.parry/100, block:S.blockc/100, pause:+S.pause, combo:+S.combo, thrust:S.thrust/100, dodge:S.dodge/100, dash:S.dash/100 }; };

export class UI {
  // G is the game: its state (mode, me, sim, net...) and the things the menu can ask it to do
  constructor(G) {
    this.G=G; this.open=true; this.path=['title']; this.dev='key'; this.capture=null; this.want=0; this.seen={};
    const bars='<div class="hp"><div class="late"></div><div class="now"></div><u></u></div><div class="po"><i></i><i></i><u></u></div>';
    $('#foe').innerHTML='<b></b>'+bars; $('#boss').innerHTML=`<div class="life"><b></b><output></output>${bars}</div>`; $('#boss').append($('#boss .po')); for (const e of document.querySelectorAll('.pal')) e.insertAdjacentHTML('beforeend',bars); $('#you').innerHTML=`<div class="face"></div><div class="bars"><div class="who"><b></b><span class="pips"><i></i><i></i><i></i></span><small class="bare" hidden>Unarmed</small></div>${bars}</div>`;
    this.insp=new Inspector(this); this.pages=this.makePages(); this.events(); new ResizeObserver(() => this.fit()).observe($('#stage')); this.fit(); this.draw();
  }
  get S() { return this.G.S; }
  get over() { return this.G.mode!=='title'&&(this.G.left||this.G.sim.s.phase==='over'); }
  // ---------- pages ----------
  makePages() {
    const G=this.G, ui=this, S=() => G.S, go=(t,p,cur) => ({ t, go:p, cur }), act=(t,f,cur) => ({ t, act:f, cur }), pick=(t,k,o) => ({ t, k, o }), slide=(t,k,a,b,st,f) => ({ t, k, a, b, st, f }), onoff=(t,k) => pick(t,k,['Off','On']), head=t => ({ head:t }), note=(t,warn) => ({ note:t, warn });
    const pct=v => Math.round(v)+'%', back=() => ui.back(), ask=(h,sub,no,yes,f) => ({ h, sub, big:1, rows:[act(no,back),act(yes,f)] });
    const inHand=() => G.mode==='title'?S().wep:G.sim.s.f[G.me].w, weapon=() => go('Weapon','wpn',S().wep===inHand()?wname(S().wep):`${wname(S().wep)}, ${G.boss?'next':ui.when()}`), map=() => go('Map','map',MAPS[G.mode==='title'?S().map:G.sim.s.map][0]);
    const name={ t:'Your name', text:'name' }, list=a => a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]||'your friend', foe=() => G.boss||G.brawl?list(G.others.map(G.nameOf)):G.foeName||'your friend', Foe=() => { const t=foe(); return t[0].toUpperCase()+t.slice(1); };
    // The boss being fought, and the choice of one for the next fight.
    const he=() => BOSSES[G.who], next=() => BOSSES[G.chosen], which=() => pick('Boss','boss',BOSSES.map(b => b.name)), god=() => onoff('God mode','god');
    // Who still has to agree to fight again.
    const unsure=() => list(G.others.filter(i => !G.sim.s.again[G.playerOf(i)]).map(G.nameOf));
    // The waiting room of a fight between friends. Everyone can change sides there, the host also the mode.
    const teams=() => G.net?.me?G.rules==='team':S().pvp==='Teams', looks=() => { const n=[0,0], T=G.teams; return G.room.map((_,i) => teams()?[[0,4,5],[1,6,7]][T[i]][n[T[i]]++]:i); };
    const brawlers=() => { const L=looks(), T=G.teams; return room().map((r,i) => ({ ...r, dot:LOOKS[L[i]].colour, has:(teams()?SIDES[T[i]]+', ':'')+r.has })); }, mine=() => G.teams[G.net?.me?G.seat:0]||0, swap=() => teams()&&G.room.length>1?[act('Change your team',() => G.swap(),SIDES[mine()])]:[];
    const room=() => G.room.map((p,i) => ({ who:(p.name||(i?'Friend':'Host'))+(i===(G.net?.me?G.seat:0)?' (you)':''), has:wname(WEAPON_IDS[p.weapon]) })), late=() => G.net?.me===0&&G.net.waiting||[];
    const over=() => { const w=G.sim.s.wins, me=G.me; if (G.boss) { const won=w[0]>0, left=Math.ceil(G.sim.s.f[1].health/G.sim.s.f[1].most*100); return { h:won?he().won:he().lost, sub:(won?`You won with ${wname(G.sim.s.f[me].w)}${G.pair?` and ${foe()}`:''}.`:`He had ${left}% of his health left.`)+(G.sim.helped?' God mode was on.':''), big:1, rows:[...(G.mode==='net'&&late().length?[act(`Fight again with ${list([...G.pals.map(G.nameOf),...late().map(n => n||'a friend')])}`,() => G.startParty())]:[]),act(G.again?`Waiting for ${unsure()}…`:'Fight him again',() => G.rematch()),...(G.mode==='ai'&&!G.pair?[god()]:[]),...(G.hosting&&G.hostBoss?[go(G.mode==='net'?'Waiting room, or another boss':'Waiting room','pair',`${G.room.length||1} of 4`)]:[]),...(G.mode==='ai'?[go('Choose another boss','boss')]:[]),weapon(),go('Inspect the fight','insp'),go('Settings','sound'),G.mode==='net'?go('Leave the boss fight','leave'):act('Leave the boss fight',() => G.leave())] }; }
      if (G.brawl) { const s=G.sim, side=s.side(me), won=G.sim.s.last===side, alone=s.settled(), host=G.net?.me===0; return { h:won?s.opts.team?'Your team wins':'You win':s.opts.team?`${SIDES[1-side]} wins`:`${G.nameOf(Math.max(0,G.sim.s.last))} wins`, sub:`${ui.tally().map(([t,n]) => `${t} ${n}`).join(', ')}. First to three rounds.`, big:1,
        rows:[...(alone?[note('Everyone on the other side has left.')]:[act(G.again?`Waiting for ${unsure()}…`:'Rematch',() => G.rematch())]),...(G.net?[go('Waiting room','pvp',host&&late().length?`${late().length} waiting`:'')]:[]),weapon(),...(host?[map()]:[]),go('Inspect the fight','insp'),go('Settings','sound'),go('Leave the fight','leave')] }; }
      return { h:w[me]>w[1-me]?'You win':'You lose', sub:`${w[me]} – ${w[1-me]}. Best of five against ${G.mode==='ai'?'the AI':foe()}.`, big:1,
      rows:[act(G.again?`Waiting for ${foe()}…`:'Rematch',() => G.rematch()),weapon(),...(G.mode==='net'&&G.me===1?[]:[map()]),go('Inspect the fight','insp'),go('Settings','sound'),G.mode==='ai'?act('Leave practice',() => G.leave()):go('Leave duel','leave')] }; };
    const open=() => `Your invite to ${{ '':'a duel', boss:'the boss fight', pvp:'a fight with friends' }[G.hostKind]} is still open. Cancel it to make a new one.`;
    // The page that makes an invite, to a duel or to the boss fight.
    const invite=boss => { const h=boss?'Fight with friends':'Duel a friend', other=G.hosting&&G.hostKind!==(boss?'boss':'');
      return other?{ h, big:1, rows:[note(open()),act('Cancel the invite',() => G.cancel()),act('Back',back)] }
        :G.hosting&&boss?{ h:'Waiting room', big:1, rows:[...(G.link?[note(G.room.length>3?'All four of you are here.':'Send this link to up to three friends. Start when everyone is here.'),{ link:G.link },which(),...(G.room.length>1?[act('Start the fight',() => G.startParty())]:[]),act('Copy the link',() => ui.copy()),...room(),weapon(),...(G.mode==='title'?[act('Fight him alone while you wait',() => G.fightBoss())]:[])]:[note('Making your link…')]),...(G.mode==='net'?[]:[act(G.room.length>1?'Close the waiting room':'Cancel the invite',() => G.cancel())]),...(G.mode==='title'?[]:[act('Back',back)])] }
        :G.hosting?{ h, big:1, rows:[note(G.link?'Send your friend this link. The duel starts as soon as they join.':'Making your link…'),...(G.link?[{ link:G.link },act('Copy the link',() => ui.copy()),act('Practise while you wait',() => G.practice())]:[]),act('Cancel the invite',() => G.cancel())] }
        :{ h, sub:boss?`Up to four of you against ${next().name}, each in your own browser.`:'You both play in your own browser.', big:1, rows:[...(G.problem?[note(G.problem,1)]:[]),name,act('Make an invite link',() => G.host(boss?'boss':'')),...(boss?[which(),weapon()]:[]),note('Your browsers connect directly, so '+(boss?'you and each friend can see each other’s internet address.':'each can see the other’s internet address.')+' Play with people you trust.')] }; };
    return {
      title:() => ({ h:'Sword Duel', sub:'A test version. First to three rounds wins.', big:1, rows:[act('Tutorial',() => G.tutorial()),act('Practice against the AI',() => G.practice()),go('Duel a friend','friend'),go('Free-for-all and teams','pvp'),go('Fight the boss','boss'),weapon(),map(),go('How to play','how'),go('Controls','keys'),go('Settings','sound'),go('Inspect the fight','insp',S().inspect)] }),
      taught:() => ({ h:'Tutorial finished', sub:'You know every move.', big:1, rows:[act('Practice against the AI',() => G.practice()),act('Do the tutorial again',() => G.tutorial()),act('Back to the title',() => G.leave())] }),
      boss:() => ({ h:'Fight the boss', sub:`${next().name}, ${next().who}.`, big:1, rows:[which(),note(next().size),god(),note('God mode: nothing hurts or stops you, and you do double damage. Only when you fight alone.'),act('Start the fight',() => G.fightBoss()),...(G.mode==='title'?[go('Fight with friends','pair')]:[]),weapon(),...next().tips.map(x => note(x)),act('Back',back)] }),
      insp:() => ({ h:'Inspect the fight', rows:[onoff('Show how the fight works','inspect'),note('Shows how far each attack reaches, when it can hit, block, parry or be dodged, and why a hit landed or missed. Online it also shows the delay.'),...(ui.dev==='touch'?[]:[note('In a fight, I shows or hides it. Against the AI, P pauses, the full stop key moves on one step and the comma key changes the speed.')]),
        ...(G.canLog()?[act('Save the fight log',() => { const n=G.saveLog(); ui.toast(n?`Saved ${n} to your downloads.`:'There’s nothing to save yet.'); }),note('A file with every button press and hit of this duel, to send to whoever is testing. It holds no names, invite links or internet addresses.')]:[note('Start a duel, then come back here to save its fight log.')]),act('Back',back)] }),
      how:() => ({ h:'How to play', big:1, rows:[note('Attack: tap up to three times in a row. Hold any of the three for a slower charged attack that hits much harder and can’t be parried. It ends the combo.'),note('You start locked on, so you always face your opponent. Switch the lock off to look around freely: attacks and blocks then go where you look, shown by the small ring.'),note('Block: hold it to stop attacks. Each one quickly fills your posture bar, the yellow one, and a full bar leaves you helpless for a moment.'),note('Parry: press block just before the hit lands. It costs you nothing, throws the attacker back, fills their posture bar and leaves them open: attack at once and your first hit is sure to land. A weapon that flashes red is about to land an attack you can’t parry: block it, dodge it or get away.'),note('Critical strike: a full posture bar puts a fighter on one knee. Walk up and attack at once. It does the most damage of all and can’t miss.'),note('Throw: hold block for a moment, then attack. '+(ui.dev==='touch'?'The Throw button does both. ':'')+'It can be blocked and parried. Walk or roll over your weapon to pick it up. Until then you can only punch, and you can’t block.'),note('Attack during a sprint, dash, roll or jump for a different attack. The sprint attack reaches furthest, the dash attack is the quickest, and the jump attack hits hardest, costs the most to block, and goes on even if you’re hit. It can’t be parried.'),note('Dash and roll: for a moment nothing can hit you. A roll is safe for longer, but leaves you open afterwards. Jump clears low swings and thrusts.'),note('Sprint: tap a direction twice and hold it. You’re faster going forwards than backwards, and your posture doesn’t drain while you sprint.'),note('Being hit fills your posture bar too, and blocking the same attack fills it twice as much. Posture only drains while you aren’t blocking.'),note('Against several: a swing hits every enemy it touches until someone blocks or parries it. A guard only covers the half in front of you. '+(ui.dev==='touch'?'Swipe sideways':ui.dev==='pad'?'Flick the right stick':'Turn the mouse wheel or press '+(S().keys.Switch[0]||'the key you set for it'))+' to lock on to another enemy.'),note('Blocking a charged attack leaves the attacker open for a moment: hit back at once. After a blocked jump attack neither of you can move or attack for 0.7 seconds, but the one who blocked can keep blocking.'),act('Back',back)] }),
      friend:() => invite(false), pair:() => invite(true),
      // Making and running a fight for up to four. A guest sees the same waiting room after a fight.
      pvp:() => { const host=G.hosting&&G.hostKind==='pvp', mode=[pick('Mode','pvp',['Free-for-all','Teams']),note(teams()?'Two teams. Nobody can hurt a team mate, and a round ends when one whole team is down. Two against two, or uneven if you like.':'Everyone for themselves. The last one standing wins the round.')];
        if (G.hosting&&!host) return { h:'Free-for-all and teams', big:1, rows:[note(open()),act('Cancel the invite',() => G.cancel()),act('Back',back)] };
        if (!host&&G.net) return { h:'Waiting room', sub:`${G.room[0]?.name||'The host'} can start a new fight from here.`, big:1, rows:[...brawlers(),...swap(),weapon(),act('Back',back)] };
        if (!host) return { h:'Free-for-all and teams', sub:'Up to four players, each in their own browser. First to three rounds.', big:1, rows:[...(G.problem?[note(G.problem,1)]:[]),name,...mode,act('Make an invite link',() => G.host('pvp')),weapon(),map(),note('Your browsers connect directly, so you and each friend can see each other’s internet address. Play with people you trust.')] };
        return { h:'Waiting room', big:1, rows:[...(G.link?[note(G.room.length>3?'All four of you are here.':'Send this link to up to three friends. Start when everyone is here.'),{ link:G.link },act('Copy the link',() => ui.copy()),...(G.room.length>1?[G.ready?act(G.mode==='net'&&!ui.over?'Start again with everyone here':'Start the fight',() => G.startParty()):note('Everyone is on the same team. Someone has to change.',1)]:[]),...brawlers(),...swap(),...mode,weapon(),map(),...(G.mode==='title'?[act('Practise while you wait',() => G.practice())]:[])]:[note('Making your link…')]),act(G.room.length>1&&G.mode==='title'?'Close the waiting room':'Cancel the invite',() => G.cancel()),...(G.mode==='title'?[]:[act('Back',back)])].filter(r => r.t!=='Cancel the invite'||G.mode!=='net') }; },
      room:() => G.invited==='pvp'?{ h:'Waiting room', sub:G.busy?'A fight is on. You’re in the next one.':`${G.room[0]?.name||'The host'} starts the fight when everyone is here.`, big:1, rows:[note(teams()?'Teams: a round ends when one whole team is down.':'Free-for-all: the last one standing wins the round.'),...brawlers(),...swap(),weapon(),go('How to play','how'),go('Controls','keys'),act('Leave the waiting room',() => G.cancel())] }:({ h:'Waiting room', sub:G.busy?'A fight is on. You’re in the next one.':`${G.room[0]?.name||'The host'} starts the fight when everyone is here.`, big:1, rows:[...(G.invited==='boss'?[note(`You’ll fight ${BOSSES[G.hostWho].name}, ${BOSSES[G.hostWho].who}.`)]:[]),...room(),weapon(),go('How to play','how'),go('Controls','keys'),act('Leave the waiting room',() => G.cancel())] }),
      join:() => G.joining?{ h:'Joining…', sub:'Connecting to your friend’s browser.', big:1, rows:[act('Cancel',() => G.cancel())] }
        :{ h:G.problem?'Couldn’t join':'You’re invited', sub:G.problem?'':G.invited?`A friend wants to fight ${G.invited==='boss'?'the boss with you':'you, up to four players at once'}.`:'A friend wants to duel you.', big:1, rows:[...(G.problem?[note(G.problem,1)]:[]),name,act(G.problem?'Try again':G.invited?'Join the waiting room':'Join the duel',() => G.join()),go('How to play','how'),act('Not now',() => { G.problem=''; ui.root('title'); })] },
      main:() => ui.over?(G.left&&G.brawl?{ h:'The match is over', sub:G.why, big:1, rows:[...(G.hosting?[go('Waiting room','pvp',`${G.room.length||1} of 4`)]:[]),go('Inspect the fight','insp'),act('Leave the fight',() => G.leave()),go('Settings','sound')] }:G.left?{ h:'Opponent left', sub:`The duel is over. ${Foe()} has disconnected.`, big:1, rows:[...(G.hosting?[note('Your invite link still works, so they can join again.')]:[]),go('Inspect the fight','insp'),act('Leave duel',() => G.leave()),go('Settings','sound')] }:over())
        :G.tutor?{ h:'Paused', sub:G.tutor.lesson?`Lesson ${G.tutor.at+1}: ${G.tutor.lesson.title}`:'', big:1, rows:[act('Resume',() => ui.close()),act('Skip this lesson',() => G.skip()),act('Start this lesson again',() => G.restart()),weapon(),go('How to play','how'),go('Controls','keys'),go('Settings','sound'),act('Leave the tutorial',() => G.leave())] }
        :{ h:G.mode==='ai'?'Paused':'Menu', big:1, rows:[act(G.mode==='ai'?'Resume':G.boss||G.brawl?'Back to the fight':'Back to the duel',() => ui.close()),...(G.boss?[weapon(),...(G.mode==='ai'?[...(G.pair?[]:[god()]),act('Restart the fight',() => G.restart('The fight starts again.')),...(G.hosting&&G.hostBoss?[go('Waiting room','pair',`${G.room.length||1} of 4`)]:[])]:[])]:G.mode==='ai'?[go('Opponent','foe'),weapon(),map(),act('Restart duel',() => G.restart('The duel starts again from round 1.'))]:[weapon(),map(),...(G.brawl&&G.net?.me===0?[go('Waiting room','pvp',`${G.room.length} of 4`)]:[])]),go('How to play','how'),go('Controls','keys'),go('Settings','sound'),go('Inspect the fight','insp',S().inspect),G.mode==='ai'?act(G.boss?'Leave the boss fight':'Leave practice',() => G.leave()):go(G.boss?'Leave the boss fight':G.brawl?'Leave the fight':'Leave duel','leave')] },
      wpn:() => ({ h:'Weapon', info:1, rows:WEAPON_IDS.map(k => ({ wpn:k, hand:k===inHand(), floor:!ui.over&&G.mode!=='title'&&!G.sim.s.f[G.me].armed, next:k===S().wep&&k!==inHand() })) }),
      map:() => { const guest=G.mode==='net'&&G.me>0; return { h:'Map', rows:[...(guest?[note('The host picks the map.')]:[]),...MAPS.map((m,i) => ({ map:i, on:i===(G.mode==='title'?S().map:G.sim.s.map), no:guest }))] }; },
      mapask:() => ask(`Change to ${MAPS[ui.want][0]}?`,G.mode==='net'?`The ${G.brawl?'match':'duel'} starts again from round 1, for ${G.brawl?'everyone':'both of you'}.`:'The duel starts again from round 1.','Stay','Change map',() => { S().map=ui.want; G.save(); if (G.mode==='ai') G.restart(`Now on ${MAPS[ui.want][0]}.`); else ui.close(); }),
      foe:() => ({ h:'Opponent', rows:[pick('Behaviour','beh',Object.keys(BEHAVE)),note(BEHAVE[S().beh][1]),pick('Difficulty','diff',['Easy','Normal','Hard']),pick('Attack it uses','atk',Object.keys(ATTACK)),pick('Its weapon','botw',['Same as yours',...WEAPON_IDS.map(wname)]),onoff('Stay in place','hold'),onoff('Endless health for both','endless'),
        head('Fine tuning'),slide('Reaction time','react',.1,.6,.01,v => (+v).toFixed(2)+' s'),slide('Parry chance','parry',0,100,5,pct),slide('Block chance if no parry','blockc',0,100,5,pct),slide('Dodge chance','dodge',0,100,5,pct),slide('Pause between attacks','pause',.3,4,.1,v => (+v).toFixed(1)+' s'),slide('Longest combo','combo',1,3,1,v => v),slide('Charged attack chance','thrust',0,100,5,pct),slide('Dash chance','dash',0,100,5,pct),
        act('Reset opponent',() => { const d=defaults(); for (const k of ['beh','diff','atk','botw','hold','endless',...TUNE]) S()[k]=d[k]; G.apply(); ui.draw(); ui.toast('Opponent is back to Full duel, Normal.'); })] }),
      keys:() => ({ h:'Controls', rows:[note(ui.dev==='pad'?'Showing controller buttons. Select one to change it.':'Showing keyboard and mouse. Select one to change it.'),...(ui.dev==='pad'?[{ t:'Move', fix:'Left stick' }]:[]),
        ...['Attack','Block','Throw','Dash','Roll','Jump','Lock',...(ui.dev==='pad'?[]:['Switch','Forward','Back','Left','Right'])].map(k => k==='Throw'?{ t:'Throw your weapon', fix:'Hold block, then attack' }:({ t:{ Attack:'Attack. Hold for a charged attack', Block:'Block. Press just in time to parry', Lock:'Lock on or off', Switch:'Lock on to the next enemy' }[k]||k, key:k })),{ t:ui.dev==='pad'?'Sprint. Or flick the stick twice':'Sprint', fix:ui.dev==='pad'?'Left stick press':'Tap a direction twice, then hold' },{ t:'Open or close this menu', fix:ui.dev==='pad'?'Menu button':'Esc' },
        ...(ui.dev==='pad'?[{ t:'Lock on to another enemy', fix:'Flick the right stick' }]:[]),note('With several enemies, '+(ui.dev==='pad'?'flick the right stick':'turn the mouse wheel or swipe sideways on a touch screen')+' to lock on to another one.'),note('A sprint ends when you let go, attack, block, dash or roll. On a touch screen, flick the stick twice and hold it to sprint.'),note('Dash and roll go the way you’re moving, or backwards if you’re standing still. Walk over a thrown weapon to pick it up. Without it you can only punch.'),...(ui.dev==='pad'?[]:[note('Spare keys: E dashes, Q rolls, J attacks, K blocks and the arrow keys move.'),note('On Windows, pressing Shift five times in a row can bring up Sticky Keys. Q avoids that. Alt is a poor choice for a move, because it can open the browser’s menu.')]),act('Reset controls',() => { S().keys=defaults().keys; G.save(); ui.draw(); ui.toast('Controls are back to their defaults.'); })] }),
      sound:() => ({ h:'Settings', rows:[slide('Everything','master',0,100,5,pct),slide('Weapons and hits','fx',0,100,5,pct),pick('Graphics quality','qual',['Low','Medium','High']),...(document.fullscreenEnabled?[act('Full screen',() => { document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(() => {}); },document.fullscreenElement?'On':'Off')]:[]),slide('Camera shake','shake',0,100,10,pct),pick('Red flash when hit','flash',['Full','Soft']),slide('Health bar size','hud',80,130,10,pct),pick('Start each duel','aim',['Locked on','Free camera']),slide('Mouse speed','mouse',.3,4,.1,v => (+v).toFixed(1)),slide('Right stick speed','stick',.3,2,.1,v => (+v).toFixed(1)),onoff('Invert up and down','invert'),onoff('Show ping online','ping'),onoff('Show the reticle','ret')] }),
      leave:() => G.brawl?ask('Leave the fight?',ui.over?'The others can go on without you.':G.me?'The others play on without you.':'You’re the host. If you leave, the match is over for everyone.','Stay','Leave the fight',() => G.leave()):G.boss?ask('Leave the fight?',G.pals.length<2?G.sim.s.phase==='over'?`${Foe()} can fight on without you.`:`${Foe()} fights on alone if you leave now.`:G.me?`${Foe()} fight on without you.`:'You’re the host. If you leave, each of the others fights on alone.','Stay','Leave the fight',() => G.leave()):ask('Leave the duel?',`${Foe()} wins if you leave now.`,'Stay','Leave duel',() => G.leave()),
    };
  }
  when() { return this.G.sim.s.phase==='over'?'next duel':'round '+(this.G.sim.s.phase==='count'?roundNumber(this.G.sim.s)+1:this.G.sim.s.phase==='end'?roundNumber(this.G.sim.s)+(this.G.sim.s.winner>=0?1:0):roundNumber(this.G.sim.s)+1); }
  off(k) { const S=this.S, b=S.beh, fights=b==='Full duel'||b==='Attack only'; if (k==='atk'||k==='pause') return !fights; if (k==='combo'||k==='thrust') return !fights||S.atk!=='Any'; if (k==='react') return b!=='Full duel'&&b!=='Parry only'&&b!=='Dodge only'; if (k==='parry') return b!=='Full duel'&&b!=='Parry only'; if (k==='dash') return b!=='Full duel'||S.hold==='On'; return (k==='blockc'||k==='dodge')&&b!=='Full duel'; }
  choose(k) {
    const G=this.G, S=this.S, n=wname(k), hand=G.mode==='title'?S.wep:G.sim.s.f[G.me].w, had=S.wep!==hand; S.wep=k; G.save(); G.changed();
    this.draw(); if (G.mode==='title') return this.toast(`You’ll hold ${n}.`);
    if (k===hand&&!this.over&&!G.sim.s.f[G.me].armed) { if (G.mode==='ai') G.regain=true; return this.toast(G.mode==='ai'?`You have your ${n} back.`:`Your ${n} is on the floor. Walk over it to pick it up.`); }
    if (k===hand) return this.toast(had?`You’re keeping ${n}.`:`You’re already holding ${n}.`);
    this.toast(G.mode==='net'&&G.boss?this.over?`You’ll hold ${n} in the next fight.`:`You’ll hold ${n} as soon as you’re standing free.`:G.mode==='ai'?`${n} is yours as soon as you carry on.`:this.over?`You’ll hold ${n} in the next duel.`:`You’ll hold ${n} from ${this.when()}. Your opponent${G.brawl?'s find':' finds'} out then.`);
  }
  info(k) {
    const at=id => { const m=ARMS[id].M.slash1; return [m.travel,m.hit,m.damage,m.posture*RULES.blockCost]; }, w=at(k), o=at(this.S.wep), B=[['Reach',v => (v-1.8)/1.2,v => v.toFixed(2)+' m'],['Speed',v => .4/v,v => v.toFixed(2)+' s'],['Damage',v => v/20,v => v],['Posture on block',v => v/40,v => v]];
    $('#info').innerHTML=`<p>${LINES[k]}</p>`+B.map(([t,f,p],i) => `<div><span>${t}</span><i><b style="width:${f(w[i])*100}%"></b><u style="left:${f(o[i])*100}%"></u></i><output>${p(w[i])}</output></div>`).join('');
  }
  // ---------- rows ----------
  row(r) {
    const G=this.G, S=this.S;
    if (r.head) return el('div','head',r.head); if (r.note) return el('p','note'+(r.warn?' warn':''),r.note); if (r.link) return el('div','row link',r.link); if (r.who) { const e=el('div','row fix'); if (r.dot) { const d=el('i','dot'); d.style.setProperty('--c',r.dot); e.append(d); } e.append(el('span','',r.who),el('span','cur',r.has)); return e; }
    if (r.fix) { const e=el('div','row fix'); e.append(el('span','',r.t),el('kbd','',r.fix)); return e; }
    if (r.text) { const e=el('label','row'), n=el('input'); n.type='text'; n.maxLength=16; n.placeholder='Your friend sees this'; n.value=S[r.text]; n.autocomplete='off'; n.spellcheck=false; n.oninput=() => { S[r.text]=n.value.trim(); G.save(); G.changed(); }; e.append(el('span','',r.t),n); e.firstChild.style.flex='none'; return e; }
    if (r.map!=null) { const e=el('button','row map'), i=el('img'), b=el('span','',MAPS[r.map][0]); b.append(el('small','size',MAPS[r.map][2]+' m across')); e.type='button'; e.r=r; i.src='img/'+MAPS[r.map][1]; i.alt=''; e.append(i,b); if (r.on) b.append(el('small','',G.mode==='title'?'Chosen':'Playing now')); if (r.no) e.setAttribute('aria-disabled',true);
      else e.onclick=() => { if (G.mode==='title') { S.map=r.map; G.save(); G.apply(); return this.draw(); } if (r.on) return this.toast(`You’re already on ${MAPS[r.map][0]}.`); this.want=r.map; this.go('mapask'); }; return e; }
    if (r.wpn) { const e=el('button','row wpn'), i=el('img'); e.type='button'; e.r=r; i.src=`img/${r.wpn}_${LOOKS[G.sim.look(G.me)].team}.png`; i.alt=''; e.append(el('span','',wname(r.wpn))); if (r.hand) e.append(el('small',r.floor?'tag floor':'tag',r.floor?'On the floor':'In hand')); if (r.next) e.append(el('small','tag next',G.mode==='ai'||G.boss?'Next':'From '+this.when())); e.append(i); e.onclick=() => this.choose(r.wpn); e.onmouseenter=e.onfocus=() => this.info(r.wpn); return e; }
    const dis=r.k&&this.off(r.k);
    if (r.f) { const e=el('label','row'), n=el('input'), o=el('output','',r.f(S[r.k])), p=() => n.style.setProperty('--p',(n.value-r.a)/(r.b-r.a)*100+'%'); Object.assign(n,{ type:'range', min:r.a, max:r.b, step:r.st, value:S[r.k], disabled:dis }); p(); if (dis) e.setAttribute('aria-disabled',true); n.oninput=() => { this.set(r,+n.value); p(); o.textContent=r.f(n.value); }; e.append(el('span','',r.t),n,o); e.r=r; return e; }
    const e=el('button','row'); e.type='button'; e.r=r; e.append(el('span','',r.t)); if (dis) e.setAttribute('aria-disabled',true);
    if (r.o) { const v=el('span','val'), l=el('s','','‹'), g=el('s','','›'); l.dataset.d=-1; g.dataset.d=1; v.append(l,el('em','',S[r.k]),g); e.append(v); e.onclick=x => { if (!dis) this.step(r,+(x.target.dataset.d||1)); }; }
    if (r.key) { e.append(el('kbd','',this.capture===r.key?'Press a key…':S.keys[r.key][this.dev==='pad'?1:0]||'Not set')); e.onclick=() => { this.capture=r.key; this.draw(); }; }
    if (r.cur) e.append(el('span','cur',r.cur)); if (r.go) e.onclick=() => this.go(r.go); if (r.act) e.onclick=r.act; return e;
  }
  items() { return [...$('#list').querySelectorAll('button.row:not([aria-disabled]),input:not(:disabled)')]; }
  // at: a number focuses that item, otherwise the place is kept
  draw(at) {
    const G=this.G, ui=$('#ui'), list=$('#list'), end=this.over, title=G.mode==='title'; if (end||title) this.open=true;
    ui.classList.toggle('title',title); ui.classList.toggle('menu-open',this.open); ui.classList.toggle('paused',this.open&&G.mode==='ai'&&!end); $('#menu').hidden=!this.open; ui.style.setProperty('--hud',ui.classList.contains('slim')||ui.classList.contains('touch')?Math.min(1,this.S.hud/100):this.S.hud/100);
    if (!this.open) return;
    const had=list.contains(document.activeElement), k=this.items().indexOf(document.activeElement), top=list.scrollTop, p=this.pages[this.path.at(-1)]();
    $('#ttl').textContent=p.h; $('#sub').textContent=p.sub||''; $('#sub').hidden=!p.sub; this.live(); $('#tabs').hidden=true;
    list.className=(p.big?'big':'')+(p.rows.length>7&&p.big?' many':''); $('#info').hidden=!p.info; if (p.info) this.info(this.S.wep); list.replaceChildren(...p.rows.map(r => this.row(r)));
    const root=this.path.length<2, can=p.rows.some(r => r.o||r.f), fixed=root&&(end||title), pad=this.dev==='pad';
    $('#keys').replaceChildren(...[[pad?'A':'Enter','Select'],...(fixed?[]:[[pad?'B':'Esc',root?'Close':'Back']]),...(can?[[pad?'◄ ►':'← →','Change']]:[])].map(([a,b]) => { const s=el('span'); s.append(el('b','',a),b); return s; }));
    if (at!=null||had) { list.scrollTop=at!=null?0:top; this.focusAt(at??Math.max(0,k)); }
  }
  live() { const G=this.G, on=G.mode==='net'&&!this.over&&G.sim.s.phase!=='end', e=$('#live'); if (e.hidden===on) e.hidden=!on; if (on) this.put('live',G.boss||G.brawl,b => { e.textContent=`The ${b?'fight':'duel'} is still running. You can be hit.`; }); }
  focusAt(i) { const a=this.items(), list=$('#list'); if (!a.length) return; const e=a[(i+a.length)%a.length]; if (e.type==='text'&&this.dev!=='pad'&&!this.moved) return $('#stage').focus({ preventScroll:true }); e.focus({ preventScroll:true }); const r=e.closest('.row'), t=r.offsetTop-list.offsetTop; if (t<list.scrollTop) list.scrollTop=i?t-40:0; else if (t+r.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=t+r.offsetHeight-list.clientHeight+8; }
  go(p) { this.path.push(p); this.draw(0); }
  root(p) { this.path=[p]; this.open=true; this.capture=null; this.draw(0); }
  show() { this.root(this.G.mode==='title'?'title':'main'); }
  close() { this.open=false; this.path=['main']; this.capture=null; this.draw(); $('#stage').focus({ preventScroll:true }); this.G.resumed(); }
  back() {
    this.G.sound('menuback');
    if (this.capture) { this.capture=null; return this.draw(); }
    if (this.path.length>1) { const from=this.path.pop(), rows=this.pages[this.path.at(-1)]().rows.filter(r => !r.head&&!r.note&&!r.fix&&!r.who&&!r.link&&!r.no), i=rows.findIndex(r => r.go===from||from==='mapask'&&r.map===this.want); return this.draw(Math.max(0,i)); }
    if (this.G.mode!=='title'&&!this.over) this.close();
  }
  toast(t) { const e=$('#toast'); e.textContent=t; e.hidden=false; clearTimeout(this.tt); this.tt=setTimeout(() => e.hidden=true,3500); }
  async copy() { try { await navigator.clipboard.writeText(this.G.link); this.toast(`Copied. Now send it to your friend${this.G.hostKind?'s':''}.`); } catch { const r=document.createRange(); r.selectNodeContents($('.row.link')); getSelection().removeAllRanges(); getSelection().addRange(r); this.toast('Your browser wouldn’t copy it. The link is selected, so copy it yourself.'); } }
  set(r,v) {
    const S=this.S; S[r.k]=v; if (TUNE.includes(r.k)) { S.diff='Custom'; const e=[...$('#list').children].find(x => x.r?.k==='diff'); if (e) e.querySelector('em').textContent='Custom'; }
    if (r.k==='diff') Object.assign(S,level(v)); this.G.apply(); if (r.k==='pvp'||r.k==='boss') { this.G.changed(); this.draw(); } if (r.k==='hud') $('#ui').style.setProperty('--hud',v/100);
  }
  step(r,d) { const i=r.o.indexOf(this.S[r.k]); this.set(r,r.o[i<0?(d>0?0:r.o.length-1):(i+d+r.o.length)%r.o.length]); this.draw(); }
  bind(name) { const j=this.dev==='pad'?1:0, K=this.S.keys, k=this.capture, old=K[k][j], clash=Object.keys(K).find(x => x!==k&&K[x][j]===name); if (clash) K[clash][j]=old; K[k][j]=name; this.capture=null; this.G.save(); this.draw(); this.toast(clash?old?`${name} was used for ${clash}, so the two have swapped.`:`${name} was used for ${clash}, which now has no button.`:`${k} is now ${name}.`); }
  move(d) { this.G.sound('menumove'); const a=this.items(), i=a.indexOf(document.activeElement); this.moved=true; this.focusAt(i<0?0:i+d); this.moved=false; }
  side(d) { const e=document.activeElement, r=e.closest?.('.row')?.r; if (!r||r.k&&this.off(r.k)) return; if (r.o) this.step(r,d); else if (r.f) { d>0?e.stepUp():e.stepDown(); e.oninput(); } }
  device(d) { if (this.dev!==d) { this.dev=d; if (this.open) this.draw(); } }
  // ---------- keys, mouse and controller while the menu is open ----------
  events() {
    const list=$('#list');
    addEventListener('keydown',e => {
      const typing=document.activeElement?.type==='text'; if ((e.ctrlKey||e.metaKey)&&!this.capture) return;
      if (e.key==='Escape') { e.preventDefault(); if (this.G.justLost()) return; this.device('key'); return this.open?this.back():this.show(); }
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); return this.bind(nice(e)); } if (!this.open) return;
      if (typing&&e.key==='Enter') { e.preventDefault(); return this.move(1); }
      const f={ ArrowUp:() => this.move(-1), ArrowDown:() => this.move(1), ...(typing?{}:{ w:() => this.move(-1), s:() => this.move(1), ArrowLeft:() => this.side(-1), ArrowRight:() => this.side(1), a:() => this.side(-1), d:() => this.side(1) }) }[e.key.length===1?e.key.toLowerCase():e.key];
      if (f) { e.preventDefault(); this.device('key'); f(); } });
    list.addEventListener('mousedown',e => { if (!this.capture) return; e.preventDefault(); e.stopPropagation(); this.bind(MOUSE[e.button]); if (e.button) return; const eat=x => { x.stopPropagation(); x.preventDefault(); }; list.addEventListener('click',eat,{ capture:true, once:true }); setTimeout(() => list.removeEventListener('click',eat,true),300); },true);
    list.addEventListener('click',e => { if (e.target.closest('button.row:not([aria-disabled])')) this.G.sound('menuselect'); },true);
    list.addEventListener('mousemove',() => { if (this.dev==='pad') this.device('key'); }); $('#esc').onclick=() => this.show();
    document.addEventListener('fullscreenchange',() => this.draw());
  }
  poll(pad) {
    if (!pad) return; const b=pad.buttons.map(x => x.pressed), was=this.was||[], ax=pad.axes, now=performance.now(), up=b[12]||ax[1]<-.6, dn=b[13]||ax[1]>.6, lf=b[14]||ax[0]<-.6, rt=b[15]||ax[0]>.6, hit=i => b[i]&&!was[i], any=up||dn||lf||rt; this.was=b;
    if (b.some((x,i) => x&&!was[i])||any) this.device('pad');
    if (this.capture) { const i=b.findIndex((x,i) => x&&!was[i]&&i<12); if (i===9) this.back(); else if (i===10) this.toast('Left stick press is kept for sprinting.'); else if (i>=0) this.bind(PAD[i]); return; }
    if (hit(9)) return this.open?(this.G.mode!=='title'&&!this.over&&this.close()):this.show(); if (!this.open) return;
    if (hit(0)) { const e=document.activeElement; if (list_has(e)) e.click(); else this.move(1); } if (hit(1)) this.back();
    if (any) { if (!this.rep||now>this.rep) { this.rep=now+(this.rep?120:380); up?this.move(-1):dn?this.move(1):lf?this.side(-1):this.side(1); } } else this.rep=0;
  }
  // ---------- the fight screen, every frame ----------
  put(key, v, f) { if (this.seen[key]!==v) { this.seen[key]=v; f(v); } }
  bars(id, f, name, wins, face) {
    const e=$(id), q=s => e.querySelector(s), hp=f.giant?f.health/f.most*100:f.health, po=Math.min(100,f.giant?f.posture/f.brim*100:f.posture);
    this.put(id+'hp',hp,() => { q('.now').style.width=q('.late').style.width=`calc(${hp}% - ${hp/10}px)`; }); this.put(id+'po',Math.round(po*4)/4,p => { for (const i of e.querySelectorAll('.po i')) i.style.width=`calc(${p/2}% - ${p>=100?5:p/20}px)`; q('.po').className='po'+(p>=100?' gone':p>=75?' hot':''); });
    if (!q('.face')) return; this.put('face',FACE[face],n => { q('.face').style.backgroundPosition=`${n%4*100/3}% ${(n>>2)*100/3}%`; }); this.put('name',name,n => { q('b').textContent=n; }); this.put('wins',wins,w => [...e.querySelectorAll('.pips i')].forEach((p,i) => { p.className=i<w?'on':''; }));
  }
  pulse() { const e=$('#you .bare'); e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }
  // Your weapon while it isn't in your hand: the tag beside your name, and one over the weapon once it lies still.
  astray(view, you) {
    this.put('bare',!you.armed,v => { $('#you .bare').hidden=!v; }); const tries=you.block?(you.held?2:1):0; if (!you.armed&&tries>(this.tries||0)) this.pulse(); this.tries=tries;
    const tag=$('#lost'), now=this.G.sim.s.now, p=!you.armed&&you.restAt>=0&&now>=you.restAt&&!this.G.left?view.lost?.(this.G.sim.s,this.G.me):null; this.put('lost',!!p,v => { tag.hidden=!v; }); if (!p) return; this.put('lostw',you.w,w => { tag.firstChild.src=`img/l-${w}.png`; });
    const c=view.cam.position, turn=Math.atan2(you.restX-c.x,you.restZ-c.z)-view.dir, off=!p.front||p.x<.05||p.x>.95, side=off?(Math.sin(turn)>0?'left':'right'):''; // off screen it waits at the side you'd turn to
    this.put('lostc',side,v => { tag.className=v; }); tag.style.left=(side==='left'?0:side==='right'?this.w:p.x*this.w)+'px'; tag.style.top=Math.max(side?102:140,Math.min(this.h-(this.G.boss?250:150),p.front?p.y*this.h:this.h/2))+'px';
  }
  // A boss's bars don't float over him: his name and health are at the bottom centre, above the player's own, and his stagger bar is at the top.
  // The number at the right of his name is the damage of the last hits together. It goes when he hasn't been hit for 1.5 s.
  boss(foe, name) {
    const on=!!foe.giant&&!this.G.left; this.put('boss',on,v => { $('#boss').hidden=!v; this.dealt=0; this.struck=0; this.was=foe.health; }); if (!on) return;
    this.bars('#boss',foe); this.put('bossname',name,t => { $('#boss b').textContent=t; });
    const now=performance.now(); if (foe.health<this.was) { this.dealt=(now-this.struck<1500?this.dealt:0)+this.was-foe.health; this.struck=now; } else if (foe.health>this.was) this.dealt=0; this.was=foe.health;
    this.put('dealt',now-this.struck<1500?Math.round(this.dealt):0,n => { $('#boss output').textContent=n||''; });
  }
  frame(view) {
    const G=this.G, s=G.sim.s, me=G.me, ui=$('#ui'); if (G.mode==='title') return; const you=s.f[me], foe=s.f[G.foe], pals=G.pals, team=G.boss?0:G.sim.side(me), left=s.wins[team], right=s.wins[1-team], colour=i => LOOKS[G.sim.look(i)].colour;
    this.put('col',[me,colour(me),G.pair,G.foe,colour(G.foe)].join(),() => { for (const id of ['#you','#lost']) $(id).style.setProperty('--c',colour(me)); $('#foe').style.setProperty('--c',G.pair?'#e0862c':colour(G.foe)); });
    this.put('fname',G.brawl?G.nameOf(G.foe):'',t => { $('#foe b').textContent=t; }); this.score(colour);
    this.bars('#you',you,this.S.name||'You',left,view.F[me].face||'focus'); if (!foe.giant) this.bars('#foe',foe); this.boss(foe,foe.giant?G.sim.spec.name:''); for (const [k,i] of pals.entries()) { this.bars('#pal'+k,s.f[i]); this.put('pc'+k,colour(i),c => { $('#pal'+k).style.setProperty('--c',c); }); this.put('pn'+k,G.nameOf(i),t => { $('#pal'+k+' b').textContent=t; }); } this.put('low',you.health<25&&you.health>0&&s.phase==='fight',v => ui.classList.toggle('low',v));
    this.insp.frame(); this.astray(view,you);
    // The reticle: a ring where attacks go, or a dot on the opponent's chest while locked on. Gold when the next attack would reach. An arrow head means that attack would throw the weapon.
    const lock=view.aim.locked, d=G.sim.dist(me), mark=lock?view.spot(G.foe):view.ahead(me,Math.max(1,Math.min(12,d))), on=mark.front&&!G.left&&this.S.inspect!=='On'&&(s.phase==='fight'||s.phase==='count')&&(lock||this.S.ret==='On'), dot=$('#dot');
    const as=f => G.pair||G.brawl?G.sim.as(me,f):f(); // the rules measure from the player in place 0
    const to=Math.atan2(foe.x-you.x,foe.z-you.z), aim=lock?to:view.aim.yaw, side=to-aim, toss=as(() => G.sim.throws(you)), M=ARMS[you.w].M, sure=as(() => G.sim.kneels(you,foe,aim)), far=toss?THROW[you.w].range:(!you.armed?M.punch:as(() => G.sim.rushing(you,aim))?M.sprintAttack:M.slash1).travel, near=sure||foe.health>0&&d<=far&&(toss?Math.cos(side)>0&&Math.abs(Math.sin(side)*d)<=.5:as(() => G.sim.aims(you,foe,aim)));
    this.put('dot',[on,lock,near,toss].join(),() => { dot.toggleAttribute('hidden',!on); dot.setAttribute('class',[lock&&'lock',near&&'gold',near&&!toss&&'reach',toss&&'toss'].filter(Boolean).join(' ')); });
    if (on) { dot.style.left=(lock?mark.x*this.w:Math.max(90,Math.min(this.w-90,mark.x*this.w)))+'px'; dot.style.top=(lock?mark.y*this.h:Math.max(90,Math.min(this.h-90,mark.y*this.h)))+'px'; }
    this.put('grab',!this.open&&this.dev==='key'&&!G.grabbed()&&!G.held&&!G.left,v => { $('#grab').hidden=!v; });
    const placed=[]; for (const [id,i] of [['#foe',G.foe],['#pal0',pals[0]],['#pal1',pals[1]],['#pal2',pals[2]]].sort((a,b) => a[1]==null||b[1]==null||a[1]===b[1]?0:view.above(a[1]).d-view.above(b[1]).d)) { const q=s.f[i], a=q&&view.above(i), show=!!a&&!q.giant&&q.health>0&&!G.left&&a.seen, f=$(id); this.put(id+'on',show,v => { f.hidden=!v; }); if (show) { f.style.left=a.x*this.w+'px'; const far=Math.min(1,Math.max(.75,1-(a.d-8)*.04)), x=a.x*this.w, wide=(id==='#foe'?172:130)*far, tall=58*far; let y=Math.max(96,a.y*this.h); // someone standing behind another has their bars above the other's
      for (const p of placed) if (Math.abs(p.x-x)<(p.wide+wide)/2&&y>p.y-p.tall&&y-tall<p.y) y=p.y-p.tall; if (G.pair||G.brawl) placed.push({ x, y, wide, tall }); f.style.top=y+'px'; f.style.setProperty('--far',far.toFixed(3)); } }
    this.put('giant',!!foe.giant,v => ui.classList.toggle('bossy',v)); this.teach(); this.put('rnd',G.tutor?`Lesson ${Math.min(LESSONS.length,G.tutor.at+1)} of ${LESSONS.length}`:foe.giant?'':'Round '+roundNumber(s),t => { $('#rnd').textContent=t; $('#rnd').hidden=!t; });
    this.put('tag',G.tutor?'Tutorial':G.boss&&G.mode==='ai'?(G.hosting?G.room.length>1?`Boss fight. ${G.room.length-1} waiting for you`:'Boss fight. Your invite is open':'Boss fight')+(G.god?'. God mode':''):G.mode==='ai'?(G.hosting?'Practice. Your invite is open':`Practice: ${this.S.beh}, ${this.S.diff}`):this.S.ping==='On'?`Ping ${Math.round(G.session.rtt)} ms`:'',t => { $('#tag').textContent=t; $('#tag').hidden=!t; });
    const n=Math.min(3,Math.ceil((RULES.count-s.t)/(RULES.count/3))), won=s.winner===team, big=this.open?'':s.phase==='count'?`${n}|${G.brawl?this.versus():wname(you.w)+(pals.length>1?` and ${pals.length} friends`:pals.length?' and '+wname(s.f[pals[0]].w):'')+` against ${foe.giant?G.sim.spec.name:wname(foe.w)}`}`+(this.S.lockUsed==='On'||view.aim.locked?'':'|'+(this.dev==='touch'||touchy()?'The Lock on button':this.S.keys.Lock[this.dev==='pad'?1:0]||'Lock on')+' locks onto your opponent'):s.phase==='end'&&s.t>.7?(s.winner<0?'Both down|This round is played again':foe.giant?(won?BOSSES[G.who].won+(G.sim.helped?'|With God mode':'|Well fought'):BOSSES[G.who].lost+'|Try again'):`Round ${won?'won':'lost'}|${G.brawl?this.tally().map(([t,n]) => `${t} ${n}`).join(', '):`${left} – ${right}`}`):'';
    this.put('say',big,t => { const [x,y,z]=t.split('|'); $('#say').innerHTML=t?`<b>${x}</b><span>${y}</span>`+(z?`<span class="tip">${z}</span>`:''):''; });
    const slow=G.mode==='net'&&!G.left?G.session.slow:-1; this.put('wait',slow,p => { $('#wait').hidden=p<0; $('#wait span').textContent=`Waiting for ${G.names[p]||'your friend'}…`; });
    this.put('over',this.over+'/'+G.left+'/'+G.again+'/'+(this.over&&(G.pair||G.brawl)?s.again.join()+G.others.length:''),() => { if (this.over) { if (!this.open||this.path[0]!=='main') this.path=['main']; this.open=true; this.draw(this.path.length<2&&this.dev!=='touch'?0:undefined); } });
    this.put('down',G.brawl&&you.health<=0&&s.phase==='fight'&&!G.left,v => { if (v) this.toast('You’re down until the round ends. '+(this.dev==='pad'?'Flick the right stick':this.dev==='touch'?'Swipe sideways':'Turn the mouse wheel')+' to watch someone else.'); });
    if (this.open) this.live();
  }
  // Who fights whom, in words.
  versus() { const G=this.G, names=a => a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0], sim=G.sim, on=mine => G.others.filter(i => (sim.side(i)===sim.side(G.me))===mine).map(i => G.nameOf(i)); return (names(['You',...on(true)])+' against '+names(on(false))); }
  // Round wins: [name, wins, a fighter whose colour it has, has left] for everyone, or for both teams.
  tally() { const G=this.G, sim=G.sim, W=sim.s.wins; return sim.opts.team?W.map((n,t) => [SIDES[t],n,sim.sides.indexOf(t),false]):W.map((n,i) => [i===G.me?'You':G.nameOf(i),n,i,sim.s.f[i].gone]); }
  score(colour) { const L=this.G.brawl?this.tally():[]; this.put('score',L.map(x => x.join()+colour(x[2])).join('|'),() => { const e=$('#score'); e.hidden=!L.length; e.replaceChildren(...L.map(([t,n,i,out]) => { const s=el('span',out?'out':'',`${t} ${n}`); s.style.setProperty('--c',colour(i)); return s; })); }); }
  // The tutorial's card: what to do now, with the player's own buttons in it.
  teach() { const T=this.G.tutor, L=!this.open&&T?.lesson, touch=this.dev==='touch'||touchy()&&this.dev!=='pad', names=L?[...new Set(L.key.map(a => touch?/Forward|Back|Left|Right/.test(a)?'the stick':`the ${a==='Lock'?'Lock on':a} button`:this.S.keys[a][this.dev==='pad'?1:0]))]:[];
    this.put('lesson',L?`${L.title}|${T.passed>=0?'Well done!':touch&&L.touch||L.text(names)}|${T.passed>=0}`:'',t => { const e=$('#lesson'), [h,p,ok]=t.split('|'); e.hidden=!t; e.classList.toggle('ok',ok==='true'); e.firstElementChild.textContent=h||''; e.lastElementChild.textContent=p||''; }); }
  fit() { const st=$('#stage'), w=st.clientWidth, h=st.clientHeight, touch=matchMedia('(pointer:coarse)').matches, s=Math.max(touch?.55:.7,Math.min(w/1280,h/720)), ui=$('#ui'); this.w=w/s; this.h=h/s; ui.style.transform=`scale(${s})`; ui.style.width=this.w+'px'; ui.style.height=this.h+'px'; ui.classList.toggle('slim',this.w<900); ui.classList.toggle('mid',this.w>=900&&this.w<1240); ui.classList.toggle('touch',touch); $('#esc').textContent=touch?'Menu':'Esc\u2002Menu'; }
}
const list_has=e => $('#list').contains(e);
