#!/usr/bin/env node
// sky3d parity check: replays the Dart probe's inputs through src/laws.js,
// src/rig.js and src/corpse.js and refuses any drift. Reads the probe's
// output on stdin (flutter test … | node poc/sky3d/parity/check.mjs).
// Exit 1 on drift.

import { noteForY, parsePhrase, starAt } from '../src/corpse.js';
import { clockDirection } from '../src/breath.js';
import { THEMES } from '../src/tokens.js';
import {
  BLACK_HOLE,
  deepFieldDust,
  droneFactor,
  driftZ,
  echoPosition,
  etherPresence,
  gainFor,
  hash31,
  liaisonEccentricity,
  orbitAphelion,
  panFor,
  parallaxCalm,
  planetPosition,
  receptionIntensity,
  resolveResting,
  ridesAMoon,
  territoryAt,
  wandererPosition,
} from '../src/laws.js';
import { zoomFloorFor } from '../src/rig.js';

const TOLERANCE = 1e-9;
const pair = (p) => [p.x, p.y];

function replay(reference) {
  const at = reference.at;
  const occupied = [];
  return {
    planets: [0, 1, 2].map((i) => pair(planetPosition(i, at))),
    wanderers: [0, 1, 2, 3].map((i) => pair(wandererPosition(i, at))),
    echoes: reference.echoes.map((probe) => {
      const echo = {
        id: probe.id,
        theme: THEMES[probe.wire],
        createdAt: probe.createdAt,
        momentum: probe.momentum,
      };
      const moon = ridesAMoon(echo.createdAt);
      return {
        hash: hash31(probe.id),
        moon,
        aphelion: orbitAphelion(echo, at),
        eccentricity: liaisonEccentricity(echo),
        position: pair(echoPosition(echo, at)),
        body: echo.momentum > 0 ? pair(BLACK_HOLE) : pair(echoPosition(echo, at).body),
      };
    }),
    resting: [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.62 },
      { x: -0.1, y: -0.1 },
    ].map((p) => {
      const q = resolveResting(p, occupied);
      occupied.push(q);
      return pair(q);
    }),
    reception: [
      { x: 0.56, y: 0.5 },
      { x: 0.6, y: 0.5 },
      { x: 0.7, y: 0.5 },
    ].map((star) => receptionIntensity({ x: 0.5, y: 0.5 }, star)),
    territories: [
      { x: 0.5, y: 0.5 },
      { x: 0.8, y: 0.5 },
      { x: 1.3, y: 0.5 },
    ].map((p) => territoryAt(p.x, p.y)),
    presence: [
      { x: 0.5, y: 0.5 },
      { x: 1.5, y: 0.5 },
      { x: 3, y: 0.5 },
    ].map((p) => etherPresence(p)),
    zoomFloor: [zoomFloorFor(390, 844), zoomFloorFor(1280, 800)],
    calm: [parallaxCalm(0.9), parallaxCalm(4), parallaxCalm(8)],
    drift: driftZ(at - 5 * 3600 * 1000, at),
    drone: [droneFactor(0.1), droneFactor(0.45), droneFactor(0.9)],
    clock: [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
      [0.3, -1],
      [1, -0.6],
      [-2, 0.5],
      [0.1, 0.05],
      [-3, -7],
      [0.02, 1],
      [-0.4, -1],
      [5, -0.2],
    ].map(([dx, dy]) => clockDirection(dx, dy)),
    spatial: [panFor(0.6, 0.5), panFor(1.0, 0.5), gainFor(0.1), gainFor(0.5)],
    dust: deepFieldDust(0).slice(0, 3).map((mote) => [mote.x, mote.y, mote.radius, mote.alpha]),
    figure: reference.echoes.flatMap((probe) =>
      [4, 6, 7].map((target) =>
        Array.from({ length: target }, (_, k) => pair(starAt(k, target, probe.id))),
      ),
    ),
    notes: [0, 0.049, 0.05, 0.5, 0.999, 1].map((y) => noteForY(y)),
    phrases: [
      '{"n":[3,7,12,19],"d":[500,300.5,119,4001]}',
      '{"n":[0],"d":[]}',
      '{"n":[2,4],"d":["x",null]}',
      '{"n":[],"d":[]}',
      '{"n":[20],"d":[]}',
      '{"n":[1,2,3,4,5,6,7,8,9],"d":[]}',
      '{"d":[1]}',
      'une ligne de poème',
    ].map((raw) => parsePhrase(raw)?.holds ?? [-1]),
  };
}

// Walks the JS tree and requires the Dart tree to agree on every leaf:
// numbers within TOLERANCE, everything else equal. Input fields the
// replay does not restate (ids, timestamps) are simply not walked.
function diff(mine, reference, path, out) {
  if (typeof mine === 'number') {
    out.checked += 1;
    const delta = typeof reference === 'number' ? Math.abs(mine - reference) : NaN;
    if (Number.isFinite(delta)) out.worst = Math.max(out.worst, delta);
    if (!(delta <= TOLERANCE)) out.failures.push(`${path}: js ${mine} ≠ dart ${reference}`);
    return;
  }
  if (Array.isArray(mine)) {
    mine.forEach((item, i) => diff(item, reference?.[i], `${path}[${i}]`, out));
    return;
  }
  if (mine !== null && typeof mine === 'object') {
    for (const key of Object.keys(mine)) diff(mine[key], reference?.[key], `${path}.${key}`, out);
    return;
  }
  out.checked += 1;
  if (mine !== reference) out.failures.push(`${path}: js ${mine} ≠ dart ${reference}`);
}

async function main() {
  let text = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) text += chunk;
  const line = text.split('\n').find((l) => l.includes('PARITY {'));
  if (line === undefined) {
    console.error('parity: no PARITY line on stdin — run the Dart probe first');
    process.exit(2);
  }
  const reference = JSON.parse(line.slice(line.indexOf('PARITY {') + 7));
  const out = { checked: 0, worst: 0, failures: [] };
  diff(replay(reference), reference, '', out);
  console.log(
    `parity: ${out.checked} values checked, worst delta ${out.worst.toExponential(2)}, ` +
      `${out.failures.length} drift(s)`,
  );
  for (const failure of out.failures) console.error(`  ${failure}`);
  process.exit(out.failures.length === 0 ? 0 : 1);
}

main();
