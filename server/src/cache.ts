import type { KVLike } from './types';

export class UpstreamError extends Error {
  constructor(public status: number) {
    super(`upstream status ${status}`);
  }
}

const STALE_KEEP_SEC = 86_400;

type Entry<T> = { body: T; at: number };

/**
 * Returns a fresh cached value, or calls producer. If the producer fails with a
 * non-404 error and a stale copy (< 24h) exists, returns it with stale=true.
 */
export async function cached<T>(
  kv: KVLike,
  key: string,
  ttlSec: number,
  producer: () => Promise<T>,
): Promise<{ body: T; stale: boolean }> {
  const raw = await kv.get(key);
  const entry = raw ? (JSON.parse(raw) as Entry<T>) : null;
  const now = Date.now();
  if (entry && now - entry.at < ttlSec * 1000) return { body: entry.body, stale: false };
  try {
    const body = await producer();
    await kv.put(key, JSON.stringify({ body, at: now } satisfies Entry<T>), { expirationTtl: STALE_KEEP_SEC });
    return { body, stale: false };
  } catch (e) {
    const notFound = e instanceof UpstreamError && e.status === 404;
    if (!notFound && entry && now - entry.at < STALE_KEEP_SEC * 1000) return { body: entry.body, stale: true };
    throw e;
  }
}
