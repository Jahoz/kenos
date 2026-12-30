// The guardian's SECOND, dedicated Supabase client
// (lib/features/observatory/data/supabase_admin_repository.dart). The
// celestial session — anonymous, kept by supabase-js under the Flutter
// plugin's own localStorage key — is never touched: the guardian signs
// in beside it, not instead of it. Same URL, same publishable key as the
// page's ether; never another key, never a secret.
//
// Nothing persists. The client is built with `persistSession: false` —
// auth-js then keeps the session in a memory adapter of its own and
// opens no BroadcastChannel (a second client on the celestial storage
// key would have overwritten the anonymous session). The storage and the
// key are named all the same, so the day a library default moves,
// nothing follows it to disk.

import { createClient } from '@supabase/supabase-js';
import type { EtherConfig, KenosClient, KenosDatabase } from '../ether/supabase';
import { SupabaseGuardianRepository, type GuardianDoor } from './repository';

export interface MemoryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** A storage that is a Map: the device's own is never asked. */
export function memoryStorage(): MemoryStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

/** The guardian's storage key — its own, never the celestial `sb-…-auth-token`. */
export const GUARDIAN_STORAGE_KEY = 'kenos-guardian';

export interface GuardianAuthOptions {
  readonly persistSession: boolean;
  readonly autoRefreshToken: boolean;
  readonly detectSessionInUrl: boolean;
  readonly storageKey: string;
  readonly storage: MemoryStorage;
}

/** The threshold's promise, kept (guardian_gate_sheet.dart: « Nothing is stored, nothing is remembered »). */
export function guardianAuthOptions(): GuardianAuthOptions {
  return {
    persistSession: false,
    // The session lives as long as the tab does: its hour-old token
    // renews itself.
    autoRefreshToken: true,
    // The address bar never carries a guardian in.
    detectSessionInUrl: false,
    storageKey: GUARDIAN_STORAGE_KEY,
    storage: memoryStorage(),
  };
}

export function createGuardianClient(config: EtherConfig): KenosClient {
  return createClient<KenosDatabase>(config.url, config.publishableKey, { auth: guardianAuthOptions() });
}

/**
 * The client narrowed to what the Observatory speaks through. Every RPC
 * is typed here at the call — the args hand-written from the SQL — and
 * the answers stay `unknown`: the repository re-reads them.
 */
export function guardianDoorOf(client: KenosClient): GuardianDoor {
  return {
    auth: client.auth,
    fetchMetrics: (days) => client.rpc('admin_fetch_metrics', { p_days: days }),
    listConstellationReports: () => client.rpc('admin_list_constellation_reports'),
    retractConstellation: (id) => client.rpc('admin_retract_constellation', { p_constellation_id: id }),
    listVestigeProposals: () => client.rpc('admin_list_vestige_proposals'),
    decideVestigeProposal: (id, approve) => client.rpc('admin_decide_vestige_proposal', { p_proposal_id: id, p_approve: approve }),
    // The French canon, as the Dart asked it.
    fetchVestiges: () => client.rpc('admin_fetch_vestiges', { p_locale: 'fr' }),
    setVestigeLive: (id, live) => client.rpc('admin_set_vestige_live', { p_id: id, p_locale: 'fr', p_live: live }),
    sowVestiges: (count, theme) => client.functions.invoke('vestige-sow', { body: { count, theme } }),
  };
}

export function createGuardianRepository(config: EtherConfig): SupabaseGuardianRepository {
  return new SupabaseGuardianRepository(guardianDoorOf(createGuardianClient(config)));
}
