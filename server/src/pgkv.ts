import type { KVLike } from './types';

/** Minimal slice of pg's Pool used here (keeps the store testable with pg-mem). */
export type Queryable = { query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };

export async function migrate(db: Queryable): Promise<void> {
  await db.query(
    `CREATE TABLE IF NOT EXISTS kv (
       ns TEXT NOT NULL,
       key TEXT NOT NULL,
       value TEXT NOT NULL,
       expires_at BIGINT,
       PRIMARY KEY (ns, key)
     )`,
  );
}

/** Cloudflare-KV-shaped store on Postgres, for running the Worker code on the VPS. Times are epoch ms from JS. */
export class PgKV implements KVLike {
  constructor(
    private db: Queryable,
    private ns: string,
    private now: () => number = Date.now,
  ) {}

  async get(key: string): Promise<string | null> {
    const { rows } = await this.db.query('SELECT value, expires_at FROM kv WHERE ns = $1 AND key = $2', [this.ns, key]);
    const row = rows[0];
    if (!row) return null;
    const expires = row.expires_at === null ? null : Number(row.expires_at);
    return expires !== null && expires <= this.now() ? null : String(row.value);
  }

  async put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void> {
    const expires = opts?.expirationTtl ? this.now() + opts.expirationTtl * 1000 : null;
    await this.db.query(
      `INSERT INTO kv (ns, key, value, expires_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (ns, key) DO UPDATE SET value = EXCLUDED.value, expires_at = EXCLUDED.expires_at`,
      [this.ns, key, value, expires],
    );
  }

  /** Drop expired rows; called periodically by the Node entry. */
  async sweep(): Promise<void> {
    await this.db.query('DELETE FROM kv WHERE expires_at IS NOT NULL AND expires_at <= $1', [this.now()]);
  }
}
