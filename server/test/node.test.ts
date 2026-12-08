import { describe, expect, it } from 'vitest'
import app, { clientIp } from '../src/index'
import { makeEnv } from './helpers'

describe('VPS support', () => {
  it('answers /health for the deploy check', async () => {
    const res = await app.request('/health', {}, makeEnv())
    expect(res.status).toBe(200)
  })

  it('publishes the Android app link so wallets can verify the Salvio app', async () => {
    const res = await app.request('/.well-known/assetlinks.json', {}, makeEnv())
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(await res.json()).toEqual([
      {
        relation: ['delegate_permission/common.handle_all_urls', 'delegate_permission/common.get_login_creds'],
        target: {
          namespace: 'android_app',
          package_name: 'com.salvio.app',
          sha256_cert_fingerprints: [
            '8F:0B:44:95:AF:50:88:CC:55:59:56:F6:46:54:85:EB:B4:24:99:4A:D0:5F:7D:50:CA:94:85:32:EB:58:4F:17',
          ],
        },
      },
    ])
  })

  it('takes the client IP from Cloudflare, else from Traefik', () => {
    expect(clientIp((h) => ({ 'cf-connecting-ip': '1.1.1.1', 'x-real-ip': '2.2.2.2' })[h])).toBe('1.1.1.1')
    expect(clientIp((h) => (({ 'x-real-ip': '2.2.2.2' }) as Record<string, string>)[h])).toBe('2.2.2.2')
    expect(clientIp(() => undefined)).toBeUndefined()
  })
})
