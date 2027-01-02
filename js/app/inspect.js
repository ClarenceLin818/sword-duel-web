// The inspect mode's panel: what each fighter is doing, which windows are open, why hits landed or missed, and the online delay.
import { ARMS, MOBILE, PICKUP, RULES, TICK } from '../rules/sim.js';
import { kitOf } from '../engines/boss.js';
import { INK } from '../drawing/view.js';
import { describe, attackName } from '../online/fight-log.js';
const sec=x => x.toFixed(2), SPEEDS=[1,.5,.25,.1];

// What a fighter is doing, as a bar: how long it lasts, where it is now, and the stretches that matter.
export function doing(sim, f) {
  const s=sim.s, held=s.now-f.blockAt;
  if (f.state==='attack') { const m=ARMS[f.w].M[f.move], hit=m.ahead??m.hit, n=attackName(f.move).replace(/^(the|a) /,''), empty=f.move==='throw'||m.punch; return { name:n[0].toUpperCase()+n.slice(1), t:f.t, total:m.total, parts:[[0,hit,INK.wind],[hit,m.end,INK.hit],...(empty?[]:[[m.guard,m.total,INK.guard]])] }; } // nobody can block without a weapon
  if (MOBILE[f.state]) { const m=MOBILE[f.state]; return { name:{ dash:'Dash', roll:'Roll', jump:'Jump' }[f.state], t:f.t, total:m.total, parts:[...(m.safe?[[...m.safe,INK.safe]]:[]),[m.block,m.total,INK.guard]] }; }
  if (f.state==='pickup') return { name:'Picking up the weapon', t:f.t, total:PICKUP.total, parts:[[PICKUP.block,PICKUP.total,INK.guard]] };
  if (f.state==='hit') return { name:'Hit', t:f.t, total:f.hitFor, parts:[[f.hitGuard,f.hitFor,INK.guard]] };
  if (f.state==='recoil') return { name:'Thrown back by a parry', t:f.t, total:f.lockFor, parts:[] };
  if (f.state==='stagger') return { name:'Staggered', t:f.t, total:f.giant?kitOf(f).spec.kneel:RULES.stagger, parts:[] };
  if (f.state==='dead') return { name:'Down', t:0, total:1, parts:[] };
  if (sim.guarding(f)) { const w=Math.max(0,f.window), total=.6; return { name:held<=w?'Block, can parry':'Block', t:Math.min(held,total), total, parts:[[0,w,INK.parry],[w,total,INK.guard]] }; }
  return { name:f.sprint?'Sprint':f.armed?'Free':'Unarmed', t:0, total:1, parts:[] };
}
export class Inspector {
  constructor(ui) {
    this.ui=ui; this.lines=[]; const e=this.el=document.querySelector('#insp'), key=[['wind','Winding up'],['hit','Can hit'],['guard','Can block'],['parry','Can parry'],['safe','Can’t be hit']];
    e.innerHTML='<div class="ctl"><button type="button"></button><button type="button">Step</button><button type="button"></button></div>'+'<div><div class="who2"><b></b><span></span></div><div class="line"><div></div><u></u></div><div class="nums"></div></div>'.repeat(2)
      +`<div class="key">${key.map(([k,t]) => `<span><i style="background:${INK[k]}"></i>${t}</span>`).join('')}</div><div class="nums net"></div><ol></ol>`;
    this.ctl=[...e.querySelectorAll('.ctl button')]; this.rows=[...e.children].slice(1,3); this.net=e.querySelector('.net'); this.list=e.querySelector('ol');
    const acts=[() => this.pause(),() => this.step(),() => this.slower()]; this.ctl.forEach((b,i) => { b.onclick=() => { acts[i](); document.querySelector('#stage').focus({ preventScroll:true }); }; });
    addEventListener('keydown',x => { const G=ui.G; if (ui.open||G.mode==='title'||x.ctrlKey||x.metaKey||x.altKey) return; const k=x.key.toLowerCase(), bound=Object.values(G.S.keys).some(([n]) => n.toLowerCase()===k); if (bound) return;
      if (k==='i'&&!x.repeat) { G.S.inspect=G.S.inspect==='On'?'Off':'On'; G.apply(); } else if (this.on&&G.mode==='ai') { if (k==='p'&&!x.repeat) this.pause(); if (k==='.') this.step(); if (k===','&&!x.repeat) this.slower(); } });
  }
  get on() { return this.ui.S.inspect==='On'; }
  pause() { this.ui.G.held=!this.ui.G.held; }
  step() { const G=this.ui.G; G.held=true; G.steps=1; } // buttons pressed while paused count on this step
  slower() { const G=this.ui.G; G.speed=SPEEDS[(SPEEDS.indexOf(G.speed)+1)%SPEEDS.length]; }
  who(i) { const G=this.ui.G; return i===G.me?'You':G.island?G.nameOf(i):G.boss&&i===1?G.sim.spec.name:G.pair||G.brawl?G.nameOf(i):G.mode==='ai'?G.tutor||G.mob.id==='duelist'?'AI':G.mob.name:G.foeName||'Friend'; }
  add(e) { const s=this.ui.G.sim.s; if (e.kind==='round'||e.kind==='map') this.lines=[]; const text=describe(e,i => this.who(i)); if (!text) return; this.lines.unshift([sec(s.now),text]); this.lines.length=Math.min(this.lines.length,5); this.fresh=true; }
  frame() {
    const ui=this.ui, G=ui.G; ui.put('insp',this.on,v => { this.el.hidden=!v; this.fresh=true; }); if (!this.on||ui.open) return;
    const sim=G.sim, s=sim.s, ai=G.mode==='ai', d=sim.dist(G.me); ui.put('ictl',ai+'/'+G.held+'/'+G.speed,() => { this.ctl[0].parentElement.hidden=!ai; this.ctl[0].textContent=G.held?'Resume':'Pause'; this.ctl[0].classList.toggle('on',G.held); this.ctl[2].textContent=`Speed ${G.speed*100}%`; });
    [G.me,G.foe].forEach((i,k) => { const f=s.f[i], r=this.rows[k], x=doing(sim,f), pc=v => (100*v/x.total).toFixed(1)+'%', q=c => r.querySelector(c), m=f.state==='attack'&&ARMS[f.w].M[f.move];
      ui.put('iw'+k,this.who(i),t => { q('b').textContent=t; }); ui.put('in'+k,x.name+(['Free','Unarmed','Sprint','Down'].includes(x.name)?'':` ${sec(x.t)} of ${sec(x.total)} s`),t => { q('span').textContent=t; });
      ui.put('ib'+k,x.name+f.w+x.parts.map(p => p[1]).join(),() => { q('.line div').innerHTML=x.parts.map(([a,b,c]) => `<i style="left:${pc(a)};width:${pc(b-a)};background:${c}"></i>`).join(''); }); q('.line u').style.left=pc(Math.min(x.t,x.total));
      const lock=Math.max(0,f.lockUntil-s.now), wait=Math.max(0,f.coolAt-s.now); ui.put('ix'+k,`Health ${f.health}, posture ${Math.round(f.posture)} of ${sim.full(f)}`+(m?f.move==='throw'?`, flies ${m.travel} m`:m.sure?', can’t miss':`, reach ${m.reach.toFixed(2)} m`:lock>0&&f.state!=='stagger'?`, can act in ${sec(lock)} s`:wait>0&&!MOBILE[f.state]?`, next dash in ${sec(wait)} s`:''),t => { q('.nums').textContent=t; }); });
    const S=G.session, st=S?.stats; ui.put('inet',`${d.toFixed(2)} m apart`+(ai||!S?'':`. Ping ${Math.round(S.rtt)} ms, your buttons act after ${Math.round(S.delay*TICK*1000)} ms. Corrected for late buttons ${st.rollbacks} times, by up to ${Math.round(st.deepest*TICK*1000)} ms.`),t => { this.net.textContent=t; });
    if (this.fresh) { this.fresh=false; this.list.replaceChildren(...this.lines.map(([t,x]) => { const li=document.createElement('li'), b=document.createElement('b'); b.textContent=t; li.append(b,x); return li; })); }
  }
}
