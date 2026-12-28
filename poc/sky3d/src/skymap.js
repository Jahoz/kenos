import { PALETTE, BODIES, WANDERERS } from './tokens.js';
import { RECEPTION_RADIUS, TAU, echoPosition, planetPosition, wandererPosition } from './laws.js';

// The CARTE DU CIEL (V3.28): the system at a glance — the heart and its
// exclusion, the lanes and the living positions, the far beacon, the eye
// and its field of reach. Each named body is a departure: a tap on the
// map glides the eye there.

// The populated world the map frames: the crowd reaches ~1.44.
const VIEW_MIN = -0.35;
const VIEW_MAX = 1.35;

function hex(value) {
  return `#${value.toString(16).padStart(6, '0')}`;
}

const INK = {
  light: hex(PALETTE.pureLight),
  teal: hex(PALETTE.teal),
  cyan: hex(PALETTE.cyan),
  indigo: hex(PALETTE.indigo),
  ember: hex(PALETTE.ember),
  roseText: hex(PALETTE.roseText),
};

function withAlpha(color, alpha) {
  return `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
}

export function createSkyMap({ canvas, sky, rig, wantsReducedMotion }) {
  const context = canvas.getContext('2d');
  const size = canvas.width;

  const toMap = (value) => ((value - VIEW_MIN) / (VIEW_MAX - VIEW_MIN)) * size;
  const toSky = (value) => VIEW_MIN + (value / size) * (VIEW_MAX - VIEW_MIN);

  function circle(x, y, radius, stroke, fill = null, lineWidth = 1) {
    context.beginPath();
    context.arc(toMap(x), toMap(y), radius, 0, TAU);
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    if (fill !== null) {
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke !== null) context.stroke();
  }

  function draw(nowMs) {
    context.clearRect(0, 0, size, size);
    // The map is a round window: nothing is painted past its horizon.
    context.save();
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2, 0, TAU);
    context.clip();
    const unit = size / (VIEW_MAX - VIEW_MIN);

    circle(0.5, 0.5, 0.22 * unit, withAlpha(INK.roseText, 0.18));
    circle(0.5, 0.5, 0.42 * unit, withAlpha(INK.teal, 0.16));
    circle(0.5, 0.5, 0.72 * unit, withAlpha(INK.indigo, 0.16));

    for (const station of sky.stations) {
      circle(station.x, station.y, 1.6, null, withAlpha(INK.indigo, 0.9));
    }
    for (const vestige of sky.ether.vestiges) {
      const mx = toMap(vestige.at.x);
      const my = toMap(vestige.at.y);
      context.fillStyle = withAlpha(INK.light, 0.4);
      context.beginPath();
      context.moveTo(mx, my - 2.4);
      context.lineTo(mx + 2.4, my);
      context.lineTo(mx, my + 2.4);
      context.lineTo(mx - 2.4, my);
      context.closePath();
      context.fill();
    }

    for (const echo of sky.ether.echoes) {
      if (sky.consumed.has(echo.id)) continue;
      const p = echoPosition(echo, nowMs);
      const color = hex(echo.theme.core);
      if (echo.isMine) {
        const signalled = sky.signalled.has(echo.id);
        circle(p.x, p.y, 3.2, signalled ? INK.ember : INK.teal, null, 1.4);
        return;
      }
      if (echo.momentum > 0) {
        const q = echoPosition(echo, nowMs - 1500);
        context.beginPath();
        context.moveTo(toMap(q.x), toMap(q.y));
        context.lineTo(toMap(p.x), toMap(p.y));
        context.strokeStyle = withAlpha(color, 0.5);
        context.lineWidth = 1.2;
        context.stroke();
      }
      circle(p.x, p.y, 1.7, null, withAlpha(color, 0.85));
    }

    WANDERERS.forEach((_, index) => {
      const p = wandererPosition(index, nowMs);
      circle(p.x, p.y, 2, null, withAlpha(INK.light, 0.45));
    });
    BODIES.forEach((body, index) => {
      const p = planetPosition(index, nowMs);
      const color = hex(body.theme.core);
      if (body.shape === 'rings') {
        circle(p.x, p.y, 7, withAlpha(INK.indigo, 0.5));
      }
      if (body.shape === 'flare') {
        const mx = toMap(p.x);
        const my = toMap(p.y);
        context.strokeStyle = INK.light;
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(mx - 6, my);
        context.lineTo(mx + 6, my);
        context.moveTo(mx, my - 6);
        context.lineTo(mx, my + 6);
        context.stroke();
        return;
      }
      circle(p.x, p.y, 5, color, withAlpha(color, 0.85));
    });
    circle(0.5, 0.5, 0.1 * unit, INK.roseText, '#000000', 1.2);

    // The eye and its reach — the map's own "you are here".
    const ex = toMap(rig.x);
    const ey = toMap(rig.y);
    context.strokeStyle = withAlpha(INK.light, 0.12);
    context.lineWidth = 1;
    context.strokeRect(ex - rig.halfW * unit, ey - rig.halfH * unit, rig.halfW * 2 * unit, rig.halfH * 2 * unit);
    circle(rig.x, rig.y, RECEPTION_RADIUS * unit, INK.cyan, null, 1.4);
    context.fillStyle = INK.cyan;
    context.beginPath();
    context.arc(ex, ey, 2.2, 0, TAU);
    context.fill();
    context.restore();
  }

  function onTap(event) {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * size;
    const py = ((event.clientY - rect.top) / rect.height) * size;
    rig.travelTo(toSky(px), toSky(py), !wantsReducedMotion());
  }

  canvas.addEventListener('click', onTap);

  return { draw, onTap };
}
