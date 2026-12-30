// LA BRAISE — the ballot (braise_ballot.dart, V3.60).
//
// The local memories that travel with an anonymous passage: the
// threshold flag, the stats, the one-time guide veils, and the living
// salon anchors (the door keys this body still holds). NEVER the sealed
// echoes (no text, and no way to aim at one's own drifting stars),
// NEVER the read scars — scars belong to the body that earned them. Nor
// the memory of artifacts: the reliquaire holds texts, past the QR's
// ceiling (PORT_WEB_V4, dérive 6 / S9).
//
// The ballot never touches the wire: it rides inside the passage link's
// `#fragment`, sealed under a key derived from the passage key itself
// (HKDF-SHA256 → AES-256-GCM via the Ether Seal, pack.ts). The server
// sees nothing — not the anchors, not the stats, not even the fact that
// a ballot exists.

import { emptyStats, type UserStats } from '../stats/stats';
import { anchorFromJson, anchorToJson, type SalonAnchor } from './anchor';

export interface BraiseBallot {
  readonly onboarded: boolean;
  readonly stats: UserStats;
  readonly freqGuideSeen: boolean;
  readonly corpseGuideSeen: boolean;
  readonly eyeGuideSeen: boolean;
  // Living salon doors this body still holds — at most eight
  // (travellingAnchors), oldest first, so the link stays a link.
  readonly anchors: readonly SalonAnchor[];
}

export function ballotToJson(ballot: BraiseBallot): Record<string, unknown> {
  return {
    onboarded: ballot.onboarded,
    stats: ballot.stats,
    freqGuideSeen: ballot.freqGuideSeen,
    corpseGuideSeen: ballot.corpseGuideSeen,
    eyeGuideSeen: ballot.eyeGuideSeen,
    anchors: ballot.anchors.map(anchorToJson),
  };
}

// UserStats.fromJson as the ballot reads it: a missing count is zero, a
// missing date is none — and anything else (a fraction, a word) throws,
// as the product's `as int?` did: the whole ballot is then a forgotten
// memory, never a broken passage. Unknown keys are ignored — by the
// Dart, and here: only the fifteen the ledger knows are read.
function unreadable(): never {
  throw new Error('a ballot that does not read');
}

function countOf(row: Record<string, unknown>, key: keyof UserStats): number {
  const value = row[key];
  if (value === undefined || value === null) return 0;
  if (typeof value !== 'number' || !Number.isInteger(value)) return unreadable();
  return value;
}

function dateOf(row: Record<string, unknown>, key: 'lastEchoSentAt' | 'lastVisitAt'): string | null {
  const value = row[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return unreadable();
  return value;
}

function statsOf(json: unknown): UserStats {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return unreadable();
  const row = json as Record<string, unknown>;
  return {
    totalEchosSent: countOf(row, 'totalEchosSent'),
    totalReceptionsReceived: countOf(row, 'totalReceptionsReceived'),
    totalTracesLeft: countOf(row, 'totalTracesLeft'),
    lastEchoSentAt: dateOf(row, 'lastEchoSentAt'),
    readCount: countOf(row, 'readCount'),
    stardust: countOf(row, 'stardust'),
    seenReceptions: countOf(row, 'seenReceptions'),
    constellationsTouched: countOf(row, 'constellationsTouched'),
    seenConstellations: countOf(row, 'seenConstellations'),
    lastVisitAt: dateOf(row, 'lastVisitAt'),
    reboundCount: countOf(row, 'reboundCount'),
    reportsFiled: countOf(row, 'reportsFiled'),
    wavesPlayed: countOf(row, 'wavesPlayed'),
    wavesJoined: countOf(row, 'wavesJoined'),
    answersHeld: countOf(row, 'answersHeld'),
  };
}

/**
 * Tolerant by contract: a ballot is a memory, not a covenant — a
 * missing field is a forgotten one, never a broken passage. A field of
 * the wrong kind is another matter: it throws, and the caller (the
 * unpacking) mourns the whole ballot.
 */
export function ballotFromJson(json: unknown): BraiseBallot {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return unreadable();
  const row = json as Record<string, unknown>;
  const flag = (key: string): boolean => {
    const value = row[key];
    if (value === undefined || value === null) return false;
    if (typeof value !== 'boolean') return unreadable();
    return value;
  };
  const anchors = row.anchors === undefined || row.anchors === null ? [] : row.anchors;
  if (!Array.isArray(anchors)) return unreadable();
  return {
    onboarded: flag('onboarded'),
    stats: row.stats === undefined || row.stats === null ? emptyStats() : statsOf(row.stats),
    freqGuideSeen: flag('freqGuideSeen'),
    corpseGuideSeen: flag('corpseGuideSeen'),
    eyeGuideSeen: flag('eyeGuideSeen'),
    anchors: anchors.map(anchorFromJson),
  };
}
