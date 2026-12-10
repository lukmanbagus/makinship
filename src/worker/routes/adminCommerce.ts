import { Hono } from 'hono'
import { z } from 'zod'
import { apiError, readJson } from '../lib/http'
import type { AppEnv } from '../lib/auth'
import { firstIssueMessage } from '../../shared/schemas'
import { convertStaticToDynamicQris } from '../../shared/qris'
import {
  fulfillDonationPayment,
  fulfillOrderPayment,
  issueDownloadTokenForOrder,
  resendOrderDeliveryEmail,
  type ProductOrderSnapshot,
} from '../lib/payment'
import { sendEmail, sendTelegramNotification } from '../lib/email'
import { getSettingsMap } from '../lib/schema'
import { DEFAULT_SITE_NAME, normalizeQrisMode, parseBoolSetting } from '../lib/config'
import type {
  DeliveryType,
  Donation,
  DonationMilestone,
  Order,
  PaymentNotificationLog,
  PaymentStatus,
} from '../../shared/types'

export const adminCommerceRoutes = new Hono<AppEnv>()

const MAX_DIGITAL_FILE_BYTES = 90 * 1024 * 1024 // 90 MB (aman di bawah limit 100 MB Worker)

// ---------- Upload file produk digital ke R2 privat (digital/) ----------

adminCommerceRoutes.post('/upload-digital', async (c) => {
  let form: FormData
  try {
    form = await c.req.formData()
  } catch {
    return apiError(c, 'INVALID_UPLOAD', 'Berkas tidak dapat dibaca.', 400)
  }

  const file = form.get('file')
  if (!(file instanceof File)) {
    return apiError(c, 'INVALID_UPLOAD', 'Berkas produk digital wajib dipilih.', 400)
  }
  if (file.size <= 0) {
    return apiError(c, 'INVALID_UPLOAD', 'Berkas tidak boleh kosong.', 400)
  }
  if (file.size > MAX_DIGITAL_FILE_BYTES) {
    return apiError(
      c,
      'FILE_TOO_LARGE',
      'Ukuran berkas maksimal 90 MB. Untuk berkas lebih besar, gunakan tipe pengiriman Tautan Eksternal.',
      400,
    )
  }

  const safeBase = file.name
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120)
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  let hex = ''
  for (const b of bytes) hex += b.toString(16).padStart(2, '0')
  const key = `digital/${Date.now().toString(36)}-${hex}-${safeBase || 'file.bin'}`

  const contentType = file.type || 'application/octet-stream'
  await c.env.BUCKET.put(key, file.stream(), {
    httpMetadata: {
      contentType,
      cacheControl: 'private, no-store',
    },
  })

  return c.json(
    {
      key,
      fileName: file.name.slice(0, 180),
      fileSize: file.size,
      fileMime: contentType,
    },
    201,
  )
})

// ---------- Stream bukti pembayaran privat khusus Admin ----------

adminCommerceRoutes.get('/proofs/*', async (c) => {
  let key: string
  try {
    key = decodeURIComponent(c.req.path.replace(/^\/api\/admin\/proofs\//, ''))
  } catch {
    return apiError(c, 'NOT_FOUND', 'Bukti tidak ditemukan.', 404)
  }
  if (!key || key.includes('..')) {
    return apiError(c, 'NOT_FOUND', 'Bukti tidak ditemukan.', 404)
  }
  const fullKey = key.startsWith('proofs/') ? key : `proofs/${key}`
  const object = await c.env.BUCKET.get(fullKey)
  if (!object) {
    return apiError(c, 'NOT_FOUND', 'Bukti tidak ditemukan.', 404)
  }
  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('Cache-Control', 'private, max-age=3600')
  headers.set('X-Content-Type-Options', 'nosniff')
  return new Response(object.body, { headers })
})

// ---------- Pesanan Digital ----------

interface AdminOrderRow {
  id: number
  order_code: string
  product_id: number | null
  product_title: string
  product_snapshot: string
  buyer_name: string
  buyer_email: string
  buyer_note: string | null
  base_amount: number
  unique_code: number
  payable_amount: number
  status: string
  proof_image_key: string | null
  email_sent_at: number | null
  email_error: string | null
  paid_at: number | null
  verified_by: string | null
  expires_at: number
  created_at: number
  updated_at: number
  dl_count: number | null
  dl_max: number | null
  dl_expires_at: number | null
}

function toAdminOrder(row: AdminOrderRow): Order {
  let snapshot: Partial<ProductOrderSnapshot> = {}
  try {
    snapshot = JSON.parse(row.product_snapshot) as Partial<ProductOrderSnapshot>
  } catch {
    // ignore
  }
  const now = Math.floor(Date.now() / 1000)
  const effectiveStatus: PaymentStatus =
    row.status === 'pending' && now >= row.expires_at
      ? 'expired'
      : (row.status as PaymentStatus)

  return {
    id: row.id,
    orderCode: row.order_code,
    productId: row.product_id,
    productTitle: row.product_title,
    deliveryType: (snapshot.deliveryType ?? 'file') as DeliveryType,
    digitalFileName: snapshot.digitalFileName ?? null,
    digitalExternalUrl: snapshot.digitalExternalUrl ?? null,
    digitalNote: snapshot.digitalNote ?? null,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    buyerNote: row.buyer_note,
    baseAmount: row.base_amount,
    uniqueCode: row.unique_code,
    payableAmount: row.payable_amount,
    status: effectiveStatus,
    proofImageKey: row.proof_image_key,
    emailSentAt: row.email_sent_at,
    emailError: row.email_error,
    paidAt: row.paid_at,
    verifiedBy: row.verified_by,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    downloadCount: row.dl_count ?? 0,
    maxDownloads: row.dl_max ?? snapshot.downloadLimit ?? 5,
    downloadExpiresAt: row.dl_expires_at ?? null,
  }
}

adminCommerceRoutes.get('/orders', async (c) => {
  const now = Math.floor(Date.now() / 1000)
  // Tandai expired terlebih dahulu agar filter akurat
  await c.env.DB.prepare(
    "UPDATE orders SET status = 'expired', updated_at = ?1 WHERE status = 'pending' AND expires_at <= ?1",
  )
    .bind(now)
    .run()

  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') ?? 20) || 20))
  const status = (c.req.query('status') ?? '').trim()
  const q = (c.req.query('q') ?? '').trim()

  const conditions: string[] = []
  const values: unknown[] = []
  if (
    status === 'pending' ||
    status === 'awaiting_verification' ||
    status === 'paid' ||
    status === 'expired' ||
    status === 'cancelled'
  ) {
    values.push(status)
    conditions.push(`o.status = ?${values.length}`)
  }
  if (q) {
    values.push(`%${q}%`)
    const idx = values.length
    conditions.push(
      `(o.order_code LIKE ?${idx} OR o.buyer_email LIKE ?${idx} OR o.buyer_name LIKE ?${idx} OR o.product_title LIKE ?${idx})`,
    )
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const [totalRow, pendingRow, rows] = await Promise.all([
    c.env.DB.prepare(`SELECT COUNT(*) AS total FROM orders o ${where}`)
      .bind(...values)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS count FROM orders WHERE status IN ('pending', 'awaiting_verification')",
    ).first<{ count: number }>(),
    c.env.DB.prepare(
      `SELECT o.*,
              (SELECT dt.download_count FROM download_tokens dt WHERE dt.order_id = o.id ORDER BY dt.created_at DESC LIMIT 1) AS dl_count,
              (SELECT dt.max_downloads FROM download_tokens dt WHERE dt.order_id = o.id ORDER BY dt.created_at DESC LIMIT 1) AS dl_max,
              (SELECT dt.expires_at FROM download_tokens dt WHERE dt.order_id = o.id ORDER BY dt.created_at DESC LIMIT 1) AS dl_expires_at
       FROM orders o
       ${where}
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT ?${values.length + 1} OFFSET ?${values.length + 2}`,
    )
      .bind(...values, limit, (page - 1) * limit)
      .all<AdminOrderRow>(),
  ])

  return c.json({
    orders: (rows.results ?? []).map(toAdminOrder),
    total: totalRow?.total ?? 0,
    page,
    limit,
    pendingCount: pendingRow?.count ?? 0,
  })
})

adminCommerceRoutes.get('/orders/export', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT order_code, product_title, buyer_name, buyer_email, base_amount, unique_code, payable_amount, status, verified_by, created_at, paid_at
     FROM orders ORDER BY created_at DESC LIMIT 5000`,
  ).all<{
    order_code: string
    product_title: string
    buyer_name: string
    buyer_email: string
    base_amount: number
    unique_code: number
    payable_amount: number
    status: string
    verified_by: string | null
    created_at: number
    paid_at: number | null
  }>()

  const csvCell = (val: unknown) => {
    const s = String(val ?? '')
    return `"${s.replace(/"/g, '""')}"`
  }

  const lines = [
    [
      'Order Code',
      'Product',
      'Buyer Name',
      'Buyer Email',
      'Base Amount',
      'Unique Code',
      'Payable Amount',
      'Status',
      'Verified By',
      'Created At',
      'Paid At',
    ].join(','),
  ]

  for (const r of rows.results ?? []) {
    lines.push(
      [
        r.order_code,
        r.product_title,
        r.buyer_name,
        r.buyer_email,
        r.base_amount,
        r.unique_code,
        r.payable_amount,
        r.status,
        r.verified_by ?? '',
        new Date(r.created_at * 1000).toISOString(),
        r.paid_at ? new Date(r.paid_at * 1000).toISOString() : '',
      ]
        .map(csvCell)
        .join(','),
    )
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="makinship-orders.csv"',
      'Cache-Control': 'private, no-store',
    },
  })
})

adminCommerceRoutes.post('/orders/:id/confirm', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return apiError(c, 'VALIDATION', 'ID pesanan tidak valid.', 400)
  }
  const origin = new URL(c.req.url).origin
  const result = await fulfillOrderPayment({
    db: c.env.DB,
    orderId: id,
    origin,
    verifiedBy: 'manual',
  })
  if (!result.ok) {
    return apiError(c, 'NOT_FOUND', 'Pesanan tidak ditemukan.', 404)
  }
  return c.json(result)
})

adminCommerceRoutes.post('/orders/:id/cancel', async (c) => {
  const id = Number(c.req.param('id'))
  const now = Math.floor(Date.now() / 1000)
  const res = await c.env.DB.prepare(
    `UPDATE orders SET status = 'cancelled', updated_at = ?1 WHERE id = ?2 AND status != 'paid'`,
  )
    .bind(now, id)
    .run()
  if (!res.meta.changes) {
    return apiError(c, 'INVALID_STATE', 'Pesanan tidak ditemukan atau sudah lunas.', 400)
  }
  return c.json({ ok: true })
})

adminCommerceRoutes.post('/orders/:id/resend-email', async (c) => {
  const id = Number(c.req.param('id'))
  const origin = new URL(c.req.url).origin
  const result = await resendOrderDeliveryEmail({
    db: c.env.DB,
    orderId: id,
    origin,
  })
  if (!result.ok) {
    return apiError(c, 'EMAIL_FAILED', result.error ?? 'Gagal mengirim ulang email.', 400)
  }
  return c.json({ ok: true })
})

adminCommerceRoutes.post('/orders/:id/reset-download', async (c) => {
  const id = Number(c.req.param('id'))
  const order = await c.env.DB.prepare(
    'SELECT id, status, product_snapshot FROM orders WHERE id = ?1',
  )
    .bind(id)
    .first<{ id: number; status: string; product_snapshot: string }>()
  if (!order || order.status !== 'paid') {
    return apiError(c, 'INVALID_STATE', 'Pesanan belum berstatus lunas.', 400)
  }
  let snapshot: Partial<ProductOrderSnapshot> = {}
  try {
    snapshot = JSON.parse(order.product_snapshot) as Partial<ProductOrderSnapshot>
  } catch {
    // ignore
  }
  await issueDownloadTokenForOrder(
    c.env.DB,
    order.id,
    snapshot.downloadLimit || 5,
    snapshot.downloadExpiryDays || 7,
  )
  return c.json({ ok: true })
})

// ---------- Donasi & Milestone ----------

interface AdminDonationRow {
  id: number
  donation_code: string
  supporter_name: string
  supporter_email: string | null
  is_anonymous: number
  message: string | null
  creator_reply: string | null
  base_amount: number
  unique_code: number
  payable_amount: number
  status: string
  is_public: number
  proof_image_key: string | null
  email_sent_at: number | null
  paid_at: number | null
  verified_by: string | null
  expires_at: number
  created_at: number
  updated_at: number
}

function toAdminDonation(row: AdminDonationRow): Donation {
  const now = Math.floor(Date.now() / 1000)
  const effectiveStatus: PaymentStatus =
    row.status === 'pending' && now >= row.expires_at
      ? 'expired'
      : (row.status as PaymentStatus)
  return {
    id: row.id,
    donationCode: row.donation_code,
    supporterName: row.supporter_name,
    supporterEmail: row.supporter_email,
    isAnonymous: row.is_anonymous === 1,
    message: row.message,
    creatorReply: row.creator_reply,
    baseAmount: row.base_amount,
    uniqueCode: row.unique_code,
    payableAmount: row.payable_amount,
    status: effectiveStatus,
    isPublic: row.is_public === 1,
    proofImageKey: row.proof_image_key,
    emailSentAt: row.email_sent_at,
    paidAt: row.paid_at,
    verifiedBy: row.verified_by,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

adminCommerceRoutes.get('/donations', async (c) => {
  const now = Math.floor(Date.now() / 1000)
  await c.env.DB.prepare(
    "UPDATE donations SET status = 'expired', updated_at = ?1 WHERE status = 'pending' AND expires_at <= ?1",
  )
    .bind(now)
    .run()

  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') ?? 20) || 20))
  const status = (c.req.query('status') ?? '').trim()

  const conditions: string[] = []
  const values: unknown[] = []
  if (
    status === 'pending' ||
    status === 'awaiting_verification' ||
    status === 'paid' ||
    status === 'expired' ||
    status === 'cancelled'
  ) {
    values.push(status)
    conditions.push(`status = ?${values.length}`)
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const [totalRow, pendingRow, raisedRow, rows] = await Promise.all([
    c.env.DB.prepare(`SELECT COUNT(*) AS total FROM donations ${where}`)
      .bind(...values)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS count FROM donations WHERE status IN ('pending', 'awaiting_verification')",
    ).first<{ count: number }>(),
    c.env.DB.prepare(
      "SELECT COALESCE(SUM(base_amount), 0) AS total FROM donations WHERE status = 'paid'",
    ).first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT * FROM donations ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT ?${values.length + 1} OFFSET ?${values.length + 2}`,
    )
      .bind(...values, limit, (page - 1) * limit)
      .all<AdminDonationRow>(),
  ])

  return c.json({
    donations: (rows.results ?? []).map(toAdminDonation),
    total: totalRow?.total ?? 0,
    page,
    limit,
    pendingCount: pendingRow?.count ?? 0,
    totalRaised: raisedRow?.total ?? 0,
  })
})

adminCommerceRoutes.post('/donations/:id/confirm', async (c) => {
  const id = Number(c.req.param('id'))
  const result = await fulfillDonationPayment({
    db: c.env.DB,
    donationId: id,
    verifiedBy: 'manual',
  })
  if (!result.ok) {
    return apiError(c, 'NOT_FOUND', 'Donasi tidak ditemukan.', 404)
  }
  return c.json(result)
})

adminCommerceRoutes.post('/donations/:id/cancel', async (c) => {
  const id = Number(c.req.param('id'))
  const now = Math.floor(Date.now() / 1000)
  const res = await c.env.DB.prepare(
    `UPDATE donations SET status = 'cancelled', updated_at = ?1 WHERE id = ?2 AND status != 'paid'`,
  )
    .bind(now, id)
    .run()
  if (!res.meta.changes) {
    return apiError(c, 'INVALID_STATE', 'Donasi tidak ditemukan atau sudah lunas.', 400)
  }
  return c.json({ ok: true })
})

const donationPatchSchema = z.object({
  isPublic: z.boolean().optional(),
  message: z.string().trim().max(250).nullable().optional(),
  creatorReply: z.string().trim().max(250).nullable().optional(),
})

adminCommerceRoutes.patch('/donations/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await c.env.DB.prepare('SELECT * FROM donations WHERE id = ?1')
    .bind(id)
    .first<AdminDonationRow>()
  if (!existing) return apiError(c, 'NOT_FOUND', 'Donasi tidak ditemukan.', 404)

  const parsed = donationPatchSchema.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data
  const now = Math.floor(Date.now() / 1000)

  await c.env.DB.prepare(
    `UPDATE donations SET is_public = ?1, message = ?2, creator_reply = ?3, updated_at = ?4 WHERE id = ?5`,
  )
    .bind(
      input.isPublic !== undefined ? (input.isPublic ? 1 : 0) : existing.is_public,
      input.message !== undefined ? input.message || null : existing.message,
      input.creatorReply !== undefined
        ? input.creatorReply || null
        : existing.creator_reply,
      now,
      id,
    )
    .run()

  const updated = await c.env.DB.prepare('SELECT * FROM donations WHERE id = ?1')
    .bind(id)
    .first<AdminDonationRow>()
  return c.json({ donation: toAdminDonation(updated!) })
})

// ---------- Milestones ----------

const milestoneSchema = z.object({
  title: z.string().trim().min(1, 'Judul target wajib diisi.').max(100),
  targetAmount: z.number().int().min(1000, 'Target minimal Rp 1.000.'),
  startingAmount: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
})

adminCommerceRoutes.get('/milestones', async (c) => {
  const [rows, totalPaidRow] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM donation_milestones ORDER BY id DESC').all<{
      id: number
      title: string
      target_amount: number
      starting_amount: number
      is_active: number
      created_at: number
    }>(),
    c.env.DB.prepare(
      "SELECT COALESCE(SUM(base_amount), 0) AS total FROM donations WHERE status = 'paid'",
    ).first<{ total: number }>(),
  ])
  const totalPaid = totalPaidRow?.total ?? 0
  const milestones: DonationMilestone[] = (rows.results ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    targetAmount: row.target_amount,
    startingAmount: row.starting_amount,
    currentAmount: row.starting_amount + totalPaid,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  }))
  return c.json({ milestones })
})

adminCommerceRoutes.post('/milestones', async (c) => {
  const parsed = milestoneSchema.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data
  const now = Math.floor(Date.now() / 1000)

  if (input.isActive) {
    await c.env.DB.prepare('UPDATE donation_milestones SET is_active = 0').run()
  }

  const res = await c.env.DB.prepare(
    `INSERT INTO donation_milestones (title, target_amount, starting_amount, is_active, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)`,
  )
    .bind(
      input.title,
      input.targetAmount,
      input.startingAmount ?? 0,
      input.isActive ? 1 : 0,
      now,
    )
    .run()

  return c.json({ id: Number(res.meta.last_row_id) }, 201)
})

adminCommerceRoutes.patch('/milestones/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await c.env.DB.prepare(
    'SELECT * FROM donation_milestones WHERE id = ?1',
  )
    .bind(id)
    .first<{
      id: number
      title: string
      target_amount: number
      starting_amount: number
      is_active: number
    }>()
  if (!existing) return apiError(c, 'NOT_FOUND', 'Target tidak ditemukan.', 404)

  const parsed = milestoneSchema.partial().safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data
  const now = Math.floor(Date.now() / 1000)

  if (input.isActive) {
    await c.env.DB.prepare('UPDATE donation_milestones SET is_active = 0').run()
  }

  await c.env.DB.prepare(
    `UPDATE donation_milestones
     SET title = ?1, target_amount = ?2, starting_amount = ?3, is_active = ?4, updated_at = ?5
     WHERE id = ?6`,
  )
    .bind(
      input.title ?? existing.title,
      input.targetAmount ?? existing.target_amount,
      input.startingAmount ?? existing.starting_amount,
      input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing.is_active,
      now,
      id,
    )
    .run()

  return c.json({ ok: true })
})

adminCommerceRoutes.delete('/milestones/:id', async (c) => {
  const id = Number(c.req.param('id'))
  await c.env.DB.prepare('DELETE FROM donation_milestones WHERE id = ?1')
    .bind(id)
    .run()
  return c.json({ ok: true })
})

// ---------- Test QRIS, Email, Telegram & Payment Logs ----------

adminCommerceRoutes.post('/settings/test-qris', async (c) => {
  const body = (await readJson(c)) as {
    amount?: number
    mode?: string
    includeOrderRef?: boolean
  } | null
  const amount = Math.max(
    1,
    Math.min(1000000, Math.trunc(Number(body?.amount ?? 1000)) || 1000),
  )
  const settings = await getSettingsMap(c.env.DB, [
    'qris_static_payload',
    'qris_merchant_name',
    'qris_acquirer',
    'qris_mode',
    'include_order_ref_in_qris',
    'site_name',
  ])
  const staticPayload = (settings.qris_static_payload || '').trim()
  if (!staticPayload) {
    return apiError(
      c,
      'VALIDATION',
      'Simpan QRIS statis terlebih dahulu sebelum menguji.',
      400,
    )
  }
  const mode =
    body?.mode !== undefined
      ? normalizeQrisMode(body.mode)
      : normalizeQrisMode(settings.qris_mode)
  const includeOrderRef =
    body?.includeOrderRef !== undefined
      ? Boolean(body.includeOrderRef)
      : parseBoolSetting(settings.include_order_ref_in_qris, false)
  try {
    const dynamicPayload = convertStaticToDynamicQris(staticPayload, amount, {
      mode,
      includeOrderRef,
      orderRef: 'TESTORDER1',
    })
    return c.json({
      qrisPayload: dynamicPayload,
      amount,
      mode,
      merchantName:
        settings.qris_merchant_name || settings.site_name || DEFAULT_SITE_NAME,
      acquirer: settings.qris_acquirer || '',
    })
  } catch (err) {
    return apiError(
      c,
      'QRIS_ERROR',
      err instanceof Error ? err.message : 'Gagal membuat QRIS dinamis.',
      400,
    )
  }
})

adminCommerceRoutes.post('/settings/test-email', async (c) => {
  const body = (await readJson(c)) as { to?: string } | null
  const to = (body?.to ?? '').trim()
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return apiError(c, 'VALIDATION', 'Masukkan alamat email tujuan yang valid.', 400)
  }
  const settings = await getSettingsMap(c.env.DB, ['site_name'])
  const siteName = settings.site_name || DEFAULT_SITE_NAME
  const result = await sendEmail(c.env.DB, {
    to,
    subject: `[${siteName}] Tes Pengiriman Email`,
    text: `Halo! Ini adalah email uji coba dari ${siteName}. Konfigurasi pengiriman email Anda berhasil.`,
    html: `<div style="font-family:system-ui,sans-serif;padding:20px;max-width:520px"><h2>${siteName}</h2><p>Halo! Konfigurasi pengiriman email Anda berhasil dan siap mengirim produk digital secara otomatis.</p></div>`,
  })
  if (!result.ok) {
    return apiError(c, 'EMAIL_FAILED', result.error ?? 'Gagal mengirim email uji coba.', 400)
  }
  return c.json({ ok: true })
})

adminCommerceRoutes.post('/settings/test-telegram', async (c) => {
  const settings = await getSettingsMap(c.env.DB, ['site_name'])
  const siteName = settings.site_name || DEFAULT_SITE_NAME
  const result = await sendTelegramNotification(
    c.env.DB,
    `[${siteName}] Tes notifikasi Telegram berhasil! Anda akan menerima pemberitahuan pesanan & donasi di sini.`,
  )
  if (!result.ok) {
    return apiError(c, 'TELEGRAM_FAILED', result.error ?? 'Gagal mengirim pesan Telegram.', 400)
  }
  return c.json({ ok: true })
})

adminCommerceRoutes.get('/payment-logs', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT id, source, raw_title, raw_body, parsed_amount, matched_type, matched_id, created_at
     FROM payment_notifications
     ORDER BY created_at DESC, id DESC LIMIT 30`,
  ).all<{
    id: number
    source: string
    raw_title: string | null
    raw_body: string
    parsed_amount: number | null
    matched_type: 'order' | 'donation' | null
    matched_id: number | null
    created_at: number
  }>()

  const logs: PaymentNotificationLog[] = (rows.results ?? []).map((row) => ({
    id: row.id,
    source: row.source,
    rawTitle: row.raw_title,
    rawBody: row.raw_body,
    parsedAmount: row.parsed_amount,
    matchedType: row.matched_type,
    matchedId: row.matched_id,
    createdAt: row.created_at,
  }))

  return c.json({ logs })
})
