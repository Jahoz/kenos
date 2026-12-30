// Which ether the page speaks to (lib/main.dart: "Backend: anonymous
// auth + PostgreSQL. Optional."): with an address and a publishable key,
// the production ether; without, the demo — the same page, the same law.
// The credentials come from the page's environment (Vercel, or a local
// `.env.local` never committed): a publishable key is public by design,
// and nothing else ever reaches the client.

import type { DemoEther as DemoSky } from './demo';
import type { DemoEther, DemoSkyOptions } from './demo-service';
import type { SupabaseEther } from './supabase';

export interface EtherEnv {
  readonly url: string;
  readonly publishableKey: string;
}

export type EtherEnvironment = {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
};

export type BootedEther =
  // The demo: its sky is seeded whole — the confidences sealed, the
  // shards and the poems at rest.
  | { readonly mode: 'demo'; readonly repository: DemoEther; readonly sky: DemoSky }
  // The production ether: the sky arrives through the sync. The concrete
  // repository — its typed client is the door every other domain of the
  // ether speaks through (the vestiges, the constellations, the waves;
  // the Braise rides the contract itself), later the Observatoire.
  | { readonly mode: 'live'; readonly repository: SupabaseEther };

/** The two values, when both are present — else null: the demo's turn. */
export function readEtherEnv(env: EtherEnvironment = import.meta.env): EtherEnv | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? '';
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
  if (url.length === 0 || publishableKey.length === 0) return null;
  return { url, publishableKey };
}

/**
 * Opens the ether. The module it needs is the module it loads: the demo
 * never pays for the client library. The live session is not awaited
 * here — the page starts on its sky, and speaks if the ether cannot be
 * reached (`repository.ensureSession()` is the page's to ask).
 */
export async function bootEther(env: EtherEnv | null, demo: DemoSkyOptions = {}): Promise<BootedEther> {
  if (env !== null) {
    const { createSupabaseEther } = await import('./supabase');
    return { mode: 'live', repository: createSupabaseEther(env) };
  }
  const { createDemoEther } = await import('./demo-service');
  const opened = await createDemoEther(demo);
  return { mode: 'demo', repository: opened, sky: opened.sky };
}
