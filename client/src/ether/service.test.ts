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
    if (booted.mode !== 'demo') throw new Error('The demo was asked for.');
    expect(booted.sky.echoes).toHaveLength(120);
    // What the ether returns is sector-culled — a galaxy, never a feed:
    // the count depends on where the lights drift, the seal does not.
    const sky = await booted.repository.fetchStarMapInSector(-0.6, -0.6, 1.6, 1.6);
    expect(sky.length).toBeGreaterThan(0);
    expect(sky.length).toBeLessThanOrEqual(booted.sky.echoes.length);
    expect(sky.every((echo) => echo.text === null)).toBe(true);
  });
});
