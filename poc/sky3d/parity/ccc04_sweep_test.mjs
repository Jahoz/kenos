#!/usr/bin/env node
// CCC-04 regression sweep — docs/ANIMATION_SWEEP_CCC-04.md.
//
// The 29/10 sweep measured the resting map by sampling the canvas at
// 2 fps and tracking the luminous barycenter on a 64x86 grid: a
// backward jump reads as a displacement spike or a direction reversal
// between consecutive 500 ms samples. The measured verdict at rest was
// max ~0.05 grid per sample, zero reversals. This test replays that
// protocol on FIXED captures (golden frames): the demo ether is
// deterministic, the travel rig is frozen at its resting stance, and
// every sample is pinned by a committed golden file — so any retouch
// of the sky laws, the stance or the seeding shifts the captures and
// must consciously regenerate the golden, at which point the sweep
// invariants (no spike, no reversal) are re-judged on the new frames.
//
// Honest limits, same as the documented sweep:
//   - main.js cannot be imported headless (it owns window/renderer),
//     so the stance law below restates placeCamera(sway = 0); if the
//     stance moves in main.js, this replay and the golden must follow.
//   - The capture projects the LAWS' positions (echoPosition, planets,
//     wanderers) on the orbital plane. The painter's per-echo dress —
//     court elevation, twinkle, comets' tails — is renderer scenery,
//     not orbit law; the golden's absolute pins still guard it through
//     any change that moves a light's place.
//   - Pointer travel (pan/pinch/hold) stays out of headless reach, as
//     the document says; the resting sky and the viewport-oscillation
//     site it names (attach()'s re-clamp) are what this test holds.
//
// Run:   node --test parity/ccc04_sweep_test.mjs   (or: npm test)
// Regen: node parity/ccc04_sweep_test.mjs --update

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import { STANCE } from '../src/tokens.js';
import {
  WANDERER_COUNT,
  deepFieldDust,
  echoPosition,
  planetPosition,
  wandererPosition,
} from '../src/laws.js';
import { BASE_DISTANCE, TravelRig, degToRad } from '../src/rig.js';
import { buildDemoEther } from '../src/ether.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_PATH = path.join(HERE, 'ccc04_sweep_golden.json');

// The documented protocol's shape: the measured phone, its 64x86
// sampling grid, 2 fps, and a sweep in the family of the local one
// (55 s / 83 deltas — we hold 30 s / 60 deltas).
const ANCHOR_MS = 1_800_000_000_000;
const CANVAS_WIDTH = 390;
const CANVAS_HEIGHT = 844;
const GRID_COLS = 64;
const GRID_ROWS = 86;
const SAMPLE_MS = 500;
const SAMPLE_COUNT = 61;
// The height a hiding URL bar leaves behind — the oscillation the
// document names as the one remaining jump-capable site (case 1:
// Z and C together in the telemetry HUD).
const OSCILLATED_HEIGHT = 700;
// The sweep's own bars, straight from the document: max displacement
// per 500 ms sample, and the dead-zone below which the legal twinkle
// (median 0.02 grid) may point any way it pleases.
const MAX_STEP_GRID = 0.05;
const REVERSAL_DEAD_ZONE_GRID = 0.02;
// Golden compare tolerance in grid units — far beneath any visible
// jump, above any last-ulp libm disagreement between machines.
const GOLDEN_TOLERANCE = 1e-6;

// placeCamera(sway = 0), restated — main.js is not importable headless.
function stanceCamera(rig) {
  const camera = new THREE.PerspectiveCamera(30, CANVAS_WIDTH / CANVAS_HEIGHT, 0.01, 40);
  const pitch = rig.pitch;
  const yaw = rig.yaw;
  const distance = BASE_DISTANCE / rig.zoom;
  const eyeX = rig.x - 0.5;
  const eyeZ = rig.y - 0.5;
  camera.fov = (2 * Math.atan(0.5 / (Math.min(1, camera.aspect) * BASE_DISTANCE)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.position.set(
    eyeX + distance * Math.cos(pitch) * Math.sin(yaw),
    distance * Math.sin(pitch),
    eyeZ + distance * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  camera.lookAt(eyeX, 0, eyeZ);
  camera.updateMatrixWorld(true);
  return camera;
}

// toScreen, as sky.js projects a world point to canvas pixels.
function toScreen(x, y, z, camera, out) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  out.x = (v.x + 1) * 0.5 * CANVAS_WIDTH;
  out.y = (1 - v.y) * 0.5 * CANVAS_HEIGHT;
}

// The resting rig: default eye at the heart of the ether, the oblique
// stance the proof opens on, zoom held by attach() at the phone's floor.
function restingRig() {
  const rig = new TravelRig();
  rig.pitch = degToRad(STANCE.obliquePitchDeg);
  rig.yaw = 0;
  rig.attach(CANVAS_WIDTH, CANVAS_HEIGHT);
  return rig;
}

// One capture: every light the laws place — the ether's echoes (comet
// heads included), the three planets, the four wanderers, and the
// static luminous field (deep-field dust, vestiges, resting artifacts)
// — projected through the frozen stance, each as a floating position
// in 64x86 grid units; the capture is their barycenter.
//
// Two deliberate choices, both about keeping the documented bars
// meaningful (max 0.05 grid per sample, median twinkle 0.02):
//   - Membership stays CONSTANT. The canvas sweep's barycenter rode a
//     vast mostly-static population that drowned the churn of single
//     lights entering and leaving the frame; counting only in-frame
//     lights here would re-import that churn (measured: ~1.4 grid
//     spikes of pure quantization noise) and deafen the detector.
//   - The static field is included for the same reason: without its
//     damping mass the aggregate of MOVING lights alone drifts ~0.07
//     grid per sample quite legally (comets are quick), and the
//     document's 0.05 bar would not transfer to this statistic.
// With the whole field counted, only two things move the barycenter
// fast: many lights jumping at once — a camera clap — which is exactly
// the split the CCC-04 sweep wanted to read.
const DUST_LAYERS = [deepFieldDust(0), deepFieldDust(1)];

function captureAt(ether, rig, at) {
  const camera = stanceCamera(rig);
  const screen = { x: 0, y: 0 };
  let bx = 0;
  let by = 0;
  let lights = 0;
  const see = (x, y, z) => {
    toScreen(x, y, z, camera, screen);
    bx += (screen.x / CANVAS_WIDTH) * GRID_COLS;
    by += (screen.y / CANVAS_HEIGHT) * GRID_ROWS;
    lights += 1;
  };
  for (const echo of ether.echoes) {
    const p = echoPosition(echo, at);
    see(p.x, 0, p.y);
  }
  for (let index = 0; index < 3; index += 1) {
    const p = planetPosition(index, at);
    see(p.x, 0, p.y);
  }
  for (let index = 0; index < WANDERER_COUNT; index += 1) {
    const p = wandererPosition(index, at);
    see(p.x, 0, p.y);
  }
  for (const layer of DUST_LAYERS) {
    for (const mote of layer) see(mote.x, mote.elevation, mote.y);
  }
  for (const vestige of ether.vestiges) see(vestige.at.x, 0, vestige.at.y);
  for (const artifact of ether.artifacts) see(artifact.at.x, 0, artifact.at.y);
  assert.ok(lights > 0, 'the resting sky is never empty of light');
  return { bx: bx / lights, by: by / lights, lights };
}

function runSweep(onSample) {
  const ether = buildDemoEther(ANCHOR_MS);
  const rig = restingRig();
  const samples = [];
  for (let k = 0; k < SAMPLE_COUNT; k += 1) {
    if (onSample !== undefined) onSample(rig, k);
    samples.push(captureAt(ether, rig, ANCHOR_MS + k * SAMPLE_MS));
  }
  return { ether, rig, samples };
}

function maxStep(samples) {
  let worst = 0;
  for (let k = 1; k < samples.length; k += 1) {
    const dx = samples[k].bx - samples[k - 1].bx;
    const dy = samples[k].by - samples[k - 1].by;
    worst = Math.max(worst, Math.hypot(dx, dy));
  }
  return worst;
}

// A reversal is two consecutive displacements that both clear the
// twinkle dead-zone yet point against each other (dot < 0).
function reversalCount(samples) {
  let count = 0;
  for (let k = 2; k < samples.length; k += 1) {
    const d1x = samples[k - 1].bx - samples[k - 2].bx;
    const d1y = samples[k - 1].by - samples[k - 2].by;
    const d2x = samples[k].bx - samples[k - 1].bx;
    const d2y = samples[k].by - samples[k - 1].by;
    if (Math.hypot(d1x, d1y) <= REVERSAL_DEAD_ZONE_GRID) continue;
    if (Math.hypot(d2x, d2y) <= REVERSAL_DEAD_ZONE_GRID) continue;
    if (d1x * d2x + d1y * d2y < 0) count += 1;
  }
  return count;
}

function readGolden() {
  return JSON.parse(readFileSync(GOLDEN_PATH, 'utf8'));
}

function goldenHeader() {
  return {
    protocol: 'CCC-04 sweep — docs/ANIMATION_SWEEP_CCC-04.md (2 fps, luminous barycenter, 64x86 grid)',
    anchorMs: ANCHOR_MS,
    canvas: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
    grid: { cols: GRID_COLS, rows: GRID_ROWS },
    sampleMs: SAMPLE_MS,
    sampleCount: SAMPLE_COUNT,
  };
}

if (process.argv.includes('--update')) {
  const { samples } = runSweep();
  const golden = { ...goldenHeader(), samples };
  writeFileSync(GOLDEN_PATH, `${JSON.stringify(golden, null, 2)}\n`);
  console.log(
    `ccc04: ${samples.length} golden captures rewritten — the sweep invariants ` +
      `are re-judged on them at every run (max step ${maxStep(samples).toExponential(2)} grid, ` +
      `${reversalCount(samples)} reversal(s))`,
  );
} else {
  const golden = readGolden();

  test('Balayage CCC-04 — le ciel au repos, caméra figée sur captures golden', async (t) => {
    // The protocol's own metadata is pinned too: a golden from another
    // canvas, grid or cadence must not be silently replayed.
    await t.test('les méta-données du protocole correspondent au golden', () => {
      const header = goldenHeader();
      for (const key of Object.keys(header)) {
        assert.deepEqual(golden[key], header[key], `golden field "${key}" drifted`);
      }
      assert.equal(golden.samples.length, SAMPLE_COUNT, 'golden sample count');
    });

    await t.test('les captures recalculées collent aux frames golden', () => {
      const { samples } = runSweep();
      assert.equal(samples.length, golden.samples.length);
      for (let k = 0; k < samples.length; k += 1) {
        const mine = samples[k];
        const pin = golden.samples[k];
        assert.ok(
          Math.abs(mine.bx - pin.bx) <= GOLDEN_TOLERANCE &&
            Math.abs(mine.by - pin.by) <= GOLDEN_TOLERANCE,
          `sample ${k}: barycenter (${mine.bx.toFixed(6)}, ${mine.by.toFixed(6)}) ` +
            `drifted from the golden (${pin.bx.toFixed(6)}, ${pin.by.toFixed(6)}) — ` +
            'if the sky changed on purpose, regenerate with `node parity/ccc04_sweep_test.mjs --update`',
        );
        assert.equal(mine.lights, pin.lights, `sample ${k}: the luminous population changed`);
      }
    });

    await t.test('aucun pic : le pas par 500 ms reste sous la barre du balayage', () => {
      const step = maxStep(golden.samples);
      assert.ok(
        step <= MAX_STEP_GRID,
        `displacement spike: ${step.toFixed(4)} grid per 500 ms sample (bar: ${MAX_STEP_GRID})`,
      );
    });

    await t.test('aucun renversement de direction au-delà du scintillement légal', () => {
      const reversals = reversalCount(golden.samples);
      assert.equal(reversals, 0, `${reversals} direction reversal(s) between consecutive samples`);
    });

    await t.test('la caméra reste rigoureusement figée pendant tout le balayage', () => {
      const { rig } = runSweep();
      const frozen = { x: rig.x, y: rig.y, zoom: rig.zoom, pitch: rig.pitch, yaw: rig.yaw };
      // attach() is what resize() calls; the resting eye must survive it.
      rig.attach(CANVAS_WIDTH, CANVAS_HEIGHT);
      assert.equal(rig.x, frozen.x, 'the eye drifted at rest');
      assert.equal(rig.y, frozen.y, 'the eye drifted at rest');
      assert.equal(rig.zoom, frozen.zoom, 'the zoom drifted at rest');
      assert.equal(rig.pitch, frozen.pitch, 'the stance tilted at rest');
      assert.equal(rig.yaw, frozen.yaw, 'the stance turned at rest');
      // The frozen camera projects a fixed probe identically every time.
      const probe = planetPosition(0, ANCHOR_MS);
      const screen = { x: 0, y: 0 };
      toScreen(probe.x - 0.5, 0, probe.y - 0.5, stanceCamera(rig), screen);
      for (let k = 0; k < SAMPLE_COUNT; k += 1) {
        const again = { x: 0, y: 0 };
        toScreen(probe.x - 0.5, 0, probe.y - 0.5, stanceCamera(rig), again);
        assert.equal(again.x, screen.x, 'the frozen stance re-projects differently');
        assert.equal(again.y, screen.y, 'the frozen stance re-projects differently');
      }
    });

    await t.test("le viewport peut osciller (barre d'URL) sans que la stance ne claque", () => {
      // The document's remaining jump-capable site: attach() re-clamps
      // zoom and eye on every viewport change. At rest — eye at the
      // heart, zoom at the floor — the oscillation must be a no-op.
      // (The travelling eye near a wall stays a question for the HUD
      // on Hugo's phone, as the document says; this pins the rest.)
      const reference = restingRig();
      const frozen = { x: reference.x, y: reference.y, zoom: reference.zoom };
      runSweep((oscillating, k) => {
        oscillating.attach(CANVAS_WIDTH, k % 2 === 0 ? CANVAS_HEIGHT : OSCILLATED_HEIGHT);
        assert.equal(oscillating.x, frozen.x, `sample ${k}: the URL-bar oscillation clapped the eye (x)`);
        assert.equal(oscillating.y, frozen.y, `sample ${k}: the URL-bar oscillation clapped the eye (y)`);
        assert.equal(
          oscillating.zoom,
          frozen.zoom,
          `sample ${k}: the URL-bar oscillation clapped the zoom`,
        );
      });
    });
  });
}
