// The mouse and the fingers: they turn the camera, press the buttons of the mouse and of a touch screen,
// and keep the pointer in the page.
import { MOUSE } from './input.js';

const $=selector => document.querySelector(selector);

export function createPointer({ G, input, stage, getUi }) {
  const settings=G.S;
  // The browser keeps the pointer inside the page while a fight is on, and gives it back for the menu. Browsers allow that only
  // after a click or key press, and always let go on Escape, without telling the page about the key, so that opens the menu too.
  let noGrab=!stage.requestPointerLock, freed=false, lostAt=-9999, thumb=false;
  addEventListener('pointerdown',e => { thumb=e.pointerType==='touch'; },true);
  const mine=() => document.pointerLockElement===stage;
  const playing=() => !getUi().open&&G.mode!=='title'&&!G.held&&!G.left;
  const grab=() => { 
    if (thumb||noGrab||mine()||getUi()?.dev!=='key'||!playing()||!document.hasFocus()) return;
    try { stage.requestPointerLock()?.catch?.(() => {}); } catch {} };
  const hold=() => { if (mine()&&!playing()) { freed=true; document.exitPointerLock(); } };
  document.addEventListener('pointerlockchange',() => { if (mine()) { freed=false; return; } if (!freed&&playing()) { lostAt=performance.now(); getUi().show(); } freed=false; });
  const clampMove=v => Math.max(-250,Math.min(250,v||0)); // browsers now and then report one huge jump
  const tilt=() => settings.invert==='On'?-1:1;
  document.addEventListener('mousemove',e => { if (getUi().open||thumb||!(mine()||noGrab)) return; const k=.0014*settings.mouse; input.mouse(clampMove(e.movementX)*k,-clampMove(e.movementY)*k*tilt()); });

  // Mouse buttons are read from mousedown and mouseup, because a second button pressed while one is down sends no new pointerdown.
  stage.addEventListener('mousedown',e => { if (getUi().open||e.target.closest('button,#touch')) return; e.preventDefault(); getUi().device('key'); stage.focus({ preventScroll:true }); input.press(MOUSE[e.button]); grab(); });
  let wheeled=0;
  stage.addEventListener('wheel',e => {
    if (getUi().open||!e.deltaY) return; const now=performance.now(); if (now-wheeled>150) input.hop(e.deltaY); wheeled=now; },{ passive:true }); // one turn of the wheel, or one stroke on a touchpad, is one step
  // On a touch screen, dragging anywhere else turns the camera.
  let finger=null;
  stage.addEventListener('pointerdown',e => { if (e.pointerType!=='touch'||getUi().open||finger||e.target.closest('button,#stick')) return; finger={ id:e.pointerId, x:e.clientX, y:e.clientY, from:e.clientX }; });
  addEventListener('pointermove',e => {
    if (finger?.id!==e.pointerId) return; const k=.0032*settings.mouse; input.look((e.clientX-finger.x)*k,-(e.clientY-finger.y)*k*tilt()); finger.x=e.clientX; finger.y=e.clientY;
    if (!finger.swiped&&Math.abs(finger.x-finger.from)>70) { finger.swiped=true; input.hop(finger.x-finger.from); } });
  for (const t of ['pointerup','pointercancel']) addEventListener(t,e => { if (finger?.id===e.pointerId) finger=null; });
  addEventListener('mouseup',e => input.release(MOUSE[e.button])); stage.addEventListener('contextmenu',e => { if (!e.target.closest('input,.link')) e.preventDefault(); });

  // The buttons and the stick on a touch screen.
  for (const b of document.querySelectorAll('#pads button,#use')) {
    const n='touch '+b.dataset.a;
    b.onpointerdown=e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (b.dataset.a!=='Throw') return input.press(n);
      if (G.sim.s.f[G.me].armed) input.throw(() => G.pair?G.sim.as(G.me,() => G.sim.throws(G.sim.s.f[G.me])):G.sim.throws(G.sim.s.f[G.me])); else getUi().pulse(); };
    b.onpointerup=b.onpointercancel=() => { b.classList.remove('on'); input.release(n); }; }
  const st=$('#stick'), knob=st.firstElementChild,
    drag=e => {
      const r=st.getBoundingClientRect(), k=r.width/2; let x=(e.clientX-r.left-k)/(k*.7), y=(e.clientY-r.top-k)/(k*.7); const n=Math.max(1,Math.hypot(x,y)); x/=n; y/=n;
      input.tilt(x,-y,e.timeStamp); knob.style.transform=`translate(${x*53}px,${y*53}px)`; };
  st.onpointerdown=e => { e.preventDefault(); st.setPointerCapture(e.pointerId); drag(e); }; st.onpointermove=e => { if (st.hasPointerCapture(e.pointerId)) drag(e); };
  st.onpointerup=st.onpointercancel=() => { input.tilt(0,0); knob.style.transform=''; };

  return { grab, hold, tilt,
    justLost:() => performance.now()-lostAt<250, // the browser has just let the pointer go
    isGrabbed:() => mine()||noGrab||thumb };
}
