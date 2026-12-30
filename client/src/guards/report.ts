// The reports — the reader's quiet civic gesture (echo_repository.dart,
// EchoReportReason; artifact_reports.sql): what the guardian can still
// act on, flagged without a name and without a text. Moderation data
// stays minimal and classifiable: four fixed reasons, one per hand.

import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';

export type ReportReason = 'INAPPROPRIATE' | 'SPAM' | 'DANGER' | 'OTHER';

export interface ReportReasonWord {
  readonly value: ReportReason;
  readonly label: string;
}

// echo_repository.dart — the four reasons, in the product's order; the
// `value` is the wire code the ether receives.
export const REPORT_REASONS: readonly ReportReasonWord[] = Object.freeze([
  { value: 'INAPPROPRIATE', label: 'Contenu inapproprié' },
  { value: 'SPAM', label: 'Spam' },
  { value: 'DANGER', label: 'Danger immédiat' },
  { value: 'OTHER', label: 'Autre motif' },
]);

// The reasons' English (echo_repository.dart, labelEn — the first
// journey's report dialogs).
const REPORT_REASONS_EN: readonly ReportReasonWord[] = Object.freeze([
  { value: 'INAPPROPRIATE', label: 'INAPPROPRIATE CONTENT' },
  { value: 'SPAM', label: 'SPAM' },
  { value: 'DANGER', label: 'IMMEDIATE DANGER' },
  { value: 'OTHER', label: 'ANOTHER REASON' },
]);

/** The four reasons as doors, labelled for the speaker (French without one). */
export function reportReasons(speak: Speaker = FRENCH_SPEAKER): readonly ReportReasonWord[] {
  return speak.isEnglish ? REPORT_REASONS_EN : REPORT_REASONS;
}

export interface ReportWords {
  readonly echoTitle: string;
  readonly echoBody: string;
  readonly echoFiled: string;
  readonly echoAlready: string;
  readonly echoDoor: string;
  readonly poemTitle: string;
  readonly poemBody: string;
  readonly poemFiled: string;
  readonly poemAlready: string;
  readonly poemDoor: string;
  readonly sending: string;
  readonly cancel: string;
}

export const REPORT_WORDS: ReportWords = Object.freeze({
  // reveal_sheet.dart, _reportEcho: an echo.
  echoTitle: "SIGNALER L'ÉCHO",
  echoBody: 'Choisis ce qui demande notre attention.',
  echoFiled: 'SIGNALEMENT TRANSMIS.',
  echoAlready: 'CET ÉCHO A DÉJÀ ÉTÉ SIGNALÉ.',
  echoDoor: 'Signaler',
  // constellation_sheets.dart, _reportArtifact: a closed artifact. The
  // closed poem is the only user content the ether shows in clear to
  // everyone — the reader who judges it worthy of the guardian's eye.
  poemTitle: 'SIGNALER CE POÈME',
  poemBody: 'Le gardien lira le poème, jamais ton nom.\nChoisis ce qui demande son œil.',
  poemFiled: 'SIGNALEMENT TRANSMIS AU GARDIEN.',
  poemAlready: 'TU AS DÉJÀ SIGNALÉ CE POÈME.',
  poemDoor: 'Signaler ce poème',
  sending: 'Transmission…',
  cancel: 'Annuler',
});

// The words as the speaker says them (reveal_sheet.dart,
// constellation_sheets.dart) — French without a speaker.
export function reportWords(speak: Speaker = FRENCH_SPEAKER): ReportWords {
  if (!speak.isEnglish) return REPORT_WORDS;
  return Object.freeze({
    echoTitle: 'REPORT THE ECHO',
    echoBody: 'Choose what needs our attention.',
    echoFiled: 'REPORT FILED.',
    echoAlready: 'YOU ALREADY REPORTED THIS ECHO.',
    echoDoor: 'REPORT',
    poemTitle: 'REPORT THIS POEM',
    poemBody: 'The guardian will read the poem, never your name. Choose what needs their eye.',
    poemFiled: 'REPORT FILED FOR THE GUARDIAN.',
    poemAlready: 'YOU ALREADY REPORTED THIS POEM.',
    poemDoor: 'REPORT THIS POEM',
    sending: 'TRANSMITTING…',
    cancel: 'CANCEL',
  });
}

// The demo ether's memory of reports: one per hand (LocalEchoRepository,
// `_reported` — a Set's add: true the first time, false ever after).
export interface ReportLedger {
  /** Returns whether the report was recorded. */
  file(id: string): boolean;
  has(id: string): boolean;
}

export function createReportLedger(): ReportLedger {
  const filed = new Set<string>();
  return {
    file(id) {
      if (filed.has(id)) return false;
      filed.add(id);
      return true;
    },
    has(id) {
      return filed.has(id);
    },
  };
}
