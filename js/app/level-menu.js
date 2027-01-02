// The Map, Level and Inventory tabs of the menu on Scout Island and in Orc Canyon, and the Souls on the fight screen. The rules are in souls-levels.js.
import { ARMS } from '../rules/sim.js';
import { ITEM, IDS, KIND, count, has, mostOf, keyOf } from '../definitions/items.js';
import { TOOL } from '../rules/player-tools.js';
import { PICTURES, handle, whereIs } from '../drawing/level-map.js';
import { STATS, points, level, price, worth, refuses, harder } from '../definitions/souls-levels.js';

const el=(tag, cls, txt) => { const e=document.createElement(tag); if (cls) e.className=cls; if (txt!=null) e.textContent=txt; return e; }, drawn=(cls, html) => { const e=el('span',cls); e.innerHTML=html; return e; };
export const BADGE='<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#2b2636" d="M20 1h24l19 19v24L44 63H20L1 44V20z"/><path fill="#ffc93c" d="M22 6h20l16 16v20L42 58H22L6 42V22z"/><path fill="#d8412f" d="M32 13l5.6 12.2L51 27l-9.8 9.2L43.8 50 32 43.2 20.2 50l2.6-13.800L13 27l13.4-1.800z"/></svg>';
const POT='<svg viewBox="0 0 64 64" aria-hidden="true"><path class="o" d="M23 3h18v18l15 16v13L45 62H19L8 50V37l15-16z"/><path class="g" d="M27 13h10v11l3 4H24l3-4z"/><path class="c" d="M26 6h12v7H26z"/><path class="r" d="M23 29h18l11 11v8l-9 10H21l-9-10v-8z"/></svg>';
export const TABS=[['main','Menu'],['chart','Map'],['level','Level'],['bag','Inventory']], GOD=['gods','God mode']; // GOD: one more tab while God mode is on

const share=x => `+${Math.round((x-1)*100)}%`, shown=(stat, n) => ({ damage:share, speed:share }[stat.id]||Math.round)(worth(stat,n));
const WHY={ poor:sim => `You need ${price(sim.p,sim.costs)-sim.p.souls} more Souls.`, chased:() => 'Not while somebody is after you.' };
export const whyNot=sim => { const why=refuses(sim.p,sim.costs)||(sim.calm?'':'chased'); return why&&WHY[why](sim); };
export const canLevel=sim => sim.calm&&!refuses(sim.p,sim.costs);

// One stat: its points, and what it is worth now and after the next one.
function row(ui, stat, k) {
  const sim=ui.G.sim, p=sim.p, n=points(p,stat), no=whyNot(sim), e=el('button','row stat'+(no?' dim':'')+(ui.fresh?.id===stat.id&&performance.now()<ui.fresh.till?' up':'')); e.type='button'; e.dataset.stat=stat.id;
  const count=el('span','points'+(n?' on':''),n), now=shown(stat,n), v=el('span','worth',`${now} → `); v.append(el('b','',shown(stat,n+1))); // count: how many points the stat has. There is no most
  e.append(el('span','',stat.name),count,v); e.setAttribute('aria-label',`${stat.name}, ${n} ${n===1?'point':'points'}, ${now}, next ${shown(stat,n+1)}${no?'. '+no:''}`); e.onclick=() => { const no=whyNot(ui.G.sim); if (no) ui.toast(no); else ui.G.buy(k); }; return e; }
export function levelPage(ui) {
  const sim=ui.G.sim, p=sim.p, purse=() => { const e=el('div','purse'); e.append(drawn('badge',BADGE),el('b','',p.souls),el('span','','Souls'),el('em','',`Next level up: ${price(p,sim.costs)}`)); return e; };
  return { h:`Level ${level(p)}`, big:1, info:() => weaponInfo(p), rows:[{ make:purse },...(sim.calm?[]:[{ note:'You can only level up while nobody is after you.', warn:1 }]),
    ...STATS.map((s,k) => ({ make:() => row(ui,s,k) })),
    { note:'Each level up also fills your health.'+(ui.G.mode==='net'?'':' You keep Souls and levels until you start again.') }] }; }
// What the weapon in hand does with these levels. The mark on a bar is the weapon without them.
function weaponInfo(p) {
  const m=ARMS[p.w].M.slash1, h=harder(p,m,'slash1'), B=[['Damage of a hit',h.damage,m.damage,v => v/20,v => +v.toFixed(1)],['Time to first hit',m.hit/p.fast,m.hit,v => .25/v,v => v.toFixed(2)+' s']], name=p.w[0].toUpperCase()+p.w.slice(1);
  document.querySelector('#info').innerHTML=`<p>${name} at your level</p>`+B.map(([t,v,o,f,s]) => `<div><span>${t}</span><i><b style="width:${Math.min(100,f(v)*100)}%"></b><u style="left:${Math.min(100,f(o)*100)}%"></u></i><output>${s(v)}</output></div>`).join(''); }

// The map, see level-map.js. It fills the page, and ui.frame draws it. Which way the player looks doesn't turn it.
export function mapPage(ui) {
  const G=ui.G; return { h:G.land.name, sub:G.sim.freed?G.land.after(G.sim.s):G.sim.atTop?`Beat ${G.land.boss}`:G.land.goal, wide:1, rows:[{ make:() => { const e=el('canvas','chart'); e.setAttribute('role','img'); e.setAttribute('aria-label',`Map of ${G.land.name}`+(G.mates.length?', with you and your friends':', with you')); handle(e,PICTURES[G.land.id],() => whereIs(G.sim.land,G.sim.p),() => ui.look,to => { ui.look=to; }); return e; } }] }; }

// Everything the player carries, one row for each item with a button, in the order of the kinds (items.js), and the weapon last. It is a list to read: pointing at something explains it. pics: the pictures of the items.
const ROWS=['used','special','secondary','weapon'];
export function bagPage(ui, pics) {
  const G=ui.G, sim=G.sim, p=sim.p, W=p.w, say=t => { document.querySelector('#info').innerHTML=''; document.querySelector('#info').append(el('p','',t)); }, name=W[0].toUpperCase()+W.slice(1), all={ pot:POT, ...pics };
  const row=(pic, title, sub, key, text, off) => ({ make:() => { const e=el('button','row bag'+(off?' off':'')), t=el('span','',title); e.type='button'; t.append(el('small','',sub)); e.append(pic,t); if (key) e.append(el('kbd','',key)); e.onclick=e.onfocus=e.onmouseenter=() => say(text); return e; } });
  // The words of an item, from its record.
  const words=id => { const N=TOOL[id]||ITEM[id], o={ N, god:sim.god, sim, key:keyOf(id,a => ui.key(a)), n:count(p,id), most:mostOf(p,id), heals:Math.round(p.most*(N.heals||0)), at:G.land.at }; return { ...o, sub:ITEM[id].sub(o), about:ITEM[id].about(o) }; };
  const listed=ROWS.flatMap(k => {
    const mine=IDS.filter(id => ITEM[id].kind===k&&ITEM[id].no), rows=mine.filter(id => has(p,id)||ITEM[id].begins).map(id => { const w=words(id); return row(drawn('pic',all[id]),ITEM[id].name,w.sub,w.key,w.about,!w.n); }); // what one starts with is listed even when it is used up
    if (!rows.length&&KIND[k].empty&&G.land.empty) rows.push(row(drawn('pic',all[mine[0]]),'Empty',KIND[k].empty,'',G.land.empty,true)); return rows.length?[{ head:KIND[k].head },...rows]:[]; });
  const img=el('span','pic wide'), i=el('img'); i.src=`img/l-${W}.png`; i.alt=''; img.append(i);
  return { h:'Inventory', info:() => say(words('pot').about), rows:[...listed,
    { head:'Weapon' },row(img,name,p.armed?'In your hand':'On the floor',ui.key('Attack'),p.armed?`Your main weapon. The Level tab makes it stronger and faster, and the Menu tab changes it.`:'Walk over it to pick it up.')] }; }

// The Souls at the top right of the fight screen. New amounts count up.
export function soulsBar(ui, dt) {
  const G=ui.G, on=G.island&&!G.left, box=document.querySelector('#souls'); ui.put('souls',on,v => { box.hidden=!v; ui.purse=null; box.querySelector('i').innerHTML=BADGE; }); if (!on) return;
  const sim=G.sim, p=sim.p; ui.purse=ui.purse==null||p.souls<ui.purse?p.souls:Math.min(p.souls,ui.purse+Math.max(1,(p.souls-ui.purse)*Math.min(1,dt*5))); ui.put('soulsn',Math.round(ui.purse),n => { box.querySelector('b').textContent=n; });
  const up=canLevel(sim); ui.put('soulsup',up+'/'+ui.dev,() => { const e=box.querySelector('span'); e.hidden=!up; e.textContent='Level up in the menu'; box.classList.toggle('up',up); }); }
export function gained(n) { const e=document.querySelector('#souls u'); e.textContent='+'+n; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  e.onanimationend=e.onanimationcancel=() => { if (!e.getAnimations().length) e.classList.remove('go'); }; } // or it would play again, with the old amount, each time the menu closes and the Souls come back on the screen
