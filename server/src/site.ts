import { serveStatic } from '@hono/node-server/serve-static'
import { Hono, type Env as HonoEnv } from 'hono'

/** Where "Baixar APK" goes: the signed APK of the current GitHub release, as a direct download. */
export const DOWNLOAD_URL = 'https://github.com/Jbnado/salvio/releases/download/v0.3.0/salvio-0.3.0.apk'

/**
 * The VPS front door: the API first, then the landing page (pt-BR at /, en at /en/) and its privacy and terms pages from `root` (relative to the working directory) for
 * every path the API does not answer. Node only: the Worker build keeps serving just the API.
 */
export function withSite<E extends HonoEnv>(api: Hono<E>, root: string): Hono<E> {
  const web = new Hono<E>()
  web.get('/download', (c) => c.redirect(DOWNLOAD_URL, 302))
  for (const dir of ['/en', '/privacy', '/terms', '/en/privacy', '/en/terms'])
    web.get(dir, (c) => c.redirect(`${dir}/`, 301))
  web.route('/', api)
  web.use(
    '/*',
    serveStatic({
      root,
      onFound: (_path, c) => {
        c.header('Cache-Control', 'public, max-age=300')
      },
    }),
  )
  return web
}
