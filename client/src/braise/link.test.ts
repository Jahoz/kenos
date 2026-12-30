import { describe, expect, it } from 'vitest';
import { forgeLink, isPassageKey, linkOrigin, parsePassage } from './link';

const KEY = '00112233445566778899aabbccddeeff';

describe('the passage link (braise_link.dart)', () => {
  it('wears the ember’s shape: the origin, the key, the ballot — behind a hash, never a server', () => {
    expect(forgeLink('https://kenos.example', KEY, 'cGacked')).toBe(`https://kenos.example/#/pass/${KEY}.cGacked`);
    expect(forgeLink('http://127.0.0.1:4325', KEY, 'AQID').includes('/pass/')).toBe(true);
  });

  it('without a known origin the key stays honest — relative, never http', () => {
    const link = forgeLink('', KEY, 'cGacked');
    expect(link).toBe(`/#/pass/${KEY}.cGacked`);
    expect(link.startsWith('http')).toBe(false);
  });

  it('reads the key and the ballot, cut at the FIRST dot', () => {
    expect(parsePassage(`${KEY}.AQID`)).toEqual({ key: KEY, ballot: 'AQID' });
    // What follows the first dot is the ballot, whole: a second dot is not
    // a URL-safe character, so the link is dead — one safe segment.
    expect(parsePassage(`${KEY}.abc.def`)).toBeNull();
  });

  it('tolerates a naked passage — the identity moves, the souvenirs do not', () => {
    expect(parsePassage(KEY)).toEqual({ key: KEY, ballot: null });
  });

  it('mourns as dead whatever does not wear the ember’s shape', () => {
    expect(parsePassage('not-hex-at-all')).toBeNull();
    expect(parsePassage('abc')).toBeNull();
    expect(parsePassage('')).toBeNull();
    // A trailing dot: an empty ballot is not a ballot.
    expect(parsePassage(`${KEY}.`)).toBeNull();
    // The fragment stays a single safe segment.
    expect(parsePassage(`${KEY}.con/tenu!interdit`)).toBeNull();
    expect(parsePassage(`${KEY}.avec+un+plus`)).toBeNull();
    expect(parsePassage(`${KEY}.avec=egal`)).toBeNull();
    // Thirty-two LOWERCASE hexals, exactly.
    expect(parsePassage(KEY.toUpperCase())).toBeNull();
    expect(parsePassage('00112233445566778899aabbccddeef')).toBeNull();
    expect(parsePassage(`${KEY}0`)).toBeNull();
    expect(parsePassage(`g${KEY.slice(1)}`)).toBeNull();
  });

  it('takes its origin where every hand-carried link does (app_link_origin.dart) — http(s) speaks, a file does not', () => {
    expect(linkOrigin({ protocol: 'https:', origin: 'https://kenos.example' })).toBe('https://kenos.example');
    expect(linkOrigin({ protocol: 'http:', origin: 'http://127.0.0.1:4325' })).toBe('http://127.0.0.1:4325');
    expect(linkOrigin({ protocol: 'file:', origin: 'null' })).toBe('');
  });

  it('knows an ember when the ether hands one — and refuses any other answer', () => {
    expect(isPassageKey(KEY)).toBe(true);
    expect(isPassageKey(KEY.toUpperCase())).toBe(false);
    expect(isPassageKey('pas-une-clé')).toBe(false);
    expect(isPassageKey('')).toBe(false);
  });
});
