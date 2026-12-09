import type { MiddlewareHandler } from 'hono'
import { apiError } from './http'

function isMultipartAllowedPath(path: string): boolean {
  if (path === '/api/admin/upload' || path === '/api/admin/upload-digital') {
    return true
  }
  if (/^\/api\/public\/(orders|donations)\/[A-Za-z0-9-]+\/proof$/.test(path)) {
    return true
  }
  return false
}

/**
 * Perlindungan CSRF: semua metode non-GET wajib ber-Content-Type JSON
 * (kecuali unggahan berkas) dan Origin yang sama dengan host permintaan.
 * Endpoint webhook pembayaran dikecualikan karena menggunakan Bearer token tanpa cookie sesi.
 */
export function csrfGuard(): MiddlewareHandler {
  return async (c, next) => {
    const method = c.req.method
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return next()
    }

    if (c.req.path === '/api/webhooks/payment-notification') {
      return next()
    }

    const contentType = c.req.header('Content-Type') ?? ''
    const isMultipart =
      isMultipartAllowedPath(c.req.path) &&
      contentType.includes('multipart/form-data')
    const isJson = contentType.includes('application/json')

    if (!isJson && !isMultipart) {
      return apiError(
        c,
        'CSRF_CONTENT_TYPE',
        'Permintaan harus menggunakan Content-Type application/json.',
        415,
      )
    }

    const origin = c.req.header('Origin')
    const host = c.req.header('Host')
    if (!origin || !host) {
      return apiError(
        c,
        'CSRF_ORIGIN',
        'Permintaan ditolak: Origin tidak dikenal.',
        403,
      )
    }
    let originHost: string
    try {
      originHost = new URL(origin).host
    } catch {
      return apiError(
        c,
        'CSRF_ORIGIN',
        'Permintaan ditolak: Origin tidak valid.',
        403,
      )
    }
    if (originHost !== host) {
      return apiError(
        c,
        'CSRF_ORIGIN',
        'Permintaan ditolak: Origin tidak sesuai.',
        403,
      )
    }

    await next()
  }
}
