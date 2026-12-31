// The HUD's two lines: the breath's clock against the Dart probe, the
// headline's priority, the second line's folds.
import { describe, expect, it } from 'vitest';
import { SKY_LAW_STAMP, breathLine, clockDirection, headline, silentSegments } from './breath';
import { DART_PARITY } from '../sky/dart-parity.fixture';
import { echoPosition, planetPosition } from '../sky/laws';

describe('the breath is a clock face', () => {
  it('12 up, 3 right, clockwise — the Dart probe’s twelve directions', () => {
    const asked: readonly (readonly [number, number])[] = [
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
    ];
    asked.forEach(([dx, dy], i) => expect(clockDirection(dx, dy)).toBe(DART_PARITY.clock[i]));
  });
});

describe('the headline', () => {
  it('a signal outranks everything, and the mode steps aside', () => {
    expect(headline({ signals: 1, skyKnown: true, readable: 40 })).toBe('1 SIGNAL — KENOS');
    expect(headline({ signals: 3, skyKnown: false, readable: 0 })).toBe('3 SIGNAUX — KENOS');
  });

  it('an unknown sky says the mode, an empty sky is spoken to', () => {
    expect(headline({ signals: 0, skyKnown: false, readable: 0 })).toBe('DÉMO');
    expect(headline({ signals: 0, skyKnown: true, readable: 0 })).toBe('LE CIEL ATTEND TON ÉCHO — DÉMO');
    expect(headline({ signals: 0, skyKnown: true, readable: 120 })).toBe('120 ÉCHOS — DÉMO');
  });

  it('carries the law’s stamp', () => {
    expect(SKY_LAW_STAMP).toBe('V4');
  });
});

describe('the second line', () => {
  it('drift, place, then the law — counts only when they count', () => {
    const empty = silentSegments({ drift: '3 J 4 H', territory: 'LES JARDINS', sealed: 0, constellations: 0, vestiges: 0, breath: null });
    expect(empty).toEqual([{ text: 'DÉRIVE 3 J 4 H' }, { text: 'LES JARDINS' }, { text: 'V4' }]);
    const full = silentSegments({ drift: '12 MIN', territory: 'LE GOUFFRE', sealed: 2, constellations: 1, vestiges: 3, breath: 'SOUFFLE VERS 3 H' });
    expect(full.map((part) => part.text)).toEqual([
      'DÉRIVE 12 MIN',
      'LE GOUFFRE',
      '2 SCELLÉES',
      '1 CONSTELLATIONS',
      '3 VESTIGES',
      'SOUFFLE VERS 3 H',
      'V4',
    ]);
    expect(full.filter((part) => part.count === true).map((part) => part.text)).toEqual([
      '2 SCELLÉES',
      '1 CONSTELLATIONS',
      '3 VESTIGES',
    ]);
  });
});

describe('the breath', () => {
  const at = DART_PARITY.at;
  const eye = { x: 0.5, y: 0.5 };
  const memory = { contributedTo: () => true, isRead: () => false, isKept: () => false };

  it('a poem of these hands, closed and unread, outranks everything', () => {
    const line = breathLine({ echoes: [], rings: [{ id: 'r1', state: 'CLOSED', seed: { x: 0.5, y: 0.0 } }], memory, eye, nowMs: at, echoPosition, planetPosition });
    expect(line).toBe("UN POÈME DE TA MAIN S'EST REFERMÉ — SOUFFLE VERS 12 H");
  });

  it('a light drifting in the field silences it', () => {
    const near = { id: 'near', theme: { planetIndex: 0 }, createdAt: at, momentum: 0, isMine: false };
    // Forced positions: the law decides where a light rides; the breath only reads.
    const line = breathLine({
      echoes: [near],
      rings: [],
      memory: null,
      eye,
      nowMs: at,
      echoPosition: () => ({ x: 0.52, y: 0.5 }),
      planetPosition,
    });
    expect(line).toBeNull();
  });

  it('points at the nearest loaded light, told in hours and in A.L.', () => {
    const far = { id: 'far', theme: { planetIndex: 0 }, createdAt: at, momentum: 0, isMine: false };
    const mine = { id: 'mine', theme: { planetIndex: 0 }, createdAt: at, momentum: 0, isMine: true };
    const line = breathLine({
      echoes: [far, mine],
      rings: [],
      memory: null,
      eye,
      nowMs: at,
      echoPosition: () => ({ x: 0.5, y: 0.75 }),
      planetPosition,
    });
    expect(line).toBe('SOUFFLE VERS 6 H — 0.25 A.L.');
  });

  it('with nothing loaded, the worlds carry the lights — the nearest of the two first', () => {
    const line = breathLine({ echoes: [], rings: [], memory: null, eye, nowMs: at, echoPosition, planetPosition });
    // The Dart probe's own heavens at the same moment decide which world.
    const [lune, venus] = DART_PARITY.planets;
    const toLune = Math.hypot((lune?.[0] ?? 0) - eye.x, (lune?.[1] ?? 0) - eye.y);
    const toVenus = Math.hypot((venus?.[0] ?? 0) - eye.x, (venus?.[1] ?? 0) - eye.y);
    const nearest = toLune <= toVenus ? lune : venus;
    expect(line).toBe(`LES LUMIÈRES GRAVITENT — SOUFFLE VERS ${clockDirection((nearest?.[0] ?? 0) - eye.x, (nearest?.[1] ?? 0) - eye.y)} H`);
  });
});
