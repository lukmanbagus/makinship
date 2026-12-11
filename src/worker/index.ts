import { Hono } from 'hono'
import { ensureSchema, getSettingsMap } from './lib/schema'
import { setupGuard } from './lib/guard'
import { csrfGuard } from './lib/csrf'
import { securityHeaders } from './lib/headers'
import { requireAuth, type AppEnv } from './lib/auth'
import { apiError } from './lib/http'
import { DEFAULT_SITE_NAME } from './lib/config'
import { DEFAULT_THEME_COLOR } from '../shared/theme'
import {
  buildFallbackFaviconSvg,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  resolvePageSeo,
} from './lib/seo'
import { languageFromHeader, translate } from '../shared/i18n'
import { setupRoutes } from './routes/setup'
import { authRoutes } from './routes/auth'
import { adminRoutes } from './routes/admin'
import { imgRoutes } from './routes/img'
import { publicRoutes, clickRoutes } from './routes/public'
import { publicOrderRoutes, downloadRoutes } from './routes/orders'
import { publicDonationRoutes } from './routes/donations'
import { webhookRoutes } from './routes/webhooks'

const app = new Hono<AppEnv>()

app.use('*', securityHeaders())
app.use('*', csrfGuard())
app.use('*', async (c, next) => {
  await ensureSchema(c.env.DB)
  await next()
})
app.use('*', setupGuard())

app.route('/api/setup', setupRoutes)
app.route('/api/auth', authRoutes)
app.get('/api/me', requireAuth(), (c) =>
  c.json({ username: c.get('username') }),
)
app.route('/api/admin', adminRoutes)
app.route('/api/public/orders', publicOrderRoutes)
app.route('/api/public/donations', publicDonationRoutes)
app.route('/api/public', publicRoutes)
app.route('/api/downloads', downloadRoutes)
app.route('/api/webhooks', webhookRoutes)
app.route('/api/click', clickRoutes)
app.route('/img', imgRoutes)

app.get('/api/health', (c) => c.json({ ok: true }))

app.get('/favicon.ico', async (c) => {
  const settings = await getSettingsMap(c.env.DB, [
    'favicon_key',
    'site_name',
    'theme_color',
  ])
  const faviconKey = settings.favicon_key
  if (faviconKey && (faviconKey.startsWith('site/') || faviconKey.startsWith('uploads/'))) {
    const object = await c.env.BUCKET.get(faviconKey)
    if (object) {
      const headers = new Headers()
      object.writeHttpMetadata(headers)
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'image/x-icon')
      }
      headers.set('Cache-Control', 'public, max-age=3600')
      headers.set('ETag', object.httpEtag)
      return new Response(object.body, { headers })
    }
  }
  const svg = buildFallbackFaviconSvg(
    settings.site_name || DEFAULT_SITE_NAME,
    settings.theme_color || DEFAULT_THEME_COLOR,
  )
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
})

app.get('/robots.txt', (c) => {
  const origin = new URL(c.req.url).origin
  return new Response(buildRobotsTxt(origin), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
})

app.get('/sitemap.xml', async (c) => {
  const origin = new URL(c.req.url).origin
  const xml = await buildSitemapXml(c.env.DB, origin)
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  })
})

// Semua permintaan lain: sajikan aset statis dengan injeksi SEO on-page pada dokumen HTML.
app.on(['GET', 'HEAD'], '*', async (c) => {
  if (c.req.path.startsWith('/api/')) {
    return apiError(c, 'NOT_FOUND', 'Endpoint tidak ditemukan.', 404)
  }
  const response = await c.env.ASSETS.fetch(c.req.raw)
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('text/html') || c.req.method === 'HEAD') {
    return response
  }

  try {
    const html = await response.text()
    const meta = await resolvePageSeo(c.env.DB, new URL(c.req.url))
    const injected = injectSeoIntoHtml(html, meta)
    const headers = new Headers(response.headers)
    headers.delete('Content-Length')
    headers.delete('ETag')
    headers.set('Cache-Control', 'no-cache')
    return new Response(injected, {
      status: response.status,
      headers,
    })
  } catch {
    return response
  }
})

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) {
    return apiError(c, 'NOT_FOUND', 'Endpoint tidak ditemukan.', 404)
  }
  return c.text(
    translate(
      languageFromHeader(c.req.header('Accept-Language')),
      'Tidak ditemukan',
    ),
    404,
  )
})

app.onError((error, c) => {
  console.error('Worker error:', error)
  return apiError(
    c,
    'INTERNAL',
    'Terjadi kesalahan pada server. Silakan coba lagi.',
    500,
  )
})

export default app
