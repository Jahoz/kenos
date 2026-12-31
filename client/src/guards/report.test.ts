// The reports (echo_repository.dart, EchoReportReason;
// artifact_reports.sql): the reader's quiet civic gesture — flagged
// without a name and without a text. Four fixed reasons, one per hand;
// the demo ether remembers one report per hand.
import { describe, expect, it } from 'vitest';
import { createSpeaker } from '../voice/voice';
import { createReportLedger, REPORT_REASONS, REPORT_WORDS, reportReasons, reportWords } from './report';

describe('the report\'s reasons', () => {
  it('four reasons, in the product\'s order, each a wire code', () => {
    expect(REPORT_REASONS.map((reason) => reason.value)).toEqual(['INAPPROPRIATE', 'SPAM', 'DANGER', 'OTHER']);
    for (const reason of REPORT_REASONS) expect(reason.value).toMatch(/^[A-Z]+$/);
  });

  it('the French labels without a speaker', () => {
    expect(REPORT_REASONS.map((reason) => reason.label)).toEqual(['Contenu inapproprié', 'Spam', 'Danger immédiat', 'Autre motif']);
  });

  it('the reasons as doors, labelled for the speaker — the codes never move', () => {
    const english = reportReasons(createSpeaker(['en-US']));
    expect(english.map((reason) => reason.label)).toEqual(['INAPPROPRIATE CONTENT', 'SPAM', 'IMMEDIATE DANGER', 'ANOTHER REASON']);
    expect(english.map((reason) => reason.value)).toEqual(REPORT_REASONS.map((reason) => reason.value));
  });
});

describe('the report\'s words', () => {
  it('French without a speaker — the echo and the closed poem', () => {
    const words = reportWords();
    expect(words).toBe(REPORT_WORDS);
    expect(words.echoTitle).toBe('SIGNALER L\'ÉCHO');
    expect(words.echoFiled).toBe('SIGNALEMENT TRANSMIS.');
    expect(words.echoAlready).toBe('CET ÉCHO A DÉJÀ ÉTÉ SIGNALÉ.');
    expect(words.poemTitle).toBe('SIGNALER CE POÈME');
    expect(words.poemBody).toBe('Le gardien lira le poème, jamais ton nom.\nChoisis ce qui demande son œil.');
    expect(words.poemFiled).toBe('SIGNALEMENT TRANSMIS AU GARDIEN.');
    expect(words.poemAlready).toBe('TU AS DÉJÀ SIGNALÉ CE POÈME.');
    expect(words.cancel).toBe('Annuler');
  });

  it('the words cross in the speaker\'s tongue', () => {
    const words = reportWords(createSpeaker(['en-AU']));
    expect(words.echoTitle).toBe('REPORT THE ECHO');
    expect(words.echoFiled).toBe('REPORT FILED.');
    expect(words.poemDoor).toBe('REPORT THIS POEM');
    expect(words.cancel).toBe('CANCEL');
  });
});

describe('the demo ether\'s memory of reports', () => {
  it('one report per hand — the first is recorded, the next is not', () => {
    const ledger = createReportLedger();
    expect(ledger.has('echo-1')).toBe(false);
    expect(ledger.file('echo-1')).toBe(true);
    expect(ledger.has('echo-1')).toBe(true);
    expect(ledger.file('echo-1')).toBe(false);
    // Another echo, another hand's right.
    expect(ledger.file('echo-2')).toBe(true);
  });
});
