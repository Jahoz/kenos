// The device's keys against the Flutter plugin's own format: Node's
// AES-GCM stands for what `flutter_secure_storage` writes on the web.
import { Buffer } from 'node:buffer';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { KEYSTORE_NAMESPACE, openKeystore } from './keystore';

function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (name: string) => map.get(name) ?? null,
    setItem: (name: string, value: string) => void map.set(name, String(value)),
    removeItem: (name: string) => void map.delete(name),
    clear: () => map.clear(),
  };
}

// What the plugin writes: `base64(iv).base64(ciphertext ‖ tag)`.
function sealLikeThePlugin(key: Buffer, iv: Buffer, plaintext: string): string {
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const sealed = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return `${iv.toString('base64')}.${sealed.toString('base64')}`;
}

describe('the device’s keys', () => {
  it('opens an empty device and keeps what the page writes sealed', async () => {
    const raw = memoryStorage();
    const store = await openKeystore(raw);
    expect(raw.getItem(KEYSTORE_NAMESPACE)).toHaveLength(44);
    store.setItem('kenos.onboarded', '1');
    expect(store.getItem('kenos.onboarded')).toBe('1');
    expect(store.length).toBe(1);
    await store.flush();
    const sealed = raw.getItem(`${KEYSTORE_NAMESPACE}.kenos.onboarded`) ?? '';
    expect(sealed).toMatch(/^[A-Za-z0-9+/]+={0,2}\.[A-Za-z0-9+/]+={0,2}$/);
    expect(sealed).not.toContain('kenos');
  });

  it('reads what the Flutter app wrote, and the Flutter app reads what it wrote', async () => {
    const key = randomBytes(32);
    const stats = JSON.stringify({ totalEchosSent: 3, lastEchoSentAt: '2026-12-01T10:00:00.000Z', readCount: 1 });
    const raw = memoryStorage({
      [KEYSTORE_NAMESPACE]: key.toString('base64'),
      [`${KEYSTORE_NAMESPACE}.kenos.user_stats`]: sealLikeThePlugin(key, randomBytes(12), stats),
      [`${KEYSTORE_NAMESPACE}.kenos.aube_pact`]: sealLikeThePlugin(key, randomBytes(12), 'pact-1'),
    });
    const store = await openKeystore(raw);
    expect(store.getItem('kenos.user_stats')).toBe(stats);
    expect(store.getItem('kenos.aube_pact')).toBe('pact-1');
    expect(store.getItem('kenos.sealed_echoes')).toBeNull();

    // A value the page writes opens under the plugin's law.
    store.setItem('kenos.onboarded', '1');
    await store.flush();
    const sealed = raw.getItem(`${KEYSTORE_NAMESPACE}.kenos.onboarded`) ?? '';
    const [iv, cipherAndTag] = sealed.split('.');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv ?? '', 'base64'));
    const rest = Buffer.from(cipherAndTag ?? '', 'base64');
    decipher.setAuthTag(rest.subarray(rest.length - 16));
    const clear = Buffer.concat([decipher.update(rest.subarray(0, rest.length - 16)), decipher.final()]);
    expect(clear.toString('utf8')).toBe('1');
  });

  it('two pages on one device read the same keys', async () => {
    const raw = memoryStorage();
    const first = await openKeystore(raw);
    first.setItem('kenos.sealed_echoes', '[{"id":"a"}]');
    await first.flush();
    const second = await openKeystore(raw);
    expect(second.getItem('kenos.sealed_echoes')).toBe('[{"id":"a"}]');
  });

  it('a value that will not open reads as absent, never as an error', async () => {
    const key = randomBytes(32);
    const otherKey = randomBytes(32);
    const raw = memoryStorage({
      [KEYSTORE_NAMESPACE]: key.toString('base64'),
      [`${KEYSTORE_NAMESPACE}.kenos.uid`]: sealLikeThePlugin(otherKey, randomBytes(12), 'someone'),
      [`${KEYSTORE_NAMESPACE}.kenos.onboarded`]: 'not-a-sealed-value',
    });
    const store = await openKeystore(raw);
    expect(store.getItem('kenos.uid')).toBeNull();
    expect(store.getItem('kenos.onboarded')).toBeNull();
    expect(store.length).toBe(0);
  });

  it('removing and clearing touch only the namespace', async () => {
    const raw = memoryStorage({ 'another-app.key': 'kept' });
    const store = await openKeystore(raw);
    store.setItem('kenos.onboarded', '1');
    store.setItem('kenos.aube_pact', 'pact-1');
    await store.flush();
    store.removeItem('kenos.onboarded');
    expect(raw.getItem(`${KEYSTORE_NAMESPACE}.kenos.onboarded`)).toBeNull();
    store.clear();
    expect(raw.getItem(`${KEYSTORE_NAMESPACE}.kenos.aube_pact`)).toBeNull();
    expect(raw.getItem('another-app.key')).toBe('kept');
    // The device keeps its key: what is gone is gone, what comes next seals.
    expect(raw.getItem(KEYSTORE_NAMESPACE)).toHaveLength(44);
  });

  it('two quick writes to one key land in order', async () => {
    const raw = memoryStorage();
    const store = await openKeystore(raw);
    store.setItem('kenos.user_stats', '{"n":1}');
    store.setItem('kenos.user_stats', '{"n":2}');
    store.setItem('kenos.user_stats', '{"n":3}');
    await store.flush();
    const again = await openKeystore(raw);
    expect(again.getItem('kenos.user_stats')).toBe('{"n":3}');
  });
});
