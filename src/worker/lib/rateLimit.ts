import type { Context } from 'hono'
import { hashToken } from './session'

export function clientIp(c: Context): string {
  return (
    c.req.header('CF-Connecting-IP') ??
    c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

export async function checkRateLimit(
  db: D1Database,
  bucket: string,
  ip: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000)
  const cutoff = now - windowSeconds
  const row = await db
    .prepare(
      'SELECT COUNT(*) AS count FROM rate_limits WHERE bucket = ?1 AND ip = ?2 AND at > ?3',
    )
    .bind(bucket, ip, cutoff)
    .first<{ count: number }>()
  if ((row?.count ?? 0) >= limit) {
    return false
  }
  await db.batch([
    db
      .prepare('INSERT INTO rate_limits (bucket, ip, at) VALUES (?1, ?2, ?3)')
      .bind(bucket, ip, now),
    db
      .prepare('DELETE FROM rate_limits WHERE bucket = ?1 AND at <= ?2')
      .bind(bucket, cutoff),
  ])
  return true
}

export function generateRandomToken(byteLength = 24): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength))
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateReferenceCode(prefix: 'INV' | 'DON'): string {
  const now = new Date()
  const yy = String(now.getUTCFullYear()).slice(-2)
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(now.getUTCDate()).padStart(2, '0')
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  let suffix = ''
  for (const byte of bytes) {
    suffix += CODE_CHARS[byte % CODE_CHARS.length]
  }
  return `${prefix}-${yy}${mm}${dd}-${suffix}`
}

export async function createAccessTokenPair(): Promise<{
  token: string
  tokenHash: string
}> {
  const token = generateRandomToken(24)
  const tokenHash = await hashToken(token)
  return { token, tokenHash }
}
