import { describe, expect, it } from 'vitest';
import { bootEther, readEtherEnv } from './service';

describe('which ether', () => {
  it('both values, or the demo', () => {
    expect(readEtherEnv({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' })).toEqual({
      url: 'https://x.supabase.co',
      publishableKey: 'sb_publishable_x',
    });
    expect(readEtherEnv({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
    expect(readEtherEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' })).toBeNull();
    expect(readEtherEnv({ VITE_SUPABASE_URL: '  ', VITE_SUPABASE_PUBLISHABLE_KEY: '' })).toBeNull();
    expect(readEtherEnv({})).toBeNull();
  });

  it('the demo opens its sky, sealed, and carries no text', async () => {
    const booted = await bootEther(null, { latencyMs: 0 });
    expect(booted.mode).toBe('demo');
    const sky = await booted.repository.fetchStarMapInSector(-0.6, -0.6, 1.6, 1.6);
    expect(sky).toHaveLength(120);
    expect(sky.every((echo) => echo.text === null)).toBe(true);
  });
});
