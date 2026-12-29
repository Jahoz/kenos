// The device's local keys, in the Flutter app's own format — so a
// traveller who crosses from the old client keeps their sealed echoes,
// their ledger, their pact, with no migration at all (D5,
// docs/PORT_WEB_V4.md §0).
//
// flutter_secure_storage 11 on the web (flutter_secure_storage_web 2.1.1):
// one AES-256-GCM key, base64 of 32 raw bytes, under the namespace alone
// (`FlutterSecureStorage`); each value under `<namespace>.<key>` as
// `base64(iv(12)).base64(ciphertext ‖ tag)`. The same level as the
// product's — an encrypted localStorage is not a keychain, and nothing
// here calls it one (§5). The keys keep the product's names:
// `kenos.onboarded`, `kenos.user_stats`, `kenos.sealed_echoes`…
//
// The page's modules read their keys synchronously, the way they always
// did: the store opens by reading everything it finds into memory, then
// answers from memory and writes through.

import { base64ToBytes, bytesToBase64, importAesGcmKey, randomBytes } from '../ether/bytes';

export const KEYSTORE_NAMESPACE = 'FlutterSecureStorage';

const IV_LENGTH = 12;

export interface Keystore extends Storage {
  /** Every write asked so far, landed or given up. */
  flush(): Promise<void>;
}

function entryName(name: string): string {
  return `${KEYSTORE_NAMESPACE}.${name}`;
}

/**
 * Opens the device's keys over a Web Storage. Values already there in
 * the product's format are read; a value that will not open reads as
 * absent — as the product's own plugin answers — never as an error.
 */
export async function openKeystore(storage: Storage): Promise<Keystore> {
  let keyB64 = storage.getItem(KEYSTORE_NAMESPACE);
  if (keyB64 === null) {
    keyB64 = bytesToBase64(randomBytes(32));
    try {
      storage.setItem(KEYSTORE_NAMESPACE, keyB64);
    } catch {
      // A forbidden storage: the keys live in memory for this page only.
    }
  }
  const key = await importAesGcmKey(keyB64, ['encrypt', 'decrypt']);

  const values = new Map<string, string>();
  // Every name this store knows on the device — read at opening, grown
  // by each write: what `clear` takes away.
  const known = new Set<string>();
  for (let i = 0; i < storage.length; i += 1) {
    const stored = storage.key(i);
    if (stored !== null && stored.startsWith(`${KEYSTORE_NAMESPACE}.`)) {
      known.add(stored.slice(KEYSTORE_NAMESPACE.length + 1));
    }
  }
  for (const name of known) {
    const sealed = storage.getItem(entryName(name));
    if (sealed === null) continue;
    const dot = sealed.indexOf('.');
    if (dot < 0) continue;
    try {
      const clear = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: base64ToBytes(sealed.slice(0, dot)) },
        key,
        base64ToBytes(sealed.slice(dot + 1)),
      );
      values.set(name, new TextDecoder().decode(clear));
    } catch {
      // Not this key's, or tampered with: absent.
    }
  }

  // One line of writes per name: two quick writes to the same key land
  // in the order they were asked.
  const writes = new Map<string, Promise<void>>();

  const writeThrough = (name: string, value: string): void => {
    const landed = (writes.get(name) ?? Promise.resolve()).then(async () => {
      const iv = randomBytes(IV_LENGTH);
      const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(value)));
      storage.setItem(entryName(name), `${bytesToBase64(iv)}.${bytesToBase64(sealed)}`);
    });
    writes.set(
      name,
      landed.catch(() => {
        // A full or forbidden storage never stops the page: the value
        // lives in memory, and is simply not kept.
      }),
    );
  };

  const forget = (name: string): void => {
    try {
      storage.removeItem(entryName(name));
    } catch {
      // Nothing to remove.
    }
  };

  return {
    get length() {
      return values.size;
    },
    key(index: number): string | null {
      return [...values.keys()][index] ?? null;
    },
    getItem(name: string): string | null {
      return values.get(name) ?? null;
    },
    setItem(name: string, value: string): void {
      const text = String(value);
      values.set(name, text);
      known.add(name);
      writeThrough(name, text);
    },
    removeItem(name: string): void {
      values.delete(name);
      known.delete(name);
      writes.delete(name);
      forget(name);
    },
    clear(): void {
      values.clear();
      writes.clear();
      for (const name of known) forget(name);
      known.clear();
    },
    async flush(): Promise<void> {
      for (const pending of writes.values()) await pending;
    },
  };
}
