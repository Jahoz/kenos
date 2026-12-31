import { describe, expect, it } from 'vitest';
import { GUARDIAN_STORAGE_KEY, guardianAuthOptions, memoryStorage } from './guardian-client';

describe('the guardian’s second client', () => {
  it('keeps its session in memory — nothing persisted, nothing read from the address bar', () => {
    const options = guardianAuthOptions();
    expect(options.persistSession).toBe(false);
    expect(options.detectSessionInUrl).toBe(false);
    // The session lives as long as the tab: its token renews itself.
    expect(options.autoRefreshToken).toBe(true);
    // A key of its own — never the celestial `sb-<ref>-auth-token`, where
    // supabase-js keeps the anonymous session the Flutter plugin wrote.
    expect(options.storageKey).toBe(GUARDIAN_STORAGE_KEY);
    expect(options.storageKey).not.toMatch(/^sb-.+-auth-token$/);
    expect(options.storageKey).not.toContain('auth-token');
  });

  it('gives the client a storage that is a map — never the device’s', () => {
    const options = guardianAuthOptions();
    const storage = options.storage;
    expect(storage).not.toBe(globalThis.localStorage);
    expect(storage.getItem('session')).toBeNull();
    storage.setItem('session', 'jwt');
    expect(storage.getItem('session')).toBe('jwt');
    storage.removeItem('session');
    expect(storage.getItem('session')).toBeNull();
    // Each client keeps its own: two guardians never share a memory.
    const one = memoryStorage();
    one.setItem('k', 'v');
    expect(memoryStorage().getItem('k')).toBeNull();
  });

  it('starts every client with an empty memory — a rebuilt page holds no session', () => {
    const first = guardianAuthOptions().storage;
    first.setItem('session', 'jwt');
    expect(guardianAuthOptions().storage.getItem('session')).toBeNull();
  });
});
