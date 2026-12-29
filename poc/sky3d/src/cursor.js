// The hand: a reticle the page draws in place of the system pointer,
// wherever the pointer is fine (a touch screen never sees it). A point
// that never lags, a ring that follows. Over the void it seeks; over a
// light it frames the light in its own hue (dashed when the light is
// too far to hold); over a door it turns teal; pressed on the void it
// opens. During the Mindful Hold it steps aside — the hold's own ring
// is the hand then. A text field keeps its caret.

// How much of the gap the ring closes each frame (at 60 fps). Under
// « reduce animations » it sits on the pointer outright.
const FOLLOW = 0.28;
const FOLLOW_EPSILON_PX = 0.2;
// The ring's diameters, in CSS pixels.
const SIZE_VOID = 26;
const SIZE_DRAG = 34;
const SIZE_ACT = 16;
const STAR_PADDING_PX = 4;
const HUE_VOID = 'rgba(244, 244, 246, 0.42)';
const HUE_DRAG = 'rgba(244, 244, 246, 0.2)';
const HUE_FAR = 'rgba(244, 244, 246, 0.3)';
const HUE_ACT = 'rgba(20, 184, 166, 0.95)';
// What answers a press, and what keeps a caret.
const ACT = 'button, a, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], label, summary';
const TEXT = 'textarea, input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="range"])';

function cssColor(color) {
  if (typeof color !== 'number') return String(color);
  return `color-mix(in srgb, #${color.toString(16).padStart(6, '0')} 84%, transparent)`;
}

export function createCursor(root, { wantsReducedMotion, probe }) {
  const node = document.getElementById('cursor');
  const canvas = document.getElementById('sky');
  if (node === null || canvas === null) return { setHold() {} };
  /** @type {HTMLElement} */
  const ring = node.querySelector('.cursor-ring');
  /** @type {HTMLElement} */
  const dot = node.querySelector('.cursor-dot');
  const fine = window.matchMedia('(pointer: fine)');

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let ringX = x;
  let ringY = y;
  let frame = 0;
  let on = false;
  let down = false;
  let hold = false;
  let lastEvent = null;

  function follow() {
    frame = 0;
    const stride = wantsReducedMotion() ? 1 : FOLLOW;
    ringX += (x - ringX) * stride;
    ringY += (y - ringY) * stride;
    ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
    if (stride < 1 && Math.hypot(x - ringX, y - ringY) > FOLLOW_EPSILON_PX) frame = requestAnimationFrame(follow);
  }

  function chase() {
    if (frame === 0) frame = requestAnimationFrame(follow);
  }

  // One state at a time: void | drag | star | far | act | text. The
  // hold is a layer over them (the reticle steps aside).
  function enter(state, hit) {
    let size = SIZE_VOID;
    let hue = HUE_VOID;
    if (state === 'act') {
      size = SIZE_ACT;
      hue = HUE_ACT;
    } else if (state === 'drag') {
      size = SIZE_DRAG;
      hue = HUE_DRAG;
    } else if (state === 'star' || state === 'far') {
      size = Math.max(SIZE_VOID, hit.reach * 2 + STAR_PADDING_PX);
      hue = state === 'far' ? HUE_FAR : cssColor(hit.color);
    }
    node.className = `is-on is-${state}${hold ? ' is-hold' : ''}`;
    node.style.setProperty('--ring-size', `${size.toFixed(1)}px`);
    node.style.setProperty('--ring-hue', hue);
  }

  function classify(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (target !== null && target.closest(TEXT) !== null) return enter('text');
    const control = target === null ? null : target.closest(ACT);
    if (control !== null) return enter(control.disabled ? 'void' : 'act');
    // The sky answers only where nothing stands over it — and only
    // while the page is free to travel.
    if ((target === canvas || target === document.body) && !hold) {
      const hit = probe(event.clientX, event.clientY);
      if (hit !== null) return enter(hit.inRange ? 'star' : 'far', hit);
    }
    return enter(down ? 'drag' : 'void');
  }

  function move(event) {
    x = event.clientX;
    y = event.clientY;
    dot.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    if (!on) {
      on = true;
      // The ring does not glide in from the middle of the screen.
      ringX = x;
      ringY = y;
    }
    lastEvent = event;
    classify(event);
    chase();
  }

  function leave() {
    on = false;
    node.className = '';
  }

  function sync() {
    root.classList.toggle('has-cursor', fine.matches);
    if (!fine.matches) leave();
  }

  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerover', move, { passive: true });
  window.addEventListener('pointerdown', (event) => {
    down = true;
    if (on) classify(event);
  }, { passive: true });
  const up = () => {
    down = false;
    if (on && lastEvent !== null) classify(lastEvent);
  };
  window.addEventListener('pointerup', up, { passive: true });
  window.addEventListener('pointercancel', up, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);
  if (typeof fine.addEventListener === 'function') fine.addEventListener('change', sync);
  sync();

  return {
    // The ritual says when the hold is on; the reticle steps aside.
    setHold(value) {
      if (hold === value) return;
      hold = value;
      if (!on) return;
      if (hold) {
        node.classList.add('is-hold');
      } else {
        node.classList.remove('is-hold');
        if (lastEvent !== null) classify(lastEvent);
      }
    },
  };
}
