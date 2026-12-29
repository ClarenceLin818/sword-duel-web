// The sounds made for the Unreal version, played with the same pitches and volumes.
import { bossMusic, follower } from './music.js';
import { levelSound, PLANS } from './level-sound.js';
let ctx, out={}, bank={}; export const volume={ master:.8, fx:.9, music:.8, place:.8, near:1 }; // near: less than 1 while something far away is played
const TAKES={ arrowstick:2, bite:2, blinkin:1, blinkout:1, block:3, bloodlance:1, bloodwave:2, bones:1, bounce:1, bowdraw:1, bowheavy:1, bowshot:2, bowstrain:1, break:1, caught:1, charged:1, chest:1, count:1, crack:1, critical:1, crush:2, drink:1, dry:1, erupt:1, fall:1, firebolt:1, fireburst:2, firegather:1, gather:1, glassburst:2, glide:1, go:1, hagleap:1, hagshriek:1, hagsnarl:1, heal:1, hit:3, hoof:6, iaicut:1, iaisheathe:1, knifestick:2, light:1, matchlost:1, matchwon:1, menuback:1, menumove:1, menuselect:1, neigh:1, oath:1, palm:3, palmblock:2, parry:2, reload:1, roar:1, roundlost:1, roundwon:1, scream:1, sheathe:1, shotgun:2, skymark:1, skystrike:1, slam:2, smash:2, splash:1, step:4, stomp:1, sumocall:1, swing:3, throwspear:1, throwspin:1, thunder:2, uncork:1, venomsting:1, venomtick:2, whirr:1, woodblock:3, woodhit:3, woodparry:3, zapbolt:1, zapburst:2, zapgather:1, zapmark:1, zapstream:2 }; // how many versions of each sound there are
const load=async file => { const r=await fetch(new URL('../sounds/'+file,import.meta.url)); if (!r.ok) throw Error(file); return ctx.decodeAudioData(await r.arrayBuffer()); };
export function wake() { // browsers only allow sound after a click or key press
  if (!ctx) { const A=window.AudioContext||window.webkitAudioContext; if (!A) return; try { navigator.audioSession.type='playback'; } catch {} /* iPhones: else the ringer switch silences the whole game */ ctx=new A(); const c=ctx.createDynamicsCompressor(); c.connect(ctx.destination); out.fx=ctx.createGain(); out.fx.connect(c); out.music=ctx.createGain(); out.music.connect(ctx.destination); out.place=ctx.createGain(); out.place.connect(c); out.phrase=ctx.createGain(); out.phrase.connect(ctx.destination); level(); // the music goes round the compressor, or it would pump with every blow

    for (const k in TAKES) { bank[k]=[]; for (let i=1;i<=TAKES[k];i++) load(k+i+'.flac').then(b => bank[k].push(b)).catch(() => {}); }
    document.addEventListener('visibilitychange',() => document.hidden?ctx.suspend():ctx.resume()); }
  if (ctx.state!=='running'&&ctx.state!=='closed'&&!document.hidden) ctx.resume()?.catch?.(() => {}); } // iPhones also say 'interrupted', after a call or another app
export function level() { if (!ctx) return; out.fx.gain.value=volume.master*volume.fx; out.music.gain.value=volume.master*volume.music*.7; out.place.gain.value=volume.master*volume.place*1.125; out.phrase.gain.value=volume.master*volume.place*.7; }
// pitch 1 is as recorded. Every play is up to 5% higher or lower, unless exact is set.
export function play(name, { pitch=1, loud=1, exact }={}) {
  const b=bank[name]; if (!b?.length||ctx.state!=='running'||document.hidden) return;
  const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b[Math.floor(Math.random()*b.length)]; s.playbackRate.value=pitch*(exact?1:.95+Math.random()*.1); g.gain.value=loud*volume.near; s.connect(g).connect(out.fx); s.start(); return g; }
export const fade=g => { if (g) g.gain.setTargetAtTime(0,ctx.currentTime,.03); }; // ends a sound that play() gave back
// ---------- the crowd in the two small arenas and the orc pit, the sea and fires round the island, Scout Island's quieter sea without the crackle, the wind in the canyon and the bells of the kingdom ----------
// Files are only fetched once such an arena is on. CROWDS and AMBIENT: how long each loop is, in seconds. VOICE: whose cheers an arena uses, if not the birds'. mood runs from 0 to 1 and makes the murmur louder; the menu halves it. share: how loud the crowd and its cheers are in this fight.
const CROWDS={ birdcage:20, roost:18, orcpit:18 }, VOICE={ orcpit:'orc' }, AMBIENT={ emberisle:24, scoutisland:24, orccanyon:24, kingdom:24 }, CHEERS={ cheersmall:3, cheermiddle:2, cheerbig:2 }; let stands, murmur, shout, share=1, asked={};
const fetchOnce=(file,then) => { if (asked[file]) return; asked[file]=true; load(file).then(then).catch(() => { setTimeout(() => { delete asked[file]; },2e4); }); }; // what couldn't be loaded is asked for again a while later, not in every frame
export function crowd(place, mood=0, quiet=false, part=1) {
  share=part; if (!ctx) return; const t=ctx.currentTime, people=!!CROWDS[place], name=people||AMBIENT[place]?place:'';
  if (!stands) { if (!name) return; stands=ctx.createGain(); stands.connect(out.fx); }
  if (murmur&&murmur.name!==name) { murmur.g.gain.setTargetAtTime(0,t,.2); murmur.s.stop(t+1.2); murmur=null; if (!name) stop(shout,.15); }
  if (!name) return;
  if (people) for (const k in CHEERS) for (let i=1;i<=CHEERS[k];i++) { const c=(VOICE[place]||'')+k; fetchOnce(c+i+'.flac',b => (bank[c]??=[]).push(b)); }
  fetchOnce(`crowd-${name}.mp3`,b => { bank['crowd-'+name]=b; }); const b=bank['crowd-'+name]; if (!b) return;
  if (!murmur) { const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; s.loop=true; s.loopStart=.5; s.loopEnd=.5+(CROWDS[name]||AMBIENT[name]); g.gain.value=0; s.connect(g).connect(stands); s.start(t,.5); murmur={ name, people, s, g }; } // half a second of the loop's other end is kept on each side, so MP3 padding can't leave a gap
  murmur.g.gain.setTargetAtTime(burn||t<calmTill?0:(1+.6*mood)*(quiet?.5:1)*share,t,.35);
}
// The campfires round the boss erupt, and from the end of that they burn on until the fight is over. The island's own sound is silent meanwhile.
let calmTill=0, burn;
// The two are blended: the eruption dies away from 2.2 s on, while the fire, a good deal quieter, slowly comes up under it from 1.8 s on.
const BURN={ loud:.65, from:1.8, rise:.9 };
export function erupt() { const g=play('erupt',{ exact:true }); if (!ctx) return; const t=ctx.currentTime; calmTill=t+BURN.from; g?.gain.setTargetAtTime(0,t+2.2,.6); }
export function burning(on, quiet=false) {
  if (!ctx||!on&&!burn) return; const t=ctx.currentTime;
  if (!on) { burn.g.gain.setTargetAtTime(0,t,.3); burn.s.stop(t+2); burn=null; return; }
  fetchOnce('fireburn.mp3',b => { bank.fireburn=b; }); const b=bank.fireburn; if (!b) return;
  if (!burn) { if (t<calmTill) return; const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b; s.loop=true; s.loopStart=.5; s.loopEnd=12.5; g.gain.value=0; s.connect(g).connect(out.fx); s.start(t,.5); burn={ s, g, up:t+4*BURN.rise }; }
  burn.g.gain.setTargetAtTime(BURN.loud*(quiet?.5:1),t,t<burn.up?BURN.rise:.3); // slow only while it comes up, so that the menu quietens it at once
}
const stop=(c,fade) => { if (!c) return; const t=ctx.currentTime; if (c.from>t) c.s.stop(); else { c.g.gain.setTargetAtTime(0,t,fade/3); c.s.stop(t+fade*2); } if (shout===c) shout=null; };
// One cheer at a time. A bigger one takes over; a smaller or equal one is skipped while the last is younger than a second.
export function cheer(size, { loud=1, after=.18, rank=size }={}) {
  const b=bank[(VOICE[murmur?.name]||'')+['cheersmall','cheermiddle','cheerbig'][size-1]]; if (!murmur?.people||!b?.length||ctx.state!=='running'||document.hidden) return; const t=ctx.currentTime;
  if (shout&&rank<=shout.rank&&t-shout.from<1) return; stop(shout,.15);
  const s=ctx.createBufferSource(), g=ctx.createGain(); s.buffer=b[Math.floor(Math.random()*b.length)]; g.gain.value=loud*share; s.connect(g).connect(stands); s.start(t+after); shout={ s, g, rank, from:t+after };
}
export function hush() { if (!stands) return; const g=stands.gain, t=ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.5,t,.02); g.setTargetAtTime(1,t+.4,.12); } // so that blades are heard over the cheering
// ---------- the music of the boss fights ----------
// w: what scene() in music.js says. With the music turned off nothing is played or fetched.
let score, follow;
export function music(w, quiet=false) { if (!ctx) return; if (!score) { if (!w) return; score=bossMusic(ctx,out.music,new URL('../sounds/music/',import.meta.url)); follow=follower(score); } follow(volume.master*volume.music?w:null); score.quiet(quiet); }
// ---------- what a level sounds like where the player stands, and its short phrases of music ----------
// id: the level. Only those with a plan in level-sound.js have this, the others still have one loop each (crowd). See frame() there for the rest. With its slider at 0 nothing is played or fetched.
let around; export function place(id, me, how) { if (!ctx) return; const on=PLANS[id]&&volume.master*volume.place; if (!around) { if (!on) return; around=levelSound(ctx,out.place,out.phrase,new URL('../sounds/road/',import.meta.url)); } around.frame(on?id:'',me,how); }
export const endingPlays=() => !!score?.ending; // the music has its own last chord for a win or a defeat
