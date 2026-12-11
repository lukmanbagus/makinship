import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../types'
import { apiError, readJson } from '../lib/http'
import { firstIssueMessage } from '../../shared/schemas'
import { maskProfanity } from '../../shared/profanity'
import { getSettingsMap } from '../lib/schema'
import {
  DEFAULT_DONATION_MAX,
  DEFAULT_DONATION_MIN,
  DEFAULT_DONATION_UNIT_PRICE,
  DEFAULT_PAYMENT_EXPIRY_MINUTES,
  DEFAULT_SITE_NAME,
  normalizeDonationInputStyle,
  normalizeUniqueCodeMode,
  parseBoolSetting,
  parseDonationPresets,
  parseIntSetting,
  parseSocialLinks,
} from '../lib/config'
import {
  allocatePayableAmount,
  buildDynamicQrisFromSettings,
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
import type {
  PaymentStatus,
  PublicDonationOrder,
  PublicDonationPageData,
} from '../../shared/types'

export const publicDonationRoutes = new Hono<{ Bindings: Env }>()

const createDonationSchema = z.object({
  supporterName: z
    .string()
    .trim()
    .max(60, 'Nama maksimal 60 karakter.')
    .optional()
    .or(z.literal('')),
  isAnonymous: z.boolean().optional(),
  supporterEmail: z
    .string()
    .trim()
    .email('Format alamat email tidak valid.')
    .max(120, 'Alamat email terlalu panjang.')
    .optional()
    .or(z.literal('')),
  amount: z.number().int('Nominal harus bilangan bulat.').positive(),
  message: z
    .string()
    .trim()
    .max(250, 'Pesan dukungan maksimal 250 karakter.')
    .optional()
    .or(z.literal('')),
})

interface DonationRow {
  id: number
  donation_code: string
  access_token_hash: string
  supporter_name: string
  supporter_email: string | null
  is_anonymous: number
  message: string | null
  creator_reply: string | null
  base_amount: number
  unique_code: number
  payable_amount: number
  qris_payload: string
  status: string
  is_public: number
  proof_image_key: string | null
  paid_at: number | null
  expires_at: number
  created_at: number
}

async function resolveDonationStatus(
  db: D1Database,
  row: DonationRow,
): Promise<PaymentStatus> {
  const now = Math.floor(Date.now() / 1000)
  if (row.status === 'pending' && now >= row.expires_at) {
    await db
      .prepare(
        "UPDATE donations SET status = 'expired', updated_at = ?1 WHERE id = ?2 AND status = 'pending'",
      )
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

async function loadAuthorizedDonation(
  db: D1Database,
  code: string,
  token: string,
): Promise<DonationRow | null> {
  if (!code || !token || token.length < 16) return null
  const tokenHash = await hashToken(token)
  return db
    .prepare(
      'SELECT * FROM donations WHERE donation_code = ?1 AND access_token_hash = ?2',
    )
    .bind(code, tokenHash)
    .first<DonationRow>()
}

async function toPublicDonationOrder(
  db: D1Database,
  row: DonationRow,
  merchantName: string,
): Promise<PublicDonationOrder> {
  const status = await resolveDonationStatus(db, row)
  return {
    donationCode: row.donation_code,
    supporterName: row.is_anonymous === 1 ? 'Anonim' : row.supporter_name,
    isAnonymous: row.is_anonymous === 1,
    message: row.message,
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
  }
}

publicDonationRoutes.get('/', async (c) => {
  const settings = await getSettingsMap(c.env.DB)
  const enabled = parseBoolSetting(settings.module_donation_enabled, true)
  const showLeaderboard = parseBoolSetting(
    settings.donation_show_leaderboard,
    true,
  )
  const now = Math.floor(Date.now() / 1000)
  const monthAgo = now - 30 * 86400

  const [milestoneRow, totalPaidRow, recentRows, leaderMonthRows, leaderAllRows] =
    await Promise.all([
      c.env.DB.prepare(
        'SELECT * FROM donation_milestones WHERE is_active = 1 ORDER BY id DESC LIMIT 1',
      ).first<{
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
      c.env.DB.prepare(
        `SELECT id, supporter_name, is_anonymous, base_amount, message, creator_reply, paid_at
         FROM donations
         WHERE status = 'paid' AND is_public = 1
         ORDER BY paid_at DESC, id DESC LIMIT 20`,
      ).all<{
        id: number
        supporter_name: string
        is_anonymous: number
        base_amount: number
        message: string | null
        creator_reply: string | null
        paid_at: number
      }>(),
      showLeaderboard
        ? c.env.DB.prepare(
            `SELECT supporter_name, SUM(base_amount) AS total_amount, COUNT(*) AS donation_count
             FROM donations
             WHERE status = 'paid' AND is_public = 1 AND is_anonymous = 0 AND paid_at >= ?1
             GROUP BY LOWER(supporter_name)
             ORDER BY total_amount DESC LIMIT 10`,
          )
            .bind(monthAgo)
            .all<{
              supporter_name: string
              total_amount: number
              donation_count: number
            }>()
        : Promise.resolve({ results: [] }),
      showLeaderboard
        ? c.env.DB.prepare(
            `SELECT supporter_name, SUM(base_amount) AS total_amount, COUNT(*) AS donation_count
             FROM donations
             WHERE status = 'paid' AND is_public = 1 AND is_anonymous = 0
             GROUP BY LOWER(supporter_name)
             ORDER BY total_amount DESC LIMIT 10`,
          ).all<{
            supporter_name: string
            total_amount: number
            donation_count: number
          }>()
        : Promise.resolve({ results: [] }),
    ])

  const totalPaid = totalPaidRow?.total ?? 0
  const data: PublicDonationPageData = {
    enabled,
    qrisConfigured: Boolean((settings.qris_static_payload || '').trim()),
    creatorName:
      settings.creator_name || settings.site_name || DEFAULT_SITE_NAME,
    creatorBio: settings.creator_bio ?? '',
    creatorAvatarKey: settings.creator_avatar_key || null,
    creatorBannerKey: settings.creator_banner_key || null,
    creatorSocialLinks: parseSocialLinks(settings.creator_social_links),
    inputStyle: normalizeDonationInputStyle(settings.donation_input_style),
    unitName: settings.donation_unit_name || 'Kopi',
    unitEmoji: settings.donation_unit_emoji || '☕',
    unitPrice: parseIntSetting(
      settings.donation_unit_price,
      DEFAULT_DONATION_UNIT_PRICE,
      1000,
      1000000,
    ),
    presets: parseDonationPresets(settings.donation_presets),
    minAmount: parseIntSetting(
      settings.donation_min_amount,
      DEFAULT_DONATION_MIN,
      1000,
      1000000,
    ),
    maxAmount: parseIntSetting(
      settings.donation_max_amount,
      DEFAULT_DONATION_MAX,
      10000,
      100000000,
    ),
    showLeaderboard,
    milestone: milestoneRow
      ? {
          id: milestoneRow.id,
          title: milestoneRow.title,
          targetAmount: milestoneRow.target_amount,
          startingAmount: milestoneRow.starting_amount,
          currentAmount: milestoneRow.starting_amount + totalPaid,
          isActive: milestoneRow.is_active === 1,
          createdAt: milestoneRow.created_at,
        }
      : null,
    recentDonations: (recentRows.results ?? []).map((row) => ({
      id: row.id,
      supporterName: row.is_anonymous === 1 ? 'Anonim' : row.supporter_name,
      amount: row.base_amount,
      message: row.message,
      creatorReply: row.creator_reply,
      paidAt: row.paid_at,
    })),
    leaderboardMonth: (leaderMonthRows.results ?? []).map((row) => ({
      supporterName: row.supporter_name,
      totalAmount: row.total_amount,
      donationCount: row.donation_count,
    })),
    leaderboardAll: (leaderAllRows.results ?? []).map((row) => ({
      supporterName: row.supporter_name,
      totalAmount: row.total_amount,
      donationCount: row.donation_count,
    })),
  }

  return c.json(data)
})

publicDonationRoutes.post('/', async (c) => {
  const settings = await getSettingsMap(c.env.DB)
  if (!parseBoolSetting(settings.module_donation_enabled, true)) {
    return apiError(c, 'MODULE_DISABLED', 'Halaman donasi sedang tidak aktif.', 403)
  }
  if (!(settings.qris_static_payload || '').trim()) {
    return apiError(
      c,
      'QRIS_NOT_CONFIGURED',
      'Metode pembayaran QRIS belum diatur oleh pemilik situs.',
      503,
    )
  }

  const allowed = await checkRateLimit(
    c.env.DB,
    'create_donation',
    clientIp(c),
    15,
    900,
  )
  if (!allowed) {
    return apiError(
      c,
      'RATE_LIMIT',
      'Terlalu banyak permintaan donasi. Silakan coba lagi beberapa menit lagi.',
      429,
    )
  }

  const parsed = createDonationSchema.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data

  const minAmount = parseIntSetting(
    settings.donation_min_amount,
    DEFAULT_DONATION_MIN,
    1000,
    1000000,
  )
  const maxAmount = parseIntSetting(
    settings.donation_max_amount,
    DEFAULT_DONATION_MAX,
    10000,
    100000000,
  )
  if (input.amount < minAmount || input.amount > maxAmount) {
    return apiError(
      c,
      'VALIDATION',
      `Nominal dukungan harus antara Rp${minAmount.toLocaleString('id-ID')} sampai Rp${maxAmount.toLocaleString('id-ID')}.`,
      400,
    )
  }

  const isAnonymous = Boolean(input.isAnonymous) || !input.supporterName?.trim()
  const rawName = isAnonymous
    ? 'Anonim'
    : (input.supporterName ?? '').trim().slice(0, 60)
  const profanityWords = settings.donation_profanity_words ?? ''
  const cleanName = isAnonymous ? 'Anonim' : maskProfanity(rawName, profanityWords)
  const cleanMessage = input.message?.trim()
    ? maskProfanity(input.message.trim(), profanityWords)
    : null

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
    input.amount,
    uniqueMode,
    now,
  )

  const donationCode = generateReferenceCode('DON')
  const { token, tokenHash } = await createAccessTokenPair()

  let qrisPayload: string
  let merchantName: string
  try {
    const qris = buildDynamicQrisFromSettings(
      settings,
      payableAmount,
      donationCode,
    )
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

  await c.env.DB.prepare(
    `INSERT INTO donations (
       donation_code, access_token_hash, supporter_name, supporter_email,
       is_anonymous, message, base_amount, unique_code, payable_amount,
       qris_payload, status, is_public, expires_at, created_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'pending', 1, ?11, ?12, ?12)`,
  )
    .bind(
      donationCode,
      tokenHash,
      cleanName,
      input.supporterEmail ? input.supporterEmail.toLowerCase() : null,
      isAnonymous ? 1 : 0,
      cleanMessage,
      input.amount,
      uniqueCode,
      payableAmount,
      qrisPayload,
      expiresAt,
      now,
    )
    .run()

  const created = await c.env.DB.prepare(
    'SELECT * FROM donations WHERE donation_code = ?1',
  )
    .bind(donationCode)
    .first<DonationRow>()

  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Dukungan Baru (${donationCode})`,
      `Dari: ${cleanName}\nNominal: Rp${input.amount.toLocaleString('id-ID')} (Transfer QRIS: Rp${payableAmount.toLocaleString('id-ID')})${cleanMessage ? `\nPesan: "${cleanMessage}"` : ''}`,
    ),
  )

  return c.json(
    {
      accessToken: token,
      donation: await toPublicDonationOrder(c.env.DB, created!, merchantName),
    },
    201,
  )
})

publicDonationRoutes.get('/:code', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const donation = await loadAuthorizedDonation(c.env.DB, code, token)
  if (!donation) {
    return apiError(c, 'NOT_FOUND', 'Data donasi tidak ditemukan.', 404)
  }
  const settings = await getSettingsMap(c.env.DB, [
    'qris_merchant_name',
    'site_name',
  ])
  const merchantName =
    settings.qris_merchant_name || settings.site_name || DEFAULT_SITE_NAME

  return c.json({
    donation: await toPublicDonationOrder(c.env.DB, donation, merchantName),
  })
})

publicDonationRoutes.post('/:code/confirm-claim', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const donation = await loadAuthorizedDonation(c.env.DB, code, token)
  if (!donation) {
    return apiError(c, 'NOT_FOUND', 'Data donasi tidak ditemukan.', 404)
  }
  const status = await resolveDonationStatus(c.env.DB, donation)
  if (status === 'paid') return c.json({ ok: true, status: 'paid' })
  if (status === 'expired' || status === 'cancelled') {
    return apiError(c, 'EXPIRED', 'Transaksi donasi sudah kedaluwarsa.', 400)
  }

  const now = Math.floor(Date.now() / 1000)
  await c.env.DB.prepare(
    `UPDATE donations SET status = 'awaiting_verification', updated_at = ?1
     WHERE id = ?2 AND status = 'pending'`,
  )
    .bind(now, donation.id)
    .run()

  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Konfirmasi Bayar Donasi (${donation.donation_code})`,
      `Pendukung ${donation.is_anonymous ? 'Anonim' : donation.supporter_name} menyatakan sudah membayar Rp${donation.payable_amount.toLocaleString('id-ID')}. Cek mutasi DANA dan konfirmasi di Admin → Donasi.`,
    ),
  )

  return c.json({ ok: true, status: 'awaiting_verification' })
})

publicDonationRoutes.post('/:code/proof', async (c) => {
  const code = c.req.param('code')
  const token = c.req.query('token') ?? ''
  const donation = await loadAuthorizedDonation(c.env.DB, code, token)
  if (!donation) {
    return apiError(c, 'NOT_FOUND', 'Data donasi tidak ditemukan.', 404)
  }
  const status = await resolveDonationStatus(c.env.DB, donation)
  if (status === 'expired' || status === 'cancelled') {
    return apiError(c, 'EXPIRED', 'Transaksi donasi sudah kedaluwarsa.', 400)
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

  const key = randomImageKey('proofs/donations', validated.extension)
  await putImage(c.env.BUCKET, key, buffer, validated.contentType)

  const now = Math.floor(Date.now() / 1000)
  const nextStatus = status === 'paid' ? 'paid' : 'awaiting_verification'
  await c.env.DB.prepare(
    `UPDATE donations SET proof_image_key = ?1, status = ?2, updated_at = ?3 WHERE id = ?4`,
  )
    .bind(key, nextStatus, now, donation.id)
    .run()

  c.executionCtx.waitUntil(
    notifyAdmin(
      c.env.DB,
      `Bukti Transfer Donasi (${donation.donation_code})`,
      `Pendukung mengunggah bukti transfer senilai Rp${donation.payable_amount.toLocaleString('id-ID')}. Cek di Admin → Donasi.`,
    ),
  )

  return c.json({ ok: true, status: nextStatus })
})
