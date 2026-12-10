import { convertStaticToDynamicQris } from '../../shared/qris'
import { normalizeLanguage } from '../../shared/i18n'
import { DEFAULT_CURRENCY, normalizeCurrency } from '../../shared/currency'
import type { DeliveryType, UniqueCodeMode } from '../../shared/types'
import {
  DEFAULT_DANA_REGEX,
  DEFAULT_SITE_NAME,
  normalizeQrisMode,
  normalizeUniqueCodeMode,
  parseBoolSetting,
} from './config'
import {
  buildDigitalOrderEmail,
  buildDonationThankYouEmail,
  notifyAdmin,
  sendEmail,
} from './email'
import { generateRandomToken } from './rateLimit'
import { getSettingsMap } from './schema'
import { hashToken } from './session'

export interface ProductOrderSnapshot {
  slug: string | null
  deliveryType: DeliveryType
  digitalFileKey: string | null
  digitalFileName: string | null
  digitalFileSize: number | null
  digitalFileMime: string | null
  digitalExternalUrl: string | null
  digitalNote: string | null
  downloadLimit: number
  downloadExpiryDays: number
}

/**
 * Mengalokasikan kode unik (1..999) yang tidak bertabrakan dengan transaksi
 * pending / awaiting_verification aktif di tabel orders maupun donations.
 */
export async function allocatePayableAmount(
  db: D1Database,
  baseAmount: number,
  mode: UniqueCodeMode,
  nowSec: number,
): Promise<{ uniqueCode: number; payableAmount: number }> {
  const cleanBase = Math.max(1, Math.trunc(baseAmount))
  if (mode === 'off') {
    return { uniqueCode: 0, payableAmount: cleanBase }
  }

  const [orderAmounts, donationAmounts] = await Promise.all([
    db
      .prepare(
        `SELECT payable_amount FROM orders
         WHERE status IN ('pending', 'awaiting_verification') AND expires_at > ?1`,
      )
      .bind(nowSec)
      .all<{ payable_amount: number }>(),
    db
      .prepare(
        `SELECT payable_amount FROM donations
         WHERE status IN ('pending', 'awaiting_verification') AND expires_at > ?1`,
      )
      .bind(nowSec)
      .all<{ payable_amount: number }>(),
  ])

  const occupied = new Set<number>()
  for (const row of orderAmounts.results ?? []) occupied.add(row.payable_amount)
  for (const row of donationAmounts.results ?? []) occupied.add(row.payable_amount)

  const effectiveMode: 'add' | 'subtract' =
    mode === 'subtract' && cleanBase > 1500 ? 'subtract' : 'add'

  const startOffset =
    (crypto.getRandomValues(new Uint16Array(1))[0] % 999) + 1

  for (let i = 0; i < 999; i++) {
    const code = ((startOffset + i - 1) % 999) + 1
    const candidate =
      effectiveMode === 'subtract' ? cleanBase - code : cleanBase + code
    if (candidate >= 100 && !occupied.has(candidate)) {
      return { uniqueCode: code, payableAmount: candidate }
    }
  }

  // Fallback jika hampir semua 999 slot terpakai
  return {
    uniqueCode: startOffset,
    payableAmount:
      effectiveMode === 'subtract'
        ? Math.max(100, cleanBase - startOffset)
        : cleanBase + startOffset,
  }
}

export function buildDynamicQrisFromSettings(
  settings: Record<string, string>,
  payableAmount: number,
  referenceCode: string,
): { qrisPayload: string; merchantName: string } {
  const staticPayload = (settings.qris_static_payload || '').trim()
  if (!staticPayload) {
    throw new Error(
      'QRIS statis belum dikonfigurasi oleh admin. Silakan atur di Pengaturan Pembayaran.',
    )
  }
  const mode = normalizeQrisMode(settings.qris_mode)
  const includeOrderRef = parseBoolSetting(
    settings.include_order_ref_in_qris,
    false,
  )
  const qrisPayload = convertStaticToDynamicQris(staticPayload, payableAmount, {
    mode,
    includeOrderRef,
    orderRef: referenceCode,
  })
  return {
    qrisPayload,
    merchantName: (
      settings.qris_merchant_name ||
      settings.site_name ||
      DEFAULT_SITE_NAME
    ).trim(),
  }
}

/**
 * Mengekstrak nominal Rupiah dari teks notifikasi aplikasi DANA / QRIS.
 * Mendukung format: "Rp50.123", "Rp 50.123,00", "Rp50,123", "IDR 50.123".
 */
export function parseDanaNotificationAmount(
  text: string,
  customRegex?: string,
): number | null {
  if (!text) return null
  const patterns: RegExp[] = []
  if (customRegex && customRegex.trim()) {
    try {
      patterns.push(new RegExp(customRegex.trim(), 'i'))
    } catch {
      // Abaikan regex custom yang tidak valid
    }
  }
  patterns.push(
    new RegExp(DEFAULT_DANA_REGEX, 'i'),
    /(?:IDR\s*)([0-9][0-9.,]*)/i,
  )

  for (const regex of patterns) {
    const match = text.match(regex)
    if (!match) continue
    const rawNum = (match[1] ?? match[0]).trim()
    const parsed = parseIndonesianAmountToken(rawNum)
    if (parsed !== null && parsed >= 100) return parsed
  }
  return null
}

function parseIndonesianAmountToken(raw: string): number | null {
  let cleaned = raw.replace(/[^0-9.,]/g, '')
  if (!cleaned) return null
  // Hapus sen desimal seperti ",00" atau ".00" di akhir
  cleaned = cleaned.replace(/[.,]\d{2}$/, (sep) => {
    // Jika panjang sebelumnya minimal 1 digit dan akhirannya .00 atau ,00, buang desimal
    return sep.endsWith('00') ? '' : sep
  })
  const digits = cleaned.replace(/[.,]/g, '')
  if (!/^\d+$/.test(digits)) return null
  const num = Number(digits)
  if (!Number.isSafeInteger(num) || num <= 0) return null
  return num
}

export async function issueDownloadTokenForOrder(
  db: D1Database,
  orderId: number,
  maxDownloads: number,
  expiryDays: number,
): Promise<{ rawToken: string; expiresAt: number }> {
  const rawToken = generateRandomToken(24)
  const tokenHash = await hashToken(rawToken)
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + Math.max(1, expiryDays) * 86400

  await db
    .prepare(
      `INSERT INTO download_tokens (token_hash, order_id, max_downloads, download_count, expires_at, created_at)
       VALUES (?1, ?2, ?3, 0, ?4, ?5)`,
    )
    .bind(tokenHash, orderId, Math.max(1, maxDownloads), expiresAt, now)
    .run()

  return { rawToken, expiresAt }
}

export async function fulfillOrderPayment(params: {
  db: D1Database
  orderId: number
  origin: string
  verifiedBy: 'manual' | 'webhook'
  rawOrderAccessToken?: string
}): Promise<{ ok: boolean; alreadyPaid?: boolean; emailSent?: boolean; emailError?: string }> {
  const { db, orderId, origin, verifiedBy, rawOrderAccessToken } = params

  const order = await db
    .prepare('SELECT * FROM orders WHERE id = ?1')
    .bind(orderId)
    .first<{
      id: number
      order_code: string
      product_id: number | null
      product_title: string
      product_snapshot: string
      buyer_name: string
      buyer_email: string
      payable_amount: number
      status: string
    }>()

  if (!order) return { ok: false }
  if (order.status === 'paid') return { ok: true, alreadyPaid: true }

  const now = Math.floor(Date.now() / 1000)
  const update = await db
    .prepare(
      `UPDATE orders
       SET status = 'paid', paid_at = ?1, verified_by = ?2, updated_at = ?1
       WHERE id = ?3 AND status != 'paid'`,
    )
    .bind(now, verifiedBy, orderId)
    .run()

  if (!update.meta.changes) {
    return { ok: true, alreadyPaid: true }
  }

  if (order.product_id) {
    await db
      .prepare('UPDATE products SET sales_count = sales_count + 1 WHERE id = ?1')
      .bind(order.product_id)
      .run()
  }

  let snapshot: ProductOrderSnapshot
  try {
    snapshot = JSON.parse(order.product_snapshot) as ProductOrderSnapshot
  } catch {
    snapshot = {
      slug: null,
      deliveryType: 'file',
      digitalFileKey: null,
      digitalFileName: null,
      digitalFileSize: null,
      digitalFileMime: null,
      digitalExternalUrl: null,
      digitalNote: null,
      downloadLimit: 5,
      downloadExpiryDays: 7,
    }
  }

  let downloadUrl: string | null = null
  if (snapshot.digitalFileKey) {
    const issued = await issueDownloadTokenForOrder(
      db,
      order.id,
      snapshot.downloadLimit || 5,
      snapshot.downloadExpiryDays || 7,
    )
    downloadUrl = `${origin}/api/downloads/${issued.rawToken}`
  }

  const settings = await getSettingsMap(db, [
    'site_name',
    'language',
    'currency',
  ])

  const orderStatusUrl = rawOrderAccessToken
    ? `${origin}/pesanan/${encodeURIComponent(order.order_code)}?token=${encodeURIComponent(rawOrderAccessToken)}`
    : null

  const emailContent = buildDigitalOrderEmail({
    siteName: settings.site_name || DEFAULT_SITE_NAME,
    language: normalizeLanguage(settings.language),
    currency: normalizeCurrency(settings.currency ?? DEFAULT_CURRENCY),
    orderCode: order.order_code,
    buyerName: order.buyer_name,
    productTitle: order.product_title,
    payableAmount: order.payable_amount,
    deliveryType: snapshot.deliveryType,
    downloadUrl,
    downloadFileName: snapshot.digitalFileName,
    maxDownloads: snapshot.downloadLimit || 5,
    downloadExpiryDays: snapshot.downloadExpiryDays || 7,
    digitalExternalUrl: snapshot.digitalExternalUrl,
    digitalNote: snapshot.digitalNote,
    orderStatusUrl,
  })
  emailContent.to = order.buyer_email

  const emailResult = await sendEmail(db, emailContent)
  if (emailResult.ok) {
    await db
      .prepare('UPDATE orders SET email_sent_at = ?1, email_error = NULL WHERE id = ?2')
      .bind(now, order.id)
      .run()
  } else {
    await db
      .prepare('UPDATE orders SET email_error = ?1 WHERE id = ?2')
      .bind(emailResult.error ?? 'Gagal mengirim email.', order.id)
      .run()
  }

  if (verifiedBy === 'webhook') {
    await notifyAdmin(
      db,
      `Pesanan Lunas Otomatis (${order.order_code})`,
      `Produk: ${order.product_title}\nPembeli: ${order.buyer_name} (${order.buyer_email})\nNominal: Rp${order.payable_amount.toLocaleString('id-ID')}\nEmail produk: ${emailResult.ok ? 'Terkirim' : emailResult.error ?? 'Gagal'}`,
    )
  }

  return {
    ok: true,
    emailSent: emailResult.ok,
    emailError: emailResult.error,
  }
}

export async function resendOrderDeliveryEmail(params: {
  db: D1Database
  orderId: number
  origin: string
}): Promise<{ ok: boolean; error?: string }> {
  const { db, orderId, origin } = params
  const order = await db
    .prepare('SELECT * FROM orders WHERE id = ?1')
    .bind(orderId)
    .first<{
      id: number
      order_code: string
      product_title: string
      product_snapshot: string
      buyer_name: string
      buyer_email: string
      payable_amount: number
      status: string
    }>()
  if (!order || order.status !== 'paid') {
    return { ok: false, error: 'Pesanan belum berstatus lunas.' }
  }

  let snapshot: ProductOrderSnapshot
  try {
    snapshot = JSON.parse(order.product_snapshot) as ProductOrderSnapshot
  } catch {
    return { ok: false, error: 'Data produk pada pesanan tidak valid.' }
  }

  let downloadUrl: string | null = null
  if (snapshot.digitalFileKey) {
    const issued = await issueDownloadTokenForOrder(
      db,
      order.id,
      snapshot.downloadLimit || 5,
      snapshot.downloadExpiryDays || 7,
    )
    downloadUrl = `${origin}/api/downloads/${issued.rawToken}`
  }

  const settings = await getSettingsMap(db, ['site_name', 'language', 'currency'])
  const emailContent = buildDigitalOrderEmail({
    siteName: settings.site_name || DEFAULT_SITE_NAME,
    language: normalizeLanguage(settings.language),
    currency: normalizeCurrency(settings.currency ?? DEFAULT_CURRENCY),
    orderCode: order.order_code,
    buyerName: order.buyer_name,
    productTitle: order.product_title,
    payableAmount: order.payable_amount,
    deliveryType: snapshot.deliveryType,
    downloadUrl,
    downloadFileName: snapshot.digitalFileName,
    maxDownloads: snapshot.downloadLimit || 5,
    downloadExpiryDays: snapshot.downloadExpiryDays || 7,
    digitalExternalUrl: snapshot.digitalExternalUrl,
    digitalNote: snapshot.digitalNote,
    orderStatusUrl: null,
  })
  emailContent.to = order.buyer_email

  const now = Math.floor(Date.now() / 1000)
  const result = await sendEmail(db, emailContent)
  if (result.ok) {
    await db
      .prepare('UPDATE orders SET email_sent_at = ?1, email_error = NULL, updated_at = ?1 WHERE id = ?2')
      .bind(now, order.id)
      .run()
    return { ok: true }
  }
  await db
    .prepare('UPDATE orders SET email_error = ?1, updated_at = ?2 WHERE id = ?3')
    .bind(result.error ?? 'Gagal mengirim email.', now, order.id)
    .run()
  return { ok: false, error: result.error }
}

export async function fulfillDonationPayment(params: {
  db: D1Database
  donationId: number
  verifiedBy: 'manual' | 'webhook'
}): Promise<{ ok: boolean; alreadyPaid?: boolean }> {
  const { db, donationId, verifiedBy } = params
  const donation = await db
    .prepare('SELECT * FROM donations WHERE id = ?1')
    .bind(donationId)
    .first<{
      id: number
      donation_code: string
      supporter_name: string
      supporter_email: string | null
      is_anonymous: number
      message: string | null
      base_amount: number
      payable_amount: number
      status: string
    }>()

  if (!donation) return { ok: false }
  if (donation.status === 'paid') return { ok: true, alreadyPaid: true }

  const now = Math.floor(Date.now() / 1000)
  const update = await db
    .prepare(
      `UPDATE donations
       SET status = 'paid', paid_at = ?1, verified_by = ?2, updated_at = ?1
       WHERE id = ?3 AND status != 'paid'`,
    )
    .bind(now, verifiedBy, donationId)
    .run()

  if (!update.meta.changes) {
    return { ok: true, alreadyPaid: true }
  }

  const settings = await getSettingsMap(db, [
    'site_name',
    'creator_name',
    'language',
    'currency',
  ])

  if (donation.supporter_email) {
    const email = buildDonationThankYouEmail({
      siteName: settings.site_name || DEFAULT_SITE_NAME,
      creatorName:
        settings.creator_name || settings.site_name || DEFAULT_SITE_NAME,
      language: normalizeLanguage(settings.language),
      currency: normalizeCurrency(settings.currency ?? DEFAULT_CURRENCY),
      donationCode: donation.donation_code,
      supporterName:
        donation.is_anonymous === 1 ? 'Supporter' : donation.supporter_name,
      amount: donation.base_amount,
      message: donation.message,
    })
    email.to = donation.supporter_email
    const res = await sendEmail(db, email)
    if (res.ok) {
      await db
        .prepare('UPDATE donations SET email_sent_at = ?1 WHERE id = ?2')
        .bind(now, donation.id)
        .run()
    }
  }

  if (verifiedBy === 'webhook') {
    const displayName =
      donation.is_anonymous === 1 ? 'Anonim' : donation.supporter_name
    await notifyAdmin(
      db,
      `Donasi Masuk Otomatis (${donation.donation_code})`,
      `Dari: ${displayName}\nNominal: Rp${donation.base_amount.toLocaleString('id-ID')} (Transfer: Rp${donation.payable_amount.toLocaleString('id-ID')})${donation.message ? `\nPesan: "${donation.message}"` : ''}`,
    )
  }

  return { ok: true }
}

export function normalizeUniqueModeFromSettings(
  settings: Record<string, string>,
): UniqueCodeMode {
  return normalizeUniqueCodeMode(settings.unique_code_mode)
}
