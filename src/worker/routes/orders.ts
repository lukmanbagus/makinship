import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types'
import { apiError, readJson } from '../lib/http'
import { firstIssueMessage } from '../../shared/schemas'
import { getSettingsMap } from '../lib/schema'
import {
  DEFAULT_PAYMENT_EXPIRY_MINUTES,
  DEFAULT_SITE_NAME,
  normalizeUniqueCodeMode,
  parseBoolSetting,
  parseIntSetting,
} from '../lib/config'
import {
  allocatePayableAmount,
  buildDynamicQrisFromSettings,
  type ProductOrderSnapshot,
} from '../lib/payment'
import {
  checkRateLimit,
  clientIp,
  createAccessTokenPair,
  generateReferenceCode,
} from '../lib/rateLimit'
import { hashToken } from '../lib/session'
import { notifyAdmin } from '../lib/email'
import { putImage, randomImageKey, validateImage } from '../lib/images'
import type { DeliveryType, PaymentStatus, PublicOrder } from '../../shared/types'

export const publicOrderRoutes = new Hono<{ Bindings: Env }>()
export const downloadRoutes = new Hono<{ Bindings: Env }>()

const createOrderSchema = z.object({
  productSlug: z.string().trim().min(1, 'Produk wajib dipilih.'),
  buyerName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  buyerEmail: z
    .string()
    .trim()
    .email('Format alamat email tidak valid.')
    .max(120, 'Alamat email terlalu panjang.'),
  buyerNote: z
    .string()
    .trim()
    .max(200, 'Catatan maksimal 200 karakter.')
    .optional()
    .or(z.literal('')),
})

interface OrderRow {
  id: number
  order_code: string
  access_token_hash: string
  product_id: number | null
  product_title: string
  product_snapshot: string
  buyer_name: string
  buyer_email: string
  buyer_note: string | null
  base_amount: number
  unique_code: number
  payable_amount: number
  qris_payload: string
  status: string
  proof_image_key: string | null
  paid_at: number | null
  expires_at: number
  created_at: number
}

function parseSnapshot(raw: string): ProductOrderSnapshot {
  try {
    return JSON.parse(raw) as ProductOrderSnapshot
  } catch {
    return {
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
}

function sanitizeDownloadFilename(name: string): string {
  const cleaned = name
    .replace(/[\r\n"\\]/g, '')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim()
  return cleaned || 'digital-product'
}

async function resolveEffectiveStatus(
  db: D1Database,
  row: OrderRow,
): Promise<PaymentStatus> {
  const now = Math.floor(Date.now() / 1000)
  if (row.status === 'pending' && now >= row.expires_at) {
    await db
      .prepare("UPDATE orders SET status = 'expired', updated_at = ?1 WHERE id = ?2 AND status = 'pending'")
      .bind(now, row.id)
      .run()
    return 'expired'
  }
  if (
    row.status === 'pending' ||
    row.status === 'awaiting_verification' ||
    row.status === 'paid' ||
    row.status === 'expired' ||
    row.status === 'cancelled'
  ) {
    return row.status
  }
  return 'pending'
}

async function loadAuthorizedOrder(
  db: D1Database,
  code: string,
  token: string,
): Promise<OrderRow | null> {
  if (!code || !token || token.length < 16) return null
  const tokenHash = await hashToken(token)
  return db
    .prepare(
      'SELECT * FROM orders WHERE order_code = ?1 AND access_token_hash = ?2',
    )
    .bind(code, tokenHash)
    .first<OrderRow>()
}

async function toPublicOrder(
  db: D1Database,
  row: OrderRow,
  rawToken: string,
  merchantName: string,
): Promise<PublicOrder> {
  const status = await resolveEffectiveStatus(db, row)
  const snapshot = parseSnapshot(row.product_snapshot)
  const isPaid = status === 'paid'

  let downloadCount = 0
  let maxDownloads = snapshot.downloadLimit || 5
  let downloadExpiresAt: number | null = null

  if (isPaid && snapshot.digitalFileKey) {
    const tokenRow = await db
      .prepare(
        `SELECT download_count, max_downloads, expires_at
         FROM download_tokens WHERE order_id = ?1
         ORDER BY created_at DESC LIMIT 1`,
      )
      .bind(row.id)
      .first<{
        download_count: number
        max_downloads: number
        expires_at: number
      }>()
    if (tokenRow) {
      downloadCount = tokenRow.download_count
      maxDownloads = tokenRow.max_downloads
      downloadExpiresAt = tokenRow.expires_at
    }
  }

  const downloadUrl =
    isPaid && snapshot.digitalFileKey
      ? `/api/public/orders/${encodeURIComponent(row.order_code)}/download?token=${encodeURIComponent(rawToken)}`
      : null

  return {
    orderCode: row.order_code,
    productTitle: row.product_title,
    productSlug: snapshot.slug,
    deliveryType: (snapshot.deliveryType ?? 'file') as DeliveryType,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    baseAmount: row.base_amount,
    uniqueCode: row.unique_code,
    payableAmount: row.payable_amount,
    qrisPayload: row.qris_payload,
    merchantName,
    status,
    hasProof: Boolean(row.proof_image_key),
    expiresAt: row.expires_at,
    paidAt: row.paid_at,
    createdAt: row.created_at,
    downloadUrl,
    downloadFileName: isPaid ? snapshot.digitalFileName : null,
    downloadCount,
    maxDownloads,
    downloadExpiresAt,
    digitalExternalUrl: isPaid ? snapshot.digitalExternalUrl : null,
    digitalNote: isPaid ? snapshot.digitalNote : null,
  }
}

publicOrderRoutes.post('/', async (c) => {
  const settings = await getSettingsMap(c.env.DB)
  if (!parseBoolSetting(settings.module_commerce_enabled, true)) {
    return apiError(c, 'MODULE_DISABLED', 'Toko produk digital sedang tidak aktif.', 403)
  }
  if (!(settings.qris_static_payload || '').trim()) {
    return apiError(
      c,
      'QRIS_NOT_CONFIGURED',
      'Metode pembayaran QRIS belum diatur oleh pemilik situs.',
      503,
    )
  }

  const allowed = await checkRateLimit(c.env.DB, 'create_order', clientIp(c), 12, 900)
  if (!allowed) {
    return apiError(
      c,
      'RATE_LIMIT',
      'Terlalu banyak permintaan pesanan. Silakan coba lagi beberapa menit lagi.',
      429,
    )
  }

  const parsed = createOrderSchema.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data

  const product = await c.env.DB.prepare(
    `SELECT * FROM products
     WHERE slug = ?1 AND product_type = 'digital' AND status = 'published'`,
  )
    .bind(input.productSlug)
    .first<{
      id: number
      slug: string
      title: string
      price: number
      delivery_type: string | null
      digital_file_key: string | null
      digital_file_name: string | null
      digital_file_size: number | null
      digital_file_mime: string | null
      digital_external_url: string | null
      digital_note: string | null
      download_limit: number
      download_expiry_days: number
    }>()

  if (!product) {
    return apiError(c, 'NOT_FOUND', 'Produk digital tidak ditemukan.', 404)
  }
  if (product.price < 100) {
    return apiError(c, 'VALIDATION', 'Harga produk tidak valid untuk pembayaran QRIS.', 400)
  }

  const now = Math.floor(Date.now() / 1000)
  const expiryMinutes = parseIntSetting(
    settings.payment_expiry_minutes,
    DEFAULT_PAYMENT_EXPIRY_MINUTES,
    10,
    180,
  )
  const expiresAt = now + expiryMinutes * 60
  const uniqueMode = normalizeUniqueCodeMode(settings.unique_code_mode)
  const { uniqueCode, payableAmount } = await allocatePayableAmount(
    c.env.DB,
    product.price,
    uniqueMode,
    now,
  )

  const orderCode = generateReferenceCode('INV')
  const { token, tokenHash } = await createAccessTokenPair()

  let qrisPayload: string
  let merchantName: string
  try {
    const qris = buildDynamicQrisFromSettings(settings, payableAmount, orderCode)
    qrisPayload = qris.qrisPayload
    merchantName = qris.merchantName
  } catch (err) {
    return apiError(
      c,
      'QRIS_ERROR',
      err instanceof Error ? err.message : 'Gagal membuat QRIS dinamis.',
      500,
    )
  }

  const snapshot: ProductOrderSnapshot = {
    slug: product.slug,
    deliveryType: (product.delivery_type ?? 'file') as DeliveryType,
    digitalFileKey: product.digital_file_key,
    digitalFileName: product.digital_file_name,
    digitalFileSize: product.digital_file_size,
    digitalFileMime: product.digital_file_mime,
    digitalExternalUrl: product.digital_external_url,
    digitalNote: product.digital_note,
    downloadLimit: product.download_limit || 5,
    downloadExpiryDays: product.download_expiry_days || 7,
  }

  await c.env.DB.prepare(
    `INSERT INTO orders (
       order_code, access_token_hash, product_id, product_title, product_snapshot,
       buyer_name, buyer_email, buyer_note, base_amount, unique_code, payable_amount,
       qris_payload, status, expires_at, created_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', ?13, ?14, ?14)`,
  )
    .bind(
      orderCode,
      tokenHash,
      product.id,
      product.title,
      JSON.stringify(snapshot),
      input.buyerName,
      input.buyerEmail.toLowerCase(),
      input.buyerNote || null,
      product.price,
      uniqueCode,
      payableAmount,
      qrisPayload,
      expiresAt,
      now,
    )
    .run()

  const created = await c.env.DB.prepare(
    'SELECT * FROM orders WHERE order_code = ?1',
  )
    .bind(orderCode)
    .first<OrderRow>()

  // Notifikasi ringan ke admin bahwa ada pesanan baru
  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Pesanan Baru (${orderCode})`,
      `Produk: ${product.title}\nPembeli: ${input.buyerName} (${input.buyerEmail})\nTotal QRIS: Rp${payableAmount.toLocaleString('id-ID')}`,
    ),
  )

  return c.json(
    {
      accessToken: token,
      order: await toPublicOrder(c.env.DB, created!, token, merchantName),
    },
    201,
  )
})

publicOrderRoutes.get('/:code', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const order = await loadAuthorizedOrder(c.env.DB, code, token)
  if (!order) {
    return apiError(c, 'NOT_FOUND', 'Pesanan tidak ditemukan atau tautan akses tidak valid.', 404)
  }
  const settings = await getSettingsMap(c.env.DB, ['qris_merchant_name', 'site_name'])
  const merchantName =
    settings.qris_merchant_name || settings.site_name || DEFAULT_SITE_NAME

  return c.json({
    order: await toPublicOrder(c.env.DB, order, token, merchantName),
  })
})

publicOrderRoutes.post('/:code/confirm-claim', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const order = await loadAuthorizedOrder(c.env.DB, code, token)
  if (!order) {
    return apiError(c, 'NOT_FOUND', 'Pesanan tidak ditemukan.', 404)
  }
  const status = await resolveEffectiveStatus(c.env.DB, order)
  if (status === 'paid') {
    return c.json({ ok: true, status: 'paid' })
  }
  if (status === 'expired' || status === 'cancelled') {
    return apiError(c, 'EXPIRED', 'Pesanan sudah kedaluwarsa atau dibatalkan.', 400)
  }

  const now = Math.floor(Date.now() / 1000)
  await c.env.DB.prepare(
    `UPDATE orders SET status = 'awaiting_verification', updated_at = ?1
     WHERE id = ?2 AND status = 'pending'`,
  )
    .bind(now, order.id)
    .run()

  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Konfirmasi Bayar (${order.order_code})`,
      `Pembeli ${order.buyer_name} (${order.buyer_email}) menyatakan sudah membayar Rp${order.payable_amount.toLocaleString('id-ID')} untuk "${order.product_title}". Silakan cek mutasi DANA dan konfirmasi di Panel Admin.`,
    ),
  )

  return c.json({ ok: true, status: 'awaiting_verification' })
})

publicOrderRoutes.post('/:code/proof', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const order = await loadAuthorizedOrder(c.env.DB, code, token)
  if (!order) {
    return apiError(c, 'NOT_FOUND', 'Pesanan tidak ditemukan.', 404)
  }
  const status = await resolveEffectiveStatus(c.env.DB, order)
  if (status === 'expired' || status === 'cancelled') {
    return apiError(c, 'EXPIRED', 'Pesanan sudah kedaluwarsa atau dibatalkan.', 400)
  }

  const form = await c.req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) {
    return apiError(c, 'VALIDATION', 'Berkas bukti pembayaran wajib dipilih.', 400)
  }
  const buffer = await file.arrayBuffer()
  const validated = validateImage(new Uint8Array(buffer), file.type)
  if ('error' in validated) {
    return apiError(c, 'VALIDATION', validated.error, 400)
  }

  const key = randomImageKey('proofs/orders', validated.extension)
  await putImage(c.env.BUCKET, key, buffer, validated.contentType)

  const now = Math.floor(Date.now() / 1000)
  const nextStatus = status === 'paid' ? 'paid' : 'awaiting_verification'
  await c.env.DB.prepare(
    `UPDATE orders SET proof_image_key = ?1, status = ?2, updated_at = ?3 WHERE id = ?4`,
  )
    .bind(key, nextStatus, now, order.id)
    .run()

  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Bukti Transfer Diunggah (${order.order_code})`,
      `Pembeli ${order.buyer_name} mengunggah bukti transfer untuk "${order.product_title}" senilai Rp${order.payable_amount.toLocaleString('id-ID')}. Cek di Admin → Pesanan.`,
    ),
  )

  return c.json({ ok: true, status: nextStatus })
})

/** Unduh file langsung dari halaman status pesanan (menggunakan access_token pesanan). */
publicOrderRoutes.get('/:code/download', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const order = await loadAuthorizedOrder(c.env.DB, code, token)
  if (!order || order.status !== 'paid') {
    return apiError(c, 'FORBIDDEN', 'Akses unduhan tidak tersedia untuk pesanan ini.', 403)
  }

  const snapshot = parseSnapshot(order.product_snapshot)
  if (!snapshot.digitalFileKey) {
    return apiError(c, 'NOT_FOUND', 'Produk ini tidak memiliki berkas unduhan.', 404)
  }

  const now = Math.floor(Date.now() / 1000)
  const dlToken = await c.env.DB.prepare(
    `SELECT token_hash, max_downloads, download_count, expires_at
     FROM download_tokens WHERE order_id = ?1
     ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(order.id)
    .first<{
      token_hash: string
      max_downloads: number
      download_count: number
      expires_at: number
    }>()

  if (!dlToken) {
    return apiError(c, 'EXPIRED', 'Tautan unduhan belum tersedia. Hubungi admin.', 410)
  }
  if (now > dlToken.expires_at) {
    return apiError(c, 'EXPIRED', 'Masa berlaku tautan unduhan sudah habis.', 410)
  }
  if (dlToken.download_count >= dlToken.max_downloads) {
    return apiError(c, 'LIMIT_REACHED', 'Batas maksimum unduhan sudah tercapai.', 410)
  }

  const inc = await c.env.DB.prepare(
    `UPDATE download_tokens SET download_count = download_count + 1
     WHERE token_hash = ?1 AND download_count < max_downloads`,
  )
    .bind(dlToken.token_hash)
    .run()

  if (!inc.meta.changes) {
    return apiError(c, 'LIMIT_REACHED', 'Batas maksimum unduhan sudah tercapai.', 410)
  }

  const object = await c.env.BUCKET.get(snapshot.digitalFileKey)
  if (!object) {
    return apiError(c, 'NOT_FOUND', 'Berkas produk tidak ditemukan di penyimpanan.', 404)
  }

  const headers = new Headers()
  headers.set(
    'Content-Type',
    snapshot.digitalFileMime ||
      object.httpMetadata?.contentType ||
      'application/octet-stream',
  )
  headers.set(
    'Content-Disposition',
    `attachment; filename="${sanitizeDownloadFilename(snapshot.digitalFileName || 'product')}"`,
  )
  headers.set('Cache-Control', 'private, no-store')
  headers.set('X-Content-Type-Options', 'nosniff')
  return new Response(object.body, { headers })
})

/** Unduh file via tautan email (`/api/downloads/:token`). */
downloadRoutes.get('/:token', async (c) => {
  const rawToken = c.req.param('token')
  if (!rawToken || rawToken.length < 16) {
    return apiError(c, 'NOT_FOUND', 'Tautan unduhan tidak valid.', 404)
  }

  const tokenHash = await hashToken(rawToken)
  const row = await c.env.DB.prepare(
    `SELECT dt.token_hash, dt.max_downloads, dt.download_count, dt.expires_at,
            o.status, o.product_snapshot
     FROM download_tokens dt
     JOIN orders o ON o.id = dt.order_id
     WHERE dt.token_hash = ?1`,
  )
    .bind(tokenHash)
    .first<{
      token_hash: string
      max_downloads: number
      download_count: number
      expires_at: number
      status: string
      product_snapshot: string
    }>()

  if (!row || row.status !== 'paid') {
    return apiError(c, 'NOT_FOUND', 'Tautan unduhan tidak valid atau sudah dicabut.', 404)
  }

  const now = Math.floor(Date.now() / 1000)
  if (now > row.expires_at) {
    return apiError(c, 'EXPIRED', 'Masa berlaku tautan unduhan sudah habis.', 410)
  }
  if (row.download_count >= row.max_downloads) {
    return apiError(c, 'LIMIT_REACHED', 'Batas maksimum unduhan telah tercapai.', 410)
  }

  const snapshot = parseSnapshot(row.product_snapshot)
  if (!snapshot.digitalFileKey) {
    return apiError(c, 'NOT_FOUND', 'Berkas produk tidak ditemukan.', 404)
  }

  const inc = await c.env.DB.prepare(
    `UPDATE download_tokens SET download_count = download_count + 1
     WHERE token_hash = ?1 AND download_count < max_downloads`,
  )
    .bind(row.token_hash)
    .run()

  if (!inc.meta.changes) {
    return apiError(c, 'LIMIT_REACHED', 'Batas maksimum unduhan telah tercapai.', 410)
  }

  const object = await c.env.BUCKET.get(snapshot.digitalFileKey)
  if (!object) {
    return apiError(c, 'NOT_FOUND', 'Berkas produk tidak ditemukan di penyimpanan.', 404)
  }

  const headers = new Headers()
  headers.set(
    'Content-Type',
    snapshot.digitalFileMime ||
      object.httpMetadata?.contentType ||
      'application/octet-stream',
  )
  headers.set(
    'Content-Disposition',
    `attachment; filename="${sanitizeDownloadFilename(snapshot.digitalFileName || 'product')}"`,
  )
  headers.set('Cache-Control', 'private, no-store')
  headers.set('X-Content-Type-Options', 'nosniff')
  return new Response(object.body, { headers })
})
