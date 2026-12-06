import { newDb } from 'pg-mem';
import { describe, expect, it } from 'vitest';
import { PgKV, migrate } from '../src/pgkv';

async function pool() {
  const { Pool } = newDb().adapters.createPg();
  const p = new Pool();
  await migrate(p);
  return p;
}

describe('PgKV', () => {
  it('stores and reads values per namespace', async () => {
    const p = await pool();
    const cache = new PgKV(p, 'cache');
    const faucet = new PgKV(p, 'faucet');
    await cache.put('k', 'v1');
    await faucet.put('k', 'v2');
    expect(await cache.get('k')).toBe('v1');
    expect(await faucet.get('k')).toBe('v2');
    expect(await cache.get('missing')).toBeNull();
  });

  it('overwrites an existing key', async () => {
    const kv = new PgKV(await pool(), 'cache');
    await kv.put('k', 'a');
    await kv.put('k', 'b');
    expect(await kv.get('k')).toBe('b');
  });

  it('hides a value after its expirationTtl', async () => {
    let now = 1_000_000;
    const kv = new PgKV(await pool(), 'cache', () => now);
    await kv.put('k', 'v', { expirationTtl: 60 });
    now += 59_000;
    expect(await kv.get('k')).toBe('v');
    now += 2_000;
    expect(await kv.get('k')).toBeNull();
  });
});
