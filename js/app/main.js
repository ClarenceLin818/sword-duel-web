// Starts everything up and runs the loop: read buttons, move the duel on, draw it.
import { TextureLoader } from 'three';
import { has, sent } from '../definitions/items.js';
import { Sim, TICK, WEAPON_IDS, loadWeapons, pack, NEUTRAL, copyState, thought, loft } from '../rules/sim.js';
import { kitOf, seat } from '../engines/boss.js';
import { BOSSES, bossNo } from '../engines/bosses.js';
import { drill } from '../rules/drills.js';
import { BrawlSim } from '../rules/brawl.js';
import { ISLAND } from '../engines/level-rules.js';
import { GIFT, died, nearGift } from '../engines/helping-hand.js';
import { LANDS, landOf, tripOf, stageOf, runOf, singleOf } from '../engines/boss-levels.js';
import { RUN, TELEPORT, handOver, runCard, drawn as drawMaps } from '../rules/run.js';
import { ARENAS, poolOf } from '../definitions/catalog.js';
import { ready, bring, ahead, Outdated } from './file-loader.js';
import { SPOTS, place } from '../definitions/jump-spots.js';
import { Bot } from '../rules/bot.js';
import { Tutorial, LESSONS } from './tutorial.js';
import { View } from '../drawing/view.js';
import { Input, aimed, LEVEL, MOUSE, nice as nameOf } from './input.js';
import { UI, MAPS, restore, defaults, botSettings } from './ui.js';
import { Net, newCode, codeIn, kindOf, split, uneven, VERSION } from '../online/connection.js';
import { Recorder, logOnline, write } from '../online/fight-log.js';
import { mobOf, mobCalled } from '../engines/mobs.js';
import { Session } from '../online/session.js';
import { createEventSounds } from './event-sounds.js';
import * as sound from '../sound/audio.js';

const $=s => document.querySelector(s), stage=$('#stage');
const fail=t => { const e=$('#load'); e.hidden=false; e.innerHTML='Sword Duel<small></small>'; e.lastChild.textContent=t; };
const get=u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });

async function start() {
  const [fighters,weapons,faces]=await Promise.all([...['fighters','weapons'].map(n => get(`data/${n}.json?v=${VERSION}`)),new TextureLoader().loadAsync('img/faces.png')]);
  loadWeapons();
  let S=defaults(); try { S=restore(JSON.parse(localStorage.getItem('sword-duel'))); if (!WEAPON_IDS.includes(S.wep)) S.wep=WEAPON_IDS[0]; S.map=MAPS[S.map]?+S.map:0; } catch {}
  await bring({ arena:S.map }); // of the arenas only the one behind the title is here before the menu
  let view;
  try { view=new View($('#c'),{ fighters, weapons },faces); } catch (e) {
    console.error(e); return fail('This game needs WebGL, which this browser has turned off or does not support.'); }
  const input=new Input(() => S.keys), wid=() => WEAPON_IDS.indexOf(S.wep), botId=() => S.botw==='Same as yours'?wid():WEAPON_IDS.indexOf(S.botw.toLowerCase());
  const tuned=() => G.mob.bot?G.mob.bot(botSettings(S)):{}; // the AI's settings, for the opponent of the practice fight
  let bot, prev=null, acc=0, ui, room=codeIn(location.hash);

  // me: this player's fighter. In a duel that is 0 or 1. In the boss fight he is 1, the host is 0 and the friends are 2 to 4, and pair is on when there was more than one player at the start.
  // who: which boss it is, by his number in bosses.js, or the last one there was. hostWho: the one the host of the waiting room has chosen.
  // brawl is on in a free-for-all or team fight, where fighters have their player's number. team: the side this player wants there, or -1.
  // island: on in Scout Island and in Orc Canyon; land says which of the two it is, from boss-levels.js, or was. There the host is 0, everyone else on the way has a number of their own, and friends come after them. crew: there were several players at the start. mates: the friends who are still there. relock: lock on as soon as the boss is after the player.
  // mob: the opponent of the last practice fight, from mobs.js. rival: the one chosen in the menu.
  // names: of everyone in an online fight, by player number. room: who is in the waiting room of a boss fight, the host first.
  // ---------- what isn't here yet ----------
  // Does go as soon as everything that what needs has been fetched (see file-loader.js), at once if nothing is missing. Meanwhile the game stands still behind the word that it is loading, and nothing can be pressed.
  // name: what the player waits for. failed: what to do if it doesn't work out, besides telling the player.
  let turn=0, warm=new Set();
  const wait=(on, text='', more='') => { G.loading=on; const e=$('#load'); if (!on) { e.hidden=true; return; } e.replaceChildren(text); const s=document.createElement('small'); s.textContent=more; e.append(s); e.hidden=false; };
  const once=(what, name, go, failed) => {
    const n=++turn; if (ready(what)) { if (G.loading) wait(false); return go(); } G.loading=true; const slow=setTimeout(() => { if (n===turn) wait(true,`Loading ${name}`,'One moment…'); },150);
    return bring(what).then(() => { clearTimeout(slow); if (n===turn) { wait(false); input.clear(); last=performance.now(); go(); } },e => {
      clearTimeout(slow); if (n!==turn) return; console.error(e);
      if (e instanceof Outdated) { const b=document.createElement('button'); b.textContent='Reload the page'; b.onclick=() => location.reload(); wait(true,'A new version is out','This page is older than the game is now.'); $('#load').append(b); b.focus(); return; }
      wait(false); failed?.(); ui.toast(`${name[0].toUpperCase()+name.slice(1)} didn’t load. Check your internet and try again.`); }); };
  const G={ S, sound:sound.play, loading:false,
    // Fetches ahead of time what the player will probably want next, each thing once: see ahead in file-loader.js. 'failed' if it can't be had.
    soon(what) { const id=JSON.stringify(what); if (warm.has(id)) return ready(what)?'':G.missed?.has(id)?'failed':''; warm.add(id); ahead(what).then(ok => { if (!ok) { (G.missed??=new Set()).add(id); setTimeout(() => { warm.delete(id); G.missed.delete(id); },8000); } if (ui?.open&&ui.path.at(-1)==='drill') ui.draw(); }); return ''; },
    mode:'title', me:0, tutor:null, trial:null, boss:false, who:0, mob:mobOf(''), pair:false, brawl:false, island:false, land:LANDS[0], team:-1,
    hostKind:'', rules:'ffa', why:'', sim:null, session:null, net:null, foeName:'', names:[], room:[], busy:false, run:null, hosting:false, joining:false, link:'', problem:'',
    left:false, again:false, hostLevel:'normal', log:null, speed:1, held:false, steps:0, moved:0, regain:false, orders:[], gap:false, gripped:-1, // gripped: whom the lock holds on Scout Island, or -1
    respawn() { if (!G.god) return; G.endTrial('',() => { G.orders.push(ISLAND.spawn.button); ui.close(); ui.toast(`Back ${G.land.at}.`); }); }, // from the menu of a level, through the buttons like a level bought there
    // Jump Testing, only in God mode: the game you were in waits meanwhile, and goes on just as it was. trial: the place being tried, by its number in jump-spots.js, and that game.
    tryJump(n) {
      if (!G.god) return; const spot=SPOTS[(n+SPOTS.length)%SPOTS.length]; once({ level:spot.land },landOf(spot.land).name,() => { const T=G.trial?.game??{ sim:G.sim, land:G.land }; G.land=landOf(spot.land);
      G.fresh({ seed:4, level:S.diff.toLowerCase(), god:true },[wid()],G.land.map); G.trial={ at:SPOTS.indexOf(spot), game:T };
      place(G.sim,spot); input.locked=G.relock=false; G.front(); input.pitch=-.12; ui.close(); }); },
    endTrial(text, then) { // then: what to do in the game that goes on, also if there was no trial
      if (!G.trial) return then?.(); const back=G.trial.game.land; once({ level:back.id },back.name,() => { ({ sim:G.sim, land:G.land }=G.trial.game); G.trial=null; prev=null; acc=0; view.snap=true; G.orders=[]; G.gap=false; input.clear();
      input.foe=G.gripped=-1; G.front(); G.apply(); if (text) { ui.close(); ui.toast(text); } then?.(); }); },
    vow(n) { G.answered=performance.now(); G.orders.push(n===1?G.sim.vows.take:G.sim.vows.kneel); ui.close(); }, // the answer to the question on the throne, through the buttons as well
    // The Gods' offer, see helping-hand.js. offer: the boss it is about, by name, while the question waits. killer: the boss who has just killed this player in a level. given: what became of it in the boss fights since the page was loaded, 'laid' or 'taken', until that boss is beaten.
    offer:'', killer:'', given:{}, askedAt:0,
    fell(name) { const p=G.sim.s.f[G.me]; if (G.tutor||G.trial||has(p,'gun')||p.boon||G.boss&&G.given[name]) return; if (died(S.fell,name)) G.offer=name; G.save(); },
    beat(name) { G.offer=''; delete S.fell[name]; if (G.boss) delete G.given[name]; G.save(); },
    regift() { const had=G.given[BOSSES[G.who].name]; if (had) G.orders.push(had==='taken'?GIFT.has:GIFT.gives); }, // every new try against that boss
    answer(yes) {
      if (!G.offer||performance.now()-G.askedAt<GIFT.holds*1000) return; const name=G.offer; G.offer=''; delete S.fell[name]; G.save();
      if (!yes) { sound.play('go',{ exact:true }); if (G.boss) return ui.root('gitgud'); ui.close(); return ui.shout(GIFT.well.join('|')); }
      sound.play('heal',{ exact:true }); if (!G.boss) { G.orders.push(GIFT.gives); return ui.close(); }
      G.given[name]='laid'; if (G.mode==='ai') return G.restart('A shotgun lies in front of you.'); ui.root('main'); ui.toast('A shotgun will lie in front of you when the next fight starts.'); },
    buy(k) { G.orders.push(k+2); }, // a level from the menu: a button for one tick, then none for one tick, so that the same one can follow. See IslandSim.shop
    get god() { return (G.boss&&!G.pair||G.island&&!G.crew)&&!G.tutor&&G.mode==='ai'&&S.god==='On'; }, // God mode: only in a boss fight or on Scout Island, started alone
    // The one attack each boss repeats, by his name in bosses.js, as its id in drills.js. Not saved: a new visit starts with all attacks.
    drills:{}, get only() { return G.boss&&!G.pair&&!G.tutor&&G.mode==='ai'&&G.drills[BOSSES[G.who].name]||''; },
    repeats() { const b=BOSSES[G.who], o=drill(b.kit,G.only); return o?`${b.name} repeats: ${o.name}.`:''; },
    get rival() { return mobCalled(S.rival); }, get stale() { return G.mode==='ai'&&!G.boss&&!G.island&&!G.tutor&&G.mob!==G.rival; }, // stale: another opponent has been chosen since the fight began
    get giant() { return !!G.sim?.s.f[1]?.giant; }, // the opponent is a giant with a set of moves of his own: a boss, or a big one in practice
    get foe() { return G.boss?1:G.sim.facing(G.me); }, get chosen() { return Math.max(0,BOSSES.findIndex(b => b.name===S.boss)); }, hostWho:0, get hostBoss() { return G.hostKind==='boss'; }, get invited() { return kindOf(room); },
    // The others in a fight with several players, without those who left. pals leaves out the one you are up against, whose bars are drawn apart.
    get crew() { return G.island&&!!G.sim?.many; }, get mates() { return G.crew?G.sim.crew.filter(i => i!==G.me):[]; },
    get others() {
      if (G.island) { const s=G.sim.s, d=i => Math.hypot(s.f[i].x-s.f[G.me].x,s.f[i].z-s.f[G.me].z); return G.sim.targets().filter(i => i!==G.foe).sort((a,b) => G.sim.after(b)-G.sim.after(a)||d(a)-d(b)).slice(0,3); }
      return G.pair||G.brawl?G.names.map((_,p) => G.brawl?p:seat(p)).filter(i => i!==G.me&&!G.sim.s.f[i]?.gone):[]; }, get pals() { return G.others.filter(i => !G.brawl||i!==G.foe); },
    playerOf(i) { return G.brawl?i:G.island?G.sim.playerAt(i):i&&i-1; }, nameOf(i) { return G.island&&(i===G.me||G.sim.playerAt(i)<0)?G.sim.name(i):G.names[G.playerOf(i)]||(G.brawl?`Player ${i+1}`:'Friend'); },
    // The sides in the waiting room, and whether a fight can start with them.
    get teams() { return split(G.room); }, get ready() { return G.room.length>1&&!(G.hostKind==='pvp'&&S.pvp==='Teams'&&uneven(G.teams)); },
    swap() { G.team=1-(G.room[G.net?.me?G.seat:0]?.side===1?1:0); G.changed(); ui.draw(); },
    // Whom the lock can move to now. On Scout Island also mobs who haven't noticed anybody, but those only if the player sees them.
    inReach() { const can=G.sim.targets(G.me); return G.island?can.filter(i => i===G.foe||G.sim.after(i)||G.sim.inView(i)):can; },
    // The one of these the player looks at most nearly. Whoever is after somebody comes first unless he is far off to the side.
    ahead(list) {
      const s=G.sim.s, me=s.f[G.me],
        cost=i => { const q=s.f[i], d=Math.atan2(q.x-me.x,q.z-me.z)-G.sim.sight(me,q,G.yaw()); return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))+Math.hypot(q.x-me.x,q.z-me.z)*.02+(G.sim.after(i)?0:.5); };
      return [...list].sort((a,b) => cost(a)-cost(b))[0]??-1; },
    // The lock on Scout Island. The button takes any mob in view, and the lock ends with him. By itself the camera only locks on to the boss, once he is after somebody. Asked for by Clarence.
    grip() {
      const can=G.sim.targets(G.me), hot=can.filter(i => G.sim.chief(i)&&G.sim.after(i)), take=i => { input.foe=G.gripped=i; input.locked=true; if (G.sim.chief(i)) G.relock=false; };
      if (!input.locked) { if (G.gripped>=0&&!hot.length) G.relock=S.aim==='Locked on'; G.gripped=-1; if (G.relock&&hot.length) take(G.ahead(hot)); return; }
      if (G.gripped<0) { const i=G.ahead(can.filter(i => G.sim.after(i)||G.sim.inView(i))); if (i>=0) return take(i); }
      else { const now=can.includes(input.foe)?input.foe:G.gripped; if (can.includes(now)) { G.gripped=now; input.foe=now; return; } if (G.relock&&hot.length) return take(hot[0]); }
      input.locked=false; input.foe=G.gripped=-1; if (!hot.length) G.relock=S.aim==='Locked on'; },
    // The lock in a free-for-all or a team fight: it ends when the one it holds falls, instead of moving on to the next one.
    holds() {
      const s=G.sim.s, now=G.gripped; G.gripped=-1; if (!input.locked||s.f[G.me].state==='dead') return;
      if (s.f[now]?.state==='dead'&&G.sim.targets(G.me).length) { input.locked=false; input.foe=-1; } else G.gripped=G.foe; },
    // Locks on to the next enemy to the right (1) or left (-1) on the screen.
    // Locks on to the enemy the mouse is aimed at, if it has turned far enough towards one.
    sway() {
      if (!input.off) return;
      const s=G.sim.s, me=s.f[G.me], can=G.inReach(), now=can.includes(input.foe)?input.foe:G.foe, to=i => Math.atan2(s.f[i].x-me.x,s.f[i].z-me.z), rest=can.filter(i => i!==now);
      if (!rest.length) { input.off=0; return; } const a=aimed(input.off,rest.map(i => { const d=to(now)-to(i); return Math.atan2(Math.sin(d),Math.cos(d)); }));
      if (a.to>=0) { input.foe=rest[a.to]; input.off=a.off; } },
    hop(d) {
      const s=G.sim.s, me=s.f[G.me], can=G.inReach(), now=can.includes(input.foe)?input.foe:G.foe, to=i => Math.atan2(s.f[i].x-me.x,s.f[i].z-me.z), turn=i => ((to(now)-to(i))*d%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
      const next=can.filter(i => i!==now).sort((a,b) => turn(a)-turn(b))[0]; if (next!=null) input.foe=next; },
    changed() { G.net?.changed(); }, // name or weapon, for the others in the waiting room
    startParty() { G.net?.start(); },
    save() { try { localStorage.setItem('sword-duel',JSON.stringify(S)); } catch {} },
    apply() { // settings that act at once
      G.save();
      view.inspect=S.inspect==='On'; if (S.inspect!=='On') { G.speed=1; G.held=false; }
      Object.assign(sound.volume,{ master:S.master/100, fx:S.fx/100, music:S.music/100, place:S.place/100 }); sound.level(); view.shakeSize=S.shake/100;
      view.flashSize=S.flash==='Soft'?.4:1; if (view.level!==S.qual) view.quality(view.level=S.qual);
      if (bot) { const b=tuned(); if (bot.set.mode!==b.mode) bot.string=bot.seen=null; Object.assign(bot.set,b); bot.next=null; }
      if (G.sim) G.sim.opts.endless=!!G.tutor||G.mode==='ai'&&!G.boss&&!G.island&&S.endless==='On'; if (G.sim) { G.sim.opts.god=G.god; G.sim.opts.only=G.only; }
      if (G.mode==='title') G.stand(); },
    stand() { G.trial=null; G.me=0; G.pair=G.brawl=G.island=false; G.sim=new Sim(); G.sim.begin([wid(),2],S.map); G.sim.s.f[0].x=-1.5; G.sim.s.f[1].x=1.5; prev=null; }, // two fighters behind the title
    fresh(opts,weapons,map) {
      G.trial=null; G.sim=new (G.island?G.land.Sim:G.boss?BOSSES[G.who].Sim:G.brawl?BrawlSim:opts.mob?mobOf(opts.mob).Sim:Sim)(opts); input.foe=G.gripped=-1; G.orders=[];
      G.gap=false; G.offer=G.killer=''; G.sim.begin(weapons,map); if (G.boss) G.regift(); prev=null; acc=0; G.left=G.again=false; view.snap=true; input.clear();
      G.relock=S.aim==='Locked on'; input.locked=G.boss&&G.relock; G.front(); }, // only bosses are locked on to from the start
    // The camera's direction as the rules need it, see trued.
    yaw() { const f=G.sim.s.f; return G.sim.trued(f[G.me],f[G.foe],input.yaw,view.side??view.shoulder); },
    front() { const f=G.sim.s.f, me=f[G.me]; input.yaw=input.locked||G.island?me.face:view.facing(me,f[G.foe])??me.face; input.pitch=G.boss?-.05:LEVEL; }, // looking straight at the other fighter's starting place
    tutorial() { G.lesson(new Tutorial(),() => { G.run=null; G.boss=G.pair=G.brawl=G.island=false; G.mode='ai'; G.me=0; G.session=null; G.log=null; G.held=G.regain=false; }); },
    // Begins the lesson that T is at, once its place is here. Some are on Scout Island. first: what has to happen before.
    lesson(T, first) { const isle=T.lesson.isle; once(isle?{ level:'isle' }:{ arena:S.map },isle?landOf('isle').name:'the lesson',() => { first?.(); G.tutor=T; G.teach(); ui.close(); }); },
    teach() {
      const L=G.tutor.lesson, held=L.locked??input.locked; G.island=!!G.tutor.lesson.isle; G.fresh({ practice:true, endless:true, ...(G.island&&{ level:'easy' }) },[wid(),0],S.map);
      G.tutor.begin(G.sim,[wid(),0],S.map); eventSounds.forget(); input.locked=held; G.front(); }, // the lesson from its start. The lock stays as the player left it, unless the lesson needs it on or off
    skip() { if (G.tutor.done||++G.tutor.at>=LESSONS.length) return ui.root('taught'); G.lesson(G.tutor); },
    practice() { once({ enemy:G.rival.id, arena:S.map },G.rival.name,() => { G.run=G.tutor=null; G.mob=G.rival; G.boss=G.pair=G.brawl=G.island=false; G.mode='ai'; G.me=0; G.session=null; G.restart(''); }); },
    explore(land, run=null, failed) { once({ level:land.id },land.name,() => { G.run=run; G.land=land; G.tutor=null; G.boss=G.pair=G.brawl=false; G.island=true; G.mode='ai'; G.me=0; G.session=null; G.restart(''); },failed); }, // one of the levels in boss-levels.js, from its start
    // A Run (run.js). G.run: which of its maps this is, counted from 0, and what everybody brought to it, or null.
    get trip() { return G.run?RUN:G.land; }, // what the menus call where the player is
    get passing() { return !!G.run&&G.mode!=='title'&&!G.left&&G.sim.s.phase==='over'&&!G.sim.s.last&&!!G.sim.opts.run?.next; }, // this map is done, and the next one is about to begin
    get stops() { return (G.run?.maps||[]).map(id => landOf(id).name); }, // the names of its maps
    startRun() { G.stage({ maps:drawMaps(Math.floor(Math.random()*1e9)), at:0, packs:[] }); },
    stage(run, failed) { const r=runCard(run,1); G.explore(stageOf(r),r,failed); },
    // On to the next map. The host does it for everybody, and whoever came into the waiting room meanwhile comes along.
    onward() {
      const net=G.net?.kind==='run'&&G.net; if (G.mode==='net'&&net.me) return; if (net&&net.me===0&&G.room.length>1) return net.start();
      const { maps, at }=G.run, mine=G.sim.packs[G.playerOf(G.me)]; G.stage({ maps, at:at+1, packs:[mine] },() => { waits=performance.now()+4000; }); }, // if it doesn't load, again a little later
    fightBoss() { const who=G.chosen, b=BOSSES[who]; once({ boss:b.id },b.name,() => { G.run=G.tutor=null; G.brawl=G.island=false; G.boss=true; G.who=who; G.mode='ai'; G.me=0; G.session=null; G.restart(''); }); }, // runs like practice, with the chosen boss's own rules in place of the AI
    justLost:() => performance.now()-lostAt<250, grabbed:() => document.pointerLockElement===stage||noGrab||thumb,
    get running() { return G.run?{ run:runOf(G.run), packs:G.run.packs }:singleOf(G.land); }, // what the game of a map has to know about the Run, or about being the only map
    restart(text) {
      if (G.tutor) return G.lesson(G.tutor.done?new Tutorial():G.tutor);
      G.pair=false; G.me=0;
      if (G.island) {
        G.fresh({ seed:Math.floor(Math.random()*1e9), level:S.diff.toLowerCase(), god:S.god==='On', ...G.running },[wid()],G.land.map); bot=null; G.held=G.regain=false; G.log=null;
        ui.close(); if (text) ui.toast(text); return; }
      if (G.boss) {
        const seed=Math.floor(Math.random()*1e9), map=BOSSES[G.who].map; G.fresh({ seed, god:G.god, only:G.only },[wid(),0],map); G.held=G.regain=false;
        G.log=new Recorder(G.sim,[wid(),0],map,seed,BOSSES[G.who].id); ui.close(); text=[text,G.repeats()].filter(Boolean).join(' '); if (text) ui.toast(text); return; }
      once({ enemy:G.rival.id, arena:S.map },G.rival.name,() => { G.mob=G.rival; const seed=G.mob.bot?undefined:Math.floor(Math.random()*1e9);
      G.fresh({ practice:true, endless:S.endless==='On', mob:G.mob.id, ...(seed!=null&&{ seed }) },[wid(),botId()],S.map); bot=G.mob.bot?new Bot(tuned()):null; G.held=G.regain=false;
      G.log=new Recorder(G.sim,[wid(),botId()],S.map,seed); ui.close(); if (text) ui.toast(text); }); },
    rematch() { if (G.mode==='ai') return G.restart(''); G.again=!G.again; ui.draw(); },
    leave() { G.cancel(true); once({ arena:S.map },'the menu',G.away,G.away); },
    away() { G.run=G.tutor=null; G.offer=G.killer=''; G.boss=G.brawl=G.island=false; G.mode='title'; G.session=null; G.left=false; G.stand(); ui.root('title'); },
    host(kind='') { G.problem=''; G.hosting=true; G.hostKind=kind; G.team=-1; G.link=''; ui.draw(0); connect().host(newCode(kind)); },
    join() { G.team=-1; G.problem=''; G.joining=true; ui.draw(0); connect().join(room); },
    cancel(quiet) { G.net?.end(); G.net=null; G.hosting=G.joining=false; G.link=''; G.room=[]; if (!quiet) { if (G.mode==='title'&&ui.path.at(-1)==='room') ui.root('title'); else ui.draw(0); } },
    resumed() { if (G.stale) return G.restart(`Now against ${G.rival.the}.`); input.clear(); grab(); },
    // While inspecting a fight against the AI, time can be stopped, slowed down or moved on one tick.
    rate() { return G.mode==='ai'&&S.inspect==='On' ? G.held?0:G.speed : 1; },
    // What the fight will need that everybody in a waiting room of this kind is waiting for.
    expect(kind) { if (kind==='boss') G.soon({ boss:BOSSES[G.net?.me?G.hostWho:G.chosen].id }); else if (landOf(kind)) G.soon({ level:kind }); else if (kind==='run') { const only=poolOf(RUN.tiers[0]); if (only.length===1) G.soon({ level:only[0] }); } },
    canLog() { return G.mode==='net'?!!G.session:G.mode==='ai'&&!G.tutor&&!G.island; },
    saveLog() {
      const log=G.mode==='net'?logOnline(G.session,G.start):G.log?.done(G.boss?botSettings(S):{ is:G.mob.id, ...tuned() }); if (!log||!log.a.length) return '';
      const d=new Date(), two=x => String(x).padStart(2,'0'), name=`sword-duel-log-${d.getFullYear()}${two(d.getMonth()+1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
      const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([write(log,VERSION)],{ type:'application/json' })); a.download=name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href),10000); return name; },
  };
  const list=a => a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0];
  const connect=() => { G.net?.end(); if (!window.Peer) { setTimeout(() => lost('The part that connects players didn’t load. Reload the page.')); return { host() {}, join() {} }; }
    const net=G.net=new Net({
      open() { G.link=location.origin+location.pathname+location.search+'#'+net.code; if (ui.open) ui.draw(0); },
      // Meanwhile the others hear every second that this player is still loading, or they would go on without them.
      start(info) {
        clearInterval(net.calls); // the host began again while the last one was still loading
        const land=info.run?stageOf(info.run):landOf(net.kind), b=BOSSES[bossNo(info.boss)], calls=net.calls=setInterval(() => { for (let p=1;p<info.n;p++) if (net.me||p) net.send({ t:'w', n:info.id },p); },1000), [what,name]=land?[{ level:land.id },land.name]:net.kind==='boss'?[{ boss:b.id },b.name]:[{ arena:info.map },ARENAS[info.map].name];
        const go=() => { clearInterval(calls); if (G.net===net&&net.live) this.begins(info); }; once(what,name,go,() => { clearInterval(calls); G.leave(); }); },
      begins(info) {
        G.tutor=null;
        G.island=!!tripOf(net.kind); G.run=info.run||null; if (G.island) G.land=G.run?stageOf(G.run):landOf(net.kind); G.boss=G.pair=net.kind==='boss'; G.brawl=net.kind==='pvp';
        if (G.boss) G.who=bossNo(info.boss); G.mode='net'; G.why=''; G.held=G.regain=false; G.me=G.boss?seat(info.me):G.island?G.land.seat(info.me):info.me; G.names=info.names;
        G.foeName=info.names[info.me?0:1]; G.joining=false;
        const w=info.weapons, map=G.boss?BOSSES[G.who].map:G.island?G.land.map:info.map, team=info.mode==='team',
          sort=G.boss?{ seed:info.seed, players:info.n }:G.island?{ seed:info.seed, players:info.n, eye:G.me, level:info.level, ...G.running }:G.brawl?{ sides:team?info.sides:w.map((_,i) => i), team }:{};
        G.fresh(sort,w,map); G.start={ weapons:w, map, ...(G.boss?{ boss:info.seed, players:info.n, who:BOSSES[G.who].id }:sort) };
        // Your own buttons act after this many ticks. A little delay means fewer corrections on a slow connection.
        const delay=Math.max(1,Math.min(4,Math.round(info.rtt/2/1000/TICK*.6)+1));
        G.session=new Session(G.sim,info.me,delay,pack({ weapon:w[info.me], map:G.island||G.boss?0:map, ...input.still() }),(m,p) => net.send(m,p),undefined,info.n,info.id);
        G.session.rtt=info.rtt; G.session.onNudge=(i,x,z) => view.nudge(i,x,z);
        ui.path=['main']; ui.close();
        ui.toast(G.boss?`You fight ${G.sim.spec.name} with ${list(G.pals.map(G.nameOf))}.`:G.island?`${G.land.land} with ${list(G.mates.map(G.nameOf))}.`:G.brawl?ui.versus()+'.':G.foeName?`${G.foeName} has joined.`:'Your friend has joined.');
        sound.play('go'); },
      // Someone came into the waiting room or left it, or changed their name or weapon.
      room(list, busy, me, mode, boss, level) {
        G.rules=mode; G.hostWho=bossNo(boss); G.hostLevel=level; const more=list.length>G.room.length, last=list.at(-1); G.room=list; G.busy=busy; G.seat=me; G.joining=false; if (!busy) G.expect(net.kind);
        if (net.me&&G.mode==='title'&&ui.path.at(-1)==='join') ui.root('room'); else if (ui.open) ui.draw();
        if (net.me===0&&more&&list.length>1&&!net.live) ui.toast(`${last.name||'A friend'} is in the waiting room.`); },
      message(m, p) { G.session?.receive(m,p); },
      left(p) {
        if (G.crew&&G.mode==='net'&&G.mates.length>1) {
          G.session.leave(p);
          ui.toast(`${G.names[p]||'A friend'} has left. The rest of you go on.`); if (ui.open) ui.draw(); } else if (G.brawl&&G.mode==='net'&&!G.left&&G.others.length>1) { G.session.leave(p); ui.toast(`${G.nameOf(p)} has left.`); if (ui.open) ui.draw(); } else if (G.boss&&G.mode==='net'&&G.pals.length>1) {
            G.session.leave(p); ui.toast(`${G.names[p]||'A friend'} has left. The rest of you fight on.`); if (ui.open) ui.draw(); } else alone(); },
      gone() { alone(); },
      fail(text) { lost(text); } });
    net.hello(() => joined={ name:S.name, weapon:wid(), map:S.map, seed:Math.floor(Math.random()*1e9), side:G.team, mode:S.pvp==='Teams'?'team':'ffa', boss:BOSSES[G.chosen].id, level:S.diff.toLowerCase(), run:nextUp });
      return net; };
  // What the host of a Run starts for everybody: the next map if this one is done, this map again in the middle of it, and otherwise a new Run.
  const nextUp=olds => {
    const on=G.run&&G.mode!=='title', done=on&&G.sim.s.phase==='over';
    return !on||done&&!G.passing?{ maps:drawMaps(Math.floor(Math.random()*1e9)), at:0, packs:[] }:done?{ maps:G.run.maps, at:G.run.at+1, packs:handOver(olds,G.sim.packs) }:{ maps:G.run.maps, at:G.run.at, packs:handOver(olds,G.run.packs) }; };
  // The connection has ended. A duel is over then, but whoever is left against the boss or on Scout Island goes on without the network.
  const alone=() => {
    if (G.mode!=='net') return; if (G.brawl) { if (!G.left) { G.why=G.me?'The host has left, so it can’t go on.':'Everyone else has left.'; G.left=true; G.net?.alone(); } return; }
    if (!G.boss&&!G.crew) { G.left=true; return; }
    const start=G.start, session=G.session; // the fight log ends where the friend left
    G.log={ tick() {}, done:() => logOnline(session,start) }; session.replay(); const them=G.crew?G.mates:G.pals, names=them.map(G.nameOf); for (const i of them) G.sim.quit(i);
      G.net?.alone(); G.mode='ai'; G.session=null; G.again=false; acc=0; prev=copyState(G.sim.s);
      ui.toast(`${names.length>1?'The host':names[0]||'Your friend'} has left.`+(G.sim.s.phase==='over'?'':G.island?' You go on alone.':' You fight on alone.'));
      if (ui.open) ui.draw(); };
  const INVITES={ '':'friend', boss:'pair', pvp:'pvp', ...Object.fromEntries([...LANDS,RUN].map(l => [l.id,l.friends])) }; let joined=null;
  const lost=text => {
    const was=G.joining, party=G.net?.kind||G.hostKind; G.net=null; G.hosting=G.joining=false; G.link=''; G.problem=text;
    if (G.mode==='title') ui.root(was?'join':'title'), was||ui.go(INVITES[party]); else if (G.mode==='net') alone(); else ui.toast(text); };

  const eventSounds=createEventSounds({ G, view, input, getUi:() => ui });
  // At the chest the button for it does nothing else, whatever else it is bound to, until it is let go.
  const grabs=i => { G.grab=!!(!ui.open&&i.interact&&(G.grab||G.island&&G.sim.offers||nearGift(G.sim.s.f[G.me]))); return G.grab?{ loose:i.loose, yaw:i.yaw, forward:i.forward, side:i.side, interact:true }:i; };
  // While a throw with the free camera is drawn back, the buttons carry the direction and the height that take the weapon to what is under the reticle. See aim.js, and LOFT in sim.js.
  const aloft=i => { const me=G.sim.s.f[G.me]; if (!me||!G.sim.lofts(me,i)) return; const to=view.throwing(G.sim,G.me); if (to) { i.yaw=to.yaw; Object.assign(i,loft(to.lift)); } };
  // The same for a jump attack that has just begun: the place under the reticle, where its weapon comes down. See PLUNGE in sim.js.
  const plunge=i => { const me=G.sim.s.f[G.me]; if (!me||!G.sim.plunges(me,i)) return; const to=view.diving(G.sim,G.me,G.session?.delay||0); if (to) { i.yaw=to.yaw; i.dive=to.far; } };
  const read=() => {
    const held=input.locked, i=grabs(ui.open?input.still():input.read());
    if (held&&!input.locked&&G.sim.s.f[G.foe]&&(!G.island||G.sim.targets().length)) view.release(G.sim.s.f[G.me],G.sim.s.f[G.foe]); if (i.loose) i.yaw=G.yaw(); aloft(i); plunge(i);
    if (input.used&&S.lockUsed!=='On') { S.lockUsed='On'; G.save(); }
    // Taking your own weapon back from the floor in practice: for one tick you hold another one, because a change of weapon always fills the hand. It goes through the buttons, so the fight log still plays back exactly.
    if (G.regain&&G.sim.s.f[G.me].armed) G.regain=false; if (G.island) G.grip(); else if (G.brawl) G.holds();
      if (!G.brawl&&!G.island) input.hops=input.off=0; else if (!input.locked) input.foe=-1; else { while (input.hops) { const d=Math.sign(input.hops); input.hops-=d; input.off=0; G.hop(d); } G.sway(); }
    // Crouching goes with the press alone, as one tick of its button, so that it never gets in the way of the shotgun's.
    if (G.island&&i.crouch&&!G.crouches&&G.sim.s.phase==='fight') G.orders.push(ISLAND.low.button); G.crouches=!!i.crouch;
    const tools=G.island||G.boss, order=tools&&!G.gap&&G.orders.shift()||0, use=tools&&G.sim.s.phase==='fight'?sent(G.sim.s.f[G.me],i):{}; G.gap=order>0;
      return pack({ ...i, foe:input.foe, weapon:G.regain?(wid()+1)%WEAPON_IDS.length:wid(),
        map:tools?order||(G.grab?ISLAND.box.button:0):G.me===0?S.map:0, tool:order?0:use.tool, item:use.item,
        rematch:G.again }); }; // tool, item: what the player uses of their items, see items.js. The number for the map, which never changes in the levels, opens the chest, crouches, buys levels and respawns
  // One tick of the tutorial. True when the fighters were put back in their places.
  const lesson=() => { const T=G.tutor, n=G.sim.events.length; if (G.island) G.sim.tick([read()]); else G.sim.tick(read(),pack({ weapon:0 }),() => thought(pack(T.think(G.sim))));
    const what=T.tick(G.sim,G.sim.events.slice(n),input); if (what==='passed') sound.play('go',{ exact:true }); if (what!=='next') return false;
    if (T.done) ui.root('taught'); else G.lesson(T); return true; };
  const advance=dt => {
    if (G.mode==='net'&&G.session&&!G.left) {
      for (const e of G.session.update(dt,read)) eventSounds.happened(e); prev=G.session.prev; acc=G.session.acc;
      for (const p of [...G.session.lines.keys()]) if (G.session?.lost(p)) G.net?.dropPlayer(p); if (!G.session) return;
      if (G.again&&G.sim.s.phase!=='over'&&G.sim.s.phase!=='count') G.again=false; }
    else if (G.mode==='ai'&&!ui.open) {
      acc=Math.min(acc+dt*G.rate(),.1); if (G.steps) { G.steps=0; acc=TICK; G.moved=TICK; }
      while (acc>=TICK) {
        acc-=TICK; prev=copyState(G.sim.s); if (G.tutor) { if (lesson()) break; continue; }
        if (G.island) { const a=read(); G.sim.tick(G.sim.seats.map(i => i===G.me?a:null)); continue; }
        if (G.boss) { const a=read(); if (G.pair) G.sim.tick(G.names.map((_,p) => seat(p)===G.me?a:null)); else G.sim.tick(a,NEUTRAL); G.log.tick(a,NEUTRAL,[]); continue; }
        const a=read(), b=pack({ weapon:botId() }), said=[]; if (!bot) { G.sim.tick(a,NEUTRAL); G.log.tick(a,NEUTRAL,[]); continue; }
        G.sim.tick(a,b,() => { const n=pack(bot.step(G.sim,G.sim.s.f[1])); said.push(n); return thought(n); }); G.log.tick(a,b,said);
        if (G.sim.s.phase==='count'&&G.sim.s.t<TICK) bot.reset(); }
      for (const e of G.sim.events.splice(0)) eventSounds.happened(e); if (!G.boss&&!G.tutor&&bot) bot.logAt=0; }
    else if (G.mode==='ai'&&G.island&&(G.orders.length||G.gap)) {
      prev=copyState(G.sim.s); const a=read(); G.sim.tick(G.sim.seats.map(i => i===G.me?a:null)); for (const e of G.sim.events.splice(0)) eventSounds.happened(e); } // a level bought while the game is paused
    if (G.island&&G.mode!=='title') { const y=G.sim.s.f[G.me]; if (y.state==='dead') G.killer=G.sim.last(y.hitBy)&&G.sim.stands(y.hitBy)?G.land.boss:''; }
    eventSounds.update();
  };
  let last=performance.now(), waits=0;
  const step=now => {
    const dt=Math.min(.25,Math.max(0,(now-last)/1000)); last=now; if (G.loading) return 0; ui.poll(input.pad()); if (!ui.open) { input.turn(dt,S.stick,tilt()); input.settle(dt); } hold(); advance(dt);
    if (!G.passing) waits=0; else if (!waits) waits=now; else if (now-waits>250) { waits=0; G.onward(); } return dt; };
  // spent: seconds that the timer below has moved the game on since the last picture. The drawing has to know of them, or every effect would nearly stand still on a slow computer.
  let drawn=0, spent=0;
  const frame=now => {
    requestAnimationFrame(frame); if (document.hidden) return; drawn=performance.now(); G.moved=0; const dt=step(now)+spent; if (G.loading) return; const still=ui.open&&G.mode==='ai'||G.left; spent=0; if (G.run&&G.mode!=='title'&&(G.sim.atTop||G.sim.s.portal>=0)&&G.run.maps[G.run.at+1]) G.soon({ level:G.run.maps[G.run.at+1] }); // at the boss, the next map
    view.trial=!!G.trial;
    view.draw(G.sim,G.mode==='title'?null:prev,G.mode==='title'?1:Math.min(1,acc/TICK),G.mode==='title'?-1:G.me,Math.min(dt*G.rate()+G.moved,.1),still&&G.sim.s.phase!=='over');
    ui.dip(G.island&&(G.sim.s.f[G.me].sunk>=0||G.mode!=='title'&&G.sim.beams>=TELEPORT.pale&&!ui.over)); ui.frame(view); };
  // A hidden tab or covered window gets no frames, sometimes while still reporting itself visible, so an online duel is kept going by a timer that browsers don't slow down.
  try {
    const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'],{ type:'text/javascript' })));
    w.onmessage=() => { const now=performance.now(); if (G.mode==='net'&&(document.hidden||now-drawn>150)) spent+=step(now); }; } catch {}

  // ---------- the mouse turns the camera ----------
  // The browser keeps the pointer inside the page while a fight is on, and gives it back for the menu. Browsers allow that only
  // after a click or key press, and always let go on Escape, without telling the page about the key, so that opens the menu too.
  let noGrab=!stage.requestPointerLock, freed=false, lostAt=-9999, thumb=false; addEventListener('pointerdown',e => { thumb=e.pointerType==='touch'; },true); const mine=() => document.pointerLockElement===stage;
  const playing=() => !ui.open&&G.mode!=='title'&&!G.held&&!G.left;
  const grab=() => { if (thumb||noGrab||mine()||ui?.dev!=='key'||!playing()||!document.hasFocus()) return; try { stage.requestPointerLock()?.catch?.(() => {}); } catch {} };
  const hold=() => { if (mine()&&!playing()) { freed=true; document.exitPointerLock(); } };
  document.addEventListener('pointerlockchange',() => { if (mine()) { freed=false; return; } if (!freed&&playing()) { lostAt=performance.now(); ui.show(); } freed=false; });
  const clampMove=v => Math.max(-250,Math.min(250,v||0)); // browsers now and then report one huge jump
  const tilt=() => S.invert==='On'?-1:1;
  document.addEventListener('mousemove',e => { if (ui.open||thumb||!(mine()||noGrab)) return; const k=.0014*S.mouse; input.mouse(clampMove(e.movementX)*k,-clampMove(e.movementY)*k*tilt()); });

  // ---------- buttons ----------
  for (const e of ['pointerdown','pointerup','touchend','click','keydown']) addEventListener(e,sound.wake,true); // iPhones only allow sound once a finger is lifted, not when it touches
  addEventListener('keydown',e => {
    if (G.loading||ui.open||e.ctrlKey&&e.code!=='ControlLeft'||e.metaKey||e.key==='Escape') return; ui.device('key'); if (!e.repeat) input.press(nameOf(e),e.timeStamp);
    if (e.altKey||/^(Arrow|Space|Tab|Alt)/.test(e.code)) e.preventDefault(); }); // for anyone who puts a move on Alt: the browser's own Alt shortcuts must stay out of the fight
  // Jump Testing: T tries the same place again, N the next one, unless the key does something else.
  addEventListener('keydown',e => {
    const d=['T','N'].indexOf(nameOf(e)); if (d<0||!G.trial||ui.open||e.repeat||e.ctrlKey||e.metaKey||Object.values(S.keys).some(k => k[0]===nameOf(e))) return;
    G.tryJump(G.trial.at+d); });
  addEventListener('keyup',e => { input.release(nameOf(e)); if (e.key==='Alt') e.preventDefault(); }); // letting go of Alt would move the focus to the browser's menu
  addEventListener('beforeunload',e => { if (G.mode==='net'&&!G.left&&G.sim.s.phase!=='over') e.preventDefault(); });
  // Mouse buttons are read from mousedown and mouseup, because a second button pressed while one is down sends no new pointerdown.
  stage.addEventListener('mousedown',e => { if (ui.open||e.target.closest('button,#touch')) return; e.preventDefault(); ui.device('key'); stage.focus({ preventScroll:true }); input.press(MOUSE[e.button]); grab(); });
  let wheeled=0;
  stage.addEventListener('wheel',e => {
    if (ui.open||!e.deltaY) return; const now=performance.now(); if (now-wheeled>150) input.hop(e.deltaY); wheeled=now; },{ passive:true }); // one turn of the wheel, or one stroke on a touchpad, is one step
  // On a touch screen, dragging anywhere else turns the camera.
  let finger=null;
  stage.addEventListener('pointerdown',e => { if (e.pointerType!=='touch'||ui.open||finger||e.target.closest('button,#stick')) return; finger={ id:e.pointerId, x:e.clientX, y:e.clientY, from:e.clientX }; });
  addEventListener('pointermove',e => {
    if (finger?.id!==e.pointerId) return; const k=.0032*S.mouse; input.look((e.clientX-finger.x)*k,-(e.clientY-finger.y)*k*tilt()); finger.x=e.clientX; finger.y=e.clientY;
    if (!finger.swiped&&Math.abs(finger.x-finger.from)>70) { finger.swiped=true; input.hop(finger.x-finger.from); } });
  for (const t of ['pointerup','pointercancel']) addEventListener(t,e => { if (finger?.id===e.pointerId) finger=null; });
  addEventListener('mouseup',e => input.release(MOUSE[e.button])); stage.addEventListener('contextmenu',e => { if (!e.target.closest('input,.link')) e.preventDefault(); });
  addEventListener('blur',() => { input.clear(); if (G.mode==='ai'&&!ui.open) ui.show(); });
  document.addEventListener('visibilitychange',() => { input.clear(); if (document.hidden&&G.mode==='ai'&&!ui.open) ui.show(); });
  addEventListener('pagehide',() => G.net?.bye()); addEventListener('hashchange',() => { const c=codeIn(location.hash); if (c&&G.mode==='title') { room=c; G.problem=''; ui.root('join'); } });
  for (const b of document.querySelectorAll('#pads button,#use')) {
    const n='touch '+b.dataset.a;
    b.onpointerdown=e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (b.dataset.a!=='Throw') return input.press(n);
      if (G.sim.s.f[G.me].armed) input.throw(() => G.pair?G.sim.as(G.me,() => G.sim.throws(G.sim.s.f[G.me])):G.sim.throws(G.sim.s.f[G.me])); else ui.pulse(); };
    b.onpointerup=b.onpointercancel=() => { b.classList.remove('on'); input.release(n); }; }
  const st=$('#stick'), knob=st.firstElementChild,
    drag=e => {
      const r=st.getBoundingClientRect(), k=r.width/2; let x=(e.clientX-r.left-k)/(k*.7), y=(e.clientY-r.top-k)/(k*.7); const n=Math.max(1,Math.hypot(x,y)); x/=n; y/=n;
      input.tilt(x,-y,e.timeStamp); knob.style.transform=`translate(${x*53}px,${y*53}px)`; };
  st.onpointerdown=e => { e.preventDefault(); st.setPointerCapture(e.pointerId); drag(e); }; st.onpointermove=e => { if (st.hasPointerCapture(e.pointerId)) drag(e); };
  st.onpointerup=st.onpointercancel=() => { input.tilt(0,0); knob.style.transform=''; };

  view.onGiantStep=(i,loud=1) => {
    const s=G.sim.s, f=s.f[i], d=Math.hypot(f.x-s.f[G.me].x,f.z-s.f[G.me].z); if (G.island&&d>25) return;
    if (kitOf(f)?.spec.hooves) { if (d<22) sound.play('hoof',{ loud:.9*loud*(1-d/22) }); return; }
    if (kitOf(f)?.spec.quiet) { if (d<16) sound.play('step',{ loud:.7*(1-d/16) }); return; } sound.play('step',{ pitch:.5, loud:2 }); view.bump(.25*Math.max(0,1-d/10)); };
  view.onStep=i => { const s=G.sim.s; if (s.f[i].low) return; const d=G.island&&i!==G.me?Math.hypot(s.f[i].x-s.f[G.me].x,s.f[i].z-s.f[G.me].z):0; if (d<16) sound.play('step',{ loud:i===G.me?1:.7*(1-d/16) }); };
  view.aim=input; G.stand(); ui=new UI(G); G.apply(); if (room) ui.root('join'); $('#load').hidden=true; requestAnimationFrame(frame);
  if (['localhost','127.0.0.1'].includes(location.hostname)) window.duel={ G, ui, view, input }; // for tests
}
start().catch(e => { console.error(e); fail('The game could not load. Reload the page to try again.'); });
