// The PII guard (pii_guard.dart): the author's last quiet look before the
// seal — a phone number or an email about to drift in clear. Pure regex,
// zero network, WARN never block; over-matching is the safe direction
// (the warning is a question, not a gate). Pinned on the Dart's examples.
import { describe, expect, it } from 'vitest';
import { createSpeaker } from '../voice/voice';
import { carriesIdentity, PII_WARNING, piiWarning } from './care';

describe('the PII guard', () => {
  it('a French number is seen — ten digits, separators free, mobile or landline', () => {
    expect(carriesIdentity('appelle moi au 0683077484')).toBe(true);
    expect(carriesIdentity('appelle moi au 06 83 07 74 84')).toBe(true);
    expect(carriesIdentity('appelle moi au +33683077484')).toBe(true);
    expect(carriesIdentity('appelle moi au 0033 6 83 07 74 84')).toBe(true);
    expect(carriesIdentity('appelle moi au 06.83.07.74.84')).toBe(true);
    expect(carriesIdentity('le fixe 03 20 10 20 30')).toBe(true);
  });

  it('another country\'s number is seen — a leading + and eight digits at least', () => {
    expect(carriesIdentity('call me at +1 (415) 555 2671')).toBe(true);
    expect(carriesIdentity('call me at +100 %')).toBe(false);
  });

  it('an address is seen', () => {
    expect(carriesIdentity('écris moi : quelqu.un+moi@example.co.uk')).toBe(true);
  });

  it('a time, a date, a help line and a percentage carry no identity', () => {
    expect(carriesIdentity('on se voit à 20 h, vers 2030')).toBe(false);
    expect(carriesIdentity('le 15 en urgence, le 119 pour elle')).toBe(false);
    expect(carriesIdentity('0 800 05 123 4 — la ligne qui écoute')).toBe(false);
    expect(carriesIdentity('ça fait 100 % de mon temps')).toBe(false);
    expect(carriesIdentity('aucun contact, juste cette pensée')).toBe(false);
  });
});

describe('the anonymity warning', () => {
  it('French without a speaker — the contract named, the choice left to the author', () => {
    const french = piiWarning();
    expect(french.title).toBe('TON ANONYMAT EST LE CONTRAT');
    expect(french.confirm).toBe('Laisser quand même');
    expect(french.mirrorBody).toBe(PII_WARNING.mirrorBody);
    expect(french.mirrorBody).toContain('Un seul inconnu les lira — mais il suffit : l\'anonymat, lui, ne revient pas.');
    expect(french.traceBody).toBe(PII_WARNING.traceBody);
  });

  it('the warning crosses in the speaker\'s tongue', () => {
    const english = piiWarning(createSpeaker(['en-US']));
    expect(english.title).toBe('YOUR ANONYMITY IS THE CONTRACT');
    expect(english.confirm).toBe('LET IT DRIFT ANYWAY');
    expect(english.mirrorBody).toContain('anonymity never comes back');
  });
});
