import { describe, expect, it } from 'vitest';
import {
  censusKinds,
  censusThemes,
  driftingOf,
  driftLabel,
  handsLabel,
  isSilent,
  LEDGER_MEASURES,
  libraryFromJson,
  metricsFromJson,
  motifLabel,
  moonAgainstMoon,
  moonLine,
  proposalsFromJson,
  rateLabel,
  reportLine,
  reportsFromJson,
  shardKindLabel,
  sowResultFromJson,
  SPECTRUM_MEASURES,
  windowed,
  windowSum,
  type DailyPoint,
} from './metrics';

const DAY_MS = 24 * 3600 * 1000;

function day(stamp: string, patch: Partial<DailyPoint> = {}): DailyPoint {
  return {
    day: stamp,
    launched: 0,
    consumed: 0,
    rebound: 0,
    traces: 0,
    reports: 0,
    corpsesSeeded: 0,
    corpsesClosed: 0,
    lines: 0,
    newUsers: 0,
    activeReaders: 0,
    salonsSeeded: 0,
    corpsesReported: 0,
    corpsesRetracted: 0,
    vestigesPublished: 0,
    braisesPassed: 0,
    ...patch,
  };
}

// The Dart's own fake sky (test/observatory_gate_test.dart): thirty days
// of gentle counts, a live state, two sectors.
function fakeMetrics(silent = false) {
  const series = Array.from({ length: 30 }, (_, i) =>
    day(`2026-09-${String((i % 28) + 1).padStart(2, '0')}`, silent ? {} : { launched: 10 + (i % 7), consumed: 8 + (i % 5), rebound: 2, traces: 3, corpsesSeeded: 2, corpsesClosed: 1, lines: 9, newUsers: 5, activeReaders: 6 }),
  );
  return {
    series,
    live: {
      echoesDrifting: silent ? 0 : 87,
      usersTotal: 412,
      constellationsOpen: 14,
      constellationsClosed: 26,
      salonsOpen: 0,
      vestigesLive: 29,
      vestigeProposalsPending: 0,
      reportsOpen: 3,
      constellationReportsOpen: 0,
      braisesPending: 0,
    },
    sectors: [
      { x: 3, y: 4, count: 18 },
      { x: 5, y: 2, count: 7 },
    ],
    derived: { medianDriftSeconds: 3842, traceRate: 0.27, reboundRate: 0.14 },
    census: { fresh: 0, week: 0, ancient: 0, mediaKinds: {}, themes: {} },
  };
}

describe('the Observatory reads the ether', () => {
  it('parses the five keys of admin_fetch_metrics — shapes and counts, never a text', () => {
    const metrics = metricsFromJson({
      series: [{ day: '2026-12-30', echoes_launched: 12, echoes_consumed: 9, echoes_rebound: 1, traces_left: 2, reports_filed: 0, corpses_seeded: 3, corpses_closed: 1, lines_contributed: 9, new_users: 5, active_readers: 6, salons_seeded: 1, corpses_reported: 2, corpses_retracted: 0, vestiges_published: 1, braises_passed: 0, text: 'never read' }],
      live: { echoes_drifting: 2, users_total: 55, constellations_open: 0, constellations_closed: 3, salons_open: 0, vestiges_live: 32, vestige_proposals_pending: 0, reports_open: 0, constellation_reports_open: 3, braises_pending: 0 },
      sectors: [
        [3, 4, 18],
        [-1, 2, 7],
      ],
      derived: { median_drift_seconds: 3842.7, trace_rate_30d: 0.267, rebound_rate_30d: null },
      census: { echo_ages: { fresh: 1, week: 0, ancient: 1 }, media_kinds: { TEXT: 2 }, themes: { TEAL: 1, INDIGO: 1 } },
    });
    expect(metrics.series).toHaveLength(1);
    expect(metrics.series[0]).toEqual({
      day: '2026-12-30',
      launched: 12,
      consumed: 9,
      rebound: 1,
      traces: 2,
      reports: 0,
      corpsesSeeded: 3,
      corpsesClosed: 1,
      lines: 9,
      newUsers: 5,
      activeReaders: 6,
      salonsSeeded: 1,
      corpsesReported: 2,
      corpsesRetracted: 0,
      vestigesPublished: 1,
      braisesPassed: 0,
    });
    expect(metrics.live).toEqual({ echoesDrifting: 2, usersTotal: 55, constellationsOpen: 0, constellationsClosed: 3, salonsOpen: 0, vestigesLive: 32, vestigeProposalsPending: 0, reportsOpen: 0, constellationReportsOpen: 3, braisesPending: 0 });
    expect(metrics.sectors).toEqual([
      { x: 3, y: 4, count: 18 },
      { x: -1, y: 2, count: 7 },
    ]);
    expect(metrics.derived).toEqual({ medianDriftSeconds: 3842, traceRate: 0.267, reboundRate: null });
    expect(metrics.census).toEqual({ fresh: 1, week: 0, ancient: 1, mediaKinds: { TEXT: 2 }, themes: { TEAL: 1, INDIGO: 1 } });
  });

  it('reads an absent key as an empty sky, never as an error', () => {
    for (const raw of [null, undefined, 'nope', 7, []]) {
      const metrics = metricsFromJson(raw);
      expect(metrics.series).toEqual([]);
      expect(driftingOf(metrics.census)).toBe(0);
      expect(metrics.live.echoesDrifting).toBe(0);
      expect(metrics.derived.medianDriftSeconds).toBeNull();
    }
    // The Dart's own test: an absent census is an empty sky.
    expect(metricsFromJson({}).census.mediaKinds).toEqual({});
  });

  it('reads a counter that is not a number as zero — the Dart’s _int', () => {
    const metrics = metricsFromJson({ series: [{ day: '2026-12-30', echoes_launched: 'twelve', echoes_consumed: 9.9, echoes_rebound: true }], live: { users_total: '55', vestiges_live: 32.7 } });
    expect(metrics.series[0]?.launched).toBe(0);
    expect(metrics.series[0]?.consumed).toBe(9);
    expect(metrics.series[0]?.rebound).toBe(0);
    expect(metrics.live.usersTotal).toBe(0);
    expect(metrics.live.vestigesLive).toBe(32);
  });

  it('keeps a silent sky silent until something resonates — a reported artifact breaks the silence', () => {
    expect(isSilent(metricsFromJson({}))).toBe(true);
    expect(isSilent(fakeMetrics(true))).toBe(true);
    expect(isSilent(fakeMetrics())).toBe(false);
    const flagged = fakeMetrics(true);
    flagged.live.constellationReportsOpen = 1;
    expect(isSilent(flagged)).toBe(false);
  });
});

describe('the spectrum’s window', () => {
  const ninety = Array.from({ length: 90 }, (_, i) => day(`d${String(i).padStart(2, '0')}`, { launched: i + 1 }));

  it('keeps the last 7, 30 and 90 days of a ninety-day sky', () => {
    expect(windowed(ninety, 7).map((point) => point.day)).toEqual(['d83', 'd84', 'd85', 'd86', 'd87', 'd88', 'd89']);
    expect(windowed(ninety, 30)).toHaveLength(30);
    expect(windowed(ninety, 30)[0]?.day).toBe('d60');
    expect(windowed(ninety, 90)).toBe(ninety);
  });

  it('shows a shorter sky whole, whatever the window asks', () => {
    const sixty = ninety.slice(0, 60);
    expect(windowed(sixty, 90)).toBe(sixty);
    expect(windowed([], 30)).toEqual([]);
    expect(windowed(ninety, 30)[29]?.launched).toBe(90);
  });

  it('sums the seven measures of the window', () => {
    const series = [day('a', { reports: 1, lines: 9, salonsSeeded: 1, corpsesReported: 2, corpsesRetracted: 0, vestigesPublished: 1, braisesPassed: 0 }), day('b', { lines: 9 })];
    expect(SPECTRUM_MEASURES.map((measure) => windowSum(series, measure.field))).toEqual([1, 18, 1, 2, 0, 1, 0]);
  });
});

describe('the moon against the moon', () => {
  // The Dart's own fixture: the older moon sows 100 echoes a day, the
  // younger 200 — every comparison reads as +100 %.
  const twoMoons = Array.from({ length: 60 }, (_, i) =>
    day(`2026-0${i < 28 ? 7 : 8}-${String((i % 28) + 1).padStart(2, '0')}`, { launched: i < 30 ? 100 : 200, consumed: i < 30 ? 50 : 100, lines: 9, newUsers: 5 }),
  );

  it('faces its past self when two moons of sky exist — sums and deltas, never a name', () => {
    const rows = moonAgainstMoon(twoMoons);
    expect(rows?.map((row) => [row.label, row.line])).toEqual([
      ['ÉCHOS SEMÉS', '3000 → 6000 · +100 %'],
      ['ÉCHOS LUS', '1500 → 3000 · +100 %'],
      ['LIGNES OFFERTES', '270 → 270 · +0 %'],
      ['NAISSANCES', '150 → 150 · +0 %'],
    ]);
  });

  it('stays silent on one moon of sky', () => {
    expect(moonAgainstMoon(twoMoons.slice(30))).toBeNull();
    expect(moonAgainstMoon([])).toBeNull();
  });

  it('stays silent when both windows are empty — the ether always answers ninety days of zeros', () => {
    const empty = Array.from({ length: 90 }, (_, i) => day(`d${i}`));
    expect(moonAgainstMoon(empty)).toBeNull();
    // One inhabited window is enough to speak.
    empty[80] = day('d80', { newUsers: 1 });
    expect(moonAgainstMoon(empty)).not.toBeNull();
  });

  it('says a dash against a silent past, and signs the delta', () => {
    expect(moonLine(0, 5)).toBe('0 → 5 · —');
    expect(moonLine(200, 100)).toBe('200 → 100 · -50 %');
    expect(moonLine(3, 4)).toBe('3 → 4 · +33 %');
    expect(moonLine(7, 7)).toBe('7 → 7 · +0 %');
  });
});

describe('the words of the shapes', () => {
  it('wear their units — the drift and the rates', () => {
    expect(driftLabel(null)).toBe('—');
    expect(driftLabel(45)).toBe('45 s');
    expect(driftLabel(600)).toBe('10 min');
    expect(driftLabel(7200)).toBe('2 h');
    expect(driftLabel(200000)).toBe('2 j');
    expect(rateLabel(null)).toBe('—');
    expect(rateLabel(0.27)).toBe('27 %');
  });

  it('name a reported artifact by its motif, its hands, what it is, its moon and its age', () => {
    const now = Date.parse('2026-12-30T12:00:00Z');
    const [report] = reportsFromJson([
      {
        constellation_id: '549f7493-f107-48ce-88b3-27c6f9a88bb5',
        report_count: 3,
        latest_reason: 'INAPPROPRIATE',
        kind: 'POEM',
        is_curated: false,
        seed_x: 0.28,
        seed_y: 0.51,
        moon_days_left: 24,
        latest_reported_at: new Date(now - 3 * 3600 * 1000).toISOString(),
        text: 'never read',
        curated_by: 'never read',
      },
    ]);
    expect(report).toBeDefined();
    expect(`${motifLabel(report?.latestReason ?? '')} · ${handsLabel(report?.reportCount ?? 0)}`).toBe('CONTENU INAPPROPRIÉ · 3 MAINS');
    expect(reportLine(report!, now)).toBe("POÈME D'ÉTRANGERS · LUNE : 24 J · IL Y A 3 H");
    expect(report?.seedX).toBe(0.28);
    expect(report?.isCurated).toBe(false);
    // The other words.
    expect(motifLabel('DANGER')).toBe('DANGER IMMÉDIAT');
    expect(motifLabel('OTHER')).toBe('AUTRE MOTIF');
    expect(motifLabel('WHAT')).toBe('WHAT');
    expect(handsLabel(1)).toBe('UNE MAIN');
    expect(reportLine({ constellationId: 'x', reportCount: 1, latestReason: 'OTHER', kind: 'MELODY', isCurated: true, seedX: 0.5, seedY: 0.5, moonDaysLeft: 11, latestReportedAt: now - 2 * DAY_MS }, now)).toBe('CHANSON CURATÉ · LUNE : 11 J · IL Y A 2 J');
    expect(reportLine({ constellationId: 'x', reportCount: 1, latestReason: 'OTHER', kind: 'MELODY', isCurated: true, seedX: 0.5, seedY: 0.5, moonDaysLeft: 30, latestReportedAt: now - 5 * 60000 }, now)).toBe('CHANSON CURATÉ · LUNE : 30 J · IL Y A 5 MIN');
    // Under two minutes, it is the instant (the Dart's inMinutes < 2).
    expect(reportLine({ constellationId: 'x', reportCount: 1, latestReason: 'OTHER', kind: 'MELODY', isCurated: true, seedX: 0.5, seedY: 0.5, moonDaysLeft: 30, latestReportedAt: now - 90000 }, now)).toBe('CHANSON CURATÉ · LUNE : 30 J · À L\'INSTANT');
  });

  it('say no moon for an open ring', () => {
    const [open, closed] = reportsFromJson([
      { constellation_id: 'a', report_count: 1, kind: 'POEM', closed_at: null, moon_days_left: null },
      { constellation_id: 'b', report_count: 1, kind: 'POEM', moon_days_left: 0 },
    ]);
    expect(open?.moonDaysLeft).toBeNull();
    expect(reportLine(open!, 0)).toBe("POÈME D'ÉTRANGERS");
    expect(closed?.moonDaysLeft).toBe(0);
    expect(reportLine(closed!, 0)).toBe("POÈME D'ÉTRANGERS · LUNE : 0 J");
  });

  it('drop a row without an id, and read the sower’s shelves with suspicion', () => {
    expect(reportsFromJson([{ report_count: 3 }, { constellation_id: 'ok' }])).toHaveLength(1);
    expect(proposalsFromJson([{ id: 'p1', kind: 'haiku', text: 't', source: 's', theme: 'th', proposed_at: '2026-12-30 08:12' }, { text: 'no id' }, { id: 'p2' }])).toEqual([
      { id: 'p1', kind: 'haiku', text: 't', source: 's', theme: 'th', proposedAt: '2026-12-30 08:12' },
      { id: 'p2', kind: 'fact', text: '', source: '', theme: '', proposedAt: '' },
    ]);
    expect(libraryFromJson([{ id: 'v1', kind: 'fact', text: 't', source: 's', live: false, created_on: '2026-09-03' }, { id: 'v2', live: true }])).toEqual([
      { id: 'v1', kind: 'fact', text: 't', source: 's', live: false, createdOn: '2026-09-03' },
      { id: 'v2', kind: 'fact', text: '', source: '', live: true, createdOn: '' },
    ]);
    expect(shardKindLabel('etymology')).toBe('ÉTYMOLOGIE');
    expect(shardKindLabel('haiku')).toBe('HAÏKU');
    expect(shardKindLabel('something')).toBe('ÉCLAT');
  });

  it('parse the census — the ages, the kinds by count, the themes in their colours', () => {
    const raw = { echo_ages: { fresh: 3, week: 2, ancient: 1 }, media_kinds: { TEXT: 4, SONG: 2, IMAGE: 0 }, themes: { TEAL: 3, INDIGO: 2, LUMEN: 1 } };
    const census = metricsFromJson({ census: raw }).census;
    expect(census.fresh).toBe(3);
    expect(driftingOf(census)).toBe(6);
    expect(censusKinds(census).map((entry) => [entry.label, entry.count])).toEqual([
      ['TEXTES', 4],
      ['CHANSONS', 2],
    ]);
    expect(censusKinds(metricsFromJson({ census: { media_kinds: { WHAT: 2 } } }).census)[0]?.label).toBe('WHAT');
    expect(censusThemes(census).map((entry) => [entry.theme.wire, entry.count])).toEqual([
      ['TEAL', 3],
      ['INDIGO', 2],
      ['LUMEN', 1],
    ]);
    expect(censusThemes(metricsFromJson({ census: { themes: { INDIGO: 0, LUMEN: 2 } } }).census).map((entry) => entry.theme.wire)).toEqual(['LUMEN']);
  });

  it('read the Edge’s answer — a refusal with its reason, a success with its verified count', () => {
    expect(sowResultFromJson({ sown: 0, reason: 'unconfigured', detail: 'unconfigured' })).toEqual({ sown: 0, generated: 0, reason: 'unconfigured', detail: 'unconfigured', verified: false });
    expect(sowResultFromJson({ sown: 3, generated: 5, verified: 2 }).verified).toBe(true);
    expect(sowResultFromJson({ sown: 3, generated: 5 }).verified).toBe(false);
    expect(sowResultFromJson({ sown: 3, generated: 5, verified: 0 }).verified).toBe(false);
    expect(sowResultFromJson(null)).toEqual({ sown: 0, generated: 0, reason: 'rpc', detail: null, verified: false });
    expect(sowResultFromJson({ sown: 2, reason: '' }).reason).toBeNull();
    expect(sowResultFromJson({ sown: 2, detail: '   ' }).detail).toBeNull();
  });
});

describe('L’ÉTAT DU CIEL', () => {
  it('shows ten cards — the Dart’s eight, the salons and the pending shards', () => {
    expect(LEDGER_MEASURES.map((measure) => measure.label)).toEqual([
      'Échos à la dérive',
      'Voyageurs',
      'Anneaux ouverts',
      'Poèmes achevés',
      'Vestiges vivants',
      'Signalements',
      "Signalements d'artefacts",
      'Braises en main',
      'Salons ouverts',
      'Éclats en attente',
    ]);
  });

  it('counts reports, never artifacts — and never says « dix minutes »', () => {
    const words = LEDGER_MEASURES.map((measure) => measure.label).join(' ');
    expect(words).not.toContain('Artefacts signalés');
    expect(words).not.toContain('dix minutes');
    expect(SPECTRUM_MEASURES).toHaveLength(7);
    expect(new Set(SPECTRUM_MEASURES.map((measure) => measure.field)).size).toBe(7);
  });
});
