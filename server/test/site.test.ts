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
    expect(await res.text()).toContain('O jeito certo de começar em cripto')
  })

  it('serves the English page at /en/', async () => {
    const res = await web.request('/en/', {}, makeEnv())
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('The right way to start with crypto')
  })

  it('sends /en to /en/ so the page and its links resolve', async () => {
    const res = await web.request('/en', { redirect: 'manual' }, makeEnv())
    expect(res.status).toBe(301)
    expect(res.headers.get('location')).toBe('/en/')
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
