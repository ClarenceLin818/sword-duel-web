// The Map, Level and Inventory tabs of the menu on Scout Island and in Orc Canyon, and the Souls on the fight screen. The rules are in levels.js.
import { ARMS } from './sim.js';
import { ISLAND } from './island.js';
import { PICTURES, handle, whereIs } from './level-map.js';
import { LEVELS, STATS, points, level, price, worth, refuses, harder } from './levels.js';

const el=(tag, cls, txt) => { const e=document.createElement(tag); if (cls) e.className=cls; if (txt!=null) e.textContent=txt; return e; }, drawn=(cls, html) => { const e=el('span',cls); e.innerHTML=html; return e; };
export const BADGE='<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#2b2636" d="M20 1h24l19 19v24L44 63H20L1 44V20z"/><path fill="#ffc93c" d="M22 6h20l16 16v20L42 58H22L6 42V22z"/><path fill="#d8412f" d="M32 13l5.6 12.2L51 27l-9.8 9.2L43.8 50 32 43.2 20.2 50l2.6-13.800L13 27l13.4-1.800z"/></svg>';
const POT='<svg viewBox="0 0 64 64" aria-hidden="true"><path class="o" d="M23 3h18v18l15 16v13L45 62H19L8 50V37l15-16z"/><path class="g" d="M27 13h10v11l3 4H24l3-4z"/><path class="c" d="M26 6h12v7H26z"/><path class="r" d="M23 29h18l11 11v8l-9 10H21l-9-10v-8z"/></svg>';
export const TABS=[['main','Menu'],['chart','Map'],['level','Level'],['bag','Inventory']];

const share=x => `+${Math.round((x-1)*100)}%`, shown=(stat, n) => ({ damage:share, speed:share }[stat.id]||Math.round)(worth(stat,n));
const WHY={ full:s => `${s.name} is as high as it goes.`, poor:(s, p) => `You need ${price(p)-p.souls} more Souls.`, chased:() => 'Not while somebody is after you.' };
export const whyNot=(sim, stat) => { const p=sim.p, why=refuses(p,stat)||(sim.calm?'':'chased'); return why&&WHY[why](stat,p); };
export const canLevel=sim => sim.calm&&STATS.some(s => !refuses(sim.p,s));

// One stat: its points, and what it is worth now and after the next one.
function row(ui, stat, k) {
  const sim=ui.G.sim, p=sim.p, n=points(p,stat), full=n>=LEVELS.most, no=whyNot(sim,stat), e=el('button','row stat'+(no?' dim':'')+(ui.fresh?.id===stat.id&&performance.now()<ui.fresh.till?' up':'')); e.type='button'; e.dataset.stat=stat.id;
  const pips=el('span','five'); for (let i=0;i<LEVELS.most;i++) pips.append(el('i',i<n?'on':'')); const now=shown(stat,n), v=el('span','worth',full?now:`${now} → `); if (!full) v.append(el('b','',shown(stat,n+1)));
  e.append(el('span','',stat.name),pips,v); e.setAttribute('aria-label',`${stat.name}, ${n} of ${LEVELS.most}, ${full?now:`${now}, next ${shown(stat,n+1)}`}${no?'. '+no:''}`); e.onclick=() => { const no=whyNot(ui.G.sim,stat); if (no) ui.toast(no); else ui.G.buy(k); }; return e; }
export function levelPage(ui) {
  const sim=ui.G.sim, p=sim.p, all=STATS.every(s => refuses(p,s)==='full'), purse=() => { const e=el('div','purse'); e.append(drawn('badge',BADGE),el('b','',p.souls),el('span','','Souls'),el('em','',all?'Every stat is full':`Next level: ${price(p)}`)); return e; };
  return { h:`Level ${level(p)}`, big:1, info:() => weaponInfo(p), rows:[{ make:purse },...(sim.calm?[]:[{ note:'You can only level up while nobody is after you.', warn:1 }]),
    ...STATS.map((s,k) => ({ make:() => row(ui,s,k) })),
    { note:'Every enemy you beat gives you Souls, once. You keep them when you fall.'+(ui.G.mode==='net'?'':' Souls and levels last until you start again.') }] }; }
// What the weapon in hand does with these levels. The mark on a bar is the weapon without them.
function weaponInfo(p) {
  const m=ARMS[p.w].M.slash1, h=harder(p,m,'slash1'), B=[['Damage of a hit',h.damage,m.damage,v => v/20,v => +v.toFixed(1)],['Time to first hit',m.hit/p.fast,m.hit,v => .25/v,v => v.toFixed(2)+' s']], name=p.w[0].toUpperCase()+p.w.slice(1);
  document.querySelector('#info').innerHTML=`<p>${name} at your level</p>`+B.map(([t,v,o,f,s]) => `<div><span>${t}</span><i><b style="width:${Math.min(100,f(v)*100)}%"></b><u style="left:${Math.min(100,f(o)*100)}%"></u></i><output>${s(v)}</output></div>`).join(''); }

// The map, see level-map.js. It fills the page, and ui.frame draws it. Which way the player looks doesn't turn it.
export function mapPage(ui) {
  const G=ui.G; return { h:G.land.name, sub:G.sim.atTop?`Beat ${G.land.boss}`:G.land.goal, wide:1, rows:[{ make:() => { const e=el('canvas','chart'); e.setAttribute('role','img'); e.setAttribute('aria-label',`Map of ${G.land.name}`+(G.mates.length?', with you and your friends':', with you')); handle(e,PICTURES[G.land.id],() => whereIs(G.sim.land,G.sim.p),() => ui.look,to => { ui.look=to; }); return e; } }] }; }

// Everything the player carries. It is a list to read: pointing at something explains it.
export function bagPage(ui, gun) {
  const G=ui.G, p=G.sim.p, N=ISLAND.pot, heals=Math.round(p.most*N.heals), W=p.w, say=t => { document.querySelector('#info').innerHTML=''; document.querySelector('#info').append(el('p','',t)); }, name=W[0].toUpperCase()+W.slice(1);
  const item=(pic, title, sub, key, text, off) => ({ make:() => { const e=el('button','row bag'+(off?' off':'')), t=el('span','',title); e.type='button'; t.append(el('small','',sub)); e.append(pic,t); if (key) e.append(el('kbd','',key)); e.onclick=e.onfocus=e.onmouseenter=() => say(text); return e; } });
  const most=G.land.pots(p), pot=`Gives back half of your health. Being hit or dodging stops you, and then the pot stays full. All ${most} are refilled when you start again ${G.land.at}.`;
  const img=el('span','pic wide'), i=el('img'); i.src=`img/l-${W}.png`; i.alt=''; img.append(i);
  return { h:'Inventory', info:() => say(pot), rows:[{ head:'Healing' },item(drawn('pic',POT),'Healing pot',`${p.pots} of ${most} left. Heals ${heals}`,ui.key('Heal'),pot,!p.pots),
    ...(p.gun||G.land.empty?[{ head:'Secondary weapon' },p.gun?item(drawn('pic',gun),'Shotgun','Never runs out',ui.key('Shotgun'),`Hits everyone up to ${ISLAND.gun.far} metres in front of you, even if they block. ${G.sim.god?'Always ready in God mode.':`Ready again after ${ISLAND.gun.load} seconds.`} Levels don’t change it.`):item(drawn('pic',gun),'Empty','Not found yet','',G.land.empty,true)]:[]),
    { head:'Weapon' },item(img,name,p.armed?'In your hand':'On the floor',ui.key('Attack'),p.armed?`Your main weapon. The Level tab makes it stronger and faster, and the Menu tab changes it.`:'Walk over it to pick it up.')] }; }

// The Souls at the top right of the fight screen. New amounts count up.
export function soulsBar(ui, dt) {
  const G=ui.G, on=G.island&&!G.left, box=document.querySelector('#souls'); ui.put('souls',on,v => { box.hidden=!v; ui.purse=null; box.querySelector('i').innerHTML=BADGE; }); if (!on) return;
  const sim=G.sim, p=sim.p; ui.purse=ui.purse==null||p.souls<ui.purse?p.souls:Math.min(p.souls,ui.purse+Math.max(1,(p.souls-ui.purse)*Math.min(1,dt*5))); ui.put('soulsn',Math.round(ui.purse),n => { box.querySelector('b').textContent=n; });
  const up=canLevel(sim); ui.put('soulsup',up+'/'+ui.dev,() => { const e=box.querySelector('span'); e.hidden=!up; e.textContent='Level up in the menu'; box.classList.toggle('up',up); }); }
export function gained(n) { const e=document.querySelector('#souls u'); e.textContent='+'+n; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  e.onanimationend=e.onanimationcancel=() => { if (!e.getAnimations().length) e.classList.remove('go'); }; } // or it would play again, with the old amount, each time the menu closes and the Souls come back on the screen
