import { describe, expect, it } from 'vitest';
import { createSpeaker, resolveVoice } from './voice';

describe('the voice', () => {
  it('French is canonical', () => {
    expect(resolveVoice([])).toBe('french');
    expect(resolveVoice(['fr-FR'])).toBe('french');
    expect(resolveVoice(['de-DE', 'fr-FR'])).toBe('french');
    expect(createSpeaker(['fr']).pick('Renoncer', 'Renounce')).toBe('Renoncer');
  });

  it('English for an English platform — anywhere in the list, whatever the region', () => {
    expect(resolveVoice(['en'])).toBe('english');
    expect(resolveVoice(['en-US'])).toBe('english');
    expect(resolveVoice(['fr-FR', 'en-GB'])).toBe('english');
    expect(resolveVoice(['EN-au'])).toBe('english');
    const speaker = createSpeaker(['en-US']);
    expect(speaker.isEnglish).toBe(true);
    expect(speaker.pick('Renoncer', 'Renounce')).toBe('Renounce');
  });

  it('never mistakes a neighbour for English', () => {
    expect(resolveVoice(['nl-NL', 'sv-SE', 'eo'])).toBe('french');
  });
});
