// The fight screen and the menu. Layout, wording and rules follow the game's menu design; the title and invite pages are new.
import { ARMS, RULES, THROW, roundNumber } from '../rules/sim.js';
import { WEAPONS, TOOLS } from '../definitions/catalog.js';
import { has, count } from '../definitions/items.js';
import { TOOL } from '../rules/player-tools.js';
import { nearGift } from '../engines/helping-hand.js';
import { BOSSES } from '../engines/bosses.js';
import { gauge } from '../rules/effects.js';
import { mobCalled } from '../engines/mobs.js';
import { LESSONS } from './tutorial.js';
import { ISLAND } from '../engines/level-rules.js';
import { LANDS } from '../engines/boss-levels.js'; import { RUN, PORTAL } from '../rules/run.js';
import { drawMap, drawMini } from '../drawing/level-map.js';
import { SPOTS } from '../definitions/jump-spots.js';
import { soulsBar } from './souls-bar.js';
import { FACE, LOOKS } from '../drawing/view.js';
import { MAPS, TUNE, offers, levelSettings, wname } from './settings.js';
import { SIDES } from './menu/menu-parts.js';
import { GUN_ICON, SPIN_ICON } from './menu/tool-icons.js';
import { TABS, GOD, createMenuPages } from './menu/menu-pages.js';
import { Inspector } from './inspect.js';
import { PAD, MOUSE, nice } from './input.js';

const $=s => document.querySelector(s), el=(tag,cls,txt) => { const e=document.createElement(tag); if (cls) e.className=cls; if (txt!=null) e.textContent=txt; return e; };
const LINES=Object.fromEntries(WEAPONS.map(w => [w.id,w.line]));
const touchy=() => matchMedia('(pointer:coarse)').matches;

export class UI {
  // G is the game: its state (mode, me, sim, net...) and the things the menu can ask it to do
  constructor(G) {
    this.G=G; this.open=true; this.path=['title']; this.dev='key'; this.capture=null; this.want=0; this.seen={};
    const bars='<div class="hp"><div class="late"></div><div class="now"></div><u></u></div><div class="po"><i></i><i></i><u></u></div>';
    $('#foe').innerHTML='<b></b>'+bars; $('#boss').innerHTML=`<div class="life"><b></b><output></output>${bars}</div>`; $('#boss').append($('#boss .po'));
    for (const e of document.querySelectorAll('.pal')) e.insertAdjacentHTML('beforeend',bars);
    $('#you').innerHTML=`<div class="face"></div><div class="bars"><div class="who"><b></b><span class="pips"><i></i><i></i><i></i></span><span class="pots" hidden><i></i><i></i><i></i><i hidden></i><kbd></kbd></span><span class="ven" hidden><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1.5C13 7 17.5 11 17.5 15.5a7.5 7.5 0 0 1-15 0C2.500 11 7 7 10 1.500Z"/></svg><i><u></u></i><em>Poisoned</em></span><small class="bare" hidden>Unarmed</small></div>${bars}</div><div class="gun" data-tool="gun" hidden>${GUN_ICON}<u></u><b></b><kbd></kbd></div><div class="gun spin" data-tool="spin" hidden>${SPIN_ICON}<u></u><b></b><kbd></kbd></div>`;
    this.insp=new Inspector(this); this.pages=createMenuPages(this); this.events(); new ResizeObserver(() => this.fit()).observe($('#stage')); this.fit(); this.draw();
  }
  get S() { return this.G.S; }
  get over() { return this.G.mode!=='title'&&(this.G.left||this.G.sim.s.phase==='over')&&!this.G.passing; } // between two maps of a Run nothing is over
  when() {
    return this.G.sim.s.phase==='over'?'next duel':'round '+(this.G.sim.s.phase==='count'?roundNumber(this.G.sim.s)+1:this.G.sim.s.phase==='end'?roundNumber(this.G.sim.s)+(this.G.sim.s.winner>=0?1:0):roundNumber(this.G.sim.s)+1); }
  off(k) {
    const S=this.S, b=S.beh, fights=b==='Full duel'||b==='Attack only'; if (k==='atk'||k==='pause') return !fights; if (k==='combo'||k==='thrust') return !fights||S.atk!=='Any';
    if (k==='react') return b!=='Full duel'&&b!=='Parry only'&&b!=='Dodge only'; if (k==='parry') return b!=='Full duel'&&b!=='Parry only';
    if (k==='dash') return b!=='Full duel'||S.hold==='On'; return (k==='blockc'||k==='dodge')&&b!=='Full duel'; }
  choose(k) {
    const G=this.G, S=this.S, n=wname(k), hand=G.mode==='title'?S.wep:G.sim.s.f[G.me].w, had=S.wep!==hand; S.wep=k; G.save(); G.changed();
    this.draw(); if (G.mode==='title') return this.toast(`You’ll hold ${n}.`);
    if (k===hand&&!this.over&&!G.sim.s.f[G.me].armed) { if (G.mode==='ai') G.regain=true; return this.toast(G.mode==='ai'?`You have your ${n} back.`:`Your ${n} is on the floor. Walk over it to pick it up.`); }
    if (k===hand) return this.toast(had?`You’re keeping ${n}.`:`You’re already holding ${n}.`);
    this.toast(G.mode==='net'&&(G.boss||G.island)?this.over?`You’ll hold ${n} in the next ${G.boss?'fight':'game'}.`:`You’ll hold ${n} as soon as you’re standing free.`:G.mode==='ai'?`${n} is yours as soon as you carry on.`:this.over?`You’ll hold ${n} in the next duel.`:`You’ll hold ${n} from ${this.when()}. Your opponent${G.brawl?'s find':' finds'} out then.`);
  }
  info(k) {
    const at=id => { const m=ARMS[id].M.slash1; return [m.travel,m.hit,m.damage,m.posture*RULES.blockCost]; }, w=at(k), o=at(this.S.wep),
      B=[['Reach',v => (v-1.8)/1.2,v => v.toFixed(2)+' m'],['Speed',v => .4/v,v => v.toFixed(2)+' s'],['Damage',v => v/20,v => v],['Posture on block',v => v/40,v => v]];
    $('#info').innerHTML=`<p>${LINES[k]}</p>`+B.map(([t,f,p],i) => `<div><span>${t}</span><i><b style="width:${f(w[i])*100}%"></b><u style="left:${f(o[i])*100}%"></u></i><output>${p(w[i])}</output></div>`).join('');
  }
  // ---------- rows ----------
  row(r) {
    const G=this.G, S=this.S;
    if (r.make) return r.make(); if (r.head) return el('div','head',r.head); if (r.note) return el('p','note'+(r.warn?' warn':''),r.note);
    if (r.link) return el('div','row link',r.link);
    if (r.who) { const e=el('div','row fix'); if (r.dot) { const d=el('i','dot'); d.style.setProperty('--c',r.dot); e.append(d); } e.append(el('span','',r.who),el('span','cur',r.has)); return e; }
    if (r.fix) { const e=el('div','row fix'); e.append(el('span','',r.t),el('kbd','',r.fix)); return e; }
    if (r.text) {
      const e=el('label','row'), n=el('input'); n.type='text'; n.maxLength=16; n.placeholder='Your friend sees this'; n.value=S[r.text]; n.autocomplete='off'; n.spellcheck=false;
      n.oninput=() => { S[r.text]=n.value.trim(); G.save(); G.changed(); }; e.append(el('span','',r.t),n); e.firstChild.style.flex='none'; return e; }
    if (r.map!=null) {
      const e=el('button','row map'), i=el('img'), b=el('span','',MAPS[r.map][0]); b.append(el('small','size',MAPS[r.map][2]+' m across')); e.type='button'; e.r=r;
      i.src='img/'+MAPS[r.map][1]; i.alt=''; e.append(i,b); if (r.on) b.append(el('small','',G.mode==='title'?'Chosen':'Playing now'));
      if (r.no) e.setAttribute('aria-disabled',true);
      else e.onclick=() => { if (G.mode==='title') { S.map=r.map; G.save(); G.apply(); return this.draw(); } if (r.on) return this.toast(`You’re already on ${MAPS[r.map][0]}.`); this.want=r.map; this.go('mapask'); };
        return e; }
    if (r.wpn) {
      const e=el('button','row wpn'), i=el('img'); e.type='button'; e.r=r; i.src=`img/${r.wpn}_${LOOKS[G.sim.look(G.me)].team}.png`; i.alt=''; e.append(el('span','',wname(r.wpn)));
      if (r.hand) e.append(el('small',r.floor?'tag floor':'tag',r.floor?'On the floor':'In hand'));
      if (r.next) e.append(el('small','tag next',G.mode==='ai'||G.boss||G.island?'Next':'From '+this.when())); e.append(i); e.onclick=() => this.choose(r.wpn);
      e.onmouseenter=e.onfocus=() => this.info(r.wpn); return e; }
    const dis=r.no||r.k&&this.off(r.k);
    if (r.f) {
      const e=el('label','row'), n=el('input'), o=el('output','',r.f(S[r.k])), p=() => n.style.setProperty('--p',(n.value-r.a)/(r.b-r.a)*100+'%');
      Object.assign(n,{ type:'range', min:r.a, max:r.b, step:r.st, value:S[r.k], disabled:dis }); p(); if (dis) e.setAttribute('aria-disabled',true);
      n.oninput=() => { this.set(r,+n.value); p(); o.textContent=r.f(n.value); }; e.append(el('span','',r.t),n,o); e.r=r; return e; }
    const e=el('button','row'); e.type='button'; e.r=r; e.append(el('span','',r.t)); if (dis) e.setAttribute('aria-disabled',true);
    if (r.o) {
      const v=el('span','val'), l=el('s','','‹'), g=el('s','','›'); l.dataset.d=-1; g.dataset.d=1; v.append(l,el('em','',S[r.k]),g); e.append(v);
      e.onclick=x => { if (!dis) this.step(r,+(x.target.dataset.d||1)); }; }
    if (r.key) { e.append(el('kbd','',this.capture===r.key?'Press a key…':S.keys[r.key][this.dev==='pad'?1:0]||'Not set')); e.onclick=() => { this.capture=r.key; this.draw(); }; }
    if (r.cur) e.append(el('span','cur',r.cur)); if (r.go) e.onclick=() => this.go(r.go); if (r.act&&!dis) e.onclick=r.act; return e;
  }
  items() { return [...$('#list').querySelectorAll('button.row:not([aria-disabled]),input:not(:disabled)')]; }
  // at: a number focuses that item, otherwise the place is kept
  draw(at) {
    const G=this.G, ui=$('#ui'), list=$('#list'), end=this.over, title=G.mode==='title'; if (end||title) this.open=true;
    ui.classList.toggle('title',title); ui.classList.toggle('menu-open',this.open); ui.classList.toggle('paused',this.open&&G.mode==='ai'&&!end); $('#menu').hidden=!this.open;
    ui.style.setProperty('--hud',ui.classList.contains('slim')||ui.classList.contains('touch')?Math.min(1,this.S.hud/100):this.S.hud/100);
    if (!this.open) return;
    const had=list.contains(document.activeElement), k=this.items().indexOf(document.activeElement), top=list.scrollTop, p=this.pages[this.path.at(-1)]();
    $('#ttl').textContent=p.h; $('#sub').textContent=p.sub||''; $('#sub').hidden=!p.sub; this.live(); this.tabs(); $('#menu').classList.toggle('wide',!!p.wide);
    $('#menu').classList.toggle('vow',this.path[0]==='vow'); $('#menu').classList.toggle('offer',['offer','gitgud'].includes(this.path[0]));
    if (this.path[0]==='offer'&&this.asking!==G.offer) { this.asking=G.offer; G.askedAt=performance.now(); }
    list.className=(p.big?'big':'')+(p.rows.length>7&&p.big?' many':''); $('#info').hidden=!p.info;
    if (typeof p.info==='function') p.info(); else if (p.info) this.info(this.S.wep); list.replaceChildren(...p.rows.map(r => this.row(r)));
    const root=this.path.length<2, can=p.rows.some(r => r.o||r.f), fixed=root&&(end||title), pad=this.dev==='pad';
    $('#keys').replaceChildren(...[...(p.wide?pad?[]:[['Wheel','Zoom'],['Left mouse','Drag']]:[[pad?'A':'Enter','Select']]),...(fixed?[]:[[pad?'B':'Esc',this.path[0]==='vow'?'Menu':root?'Close':'Back']]),...(can?[[pad?'◄ ►':'← →','Change']]:[])].map(([a,b]) => { const s=el('span'); s.append(el('b','',a),b); return s; }));
    if (at!=null||had) { list.scrollTop=at!=null?0:top; this.focusAt(at??Math.max(0,k)); }
  }
  live() {
    const G=this.G, on=G.mode==='net'&&!this.over&&G.sim.s.phase!=='end'&&this.path[0]!=='vow', e=$('#live'); if (e.hidden===on) e.hidden=!on;
    if (on) this.put('live',G.island?'game':G.boss||G.brawl?'fight':'duel',b => { e.textContent=`The ${b} is still running. You can be hit.`; }); }
  focusAt(i) {
    const a=this.items(), list=$('#list'); if (!a.length) return; const e=a[(i+a.length)%a.length];
    if (e.type==='text'&&this.dev!=='pad'&&!this.moved) return $('#stage').focus({ preventScroll:true }); e.focus({ preventScroll:true });
    const r=e.closest('.row'), t=r.offsetTop-list.offsetTop;
    if (t<list.scrollTop) list.scrollTop=i?t-40:0; else if (t+r.offsetHeight>list.scrollTop+list.clientHeight) list.scrollTop=t+r.offsetHeight-list.clientHeight+8; }
  // In a level the menu has three tabs.
  get all() { return this.G.god&&this.G.island?[...TABS,GOD]:TABS; }
  get tabbed() { return this.open&&this.G.island&&!this.G.tutor&&!this.over&&this.path.length<2&&this.all.some(([p]) => p===this.path[0]); }
  tabs() {
    const box=$('#tabs'), on=this.tabbed, pad=this.dev==='pad';
    box.hidden=!on; if (!on) return; box.classList.toggle('five',this.all.length>4);
    const hint=t => { const e=el('kbd','',t); e.hidden=this.dev==='touch'||touchy()&&!pad; return e; };
    box.replaceChildren(hint(pad?'LB':'Q'),...this.all.map(([p,t]) => {
      const e=el('button','',t); e.type='button'; e.role='tab'; e.tabIndex=-1; e.setAttribute('aria-selected',p===this.path[0]);
      e.onclick=() => { this.G.sound('menuselect'); this.root(p); }; return e; }),hint(pad?'RB':'E')); }
  tab(d) { if (!this.tabbed||this.capture) return; this.G.sound('menumove'); const A=this.all; this.root(A[(A.findIndex(([p]) => p===this.path[0])+d+A.length)%A.length][0]); }
  // Opens the map, or closes it. Only the levels have one.
  chart() {
    const G=this.G; if (G.mode==='title'||this.over) return;
    if (!G.island||G.tutor) { if (!this.open) this.toast(`There’s a map in ${LANDS.map(l => l.name).join(' and in ')}.`); return; }
    if (!this.open||this.path[0]!=='chart') return this.root('chart'); this.G.sound('menuback'); this.close(); }
  go(p) { this.path.push(p); this.draw(0); }
  root(p) { this.path=[p]; this.look={ zoom:1 }; this.open=true; this.capture=null; this.draw(0); }
  show() { this.root(this.G.mode==='title'?'title':'main'); }
  close() { this.open=false; this.path=['main']; this.capture=null; this.draw(); $('#stage').focus({ preventScroll:true }); this.G.resumed(); }
  back() {
    this.G.sound('menuback');
    if (this.capture) { this.capture=null; return this.draw(); }
    if (this.path[0]==='offer') return this.over?undefined:this.show(); // the question can't be closed either
    if (this.path[0]==='vow') return this.show(); // to the menu, and from there back to the question
    if (this.path.length>1) {
      const from=this.path.pop(), rows=this.pages[this.path.at(-1)]().rows.filter(r => !r.head&&!r.note&&!r.fix&&!r.who&&!r.link&&!r.no), i=rows.findIndex(r => r.go===from||from==='mapask'&&r.map===this.want);
      return this.draw(Math.max(0,i)); }
    if (this.G.mode!=='title'&&!this.over) this.close();
  }
  shout(t, s=4) { this.loud=[t,performance.now()+s*1000]; } // big letters, for so many seconds: 'what|and what about it'
  toast(t) { const e=$('#toast'); e.textContent=t; e.hidden=false; clearTimeout(this.tt); this.tt=setTimeout(() => e.hidden=true,3500); }
  async copy() {
    try {
      await navigator.clipboard.writeText(this.G.link);
      this.toast(`Copied. Now send it to your friend${this.G.hostKind?'s':''}.`); } catch {
        const r=document.createRange(); r.selectNodeContents($('.row.link')); getSelection().removeAllRanges(); getSelection().addRange(r);
        this.toast('Your browser wouldn’t copy it. The link is selected, so copy it yourself.'); } }
  set(r,v) {
    const S=this.S; S[r.k]=v; if (TUNE.includes(r.k)) { S.diff='Custom'; const e=[...$('#list').children].find(x => x.r?.k==='diff'); if (e) e.querySelector('em').textContent='Custom'; }
    if (r.k==='diff') Object.assign(S,levelSettings(v)); this.G.apply();
    if (r.k==='rival') { const M=mobCalled(v); if (!offers(M,'beh',S.beh)) S.beh='Full duel'; if (!offers(M,'atk',S.atk)) S.atk='Any'; this.G.apply(); }
    if (r.k==='pvp'||r.k==='boss'||r.k==='rival') { this.G.changed(); this.draw(); } if (r.k==='hud') $('#ui').style.setProperty('--hud',v/100);
  }
  step(r,d) { const i=r.o.indexOf(this.S[r.k]); this.set(r,r.o[i<0?(d>0?0:r.o.length-1):(i+d+r.o.length)%r.o.length]); this.draw(); }
  bind(name) {
    const j=this.dev==='pad'?1:0, K=this.S.keys, k=this.capture, old=K[k][j], apart=x => ['Crouch','Interact'].includes(x), clash=Object.keys(K).find(x => x!==k&&K[x][j]===name&&!(apart(x)&&apart(k)));
    if (clash) K[clash][j]=old; K[k][j]=name; this.capture=null; this.G.save(); this.draw();
    this.toast(clash?old?`${name} was used for ${clash}, so the two have swapped.`:`${name} was used for ${clash}, which now has no button.`:`${k} is now ${name}.`); }
  move(d) { this.G.sound('menumove'); const a=this.items(), i=a.indexOf(document.activeElement); this.moved=true; this.focusAt(i<0?0:i+d); this.moved=false; }
  side(d) { const e=document.activeElement, r=e.closest?.('.row')?.r; if (!r||r.k&&this.off(r.k)) return; if (r.o) this.step(r,d); else if (r.f) { d>0?e.stepUp():e.stepDown(); e.oninput(); } }
  device(d) { if (this.dev!==d) { this.dev=d; if (this.open) this.draw(); } }
  // ---------- keys, mouse and controller while the menu is open ----------
  events() {
    const list=$('#list');
    addEventListener('keydown',e => {
      if (this.G.loading) return; const typing=document.activeElement?.type==='text'; if ((e.ctrlKey||e.metaKey)&&!this.capture) return;
      if (e.key==='Escape') { e.preventDefault(); if (this.G.justLost()) return; this.device('key'); return this.open?this.back():this.show(); }
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); return this.bind(nice(e)); }
      if (!typing&&nice(e)===this.S.keys.Map[0]) { e.preventDefault(); this.device('key'); if (!e.repeat) this.chart(); return; } if (!this.open) return;
      if (typing&&e.key==='Enter') { e.preventDefault(); return this.move(1); }
      const f={ ...(typing||!this.tabbed?{}:{ q:() => this.tab(-1), e:() => this.tab(1) }), ArrowUp:() => this.move(-1), ArrowDown:() => this.move(1),
        ...(typing?{}:{ w:() => this.move(-1), s:() => this.move(1), ArrowLeft:() => this.side(-1), ArrowRight:() => this.side(1), a:() => this.side(-1), d:() => this.side(1) }) }[e.key.length===1?e.key.toLowerCase():e.key];
      if (f) { e.preventDefault(); this.device('key'); f(); } });
    list.addEventListener('mousedown',e => {
      if (!this.capture) return; e.preventDefault(); e.stopPropagation(); this.bind(MOUSE[e.button]); if (e.button) return;
      const eat=x => { x.stopPropagation(); x.preventDefault(); }; list.addEventListener('click',eat,{ capture:true, once:true });
      setTimeout(() => list.removeEventListener('click',eat,true),300); },true);
    list.addEventListener('click',e => { if (e.target.closest('button.row:not([aria-disabled])')) this.G.sound('menuselect'); },true);
    list.addEventListener('mousemove',() => { if (this.dev==='pad') this.device('key'); }); $('#esc').onclick=() => this.show();
    addEventListener('mousedown',e => { if (e.button&&!this.capture&&MOUSE[e.button]===this.S.keys.Map[0]) this.chart(); });
    document.addEventListener('fullscreenchange',() => this.draw());
  }
  poll(pad) {
    if (!pad||this.G.loading) return;
    const b=pad.buttons.map(x => x.pressed), was=this.pressed||[], ax=pad.axes, now=performance.now(), up=b[12]||ax[1]<-.6, dn=b[13]||ax[1]>.6, lf=b[14]||ax[0]<-.6, rt=b[15]||ax[0]>.6, hit=i => b[i]&&!was[i], any=up||dn||lf||rt;
    this.pressed=b;
    if (b.some((x,i) => x&&!was[i])||any) this.device('pad');
    if (this.capture) { const i=b.findIndex((x,i) => x&&!was[i]&&i<PAD.length); if (i===9) this.back(); else if (i===10) this.toast('Left stick press is kept for sprinting.'); else if (i>=0) this.bind(PAD[i]); return; }
    if (hit(9)) return this.open?(this.G.mode!=='title'&&!this.over&&this.close()):this.show(); if (hit(PAD.indexOf(this.S.keys.Map[1]))) return this.chart(); if (!this.open) return;
    if (hit(0)) { const e=document.activeElement; if (list_has(e)) e.click(); else this.move(1); } if (hit(1)) this.back(); if (hit(4)) this.tab(-1); if (hit(5)) this.tab(1);
    if (any) { if (!this.rep||now>this.rep) { this.rep=now+(this.rep?120:380); up?this.move(-1):dn?this.move(1):lf?this.side(-1):this.side(1); } } else this.rep=0;
  }
  // ---------- the fight screen, every frame ----------
  put(key, v, f) { if (this.seen[key]!==v) { this.seen[key]=v; f(v); } }
  bars(id, f, name, wins, face) {
    const e=$(id), q=s => e.querySelector(s), hp=f.most?f.health/f.most*100:f.health, po=Math.min(100,f.brim?f.posture/f.brim*100:f.posture);
    this.put(id+'hp',hp,() => { q('.now').style.width=q('.late').style.width=`calc(${hp}% - ${hp/10}px)`; });
    this.put(id+'po',Math.round(po*4)/4,p => { for (const i of e.querySelectorAll('.po i')) i.style.width=`calc(${p/2}% - ${p>=100?5:p/20}px)`; q('.po').className='po'+(p>=100?' gone':p>=75?' hot':''); });
    if (!q('.face')) return; this.put('face',FACE[face],n => { q('.face').style.backgroundPosition=`${n%4*100/3}% ${(n>>2)*100/3}%`; });
    this.put('name',name,n => { q('b').textContent=n; }); this.put('wins',wins,w => [...e.querySelectorAll('.pips i')].forEach((p,i) => { p.className=i<w?'on':''; }));
  }
  // Poison (effects.js): the bar beside your name fills with every dose. Once you are poisoned it shows how much longer that lasts.
  poison(you) {
    const ill=you.ill>0, k=Math.round(gauge(you)*200)/2;
    this.put('ven',ill?2:k>0?k>=70?1:0:-1,v => { const e=$('#you .ven'); e.hidden=v<0; e.classList.toggle('hot',v===1); e.classList.toggle('ill',v===2); $('#ui').classList.toggle('ill',v===2); });
    this.put('venk',k,v => { $('#you .ven u').style.width=v+'%'; }); }
  pulse() { const e=$('#you .bare'); e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }
  // Your weapon while it isn't in your hand: the tag beside your name, and one over the weapon once it lies still.
  astray(view, you) {
    this.put('bare',!you.armed,v => { $('#you .bare').hidden=!v; }); const tries=you.block?(you.held?2:1):0; if (!you.armed&&tries>(this.tries||0)) this.pulse(); this.tries=tries;
    const tag=$('#lost'), now=this.G.sim.s.now, p=!you.armed&&you.restAt>=0&&now>=you.restAt&&!this.G.left&&!view.bonking()?view.lost?.(this.G.sim.s,this.G.me):null;
    this.put('lost',!!p,v => { tag.hidden=!v; }); if (!p) return; this.put('lostw',you.w,w => { tag.firstChild.src=`img/l-${w}.png`; });
    const c=view.cam.position, turn=Math.atan2(you.restX-c.x,you.restZ-c.z)-view.dir, off=!p.front||p.x<.05||p.x>.95, side=off?(Math.sin(turn)>0?'left':'right'):''; // off screen it waits at the side you'd turn to
    this.put('lostc',side,v => { tag.className=v; }); tag.style.left=(side==='left'?0:side==='right'?this.w:p.x*this.w)+'px';
    tag.style.top=Math.max(side?102:140,Math.min(this.h-(this.G.boss?250:150),p.front?p.y*this.h:this.h/2))+'px';
  }
  // A boss's bars don't float over him: his name and health are at the bottom centre, above the player's own, and his stagger bar is at the top.
  // The number at the right of his name is the damage of the last hits together. It goes when he hasn't been hit for 1.5 s.
  // foe: always the boss himself. In a level G.foe is whoever is nearest, and once the boss is down that is somebody on the way.
  boss(foe, name) {
    const on=this.G.boss&&!this.G.left?1:this.G.island?this.lord:0; this.put('boss',on,v => { $('#boss').hidden=!v; this.dealt=0; this.struck=0; this.was=foe.health; }); if (!on) return;
    this.bars('#boss',foe); this.put('bossname',name,t => { $('#boss b').textContent=t; });
    const now=performance.now(); if (foe.health<this.was) { this.dealt=(now-this.struck<1500?this.dealt:0)+this.was-foe.health; this.struck=now; } else if (foe.health>this.was) this.dealt=0; this.was=foe.health;
    this.put('dealt',now-this.struck<1500?Math.round(this.dealt):0,n => { $('#boss output').textContent=n||''; });
  }
  // The spin attack and the shotgun beside your bars, or whatever else is in TOOLS. The dark part goes round until it is ready again.
  // sim: whose rules it follows, or null where there is none.
  weapon2(sim) {
    const p=sim?.p||{}; for (const { id, key, name, mark } of TOOLS) { const own=has(p,id); this.tool(id,key,name,own,own?sim.loads(p,id):0,TOOL[id].load,`#you [data-tool=${id}]`,mark); } }
  tool(id, key, name, has, wait, all, where, mark) {
    const box=$(where), pad=$(`#pads [data-a=${key}]`); this.put(id,!!has,v => { box.hidden=!v; $('#ui').classList.toggle(mark,v); }); if (!has) return;
    this.put(id+'key',this.key(key),t => { const k=box.querySelector('kbd'); k.textContent=t; k.hidden=!t; });
    this.put(id+'wait',Math.ceil(wait*20)/20,w => { box.style.setProperty('--w',w/all*360+'deg'); });
    this.put(id+'sec',Math.ceil(wait-1e-6),n => { box.querySelector('b').textContent=n||''; pad.textContent=n?`${name} ${n}`:name; });
    this.put(id+'busy',wait>0,v => { box.classList.toggle('busy',v); pad.classList.toggle('busy',v); }); }
  // What the button for chests would do now, and the question of the Gods, which waits until the player stands where they begin again.
  gifts(sim, you) {
    const G=this.G, tutor=!!G.tutor, on=G.boss||G.island, isle=G.island&&!tutor&&sim, what=!on||G.left?'':nearGift(you)&&sim.s.phase==='fight'?'Pick up the shotgun':isle&&isle.offers?isle.offer:'';
    this.put('use',!this.open&&what?`${this.key('Interact')}|${what}`:'',t => {
      const e=$('#use'), [k,say]=t.split('|'); e.hidden=!t; if (!t) return e.classList.remove('on'); e.querySelector('kbd').textContent=k; e.querySelector('kbd').hidden=!k;
      e.querySelector('span').textContent=say; });
    this.put('gifted',on&&!tutor,v => { $('#ui').classList.toggle('gifted',v); }); if (!on||tutor) return this.weapon2(G.island?sim:null);
    if (G.boss) sim.as(G.me,() => this.weapon2(sim)); else this.weapon2(sim);
    if (G.offer&&isle&&!this.open&&!G.god&&!isle.asked&&sim.s.phase==='fight'&&you.state==='free') this.root('offer'); if (!G.offer) this.asking=''; }
  grew(id) { this.fresh={ id, till:performance.now()+400 }; if (this.open) this.draw(); } // a point was bought
  dip(on) { $('#dip').classList.toggle('on',on); } // the screen goes pale for a moment while the player is put back where they jumped
  empty(what) { const e=$(`#you [data-tool=${what||'gun'}]`); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  // The button for something as the player knows it, or '' on a touch screen, which has buttons of its own.
  key(a) { return this.dev==='touch'||touchy()&&this.dev!=='pad'?'':this.S.keys[a][this.dev==='pad'?1:0]; }
  // The healing pots beside the player's name: p has so many full ones in the bag, out of most.
  flasks(p, most) {
    const n=count(p,'pot'); this.put('pots',[n,most,this.dev,this.S.keys.Heal].join(),() => {
      [...document.querySelectorAll('#you .pots i')].forEach((e,k) => { e.className=k<n?'on':''; e.hidden=k>=most; }); const key=this.key('Heal');
      $('#you .pots kbd').textContent=key; $('#you .pots kbd').hidden=!key; $('#pads [data-a=Heal]').textContent='Heal '+n; }); }
  // On the way through a level: how to use the cannon or the catapult, once you stand before it.
  trek(isle) {
    this.flasks(isle.p,this.G.land.pots(isle.p));
    this.put('crouch',isle.p.low,v => { $('#pads [data-a=Crouch]').textContent=v?'Stand':'Crouch'; });
    // The question can't be closed, only answered. Whoever opens the menu meanwhile gets back to it.
    const asks=isle.asked&&performance.now()-(this.G.answered||-9e9)>1500, left=isle.s.act===1&&isle.s.phase==='fight'?Math.ceil(isle.left_-1e-6):0;
    if (asks&&!this.open) this.root('vow'); else if (!asks&&this.open&&this.path[0]==='vow') this.close();
    // How long they still have, for everybody at the top in the middle, also for those who have chosen and for whoever sits there.
    this.put('vow',left,n => { const e=$('#left'); e.hidden=!n; e.textContent=n||''; e.classList.toggle('soon',n<=3); $('#ui').classList.toggle('asking',!!n); if (n&&n<=3) this.G.sound('count',{ exact:true }); });
    this.put('cine',!this.open&&isle.kinged>=0&&(isle.s.phase==='fight'||isle.beams>=0),v => $('#ui').classList.toggle('cine',v));
    this.put('potless',isle.fights===true,v => { $('#you .pots').hidden=v; }); // no healing in the fight for the throne
    const waits=this.G.crew&&isle.atTop&&isle.stands(isle.giant)&&!isle.after(isle.giant)&&isle.p.state!=='dead',
      near=isle.s.phase==='fight'&&isle.p.shot<0&&isle.p.state!=='dead'&&!isle.atTop&&isle.atCannon<9,
      t=isle.p.fresh&&isle.stands(isle.giant)&&!isle.after(isle.giant)&&isle.s.phase==='fight'?isle.p.state==='rise'?'':`${this.G.land.boss} waits until you move.`:waits?`${this.G.land.boss} waits until all of you are ${this.G.land.walks?'inside':'here and up'}, or somebody walks up to him.`:!near?'':isle.barred?`The ${this.G.land.ride} only works once nobody is after you.`:`Walk up to the ${this.G.land.ride} to climb in.`;
    this.put('trek',t,x => { if (x) this.toast(x); }); }
  frame(view) {
    const G=this.G, s=G.sim.s, me=G.me, ui=$('#ui');
    if (G.mode==='title') return;
    const you=s.f[me], foe=s.f[G.foe], pals=G.pals, team=G.boss||G.island?0:G.sim.side(me), left=s.wins[team], right=s.wins[1-team], colour=i => LOOKS[G.sim.look(i)].colour;
    this.put('col',[me,colour(me),G.pair,G.foe,colour(G.foe)].join(),() => {
      for (const id of ['#you','#lost']) $(id).style.setProperty('--c',colour(me)); $('#foe').style.setProperty('--c',G.pair?'#e0862c':colour(G.foe)); });
    this.put('fname',G.brawl||G.island?G.nameOf(G.foe):'',t => { $('#foe b').textContent=t; }); this.score(colour);
    this.bars('#you',you,this.S.name||'You',left,view.F[me].face||'focus'); this.poison(you); const isle=G.island&&G.sim, lord=isle?this.lord:0, boss=G.boss||lord>0;
    if (!boss||lord&&lord!==G.foe) this.bars('#foe',foe); this.boss(lord?s.f[lord]:isle?s.f[isle.giant]:foe,lord?isle.name(lord):isle?G.land.boss:G.boss?G.sim.spec.name:'');
    this.put('isle',!!isle,v => ui.classList.toggle('isle',v)); this.put('potted',!!isle||!!G.boss,v => { ui.classList.toggle('potted',v); $('#you .pots').hidden=!v; });
    if (isle&&!G.tutor) this.trek(isle); if (G.boss) G.sim.as(G.me,() => this.flasks(G.sim.p,ISLAND.pot.most)); this.gifts(G.sim,you); this.friends(isle,colour);
    for (const [k,i] of pals.entries()) { this.bars('#pal'+k,s.f[i]); this.put('pc'+k,colour(i),c => { $('#pal'+k).style.setProperty('--c',c); }); this.put('pn'+k,G.nameOf(i),t => { $('#pal'+k+' b').textContent=t; }); }
    this.put('low',you.health<25&&you.health>0&&s.phase==='fight',v => ui.classList.toggle('low',v));
    this.insp.frame(); this.astray(view,you); const now=performance.now(); this.maps(view); soulsBar(this,Math.min(.1,(now-(this.drawnAt||now))/1000)); this.drawnAt=now;
    if (isle) { const p=isle.p; this.put('grown',[p.souls,p.most,p.brim,p.force,p.fast,isle.calm,JSON.stringify(p.bag),p.armed].join(),() => { if (this.open&&['level','bag'].includes(this.path.at(-1))) this.draw(); }); }
    // The reticle: a ring in the middle of the screen, which is where attacks go, or a dot on the opponent's chest while locked on. Gold when the next attack would reach. An arrow head means that attack would throw the weapon.
    const lock=view.aim.locked, to=Math.atan2(foe.x-you.x,foe.z-you.z), yaw=lock?to:G.yaw(), aim=lock?to:G.sim.sight(you,foe,yaw),
      prey=G.left||this.over?-1:G.sim.marked(me,lock&&isle&&!isle.targets().length?you.face:aim), d=G.sim.dist(me), mark=lock?view.spot(G.foe):{ x:.5, y:.5, front:true },
      on=mark.front&&!(lock&&prey===G.foe)&&!G.left&&this.S.inspect!=='On'&&(s.phase==='fight'||s.phase==='count')&&(lock||this.S.ret==='On'), dot=$('#dot');
    const as=f => G.pair||G.brawl?G.sim.as(me,f):f(); // the rules measure from the player in place 0
    const side=to-aim, toss=as(() => G.sim.throws(you)), M=ARMS[you.w].M, sure=as(() => G.sim.kneels(you,foe,aim)),
      far=toss?THROW[you.w].range:(!you.armed?M.punch:as(() => G.sim.rushing(you,yaw))?M.sprintAttack:M.slash1).travel,
      near=sure||foe.health>0&&d<=far&&(toss?Math.cos(side)>0&&Math.abs(Math.sin(side)*d)<=.5:as(() => G.sim.aims(you,foe,aim)));
    const shot=on&&(isle?isle.covers(yaw,lock):G.boss&&G.sim.as(me,() => G.sim.covers(yaw,lock))); // red in the middle: the shotgun or the spin attack is ready and would hit
    this.put('dot',[on,lock,near,toss,shot].join(),() => {
      dot.toggleAttribute('hidden',!on); dot.setAttribute('class',[lock&&'lock',near&&'gold',near&&!toss&&'reach',toss&&'toss',shot&&'shot'].filter(Boolean).join(' ')); });
    if (on) { dot.style.left=(lock?mark.x*this.w:Math.max(90,Math.min(this.w-90,mark.x*this.w)))+'px'; dot.style.top=(lock?mark.y*this.h:Math.max(90,Math.min(this.h-90,mark.y*this.h)))+'px'; }
    // The red circle on whoever an attack would now strike critically.
    const hot=prey>=0&&view.middle(prey), crit=$('#crit'); this.put('crit',!!hot&&hot.front,v => { crit.toggleAttribute('hidden',!v); });
    if (hot?.front) { crit.style.left=hot.x*this.w+'px'; crit.style.top=hot.y*this.h+'px'; crit.style.setProperty('--far',Math.min(1.5,Math.max(.6,4.5/view.above(prey).d)).toFixed(3)); }
    // In the fight for the throne friends are enemies, who have bars as such.
    const mates=isle&&isle.fights?[]:G.mates, placed=[];
    for (const [id,i] of [['#foe',G.foe],['#pal0',pals[0]],['#pal1',pals[1]],['#pal2',pals[2]],['#pal3',mates[0]],['#pal4',mates[1]],['#pal5',mates[2]]].sort((a,b) => a[1]==null||b[1]==null||a[1]===b[1]?(a[1]==null)-(b[1]==null):view.above(a[1]).d-view.above(b[1]).d)) {
      const q=s.f[i], a=q&&view.above(i),
        show=!!a&&!(q.giant&&boss)&&(!isle||mates.includes(i)&&q.shot<0||isle.after(i)||id==='#foe'&&lock||isle.stands(i)&&Math.hypot(q.x-you.x,q.z-you.z)<12)&&q.health>0&&!G.left&&a.seen&&!view.bonking(i),
        f=$(id);
      this.put(id+'on',show,v => { f.hidden=!v; });
      if (show) {
        f.style.left=a.x*this.w+'px';
        const far=Math.min(1,Math.max(.75,1-(a.d-8)*.04)), x=a.x*this.w, wide=(id==='#foe'?172:130)*far, tall=58*far; let y=Math.max(96,a.y*this.h); // someone standing behind another has their bars above the other's
      for (const p of placed) if (Math.abs(p.x-x)<(p.wide+wide)/2&&y>p.y-p.tall&&y-tall<p.y) y=p.y-p.tall; if (G.pair||G.brawl||isle) placed.push({ x, y, wide, tall });
        f.style.top=y+'px'; f.style.setProperty('--far',far.toFixed(3)); } }
    // A question mark over everyone near who has just seen a player, who has heard somebody and hasn't seen them yet, or who searches because of an ally. An exclamation mark from when he sees the body until he has looked at it, and while he follows an ally who is after a player.
    [...document.querySelectorAll('.huh')].forEach((e,k) => {
      const i=isle?this.wonders(isle)[k]:undefined, a=i===undefined?null:view.above(i), show=!!a&&a.seen&&!this.open; this.put('huh'+k,show,v => { e.hidden=!v; });
      if (show) { const f=s.f[i]; this.put('huhs'+k,f.ear<0&&f.shock<0&&(f.task<4||f.task===7)?'!':'?',v => { e.textContent=v; }); e.style.left=a.x*this.w+'px'; e.style.top=Math.max(150,a.y*this.h)+'px'; } });
    this.put('giant',G.boss||G.island,v => ui.classList.toggle('bossy',v)); this.teach();
    this.put('rnd',G.tutor?`Lesson ${Math.min(LESSONS.length,G.tutor.at+1)} of ${LESSONS.length}`:G.boss||isle?'':'Round '+roundNumber(s),t => { $('#rnd').textContent=t; $('#rnd').hidden=!t; });
    this.put('tag',G.tutor?'Tutorial':G.trial?`${SPOTS[G.trial.at].name}: ${SPOTS[G.trial.at].hint}${this.dev==='key'?'. T again, N next':''}`:isle?`${s.portal>=0?'Step through the Portal':isle.atTop?G.land.name:isle.freed?G.land.after(s):G.land.goal}${G.net?.me===0&&G.net.waiting?.length?`. ${G.net.waiting.length} waiting for you`:''}${G.god?'. God mode':''}`:G.boss&&G.mode==='ai'?(G.hosting?G.room.length>1?`Boss fight. ${G.room.length-1} waiting for you`:'Boss fight. Your invite is open':'Boss fight')+(G.god?'. God mode':''):G.mode==='ai'?(G.hosting?'Practice. Your invite is open':`Practice: ${G.mob.id==='duelist'?'':G.mob.name+(G.mob.bot?', ':'')}${G.mob.bot?`${this.S.beh}, ${this.S.diff}`:''}`):this.S.ping==='On'?`Ping ${Math.round(G.session.rtt)} ms`:'',t => { $('#tag').textContent=t; $('#tag').hidden=!t; });
    const n=Math.min(3,Math.ceil((RULES.count-s.t)/(RULES.count/3))), won=s.winner===team,
      big=this.open?'':this.loud&&performance.now()<this.loud[1]&&(G.boss||isle)?this.loud[0]:G.tutor||G.trial?'':isle?G.crew&&s.phase==='fight'&&you.state==='dead'&&you.t>.7&&!(s.act>2)?isle.fights?'You fell|The last one standing takes the crown':isle.returns?`You fell|Back ${G.land.at}${mates.length?', while the others go on':''}`:'You fell|A friend can bring you back by throwing their weapon at you':isle.fights&&s.span<4?`${s.span<3?Math.ceil(3-s.span):'Fight'}|The last one standing takes the crown`:isle.asked===false&&s.act===1&&me!==s.reign?'The king is dead|Waiting for the others to choose':s.act===1&&me===s.reign?'You have the throne|The others choose: take the crown or bend the knee':s.phase==='end'&&s.t>.7?s.winner?isle.opts.run?`${G.run?'The Run is over':'It is over'}|${G.crew?'All of you have fallen':'You fell'}`:`You fell|Back ${G.land.at}`:isle.beams>=0?isle.kinged>=0?'':isle.beams<2.4?G.sim.opts.run.next?`${G.sim.opts.run.next}|Map ${G.run.at+2} of ${RUN.tiers.length} is next`:G.run?'Run complete|Well fought':`${this.ending()}|Well fought`:'':`${this.ending()}|Well fought`:s.phase==='fight'&&isle.found?G.land.gets[isle.found](a => this.key(a),isle):s.phase==='fight'&&s.now<3.5&&!isle.chased&&!G.tutor?`${G.land.name}|${G.run?`Map ${G.run.at+1} of ${RUN.tiers.length}. `:''}${G.land.goal}`:'':s.phase==='count'?`${n}|${G.brawl?this.versus():wname(you.w)+(pals.length>1?` and ${pals.length} friends`:pals.length?' and '+wname(s.f[pals[0]].w):'')+` against ${G.boss?G.sim.spec.name:G.mode==='ai'&&!G.tutor&&G.mob.id!=='duelist'?G.mob.the:wname(foe.w)}`}`+(this.S.lockUsed==='On'||view.aim.locked?'':'|'+(this.dev==='touch'||touchy()?'The Lock on button':this.S.keys.Lock[this.dev==='pad'?1:0]||'Lock on')+' locks onto your opponent'):s.phase==='end'&&s.t>.7?(s.winner<0?'Both down|This round is played again':G.boss?(won?BOSSES[G.who].won+(G.sim.helped?'|With God mode':'|Well fought'):BOSSES[G.who].lost+'|Try again'):`Round ${won?'won':'lost'}|${G.brawl?this.tally().map(([t,n]) => `${t} ${n}`).join(', '):`${left} – ${right}`}`):'';
    this.put('say',big,t => { const [x,y,z]=t.split('|'); $('#say').replaceChildren(...(t?[el('b','',x),el('span','',y),...(z?[el('span','tip',z)]:[])]:[])); }); // as text, never as HTML: the names of other players are in it
    const slow=G.mode==='net'&&!G.left?G.session.slow:-1; this.put('wait',slow,p => { $('#wait').hidden=p<0; $('#wait span').textContent=`Waiting for ${G.names[p]||'your friend'}…`; });
    this.put('over',this.over+'/'+G.left+'/'+G.again+'/'+(this.over&&(G.pair||G.brawl||G.crew)?s.again.join()+G.others.length+G.mates.length:''),() => {
      if (this.over) {
        const asks=G.offer&&G.boss&&!G.left; if (asks) this.path=['offer']; else if (!this.open||!['main','gitgud'].includes(this.path[0])||G.left) this.path=['main']; this.open=true;
        this.draw(this.path.length<2&&this.dev!=='touch'?0:undefined); } });
    this.put('down',G.brawl&&you.health<=0&&s.phase==='fight'&&!G.left,v => {
      if (v) this.toast('You’re down until the round ends. '+(this.dev==='pad'?'Flick the right stick':this.dev==='touch'?'Swipe sideways':'Move the mouse to the side')+' to watch someone else.'); });
    if (this.open) this.live();
  }
  // The minimap, all the way through a level, and the big one while its page is open.
  maps(view) {
    const G=this.G, on=G.island&&!G.tutor&&!this.over, colour=i => LOOKS[G.sim.look(i)].colour; this.put('mapped',on,v => { $('#ui').classList.toggle('mapped',v); $('#mini').hidden=!v; }); if (!on) return;
    const big=this.open&&$('#list .chart'); if (big) drawMap(big,G,colour,this.look); else drawMini($('#mini'),G,view.dir,colour,this.key('Map')); }
  // The mobs who are listening or alarmed by a dead ally, the nearest first.
  wonders(isle) {
    const f=isle.s.f, d=i => Math.hypot(f[i].x-isle.p.x,f[i].z-isle.p.z);
    return isle.mobs.filter(i => (f[i].ear>=0||f[i].shock>=0||isle.alarmed(i))&&isle.stands(i)&&!isle.after(i)&&d(i)<ISLAND.lock).sort((a,b) => d(a)-d(b)); }
  // In a level with friends: how each of them is and where, at the top left under the objective, because they can be far away. Their bars also float over them, as those of friends do in the boss fight.
  friends(isle, colour) {
    const G=this.G, L=G.mates, s=G.sim.s, you=s.f[G.me], box=$('#crew'); this.put('crew',L.map(i => [i,G.nameOf(i),colour(i)].join()).join('|'),() => {
      box.hidden=!L.length;
      $('#ui').classList.toggle('crewed',!!L.length);
      box.replaceChildren(...L.map((i,k) => {
        const e=el('div'), h=el('i'); h.append(el('u')); e.style.setProperty('--c',colour(i)); $('#pal'+(k+3)).style.setProperty('--c',colour(i));
        $('#pal'+(k+3)+' b').textContent=G.nameOf(i); e.append(el('b','',G.nameOf(i)),h,el('span')); return e; })); });
    for (const k of [3,4,5]) if (L[k-3]===undefined) this.put('#pal'+k+'on',false,() => { $('#pal'+k).hidden=true; });
    // Somebody has just gone down, and won't be back by themselves.
    this.put('downs',isle&&!isle.returns&&!this.open?isle.downed(G.me).join():'',v => {
      if (v) this.toast(`${v.split(',').map(i => G.nameOf(+i)).join(' and ')} ${v.includes(',')?'are':'is'} down. Throw your weapon at them to bring them back.`); });
    L.forEach((i,k) => {
      const f=s.f[i], e=box.children[k], d=Math.hypot(f.x-you.x,f.z-you.z),
        at=f.state==='dead'?isle.returns?'fallen':`down, ${Math.round(d/5)*5} m away`:f.shot>=0?G.land.in:f.top!==you.top?f.top?`with ${G.land.boss}`:G.land.on:d<4?'beside you':Math.round(d/5)*5+' m away';
      this.bars('#pal'+(k+3),f);
      this.put('mate'+k,Math.round(f.health/(f.most||RULES.health)*100),h => { e.children[1].firstChild.style.width=h+'%'; });
        this.put('where'+k,at,t => { e.children[2].textContent=t; e.classList.toggle('down',t==='fallen'); }); }); }
  // What it says at the end of a level.
  // The boss whose bar is shown in a level, or 0. In a Run it goes once the portal is open.
  get lord() { const g=this.G.sim; return g.s.portal>=PORTAL.opens?0:g.lord; }
  ending() { const G=this.G, i=G.sim.s.reign; return !G.land.ends?`${G.land.boss} is down`:i>=0&&i!==G.me?G.sim.s.f[i].gone?'The throne is empty':`${G.nameOf(i)} has the throne`:G.land.ends; }
  // Who fights whom, in words.
  versus() {
    const G=this.G, names=a => a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0], sim=G.sim, on=mine => G.others.filter(i => (sim.side(i)===sim.side(G.me))===mine).map(i => G.nameOf(i));
    return (names(['You',...on(true)])+' against '+names(on(false))); }
  // Round wins: [name, wins, a fighter whose colour it has, has left] for everyone, or for both teams.
  tally() { const G=this.G, sim=G.sim, W=sim.s.wins; return sim.opts.team?W.map((n,t) => [SIDES[t],n,sim.sides.indexOf(t),false]):W.map((n,i) => [i===G.me?'You':G.nameOf(i),n,i,sim.s.f[i].gone]); }
  score(colour) {
    const L=this.G.brawl?this.tally():[];
    this.put('score',L.map(x => x.join()+colour(x[2])).join('|'),() => {
      const e=$('#score'); e.hidden=!L.length;
      e.replaceChildren(...L.map(([t,n,i,out]) => { const s=el('span',out?'out':'',`${t} ${n}`); s.style.setProperty('--c',colour(i)); return s; })); }); }
  // The tutorial's card: what to do now, with the player's own buttons in it.
  teach() {
    const T=this.G.tutor, L=!this.open&&T?.lesson, touch=this.dev==='touch'||touchy()&&this.dev!=='pad',
      names=L?[...new Set(L.key.map(a => touch?/Forward|Back|Left|Right/.test(a)?'the stick':`the ${a==='Lock'?'Lock on':a} button`:this.S.keys[a][this.dev==='pad'?1:0]))]:[];
    this.put('lesson',L?`${L.title}|${T.passed>=0?'Well done!':T.failed>=0?T.why:touch&&L.touch||L.text(names,touch?'touch':this.dev==='pad'?'pad':'key')}|${T.passed>=0}`:'',t => {
      const e=$('#lesson'), [h,p,ok]=t.split('|'); e.hidden=!t; e.classList.toggle('ok',ok==='true'); e.firstElementChild.textContent=h||''; e.lastElementChild.textContent=p||''; }); }
  fit() {
    const st=$('#stage'), w=st.clientWidth, h=st.clientHeight, touch=matchMedia('(pointer:coarse)').matches, s=Math.max(touch?.55:.7,Math.min(w/1280,h/720)), ui=$('#ui');
    this.w=w/s; this.h=h/s; ui.style.transform=`scale(${s})`; ui.style.width=this.w+'px'; ui.style.height=this.h+'px'; ui.classList.toggle('slim',this.w<900);
    ui.classList.toggle('mid',this.w>=900&&this.w<1240); ui.classList.toggle('touch',touch); $('#esc').textContent=touch?'Menu':'Esc\u2002Menu'; }
}
const list_has=e => $('#list').contains(e);
