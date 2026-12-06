import { describe, expect, it } from 'vitest';
import app, { clientIp } from '../src/index';
import { makeEnv } from './helpers';

describe('VPS support', () => {
  it('answers /health for the deploy check', async () => {
    const res = await app.request('/health', {}, makeEnv());
    expect(res.status).toBe(200);
  });

  it('takes the client IP from Cloudflare, else from Traefik', () => {
    expect(clientIp((h) => ({ 'cf-connecting-ip': '1.1.1.1', 'x-real-ip': '2.2.2.2' })[h])).toBe('1.1.1.1');
    expect(clientIp((h) => ({ 'x-real-ip': '2.2.2.2' } as Record<string, string>)[h])).toBe('2.2.2.2');
    expect(clientIp(() => undefined)).toBeUndefined();
  });
});
