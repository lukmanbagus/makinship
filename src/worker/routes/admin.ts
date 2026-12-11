import { Hono } from 'hono'
import { z } from 'zod'
import { apiError, readJson } from '../lib/http'
import { requireAuth, type AppEnv } from '../lib/auth'
import { uniqueCategorySlug, uniqueProductSlug } from '../lib/slug'
import {
  randomImageKey,
  putImage,
  removeImage,
  moveImage,
  validateImage,
  validateFavicon,
  downloadShopeeImage,
} from '../lib/images'
import { lookupShopeeProduct } from '../lib/shopee'
import { ShopeeError } from '../lib/shopee/resolve'
import { firstIssueMessage, changePasswordSchema } from '../../shared/schemas'
import { validateQrisPayload } from '../../shared/qris'
import type {
  Category,
  DeliveryType,
  Product,
  ProductType,
  UpdateInfo,
} from '../../shared/types'
import { hashPassword, verifyPassword } from '../lib/password'
import { deleteSetting, getSettingsMap, setSetting } from '../lib/schema'
import { hashToken, readSessionCookie } from '../lib/session'
import { normalizeLanguage } from '../../shared/i18n'
import {
  APP_VERSION,
  UPDATE_REPO,
  isUpdateAvailable,
  normalizeVersion,
} from '../../shared/version'
import { DEFAULT_THEME_COLOR, normalizeHexColor } from '../../shared/theme'
import {
  MAX_PRODUCTS_PER_PAGE,
  MIN_PRODUCTS_PER_PAGE,
  normalizeProductsPerPage,
} from '../../shared/pagination'
import {
  DEFAULT_CURRENCY,
  isSupportedCurrency,
  normalizeCurrency,
  type CurrencyCode,
} from '../../shared/currency'
import {
  DEFAULT_DANA_REGEX,
  DEFAULT_DONATION_MAX,
  DEFAULT_DONATION_MIN,
  DEFAULT_DONATION_UNIT_PRICE,
  DEFAULT_PAYMENT_EXPIRY_MINUTES,
  DEFAULT_SITE_NAME,
  normalizeDonationInputStyle,
  normalizeEmailProvider,
  normalizeHomepageMode,
  normalizeQrisMode,
  normalizeUniqueCodeMode,
  parseBoolSetting,
  parseDonationPresets,
  parseIntSetting,
  parseSocialLinks,
} from '../lib/config'
import { adminCommerceRoutes } from './adminCommerce'

export const adminRoutes = new Hono<AppEnv>()

adminRoutes.use('*', requireAuth())
adminRoutes.route('/', adminCommerceRoutes)

const categoryInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama kategori wajib diisi.')
    .max(50, 'Nama kategori maksimal 50 karakter.'),
  parentId: z.number().int().positive().nullable().optional(),
  imageKey: z.string().max(200).nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
})

const categoryPatch = categoryInput.partial()

const optionalUrl = z
  .string()
  .trim()
  .url('URL tidak valid.')
  .nullable()
  .optional()
  .or(z.literal(''))

const productInput = z.object({
  productType: z.enum(['affiliate', 'digital']).optional(),
  slug: z.string().trim().max(80).nullable().optional().or(z.literal('')),
  description: z.string().trim().max(10000).nullable().optional(),
  comparePrice: z.number().int().min(0).nullable().optional(),
  platformLabel: z.string().trim().max(40).nullable().optional(),
  shopeeUrl: optionalUrl,
  affiliateUrl: optionalUrl,
  deliveryType: z.enum(['file', 'link', 'text', 'mixed']).nullable().optional(),
  digitalFileKey: z.string().max(300).nullable().optional(),
  digitalFileName: z.string().max(200).nullable().optional(),
  digitalFileSize: z.number().int().min(0).nullable().optional(),
  digitalFileMime: z.string().max(150).nullable().optional(),
  digitalExternalUrl: optionalUrl,
  digitalNote: z.string().trim().max(5000).nullable().optional(),
  downloadLimit: z.number().int().min(1).max(100).optional(),
  downloadExpiryDays: z.number().int().min(1).max(365).optional(),
  title: z
    .string()
    .trim()
    .min(1, 'Nama produk wajib diisi.')
    .max(200, 'Nama produk maksimal 200 karakter.'),
  price: z
    .number()
    .int('Harga harus bilangan bulat.')
    .min(0, 'Harga tidak boleh negatif.'),
  categoryId: z.number().int().positive().nullable().optional(),
  soldText: z
    .string()
    .trim()
    .max(40, 'Teks terjual maksimal 40 karakter.')
    .nullable()
    .optional(),
  imageKey: z.string().max(200).nullable().optional(),
  isTop: z.boolean().optional(),
  status: z.enum(['published', 'hidden']).optional(),
})

const productPatch = productInput.partial()

interface CategoryRow {
  id: number
  parent_id: number | null
  slug: string
  name: string
  image_key: string | null
  sort_order: number
  product_count: number
}

interface ProductRow {
  id: number
  category_id: number | null
  category_name: string | null
  product_type: string | null
  slug: string | null
  description: string | null
  compare_price: number | null
  platform_label: string | null
  shopee_url: string
  affiliate_url: string | null
  delivery_type: string | null
  digital_file_key: string | null
  digital_file_name: string | null
  digital_file_size: number | null
  digital_file_mime: string | null
  digital_external_url: string | null
  digital_note: string | null
  download_limit: number | null
  download_expiry_days: number | null
  sales_count: number | null
  title: string
  price: number
  sold_text: string | null
  image_key: string | null
  is_top: number
  status: string
  click_count: number
  last_synced_at: number | null
  created_at: number
  updated_at: number
}

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    parentId: row.parent_id,
    slug: row.slug,
    name: row.name,
    imageKey: row.image_key,
    sortOrder: row.sort_order,
    productCount: row.product_count,
  }
}

function toProduct(row: ProductRow): Product {
  const productType: ProductType =
    row.product_type === 'digital' ? 'digital' : 'affiliate'
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    productType,
    slug: row.slug,
    description: row.description,
    comparePrice: row.compare_price,
    platformLabel: row.platform_label,
    shopeeUrl: row.shopee_url,
    affiliateUrl: row.affiliate_url,
    deliveryType: (row.delivery_type as DeliveryType | null) ?? null,
    digitalFileKey: row.digital_file_key,
    digitalFileName: row.digital_file_name,
    digitalFileSize: row.digital_file_size,
    digitalFileMime: row.digital_file_mime,
    digitalExternalUrl: row.digital_external_url,
    digitalNote: row.digital_note,
    downloadLimit: row.download_limit ?? 5,
    downloadExpiryDays: row.download_expiry_days ?? 7,
    salesCount: row.sales_count ?? 0,
    title: row.title,
    price: row.price,
    soldText: row.sold_text,
    imageKey: row.image_key,
    isTop: row.is_top === 1,
    status: row.status === 'hidden' ? 'hidden' : 'published',
    clickCount: row.click_count,
    lastSyncedAt: row.last_synced_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function findCategory(
  db: D1Database,
  id: number,
): Promise<Category | null> {
  const row = await db
    .prepare(
      `SELECT id, parent_id, slug, name, image_key, sort_order, 0 AS product_count
       FROM categories WHERE id = ?1`,
    )
    .bind(id)
    .first<CategoryRow>()
  return row ? toCategory(row) : null
}

async function findProduct(db: D1Database, id: number): Promise<Product | null> {
  const row = await db
    .prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?1`,
    )
    .bind(id)
    .first<ProductRow>()
  return row ? toProduct(row) : null
}

async function resolveParent(
  db: D1Database,
  parentId: number | null | undefined,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (parentId === null || parentId === undefined) return { ok: true }
  const parent = await findCategory(db, parentId)
  if (!parent) return { ok: false, message: 'Kategori induk tidak ditemukan.' }
  if (parent.parentId !== null) {
    return { ok: false, message: 'Subkategori hanya boleh satu tingkat.' }
  }
  return { ok: true }
}

function validateProductByType(data: {
  productType: ProductType
  shopeeUrl: string
  affiliateUrl: string | null
  price: number
  deliveryType: DeliveryType | null
  digitalFileKey: string | null
  digitalExternalUrl: string | null
  digitalNote: string | null
}): string | null {
  if (data.productType === 'affiliate') {
    if (!data.shopeeUrl && !data.affiliateUrl) {
      return 'Link produk atau link afiliasi wajib diisi.'
    }
    return null
  }
  if (data.price < 100) {
    return 'Harga produk digital minimal Rp 100.'
  }
  const delivery = data.deliveryType ?? 'file'
  if (delivery === 'file' && !data.digitalFileKey) {
    return 'Unggah berkas produk digital terlebih dahulu.'
  }
  if (delivery === 'link' && !data.digitalExternalUrl) {
    return 'Tautan akses eksternal produk digital wajib diisi.'
  }
  if (delivery === 'text' && !data.digitalNote) {
    return 'Catatan atau kode lisensi produk digital wajib diisi.'
  }
  if (
    delivery === 'mixed' &&
    !data.digitalFileKey &&
    !data.digitalExternalUrl &&
    !data.digitalNote
  ) {
    return 'Isi minimal satu konten pengiriman (berkas, tautan, atau catatan).'
  }
  return null
}

// ---------- Kategori ----------

adminRoutes.get('/categories', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
     FROM categories c
     ORDER BY c.sort_order ASC, c.name ASC`,
  ).all<CategoryRow>()
  return c.json({ categories: (rows.results ?? []).map(toCategory) })
})

adminRoutes.post('/categories', async (c) => {
  const parsed = categoryInput.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data
  const parentCheck = await resolveParent(c.env.DB, input.parentId)
  if (!parentCheck.ok) {
    return apiError(c, 'INVALID_PARENT', parentCheck.message, 400)
  }

  const slug = await uniqueCategorySlug(c.env.DB, input.name)
  const result = await c.env.DB.prepare(
    `INSERT INTO categories (parent_id, slug, name, image_key, sort_order)
     VALUES (?1, ?2, ?3, ?4, ?5)`,
  )
    .bind(
      input.parentId ?? null,
      slug,
      input.name,
      input.imageKey ?? null,
      input.sortOrder ?? 0,
    )
    .run()

  const category = await findCategory(c.env.DB, Number(result.meta.last_row_id))
  return c.json({ category }, 201)
})

adminRoutes.patch('/categories/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await findCategory(c.env.DB, id)
  if (!existing) {
    return apiError(c, 'NOT_FOUND', 'Kategori tidak ditemukan.', 404)
  }

  const parsed = categoryPatch.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data

  if (input.parentId !== undefined) {
    if (input.parentId === id) {
      return apiError(
        c,
        'INVALID_PARENT',
        'Kategori tidak boleh menjadi induk dirinya sendiri.',
        400,
      )
    }
    const parentCheck = await resolveParent(c.env.DB, input.parentId)
    if (!parentCheck.ok) {
      return apiError(c, 'INVALID_PARENT', parentCheck.message, 400)
    }
  }

  const slug =
    input.name !== undefined && input.name !== existing.name
      ? await uniqueCategorySlug(c.env.DB, input.name, id)
      : existing.slug

  await c.env.DB.prepare(
    `UPDATE categories SET
       parent_id = ?1, slug = ?2, name = ?3, image_key = ?4, sort_order = ?5
     WHERE id = ?6`,
  )
    .bind(
      input.parentId !== undefined ? input.parentId : existing.parentId,
      slug,
      input.name ?? existing.name,
      input.imageKey !== undefined ? input.imageKey : existing.imageKey,
      input.sortOrder ?? existing.sortOrder,
      id,
    )
    .run()

  return c.json({ category: await findCategory(c.env.DB, id) })
})

adminRoutes.delete('/categories/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await findCategory(c.env.DB, id)
  if (!existing) {
    return apiError(c, 'NOT_FOUND', 'Kategori tidak ditemukan.', 404)
  }

  await c.env.DB.prepare('UPDATE categories SET parent_id = NULL WHERE parent_id = ?1')
    .bind(id)
    .run()
  await c.env.DB.prepare('UPDATE products SET category_id = NULL WHERE category_id = ?1')
    .bind(id)
    .run()
  await c.env.DB.prepare('DELETE FROM categories WHERE id = ?1').bind(id).run()
  await removeImage(c.env.BUCKET, existing.imageKey)

  return c.json({ ok: true })
})

// ---------- Produk ----------

adminRoutes.get('/products', async (c) => {
  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') ?? 20) || 20))
  const q = (c.req.query('q') ?? '').trim()
  const category = c.req.query('category')
  const status = c.req.query('status')
  const type = c.req.query('type')

  const conditions: string[] = []
  const values: unknown[] = []
  if (q) {
    values.push(`%${q}%`)
    conditions.push(`p.title LIKE ?${values.length}`)
  }
  if (category) {
    values.push(Number(category))
    conditions.push(`p.category_id = ?${values.length}`)
  }
  if (status === 'published' || status === 'hidden') {
    values.push(status)
    conditions.push(`p.status = ?${values.length}`)
  }
  if (type === 'affiliate' || type === 'digital') {
    values.push(type)
    conditions.push(`COALESCE(p.product_type, 'affiliate') = ?${values.length}`)
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const totalRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total FROM products p ${where}`,
  )
    .bind(...values)
    .first<{ total: number }>()

  const rows = await c.env.DB.prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT ?${values.length + 1} OFFSET ?${values.length + 2}`,
  )
    .bind(...values, limit, (page - 1) * limit)
    .all<ProductRow>()

  return c.json({
    products: (rows.results ?? []).map(toProduct),
    total: totalRow?.total ?? 0,
    page,
    limit,
  })
})

adminRoutes.get('/products/:id', async (c) => {
  const product = await findProduct(c.env.DB, Number(c.req.param('id')))
  if (!product) return apiError(c, 'NOT_FOUND', 'Produk tidak ditemukan.', 404)
  return c.json({ product })
})

adminRoutes.post('/products', async (c) => {
  const parsed = productInput.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data
  const productType: ProductType = input.productType ?? 'affiliate'
  const shopeeUrl = (input.shopeeUrl || '').trim()
  const affiliateUrl = (input.affiliateUrl || '').trim() || null
  const deliveryType: DeliveryType | null =
    productType === 'digital' ? (input.deliveryType ?? 'file') : null
  const digitalExternalUrl = (input.digitalExternalUrl || '').trim() || null

  const typeErr = validateProductByType({
    productType,
    shopeeUrl,
    affiliateUrl,
    price: input.price,
    deliveryType,
    digitalFileKey: input.digitalFileKey ?? null,
    digitalExternalUrl,
    digitalNote: input.digitalNote ?? null,
  })
  if (typeErr) return apiError(c, 'VALIDATION', typeErr, 400)

  const slug =
    productType === 'digital'
      ? await uniqueProductSlug(c.env.DB, input.slug || input.title)
      : null

  const now = Math.floor(Date.now() / 1000)
  const result = await c.env.DB.prepare(
    `INSERT INTO products (
       category_id, product_type, slug, description, compare_price, platform_label,
       shopee_url, affiliate_url, delivery_type, digital_file_key, digital_file_name,
       digital_file_size, digital_file_mime, digital_external_url, digital_note,
       download_limit, download_expiry_days, title, price, sold_text, image_key,
       is_top, status, created_at, updated_at
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?24)`,
  )
    .bind(
      input.categoryId ?? null,
      productType,
      slug,
      input.description || null,
      input.comparePrice ?? null,
      input.platformLabel || null,
      shopeeUrl,
      affiliateUrl,
      deliveryType,
      productType === 'digital' ? (input.digitalFileKey || null) : null,
      productType === 'digital' ? (input.digitalFileName || null) : null,
      productType === 'digital' ? (input.digitalFileSize ?? null) : null,
      productType === 'digital' ? (input.digitalFileMime || null) : null,
      productType === 'digital' ? digitalExternalUrl : null,
      productType === 'digital' ? (input.digitalNote || null) : null,
      input.downloadLimit ?? 5,
      input.downloadExpiryDays ?? 7,
      input.title,
      input.price,
      input.soldText || null,
      input.imageKey || null,
      input.isTop ? 1 : 0,
      input.status ?? 'published',
      now,
    )
    .run()

  const productId = Number(result.meta.last_row_id)

  if (input.imageKey?.startsWith('uploads/')) {
    const extension = input.imageKey.split('.').pop() ?? 'jpg'
    const target = `products/${productId}/main.${extension}`
    if (await moveImage(c.env.BUCKET, input.imageKey, target)) {
      await c.env.DB.prepare('UPDATE products SET image_key = ?1 WHERE id = ?2')
        .bind(target, productId)
        .run()
    }
  }

  const product = await findProduct(c.env.DB, productId)
  return c.json({ product }, 201)
})

adminRoutes.patch('/products/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await findProduct(c.env.DB, id)
  if (!existing) return apiError(c, 'NOT_FOUND', 'Produk tidak ditemukan.', 404)

  const parsed = productPatch.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data

  const productType: ProductType = input.productType ?? existing.productType
  const shopeeUrl =
    input.shopeeUrl !== undefined
      ? (input.shopeeUrl || '').trim()
      : existing.shopeeUrl
  const affiliateUrl =
    input.affiliateUrl !== undefined
      ? (input.affiliateUrl || '').trim() || null
      : existing.affiliateUrl
  const price = input.price ?? existing.price
  const deliveryType: DeliveryType | null =
    productType === 'digital'
      ? (input.deliveryType ?? existing.deliveryType ?? 'file')
      : null
  const digitalFileKey =
    productType === 'digital'
      ? input.digitalFileKey !== undefined
        ? input.digitalFileKey || null
        : existing.digitalFileKey
      : null
  const digitalExternalUrl =
    productType === 'digital'
      ? input.digitalExternalUrl !== undefined
        ? (input.digitalExternalUrl || '').trim() || null
        : existing.digitalExternalUrl
      : null
  const digitalNote =
    productType === 'digital'
      ? input.digitalNote !== undefined
        ? input.digitalNote || null
        : existing.digitalNote
      : null

  // Validasi hanya bila bukan sekadar patch status/isTop
  const isFullEdit =
    input.productType !== undefined ||
    input.title !== undefined ||
    input.shopeeUrl !== undefined ||
    input.deliveryType !== undefined ||
    input.digitalFileKey !== undefined
  if (isFullEdit) {
    const typeErr = validateProductByType({
      productType,
      shopeeUrl,
      affiliateUrl,
      price,
      deliveryType,
      digitalFileKey,
      digitalExternalUrl,
      digitalNote,
    })
    if (typeErr) return apiError(c, 'VALIDATION', typeErr, 400)
  }

  let slug = existing.slug
  if (productType === 'digital') {
    if (input.slug !== undefined && input.slug && input.slug !== existing.slug) {
      slug = await uniqueProductSlug(c.env.DB, input.slug, id)
    } else if (!slug) {
      slug = await uniqueProductSlug(c.env.DB, input.title ?? existing.title, id)
    }
  } else {
    slug = null
  }

  const now = Math.floor(Date.now() / 1000)

  await c.env.DB.prepare(
    `UPDATE products SET
       category_id = ?1, product_type = ?2, slug = ?3, description = ?4,
       compare_price = ?5, platform_label = ?6, shopee_url = ?7, affiliate_url = ?8,
       delivery_type = ?9, digital_file_key = ?10, digital_file_name = ?11,
       digital_file_size = ?12, digital_file_mime = ?13, digital_external_url = ?14,
       digital_note = ?15, download_limit = ?16, download_expiry_days = ?17,
       title = ?18, price = ?19, sold_text = ?20, image_key = ?21,
       is_top = ?22, status = ?23, updated_at = ?24
     WHERE id = ?25`,
  )
    .bind(
      input.categoryId !== undefined ? input.categoryId : existing.categoryId,
      productType,
      slug,
      input.description !== undefined
        ? input.description || null
        : existing.description,
      input.comparePrice !== undefined ? input.comparePrice : existing.comparePrice,
      input.platformLabel !== undefined
        ? input.platformLabel || null
        : existing.platformLabel,
      shopeeUrl,
      affiliateUrl,
      deliveryType,
      digitalFileKey,
      input.digitalFileName !== undefined
        ? input.digitalFileName || null
        : existing.digitalFileName,
      input.digitalFileSize !== undefined
        ? input.digitalFileSize
        : existing.digitalFileSize,
      input.digitalFileMime !== undefined
        ? input.digitalFileMime || null
        : existing.digitalFileMime,
      digitalExternalUrl,
      digitalNote,
      input.downloadLimit ?? existing.downloadLimit,
      input.downloadExpiryDays ?? existing.downloadExpiryDays,
      input.title ?? existing.title,
      price,
      input.soldText !== undefined ? input.soldText || null : existing.soldText,
      input.imageKey !== undefined ? input.imageKey || null : existing.imageKey,
      input.isTop !== undefined ? (input.isTop ? 1 : 0) : existing.isTop ? 1 : 0,
      input.status ?? existing.status,
      now,
      id,
    )
    .run()

  if (
    input.imageKey !== undefined &&
    existing.imageKey &&
    existing.imageKey !== input.imageKey
  ) {
    await removeImage(c.env.BUCKET, existing.imageKey)
  }

  return c.json({ product: await findProduct(c.env.DB, id) })
})

adminRoutes.delete('/products/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await findProduct(c.env.DB, id)
  if (!existing) return apiError(c, 'NOT_FOUND', 'Produk tidak ditemukan.', 404)

  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM clicks WHERE product_id = ?1').bind(id),
    c.env.DB.prepare('DELETE FROM products WHERE id = ?1').bind(id),
  ])
  await removeImage(c.env.BUCKET, existing.imageKey)
  if (existing.digitalFileKey) {
    await removeImage(c.env.BUCKET, existing.digitalFileKey)
  }

  return c.json({ ok: true })
})

// ---------- Ambil data Shopee ----------

const fetchInput = z.object({
  url: z.string().trim().min(1, 'Link Shopee wajib diisi.'),
})

function shopeeFailure(c: Parameters<typeof apiError>[0], error: unknown) {
  if (error instanceof ShopeeError) {
    return apiError(c, error.code, error.message, error.status as 400)
  }
  console.error('Failed to fetch Shopee data:', (error as Error).message)
  return apiError(
    c,
    'FETCH_FAILED',
    'Data produk tidak dapat diambil otomatis dari Shopee. Silakan isi nama, harga, dan gambar secara manual.',
    502,
  )
}

adminRoutes.post('/fetch', async (c) => {
  const parsed = fetchInput.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }

  try {
    const { data, resolved } = await lookupShopeeProduct(
      c.env.DB,
      parsed.data.url,
    )

    let imageKey: string | null = null
    if (data.imageUrl) {
      const downloaded = await downloadShopeeImage(data.imageUrl)
      if (downloaded) {
        imageKey = randomImageKey('uploads/previews', downloaded.extension)
        await putImage(
          c.env.BUCKET,
          imageKey,
          downloaded.buffer,
          downloaded.contentType,
        )
      }
    }

    return c.json({
      title: data.title,
      price: data.price,
      imageUrl: imageKey ? `/img/${imageKey}` : null,
      imageKey,
      soldText: data.soldText,
      affiliateUrl: data.affiliateUrl,
      shopId: data.shopId,
      itemId: data.itemId,
      source: data.source,
      shopeeUrl: resolved.productUrl,
    })
  } catch (error) {
    return shopeeFailure(c, error)
  }
})

adminRoutes.post('/products/:id/sync', async (c) => {
  const id = Number(c.req.param('id'))
  const existing = await findProduct(c.env.DB, id)
  if (!existing) return apiError(c, 'NOT_FOUND', 'Produk tidak ditemukan.', 404)
  if (existing.productType === 'digital' || !existing.shopeeUrl) {
    return apiError(
      c,
      'VALIDATION',
      'Sinkronisasi otomatis hanya berlaku untuk produk afiliasi Shopee.',
      400,
    )
  }

  try {
    const { data } = await lookupShopeeProduct(c.env.DB, existing.shopeeUrl)

    let imageKey = existing.imageKey
    if (data.imageUrl) {
      const downloaded = await downloadShopeeImage(data.imageUrl)
      if (downloaded) {
        const target = `products/${id}/main.${downloaded.extension}`
        await putImage(
          c.env.BUCKET,
          target,
          downloaded.buffer,
          downloaded.contentType,
        )
        if (existing.imageKey && existing.imageKey !== target) {
          await removeImage(c.env.BUCKET, existing.imageKey)
        }
        imageKey = target
      }
    }

    const now = Math.floor(Date.now() / 1000)
    await c.env.DB.prepare(
      `UPDATE products SET
         shop_id = ?1, item_id = ?2, title = ?3, price = ?4, sold_text = ?5,
         affiliate_url = ?6, image_key = ?7, last_synced_at = ?8, updated_at = ?8
       WHERE id = ?9`,
    )
      .bind(
        data.shopId,
        data.itemId,
        data.title,
        data.price > 0 ? data.price : existing.price,
        data.soldText ?? existing.soldText,
        data.affiliateUrl ?? existing.affiliateUrl,
        imageKey,
        now,
        id,
      )
      .run()

    return c.json({ product: await findProduct(c.env.DB, id) })
  } catch (error) {
    return shopeeFailure(c, error)
  }
})

// ---------- Unggah gambar ----------

adminRoutes.post('/upload', async (c) => {
  let form: FormData
  try {
    form = await c.req.formData()
  } catch {
    return apiError(c, 'INVALID_UPLOAD', 'Berkas tidak dapat dibaca.', 400)
  }

  const file = form.get('file')
  if (!file || typeof file === 'string') {
    return apiError(c, 'INVALID_UPLOAD', 'Berkas gambar wajib dikirim.', 400)
  }

  const kind = c.req.query('kind') === 'favicon' ? 'favicon' : 'image'
  const buffer = await file.arrayBuffer()
  const validation =
    kind === 'favicon'
      ? validateFavicon(new Uint8Array(buffer), file.type)
      : validateImage(new Uint8Array(buffer), file.type)
  if ('error' in validation) {
    return apiError(c, 'INVALID_IMAGE', validation.error, 400)
  }

  const key = randomImageKey(
    kind === 'favicon' ? 'site' : 'uploads',
    validation.extension,
  )
  await putImage(c.env.BUCKET, key, buffer, validation.contentType)

  return c.json({ key, url: `/img/${key}` }, 201)
})

// ---------- Pembaruan aplikasi ----------

const UPDATE_CACHE_MS = 30 * 60 * 1000
let cachedUpdate: { expiresAt: number; info: UpdateInfo } | null = null

adminRoutes.get('/update', async (c) => {
  if (cachedUpdate && cachedUpdate.expiresAt > Date.now()) {
    return c.json(cachedUpdate.info)
  }

  const base: UpdateInfo = {
    currentVersion: APP_VERSION,
    latestVersion: APP_VERSION,
    updateAvailable: false,
    checked: false,
    repository: UPDATE_REPO,
    releaseUrl: null,
    publishedAt: null,
  }

  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(UPDATE_REPO)) {
    return c.json(base)
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'makinship',
        },
        signal: AbortSignal.timeout(5000),
        cf: { cacheTtl: 1800, cacheEverything: true },
      },
    )

    let info = base
    if (response.ok) {
      const release = (await response.json()) as {
        tag_name?: string
        html_url?: string
        published_at?: string
        draft?: boolean
        prerelease?: boolean
      }
      if (release.tag_name && !release.draft && !release.prerelease) {
        const latestVersion = normalizeVersion(release.tag_name)
        info = {
          currentVersion: APP_VERSION,
          latestVersion,
          updateAvailable: isUpdateAvailable(APP_VERSION, latestVersion),
          checked: true,
          repository: UPDATE_REPO,
          releaseUrl: release.html_url ?? null,
          publishedAt: release.published_at ?? null,
        }
      }
    }

    cachedUpdate = { expiresAt: Date.now() + UPDATE_CACHE_MS, info }
    return c.json(info)
  } catch {
    cachedUpdate = { expiresAt: Date.now() + 5 * 60 * 1000, info: base }
    return c.json(base)
  }
})

// ---------- Dashboard ----------

adminRoutes.get('/dashboard', async (c) => {
  const now = Math.floor(Date.now() / 1000)
  const day30 = now - 30 * 86400

  const [
    productCounts,
    clicks7,
    clicks30,
    orderStats,
    pendingOrders,
    donationStats,
    pendingDonations,
    topRows,
  ] = await Promise.all([
    c.env.DB.prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN product_type = 'digital' THEN 1 ELSE 0 END) AS digital_count,
         SUM(CASE WHEN COALESCE(product_type, 'affiliate') = 'affiliate' THEN 1 ELSE 0 END) AS affiliate_count
       FROM products`,
    ).first<{
      total: number
      digital_count: number | null
      affiliate_count: number | null
    }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS total FROM clicks WHERE at > ?1')
      .bind(now - 7 * 86400)
      .first<{ total: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS total FROM clicks WHERE at > ?1')
      .bind(day30)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT
         COUNT(*) AS paid_count,
         COALESCE(SUM(base_amount), 0) AS total_rev,
         COALESCE(SUM(CASE WHEN paid_at >= ?1 THEN base_amount ELSE 0 END), 0) AS rev_30
       FROM orders WHERE status = 'paid'`,
    )
      .bind(day30)
      .first<{ paid_count: number; total_rev: number; rev_30: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM orders
       WHERE status = 'awaiting_verification' OR (status = 'pending' AND expires_at > ?1)`,
    )
      .bind(now)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT
         COUNT(*) AS paid_count,
         COALESCE(SUM(base_amount), 0) AS total_all,
         COALESCE(SUM(CASE WHEN paid_at >= ?1 THEN base_amount ELSE 0 END), 0) AS total_30
       FROM donations WHERE status = 'paid'`,
    )
      .bind(day30)
      .first<{ paid_count: number; total_all: number; total_30: number }>(),
    c.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM donations
       WHERE status = 'awaiting_verification' OR (status = 'pending' AND expires_at > ?1)`,
    )
      .bind(now)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT id, product_type, title, price, image_key, click_count, sales_count
       FROM products
       ORDER BY (click_count + COALESCE(sales_count, 0) * 5) DESC, created_at DESC LIMIT 6`,
    ).all<{
      id: number
      product_type: string | null
      title: string
      price: number
      image_key: string | null
      click_count: number
      sales_count: number | null
    }>(),
  ])

  return c.json({
    totalProducts: productCounts?.total ?? 0,
    totalDigitalProducts: productCounts?.digital_count ?? 0,
    totalAffiliateProducts: productCounts?.affiliate_count ?? 0,
    clicks7: clicks7?.total ?? 0,
    clicks30: clicks30?.total ?? 0,
    ordersPaidCount: orderStats?.paid_count ?? 0,
    ordersRevenue30: orderStats?.rev_30 ?? 0,
    ordersRevenueTotal: orderStats?.total_rev ?? 0,
    pendingOrders: pendingOrders?.total ?? 0,
    donationsPaidCount: donationStats?.paid_count ?? 0,
    donationsTotal30: donationStats?.total_30 ?? 0,
    donationsTotalAll: donationStats?.total_all ?? 0,
    pendingDonations: pendingDonations?.total ?? 0,
    topProducts: (topRows.results ?? []).map((row) => ({
      id: row.id,
      productType: (row.product_type === 'digital'
        ? 'digital'
        : 'affiliate') as ProductType,
      title: row.title,
      price: row.price,
      imageKey: row.image_key,
      clickCount: row.click_count,
      salesCount: row.sales_count ?? 0,
    })),
  })
})

// ---------- Pengaturan ----------

const socialLinkSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: z.string().trim().url('URL sosial media tidak valid.'),
})

const settingsInput = z.object({
  siteName: z
    .string()
    .trim()
    .min(1, 'Nama situs wajib diisi.')
    .max(60, 'Nama situs maksimal 60 karakter.')
    .optional(),
  bannerText: z.string().trim().max(120).optional(),
  heroTitle: z.string().trim().max(120).optional(),
  heroDescription: z.string().trim().max(300).optional(),
  heroImageKey: z.string().max(200).nullable().optional(),
  seoDescription: z.string().trim().max(300).optional(),
  faviconKey: z.string().max(200).nullable().optional(),
  affiliateDisclosure: z.string().trim().max(500).optional(),
  shopeeAppId: z.string().trim().max(100).optional(),
  shopeeAppSecret: z.string().max(200).optional(),
  clearShopeeCredentials: z.boolean().optional(),
  language: z.enum(['en', 'id']).optional(),
  themeColor: z.string().trim().max(20).optional(),
  currency: z.string().trim().max(10).optional(),
  productsPerPage: z
    .number()
    .int('Jumlah produk per muatan harus antara 4 sampai 48.')
    .min(MIN_PRODUCTS_PER_PAGE)
    .max(MAX_PRODUCTS_PER_PAGE)
    .optional(),

  // Modul
  moduleAffiliateEnabled: z.boolean().optional(),
  moduleCommerceEnabled: z.boolean().optional(),
  moduleDonationEnabled: z.boolean().optional(),
  homepageMode: z.enum(['combined', 'affiliate', 'commerce', 'donation']).optional(),

  // QRIS & Pembayaran
  qrisStaticPayload: z.string().trim().max(1500).optional(),
  clearQris: z.boolean().optional(),
  qrisMode: z.enum(['dynamic', 'static_amount', 'static_raw']).optional(),
  includeOrderRefInQris: z.boolean().optional(),
  uniqueCodeMode: z.enum(['add', 'subtract', 'off']).optional(),
  paymentExpiryMinutes: z.number().int().min(10).max(180).optional(),
  paymentWebhookSecret: z.string().trim().max(200).optional(),
  clearWebhookSecret: z.boolean().optional(),
  danaNotificationRegex: z.string().trim().max(300).optional(),

  // Email & Notifikasi
  emailProvider: z.enum(['none', 'resend', 'brevo', 'mailgun', 'webhook']).optional(),
  emailFromName: z.string().trim().max(80).optional(),
  emailFromAddress: z.string().trim().max(120).optional(),
  emailApiKey: z.string().trim().max(300).optional(),
  clearEmailApiKey: z.boolean().optional(),
  mailgunDomain: z.string().trim().max(120).optional(),
  mailgunRegion: z.enum(['us', 'eu']).optional(),
  emailWebhookUrl: z.string().trim().max(300).optional(),
  adminNotifyEmail: z.string().trim().max(120).optional(),
  telegramBotToken: z.string().trim().max(200).optional(),
  clearTelegramBotToken: z.boolean().optional(),
  telegramChatId: z.string().trim().max(60).optional(),

  // Kreator & Donasi
  creatorName: z.string().trim().max(80).optional(),
  creatorBio: z.string().trim().max(500).optional(),
  creatorAvatarKey: z.string().max(200).nullable().optional(),
  creatorBannerKey: z.string().max(200).nullable().optional(),
  creatorSocialLinks: z.array(socialLinkSchema).max(8).optional(),
  donationInputStyle: z.enum(['presets', 'unit']).optional(),
  donationUnitName: z.string().trim().min(1).max(30).optional(),
  donationUnitEmoji: z.string().trim().max(8).optional(),
  donationUnitPrice: z.number().int().min(1000).max(1000000).optional(),
  donationPresets: z.array(z.number().int().min(1000).max(100000000)).min(1).max(8).optional(),
  donationMinAmount: z.number().int().min(1000).max(1000000).optional(),
  donationMaxAmount: z.number().int().min(10000).max(100000000).optional(),
  donationShowLeaderboard: z.boolean().optional(),
  donationProfanityWords: z.string().trim().max(2000).optional(),
})

const STRING_SETTINGS: Record<string, string> = {
  siteName: 'site_name',
  bannerText: 'banner_text',
  heroTitle: 'hero_title',
  heroDescription: 'hero_description',
  seoDescription: 'seo_description',
  affiliateDisclosure: 'affiliate_disclosure',
  shopeeAppId: 'shopee_app_id',
  language: 'language',
  homepageMode: 'homepage_mode',
  qrisMode: 'qris_mode',
  uniqueCodeMode: 'unique_code_mode',
  danaNotificationRegex: 'dana_notification_regex',
  emailProvider: 'email_provider',
  emailFromName: 'email_from_name',
  emailFromAddress: 'email_from_address',
  mailgunDomain: 'mailgun_domain',
  mailgunRegion: 'mailgun_region',
  emailWebhookUrl: 'email_webhook_url',
  adminNotifyEmail: 'admin_notify_email',
  telegramChatId: 'telegram_chat_id',
  creatorName: 'creator_name',
  creatorBio: 'creator_bio',
  donationInputStyle: 'donation_input_style',
  donationUnitName: 'donation_unit_name',
  donationUnitEmoji: 'donation_unit_emoji',
  donationProfanityWords: 'donation_profanity_words',
}

const BOOL_SETTINGS: Record<string, string> = {
  moduleAffiliateEnabled: 'module_affiliate_enabled',
  moduleCommerceEnabled: 'module_commerce_enabled',
  moduleDonationEnabled: 'module_donation_enabled',
  includeOrderRefInQris: 'include_order_ref_in_qris',
  donationShowLeaderboard: 'donation_show_leaderboard',
}

const INT_SETTINGS: Record<string, string> = {
  productsPerPage: 'products_per_page',
  paymentExpiryMinutes: 'payment_expiry_minutes',
  donationUnitPrice: 'donation_unit_price',
  donationMinAmount: 'donation_min_amount',
  donationMaxAmount: 'donation_max_amount',
}

adminRoutes.get('/settings', async (c) => {
  const s = await getSettingsMap(c.env.DB)
  return c.json({
    settings: {
      siteName: s.site_name ?? DEFAULT_SITE_NAME,
      bannerText: s.banner_text ?? '',
      heroTitle: s.hero_title ?? '',
      heroDescription: s.hero_description ?? '',
      heroImageKey: s.hero_image_key || null,
      seoDescription: s.seo_description ?? '',
      faviconKey: s.favicon_key || null,
      affiliateDisclosure: s.affiliate_disclosure ?? '',
      shopeeAppId: s.shopee_app_id ?? '',
      hasShopeeSecret: Boolean(s.shopee_app_secret),
      language: normalizeLanguage(s.language),
      themeColor:
        normalizeHexColor(s.theme_color ?? DEFAULT_THEME_COLOR) ??
        DEFAULT_THEME_COLOR,
      currency: normalizeCurrency(s.currency ?? DEFAULT_CURRENCY),
      productsPerPage: normalizeProductsPerPage(s.products_per_page),
      moduleAffiliateEnabled: parseBoolSetting(s.module_affiliate_enabled, true),
      moduleCommerceEnabled: parseBoolSetting(s.module_commerce_enabled, true),
      moduleDonationEnabled: parseBoolSetting(s.module_donation_enabled, true),
      homepageMode: normalizeHomepageMode(s.homepage_mode),
      qrisConfigured: Boolean((s.qris_static_payload || '').trim()),
      qrisMerchantName: s.qris_merchant_name ?? '',
      qrisMerchantCity: s.qris_merchant_city ?? '',
      qrisAcquirer: s.qris_acquirer ?? '',
      qrisMode: normalizeQrisMode(s.qris_mode),
      includeOrderRefInQris: parseBoolSetting(s.include_order_ref_in_qris, false),
      uniqueCodeMode: normalizeUniqueCodeMode(s.unique_code_mode),
      paymentExpiryMinutes: parseIntSetting(
        s.payment_expiry_minutes,
        DEFAULT_PAYMENT_EXPIRY_MINUTES,
        10,
        180,
      ),
      hasWebhookSecret: Boolean(s.payment_webhook_secret),
      danaNotificationRegex: s.dana_notification_regex || DEFAULT_DANA_REGEX,
      emailProvider: normalizeEmailProvider(s.email_provider),
      emailFromName: s.email_from_name ?? '',
      emailFromAddress: s.email_from_address ?? '',
      hasEmailApiKey: Boolean(s.email_api_key),
      mailgunDomain: s.mailgun_domain ?? '',
      mailgunRegion: s.mailgun_region === 'eu' ? 'eu' : 'us',
      emailWebhookUrl: s.email_webhook_url ?? '',
      adminNotifyEmail: s.admin_notify_email ?? '',
      hasTelegramBotToken: Boolean(s.telegram_bot_token),
      telegramChatId: s.telegram_chat_id ?? '',
      creatorName: s.creator_name ?? s.site_name ?? DEFAULT_SITE_NAME,
      creatorBio: s.creator_bio ?? '',
      creatorAvatarKey: s.creator_avatar_key || null,
      creatorBannerKey: s.creator_banner_key || null,
      creatorSocialLinks: parseSocialLinks(s.creator_social_links),
      donationInputStyle: normalizeDonationInputStyle(s.donation_input_style),
      donationUnitName: s.donation_unit_name || 'Kopi',
      donationUnitEmoji: s.donation_unit_emoji || '☕',
      donationUnitPrice: parseIntSetting(
        s.donation_unit_price,
        DEFAULT_DONATION_UNIT_PRICE,
        1000,
        1000000,
      ),
      donationPresets: parseDonationPresets(s.donation_presets),
      donationMinAmount: parseIntSetting(
        s.donation_min_amount,
        DEFAULT_DONATION_MIN,
        1000,
        1000000,
      ),
      donationMaxAmount: parseIntSetting(
        s.donation_max_amount,
        DEFAULT_DONATION_MAX,
        10000,
        100000000,
      ),
      donationShowLeaderboard: parseBoolSetting(
        s.donation_show_leaderboard,
        true,
      ),
      donationProfanityWords: s.donation_profanity_words ?? '',
    },
  })
})

adminRoutes.patch('/settings', async (c) => {
  const parsed = settingsInput.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const input = parsed.data

  let themeColorValue: string | null = null
  if (input.themeColor !== undefined) {
    themeColorValue = normalizeHexColor(input.themeColor)
    if (!themeColorValue) {
      return apiError(c, 'VALIDATION', 'Warna tidak valid.', 400)
    }
  }

  let currencyValue: CurrencyCode | null = null
  if (input.currency !== undefined) {
    if (!isSupportedCurrency(input.currency)) {
      return apiError(c, 'VALIDATION', 'Mata uang tidak didukung.', 400)
    }
    currencyValue = normalizeCurrency(input.currency)
  }

  // Validasi QRIS statis bila dikirim
  if (input.qrisStaticPayload) {
    const validatedQris = validateQrisPayload(input.qrisStaticPayload)
    if (!validatedQris.ok) {
      return apiError(c, 'VALIDATION', validatedQris.error, 400)
    }
    await setSetting(c.env.DB, 'qris_static_payload', validatedQris.info.rawPayload)
    await setSetting(c.env.DB, 'qris_merchant_name', validatedQris.info.merchantName)
    await setSetting(c.env.DB, 'qris_merchant_city', validatedQris.info.merchantCity)
    await setSetting(c.env.DB, 'qris_acquirer', validatedQris.info.acquirer)
  } else if (input.clearQris) {
    await c.env.DB.prepare(
      "DELETE FROM settings WHERE key IN ('qris_static_payload', 'qris_merchant_name', 'qris_merchant_city', 'qris_acquirer')",
    ).run()
  }

  for (const [inputKey, settingKey] of Object.entries(STRING_SETTINGS)) {
    const value = (input as Record<string, unknown>)[inputKey]
    if (typeof value === 'string') {
      await setSetting(c.env.DB, settingKey, value)
    }
  }
  for (const [inputKey, settingKey] of Object.entries(BOOL_SETTINGS)) {
    const value = (input as Record<string, unknown>)[inputKey]
    if (typeof value === 'boolean') {
      await setSetting(c.env.DB, settingKey, value ? 'true' : 'false')
    }
  }
  for (const [inputKey, settingKey] of Object.entries(INT_SETTINGS)) {
    const value = (input as Record<string, unknown>)[inputKey]
    if (typeof value === 'number') {
      await setSetting(c.env.DB, settingKey, String(value))
    }
  }

  if (themeColorValue) await setSetting(c.env.DB, 'theme_color', themeColorValue)
  if (currencyValue) await setSetting(c.env.DB, 'currency', currencyValue)

  const nullableImageFields: Array<[string | null | undefined, string]> = [
    [input.heroImageKey, 'hero_image_key'],
    [input.faviconKey, 'favicon_key'],
    [input.creatorAvatarKey, 'creator_avatar_key'],
    [input.creatorBannerKey, 'creator_banner_key'],
  ]
  const existingKeys = await getSettingsMap(
    c.env.DB,
    nullableImageFields.map(([, k]) => k),
  )
  for (const [nextKey, settingKey] of nullableImageFields) {
    if (nextKey === undefined) continue
    const prevKey = existingKeys[settingKey] || null
    if (nextKey) {
      await setSetting(c.env.DB, settingKey, nextKey)
    } else {
      await deleteSetting(c.env.DB, settingKey)
    }
    if (
      prevKey &&
      prevKey !== nextKey &&
      (prevKey.startsWith('uploads/') || prevKey.startsWith('site/'))
    ) {
      await removeImage(c.env.BUCKET, prevKey)
    }
  }

  if (input.creatorSocialLinks !== undefined) {
    await setSetting(
      c.env.DB,
      'creator_social_links',
      JSON.stringify(input.creatorSocialLinks),
    )
  }

  if (input.donationPresets !== undefined) {
    await setSetting(
      c.env.DB,
      'donation_presets',
      JSON.stringify(input.donationPresets),
    )
  }

  if (input.clearShopeeCredentials) {
    await c.env.DB.prepare(
      "DELETE FROM settings WHERE key IN ('shopee_app_id', 'shopee_app_secret')",
    ).run()
  } else if (input.shopeeAppSecret) {
    await setSetting(c.env.DB, 'shopee_app_secret', input.shopeeAppSecret)
  }

  if (input.clearWebhookSecret) {
    await deleteSetting(c.env.DB, 'payment_webhook_secret')
  } else if (input.paymentWebhookSecret) {
    await setSetting(
      c.env.DB,
      'payment_webhook_secret',
      input.paymentWebhookSecret,
    )
  }

  if (input.clearEmailApiKey) {
    await deleteSetting(c.env.DB, 'email_api_key')
  } else if (input.emailApiKey) {
    await setSetting(c.env.DB, 'email_api_key', input.emailApiKey)
  }

  if (input.clearTelegramBotToken) {
    await deleteSetting(c.env.DB, 'telegram_bot_token')
  } else if (input.telegramBotToken) {
    await setSetting(c.env.DB, 'telegram_bot_token', input.telegramBotToken)
  }

  return c.json({ ok: true })
})

// ---------- Ganti password ----------

adminRoutes.post('/password', async (c) => {
  const parsed = changePasswordSchema.safeParse(await readJson(c))
  if (!parsed.success) {
    return apiError(c, 'VALIDATION', firstIssueMessage(parsed.error), 400)
  }
  const { currentPassword, newPassword } = parsed.data

  const user = await c.env.DB.prepare(
    'SELECT password_hash, password_salt FROM users WHERE id = ?1',
  )
    .bind(c.get('userId'))
    .first<{ password_hash: string; password_salt: string }>()
  if (!user) {
    return apiError(
      c,
      'UNAUTHORIZED',
      'Sesi tidak valid. Silakan masuk kembali.',
      401,
    )
  }

  const valid = await verifyPassword(currentPassword, {
    hash: user.password_hash,
    salt: user.password_salt,
  })
  if (!valid) {
    return apiError(
      c,
      'INVALID_PASSWORD',
      'Password saat ini tidak sesuai.',
      400,
    )
  }

  const { hash, salt } = await hashPassword(newPassword)
  const currentToken = readSessionCookie(c)
  const currentHash = currentToken ? await hashToken(currentToken) : ''

  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE users SET password_hash = ?1, password_salt = ?2 WHERE id = ?3',
    ).bind(hash, salt, c.get('userId')),
    c.env.DB.prepare(
      'DELETE FROM sessions WHERE user_id = ?1 AND token_hash != ?2',
    ).bind(c.get('userId'), currentHash),
  ])

  return c.json({ ok: true })
})
