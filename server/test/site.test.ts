import { describe, expect, it } from 'vitest'
import { DOWNLOAD_URL, withSite } from '../src/site'
import app from '../src/index'
import { makeEnv } from './helpers'

const web = withSite(app, './site')

describe('landing page', () => {
  it('serves the landing page at the root', async () => {
    const res = await web.request('/', {}, makeEnv())
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(await res.text()).toContain('O recibo antes do dinheiro sair.')
  })

  it('serves its stylesheet, script and fonts', async () => {
    for (const path of ['/site.css', '/site.js', '/fonts/Archivo_800ExtraBold.ttf', '/img/icon.png']) {
      const res = await web.request(path, {}, makeEnv())
      expect(res.status, path).toBe(200)
    }
  })

  it('keeps the API and the app link answering', async () => {
    expect((await web.request('/health', {}, makeEnv())).status).toBe(200)
    expect((await web.request('/.well-known/assetlinks.json', {}, makeEnv())).status).toBe(200)
  })

  it('sends Download to the latest APK release', async () => {
    const res = await web.request('/download', { redirect: 'manual' }, makeEnv())
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe(DOWNLOAD_URL)
  })

  it('does not serve files outside the site folder', async () => {
    const res = await web.request('/../package.json', {}, makeEnv())
    expect(res.status).toBe(404)
  })
})
