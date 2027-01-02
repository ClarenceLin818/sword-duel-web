// The mouse and the fingers: they turn the camera, press the buttons of the mouse and of a touch screen,
// and keep the pointer in the page.
import { MOUSE_BUTTONS } from './input.js';

const $ = selector => document.querySelector(selector);

export function createPointer({ G: game, input, stage, getUi }) {
  const settings = game.S;
  // The browser keeps the pointer inside the page while a fight is on, and gives it back for the menu. Browsers allow that only
  // after a click or key press, and always let go on Escape, without telling the page about the key, so that opens the menu too.
  let noGrab = !stage.requestPointerLock,
    freed = false,
    lostAt = -9999,
    thumb = false;
  addEventListener(
    'pointerdown',
    event => {
      thumb = event.pointerType === 'touch';
    },
    true,
  );
  const mine = () => document.pointerLockElement === stage;
  const playing = () => !getUi().open && game.mode !== 'title' && !game.held && !game.left;
  const grab = () => {
    if (thumb || noGrab || mine() || getUi()?.dev !== 'key' || !playing() || !document.hasFocus()) return;
    try {
      stage.requestPointerLock()?.catch?.(() => {});
    } catch {}
  };
  const hold = () => {
    if (mine() && !playing()) {
      freed = true;
      document.exitPointerLock();
    }
  };
  document.addEventListener('pointerlockchange', () => {
    if (mine()) {
      freed = false;
      return;
    }
    if (!freed && playing()) {
      lostAt = performance.now();
      getUi().show();
    }
    freed = false;
  });
  const clampMove = metres => Math.max(-250, Math.min(250, metres || 0)); // browsers now and then report one huge jump
  const tilt = () => (settings.invert === 'On' ? -1 : 1);
  document.addEventListener('mousemove', event => {
    if (getUi().open || thumb || !(mine() || noGrab)) return;
    const scale = 0.0014 * settings.mouse;
    input.mouse(clampMove(event.movementX) * scale, -clampMove(event.movementY) * scale * tilt());
  });

  // Mouse buttons are read from mousedown and mouseup, because a second button pressed while one is down sends no new pointerdown.
  stage.addEventListener('mousedown', event => {
    if (getUi().open || event.target.closest('button,#touch')) return;
    event.preventDefault();
    getUi().device('key');
    stage.focus({ preventScroll: true });
    input.press(MOUSE_BUTTONS[event.button]);
    grab();
  });
  let wheeled = 0;
  stage.addEventListener(
    'wheel',
    event => {
      if (getUi().open || !event.deltaY) return;
      const now = performance.now();
      if (now - wheeled > 150) input.hop(event.deltaY);
      wheeled = now;
    },
    { passive: true },
  ); // one turn of the wheel, or one stroke on a touchpad, is one step
  // On a touch screen, dragging anywhere else turns the camera.
  let finger = null;
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || getUi().open || finger || event.target.closest('button,#stick')) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, from: event.clientX };
  });
  addEventListener('pointermove', event => {
    if (finger?.id !== event.pointerId) return;
    const scale = 0.0032 * settings.mouse;
    input.look((event.clientX - finger.x) * scale, -(event.clientY - finger.y) * scale * tilt());
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (!finger.swiped && Math.abs(finger.x - finger.from) > 70) {
      finger.swiped = true;
      input.hop(finger.x - finger.from);
    }
  });
  for (const name of ['pointerup', 'pointercancel'])
    addEventListener(name, event => {
      if (finger?.id === event.pointerId) finger = null;
    });
  addEventListener('mouseup', event => input.release(MOUSE_BUTTONS[event.button]));
  stage.addEventListener('contextmenu', event => {
    if (!event.target.closest('input,.link')) event.preventDefault();
  });

  // The buttons and the stick on a touch screen.
  for (const button of document.querySelectorAll('#pads button,#use')) {
    const name = 'touch ' + button.dataset.a;
    button.onpointerdown = event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.classList.add('on');
      if (button.dataset.a !== 'Throw') return input.press(name);
      if (game.sim.state.fighters[game.me].armed) input.throw(() => game.fight.as(() => game.sim.throws(game.fight.you)));
      else getUi().pulse();
    };
    button.onpointerup = button.onpointercancel = () => {
      button.classList.remove('on');
      input.release(name);
    };
  }
  const stick = $('#stick'),
    knob = stick.firstElementChild,
    drag = event => {
      const box = stick.getBoundingClientRect(),
        half = box.width / 2;
      let x = (event.clientX - box.left - half) / (half * 0.7),
        y = (event.clientY - box.top - half) / (half * 0.7);
      const length = Math.max(1, Math.hypot(x, y));
      x /= length;
      y /= length;
      input.tilt(x, -y, event.timeStamp);
      knob.style.transform = `translate(${x * 53}px,${y * 53}px)`;
    };
  stick.onpointerdown = event => {
    event.preventDefault();
    stick.setPointerCapture(event.pointerId);
    drag(event);
  };
  stick.onpointermove = event => {
    if (stick.hasPointerCapture(event.pointerId)) drag(event);
  };
  stick.onpointerup = stick.onpointercancel = () => {
    input.tilt(0, 0);
    knob.style.transform = '';
  };

  return {
    grab,
    hold,
    tilt,
    justLost: () => performance.now() - lostAt < 250, // the browser has just let the pointer go
    isGrabbed: () => mine() || noGrab || thumb,
  };
}
