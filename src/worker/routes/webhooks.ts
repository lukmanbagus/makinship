import { Hono } from 'hono'
import type { Env } from '../types'
import { apiError, readJson } from '../lib/http'
import { getSettingsMap } from '../lib/schema'
import { timingSafeEqual } from '../lib/password'
import { hashToken } from '../lib/session'
import {
  fulfillDonationPayment,
  fulfillOrderPayment,
  parseDanaNotificationAmount,
} from '../lib/payment'

export const webhookRoutes = new Hono<{ Bindings: Env }>()

/**
 * Endpoint penerima Android Notification Forwarder (MacroDroid / Tasker / dll.)
 * untuk verifikasi otomatis pembayaran QRIS DANA masuk.
 */
webhookRoutes.post('/payment-notification', async (c) => {
  const settings = await getSettingsMap(c.env.DB, [
    'payment_webhook_secret',
    'dana_notification_regex',
  ])
  const secret = (settings.payment_webhook_secret || '').trim()
  if (!secret) {
    return apiError(c, 'WEBHOOK_DISABLED', 'Webhook pembayaran belum diaktifkan.', 403)
  }

  const authHeader = c.req.header('Authorization') ?? ''
  const bearer = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : (c.req.header('X-Webhook-Secret') ?? '').trim()

  if (!bearer || !timingSafeEqual(bearer, secret)) {
    return apiError(c, 'UNAUTHORIZED', 'Token webhook tidak valid.', 401)
  }

  const payload = (await readJson(c)) as Record<string, unknown> | null
  if (!payload || typeof payload !== 'object') {
    return apiError(c, 'VALIDATION', 'Payload JSON tidak valid.', 400)
  }

  const source = String(payload.source ?? payload.package ?? payload.app ?? 'dana')
    .trim()
    .slice(0, 80)
  const rawTitle =
    typeof payload.title === 'string' ? payload.title.trim().slice(0, 200) : null
  const rawBody = String(
    payload.body ?? payload.text ?? payload.message ?? payload.content ?? '',
  )
    .trim()
    .slice(0, 1000)

  if (!rawBody) {
    return apiError(c, 'VALIDATION', 'Teks notifikasi kosong.', 400)
  }

  const now = Math.floor(Date.now() / 1000)
  // Window deduplikasi 2 menit agar retry dari HP tidak memproses ganda
  const bucket2m = Math.floor(now / 120)
  const fingerprint = await hashToken(`${source}|${rawTitle ?? ''}|${rawBody}|${bucket2m}`)

  const existing = await c.env.DB.prepare(
    'SELECT id FROM payment_notifications WHERE fingerprint = ?1',
  )
    .bind(fingerprint)
    .first<{ id: number }>()
  if (existing) {
    return c.json({ ok: true, duplicate: true })
  }

  const combinedText = `${rawTitle ?? ''} ${rawBody}`.trim()
  const parsedAmount = parseDanaNotificationAmount(
    combinedText,
    settings.dana_notification_regex,
  )

  let matchedType: 'order' | 'donation' | null = null
  let matchedId: number | null = null

  if (parsedAmount !== null) {
    const [orderMatches, donationMatches] = await Promise.all([
      c.env.DB.prepare(
        `SELECT id FROM orders
         WHERE status IN ('pending', 'awaiting_verification')
           AND payable_amount = ?1 AND expires_at > ?2`,
      )
        .bind(parsedAmount, now)
        .all<{ id: number }>(),
      c.env.DB.prepare(
        `SELECT id FROM donations
         WHERE status IN ('pending', 'awaiting_verification')
           AND payable_amount = ?1 AND expires_at > ?2`,
      )
        .bind(parsedAmount, now)
        .all<{ id: number }>(),
    ])

    const orders = orderMatches.results ?? []
    const donations = donationMatches.results ?? []
    const totalMatches = orders.length + donations.length

    // Konfirmasi otomatis hanya jika tepat 1 transaksi cocok (anti salah cocok)
    if (totalMatches === 1) {
      const origin = new URL(c.req.url).origin
      if (orders.length === 1) {
        matchedType = 'order'
        matchedId = orders[0].id
        await fulfillOrderPayment({
          db: c.env.DB,
          orderId: matchedId,
          origin,
          verifiedBy: 'webhook',
        })
      } else if (donations.length === 1) {
        matchedType = 'donation'
        matchedId = donations[0].id
        await fulfillDonationPayment({
          db: c.env.DB,
          donationId: matchedId,
          verifiedBy: 'webhook',
        })
      }
    }
  }

  await c.env.DB.prepare(
    `INSERT INTO payment_notifications
       (source, raw_title, raw_body, parsed_amount, matched_type, matched_id, fingerprint, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
  )
    .bind(
      source,
      rawTitle,
      rawBody,
      parsedAmount,
      matchedType,
      matchedId,
      fingerprint,
      now,
    )
    .run()

  return c.json({
    ok: true,
    parsedAmount,
    matched: matchedType ? { type: matchedType, id: matchedId } : null,
  })
})
