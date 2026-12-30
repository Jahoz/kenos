import { describe, expect, it } from 'vitest';
import { createHashRouter, hashOf, isSalonKey, parseHash, parseSkyLink, redirect, shareLink, skyLinkPath, SPACE, type Route, type RouterHost } from './router';

const KEY = '0f3a9c7e5b2d4186a9c0e7f1b3d5c7a9';
const PASSAGE = `${KEY}.${'QmFsbG90'.repeat(4)}`;

// A fake address bar: what the router writes, and what the traveller walks.
interface FakeBar extends RouterHost {
  /** The traveller walks — back, forward, a pasted link: the browser's event. */
  walk(hash: string): void;
  readonly log: string[];
}

function fakeBar(hash = ''): FakeBar {
  const state = { hash, listeners: new Set<() => void>() };
  const log: string[] = [];
  const walk = (next: string): void => {
    state.hash = next;
    for (const listener of [...state.listeners]) listener();
  };
  return {
    log,
    walk,
    hash: () => state.hash,
    push: (next) => {
      log.push(`push ${next}`);
      walk(next);
    },
    rewrite: (next) => {
      log.push(`rewrite ${next}`);
      state.hash = next;
    },
    listen: (callback) => {
      state.listeners.add(callback);
      return () => {
        state.listeners.delete(callback);
      };
    },
  };
}

describe('the links in circulation', () => {
  it('keep their shape — the salon, the passage, the place, the doors', () => {
    expect(parseHash(`#/c/${KEY.toUpperCase()}`)).toEqual({ kind: 'salon', token: KEY.toUpperCase() });
    expect(hashOf({ kind: 'salon', token: KEY })).toBe(`#/c/${KEY}`);
    expect(parseHash(`#/pass/${PASSAGE}`)).toEqual({ kind: 'passage', payload: PASSAGE });
    // A payload out of shape lands on the passage all the same — the claim's
    // screen mourns it as an expired ember (braise/link.ts), never the sky.
    expect(parseHash('#/pass/pas-un-passage')).toEqual({ kind: 'passage', payload: 'pas-un-passage' });
    expect(parseHash('#/pass/abc.')).toEqual({ kind: 'passage', payload: 'abc.' });
    expect(parseHash('#/pass/')).toEqual({ kind: 'passage', payload: '' });
    // A naked key and a long ballot are passages the Dart accepts — the router does too.
    expect(parseHash(`#/pass/${KEY}`)).toEqual({ kind: 'passage', payload: KEY });
    const long = `${KEY}.${'QmFsbG90'.repeat(300)}`;
    expect(long.length).toBeGreaterThan(2048);
    expect(parseHash(`#/pass/${long}`)).toEqual({ kind: 'passage', payload: long });
    // Only the segment's safe shape is the router's: a space, or more than
    // 8192 safe characters, leave no payload; a slash ends the segment —
    // what stands before it lands, and is mourned.
    expect(parseHash('#/pass/avec%20espace')).toEqual({ kind: 'passage', payload: '' });
    expect(parseHash('#/pass/abc/def')).toEqual({ kind: 'passage', payload: 'abc' });
    expect(parseHash(`#/pass/${'a'.repeat(8192)}`)).toEqual({ kind: 'passage', payload: 'a'.repeat(8192) });
    expect(parseHash(`#/pass/${'a'.repeat(8193)}`)).toEqual({ kind: 'passage', payload: '' });
    expect(hashOf({ kind: 'passage', payload: PASSAGE })).toBe(`#/pass/${PASSAGE}`);
    expect(shareLink('https://kenos.example', { kind: 'passage', payload: PASSAGE })).toBe(`https://kenos.example/#/pass/${PASSAGE}`);
    expect(parseHash('#/ciel/0.62/0.31')).toEqual({ kind: 'ciel', at: { x: 0.62, y: 0.31 } });
    expect(hashOf({ kind: 'ciel', at: { x: 0.6, y: 1 } })).toBe('#/ciel/0.60/1.00');
    expect(parseHash('#/impact')).toEqual({ kind: 'impact' });
    expect(parseHash('#/observatoire')).toEqual({ kind: 'observatoire' });
    expect(parseHash('#/observatoire/eclats')).toEqual({ kind: 'eclats' });
    expect(parseHash('#/observatoire/autre')).toEqual({ kind: 'space' });
    expect(parseHash('#/frequencies')).toEqual({ kind: 'frequencies' });
    expect(parseHash('#/mirror')).toEqual({ kind: 'mirror' });
    expect(parseHash('#/cadavre')).toEqual({ kind: 'cadavre' });
    expect(shareLink('https://kenos.example', { kind: 'salon', token: KEY })).toBe(`https://kenos.example/#/c/${KEY}`);
    expect(shareLink('https://kenos.example', { kind: 'ciel', at: { x: -0.2, y: 1.55 } })).toBe('https://kenos.example/#/ciel/-0.20/1.55');
    expect(skyLinkPath(1, 0.004)).toBe('1.00/0.00');
    expect(isSalonKey(KEY)).toBe(true);
    expect(isSalonKey('0F3A9C7E5B2D4186A9C0E7F1B3D5C7A')).toBe(false);
  });

  it('open the sky, never an error page — a root, an unknown door, a forged place', () => {
    expect(parseHash('')).toEqual(SPACE);
    expect(parseHash('#')).toEqual(SPACE);
    expect(parseHash('#/')).toEqual(SPACE);
    expect(parseHash('#/ailleurs')).toEqual(SPACE);
    expect(parseHash('#/ciel/nulle/part')).toEqual({ kind: 'ciel', at: null });
    expect(parseHash('#/ciel/0.5')).toEqual({ kind: 'ciel', at: null });
    expect(parseHash('#/ciel/1x/0.5')).toEqual({ kind: 'ciel', at: null });
    expect(parseHash('#/ciel/0x10/0.5')).toEqual({ kind: 'ciel', at: null });
    expect(parseHash('#/ciel//0.5')).toEqual({ kind: 'ciel', at: null });
    expect(parseHash('#/ciel/9/9')).toEqual({ kind: 'ciel', at: null });
    expect(hashOf({ kind: 'ciel', at: null })).toBe('#/space');
    expect(parseSkyLink(undefined)).toBeNull();
  });

  it('carry the whole traversable void — the Dart broke Polaris and Vénus (dérive 7)', () => {
    expect(parseSkyLink('-0.10/-0.10')).toEqual({ x: -0.1, y: -0.1 });
    expect(parseSkyLink('1.22/0.5')).toEqual({ x: 1.22, y: 0.5 });
    expect(parseSkyLink('-0.6/1.6')).toEqual({ x: -0.6, y: 1.6 });
    expect(parseSkyLink('-0.61/0.5')).toBeNull();
    expect(parseSkyLink('1.61/0.5')).toBeNull();
  });

  it('meet a fresh visitor with the rules first, and the door opens back after ENTRER', () => {
    expect(redirect({ kind: 'impact' }, false)).toEqual({ kind: 'seuil', returnTo: '#/impact' });
    expect(redirect({ kind: 'ciel', at: { x: 0.3, y: 0.4 } }, false)).toEqual({ kind: 'seuil', returnTo: '#/ciel/0.30/0.40' });
    expect(redirect(SPACE, false)).toEqual({ kind: 'seuil', returnTo: '#/space' });
    expect(hashOf({ kind: 'seuil', returnTo: `#/c/${KEY}` })).toBe(`#/onboarding?vers=${encodeURIComponent(`#/c/${KEY}`)}`);
    expect(hashOf({ kind: 'seuil', returnTo: '#/space' })).toBe('#/onboarding');
    // Round trip: what the address bar carries comes back whole.
    expect(parseHash(hashOf({ kind: 'seuil', returnTo: '#/ciel/-0.20/1.55' }))).toEqual({ kind: 'seuil', returnTo: '#/ciel/-0.20/1.55' });
    expect(redirect({ kind: 'seuil', returnTo: '#/impact' }, true)).toEqual(SPACE);
    expect(redirect({ kind: 'impact' }, true)).toEqual({ kind: 'impact' });
    // The salon and the passage carry their own threshold: never touched.
    expect(redirect({ kind: 'passage', payload: PASSAGE }, false)).toEqual({ kind: 'passage', payload: PASSAGE });
  });
});

describe('the router', () => {
  it('lands where the address bar says, and rewrites it when the redirect decides', () => {
    let onboarded = false;
    const landed: Route[] = [];
    const bar = fakeBar('#/impact');
    const router = createHashRouter({ onboarded: () => onboarded, resolve: (route) => landed.push(route) }, bar);
    router.start();
    expect(landed).toEqual([{ kind: 'seuil', returnTo: '#/impact' }]);
    expect(bar.hash()).toBe('#/onboarding?vers=%23%2Fimpact');
    onboarded = true;
    // ENTRER: the door opens back.
    router.replace({ kind: 'impact' });
    expect(landed[1]).toEqual({ kind: 'impact' });
    expect(bar.hash()).toBe('#/impact');
    expect(bar.log).toEqual(['rewrite #/onboarding?vers=%23%2Fimpact', 'rewrite #/impact']);
  });

  it('walks on go, rewrites on replace, and hears the back button', () => {
    const landed: Route[] = [];
    const bar = fakeBar('#/space');
    const router = createHashRouter({ onboarded: () => true, resolve: (route) => landed.push(route) }, bar);
    router.start();
    router.go({ kind: 'impact' });
    expect(bar.log).toEqual(['push #/impact']);
    expect(bar.hash()).toBe('#/impact');
    expect(router.current()).toEqual({ kind: 'impact' });
    // The same door again: no second walk, the door still answers.
    router.go({ kind: 'impact' });
    expect(bar.log).toEqual(['push #/impact']);
    router.replace(SPACE);
    expect(bar.hash()).toBe('#/space');
    expect(router.current()).toEqual(SPACE);
    // Back: the browser walks, the router lands.
    bar.walk('#/impact');
    expect(router.current()).toEqual({ kind: 'impact' });
    expect(landed.map((route) => route.kind)).toEqual(['space', 'impact', 'impact', 'space', 'impact']);
  });

  it('reads the threshold at each navigation — crossed since the page opened, it is known', () => {
    let onboarded = false;
    const landed: Route[] = [];
    const bar = fakeBar('');
    const router = createHashRouter({ onboarded: () => onboarded, resolve: (route) => landed.push(route) }, bar);
    router.start();
    expect(landed).toEqual([{ kind: 'seuil', returnTo: '#/space' }]);
    // A fresh visitor meets a door: the rules stand, the address says where they were going.
    bar.walk('#/frequencies');
    expect(landed.at(-1)).toEqual({ kind: 'seuil', returnTo: '#/frequencies' });
    expect(bar.hash()).toBe('#/onboarding?vers=%23%2Ffrequencies');
    onboarded = true;
    bar.walk('#/frequencies');
    expect(landed.at(-1)).toEqual({ kind: 'frequencies' });
  });
});
