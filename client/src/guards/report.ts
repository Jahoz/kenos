// The reports — the reader's quiet civic gesture (echo_repository.dart,
// EchoReportReason; artifact_reports.sql): what the guardian can still
// act on, flagged without a name and without a text. Moderation data
// stays minimal and classifiable: four fixed reasons, one per hand.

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

export const REPORT_WORDS = Object.freeze({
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
