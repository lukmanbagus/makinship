import { Hono } from 'hono'
import type { Env } from '../types'
import { languageFromHeader, translate } from '../../shared/i18n'

const ALLOWED_PUBLIC_PREFIXES = [
  'products/',
  'categories/',
  'uploads/',
  'site/',
  'temp/',
]

export const imgRoutes = new Hono<{ Bindings: Env }>()

imgRoutes.get('*', async (c) => {
  const notFound = () =>
    c.text(
      translate(
        languageFromHeader(c.req.header('Accept-Language')),
        'Tidak ditemukan',
      ),
      404,
    )
  let key: string
  try {
    key = decodeURIComponent(c.req.path.replace(/^\/img\//, ''))
  } catch {
    return notFound()
  }
  if (!key || key.includes('..') || key.startsWith('/')) {
    return notFound()
  }
  const isAllowed = ALLOWED_PUBLIC_PREFIXES.some((prefix) =>
    key.startsWith(prefix),
  )
  if (!isAllowed) {
    return notFound()
  }

  const object = await c.env.BUCKET.get(key)
  if (!object) {
    return notFound()
  }

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/octet-stream')
  }
  headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  headers.set('ETag', object.httpEtag)
  headers.set('X-Content-Type-Options', 'nosniff')

  return new Response(object.body, { headers })
})
