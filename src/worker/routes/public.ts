import { Hono } from 'hono'
import { apiError } from '../lib/http'
import type { Env } from '../types'
import { normalizeLanguage } from '../../shared/i18n'
import { DEFAULT_THEME_COLOR, normalizeHexColor } from '../../shared/theme'
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../../shared/currency'
import {
  MAX_PRODUCTS_PER_PAGE,
  normalizeProductsPerPage,
} from '../../shared/pagination'
import { getSettingsMap } from '../lib/schema'
import { DEFAULT_SITE_NAME, resolveModuleConfig } from '../lib/config'
import type {
  DeliveryType,
  ProductType,
  PublicDigitalProduct,
} from '../../shared/types'

export const publicRoutes = new Hono<{ Bindings: Env }>()

const PUBLIC_SETTING_KEYS = [
  'site_name',
  'banner_text',
  'hero_title',
  'hero_description',
  'hero_image_key',
  'seo_description',
  'favicon_key',
  'affiliate_disclosure',
  'language',
  'theme_color',
  'currency',
  'products_per_page',
  'module_affiliate_enabled',
  'module_commerce_enabled',
  'module_donation_enabled',
  'homepage_mode',
  'qris_static_payload',
  'creator_name',
  'creator_bio',
  'creator_avatar_key',
  'creator_banner_key',
]

interface CategoryRow {
  id: number
  parent_id: number | null
  slug: string
  name: string
  image_key: string | null
  sort_order: number
  product_count: number
}

interface PublicProductRow {
  id: number
  product_type: string | null
  slug: string | null
  title: string
  price: number
  compare_price: number | null
  sold_text: string | null
  sales_count: number | null
  platform_label: string | null
  delivery_type: string | null
  image_key: string | null
  is_top: number
  affiliate_url: string | null
  shopee_url: string
  category_slug: string | null
  category_name: string | null
}

function buildTypeCondition(
  enabledTypes: ProductType[],
  requestedType?: string,
): { sql: string | null; values: string[] } {
  const effective =
    requestedType === 'affiliate' || requestedType === 'digital'
      ? enabledTypes.filter((t) => t === requestedType)
      : enabledTypes
  if (effective.length === 0) {
    return { sql: '1 = 0', values: [] }
  }
  if (effective.length === 2) {
    return { sql: null, values: [] }
  }
  return { sql: "COALESCE(p.product_type, 'affiliate') = ?", values: [effective[0]] }
}

const PRODUCT_SELECT = `SELECT p.id, p.product_type, p.slug, p.title, p.price, p.compare_price,
  p.sold_text, p.sales_count, p.platform_label, p.delivery_type, p.image_key,
  p.is_top, p.affiliate_url, p.shopee_url,
  c.slug AS category_slug, c.name AS category_name
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`

function toPublicProduct(row: PublicProductRow) {
  const productType: ProductType =
    row.product_type === 'digital' ? 'digital' : 'affiliate'
  return {
    id: row.id,
    productType,
    slug: row.slug,
    title: row.title,
    price: row.price,
    comparePrice: row.compare_price,
    soldText: row.sold_text,
    salesCount: row.sales_count ?? 0,
    platformLabel: row.platform_label,
    deliveryType: (row.delivery_type as DeliveryType | null) ?? null,
    imageKey: row.image_key,
    isTop: row.is_top === 1,
    url:
      productType === 'digital'
        ? `/p/${row.slug ?? row.id}`
        : row.affiliate_url || row.shopee_url,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
  }
}

function toCategory(row: CategoryRow) {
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

publicRoutes.get('/home', async (c) => {
  const settings = await getSettingsMap(c.env.DB, PUBLIC_SETTING_KEYS)
  const modules = resolveModuleConfig(settings)

  const enabledTypes: ProductType[] = []
  if (modules.affiliate) enabledTypes.push('affiliate')
  if (modules.commerce) enabledTypes.push('digital')

  const typeFilter = buildTypeCondition(enabledTypes)
  const typeClause = typeFilter.sql ? ` AND ${typeFilter.sql.replace('?', '?1')}` : ''

  const categoryCountSql = `(SELECT COUNT(*) FROM products p
    WHERE p.status = 'published'${typeClause} AND (
      p.category_id = c.id OR p.category_id IN (
        SELECT child.id FROM categories child WHERE child.parent_id = c.id
      )
    )) AS product_count`

  const [categoriesResult, topsResult] = await Promise.all([
    c.env.DB.prepare(
      `SELECT c.*, ${categoryCountSql}
       FROM categories c ORDER BY c.sort_order ASC, c.name ASC`,
    )
      .bind(...typeFilter.values)
      .all<CategoryRow>(),
    c.env.DB.prepare(
      `${PRODUCT_SELECT} WHERE p.status = 'published' AND p.is_top = 1${typeClause}
       ORDER BY p.created_at DESC, p.id DESC LIMIT 8`,
    )
      .bind(...typeFilter.values)
      .all<PublicProductRow>(),
  ])

  const siteName = settings.site_name || DEFAULT_SITE_NAME

  return c.json({
    settings: {
      siteName,
      bannerText: settings.banner_text ?? '',
      heroTitle: settings.hero_title ?? '',
      heroDescription: settings.hero_description ?? '',
      heroImageKey: settings.hero_image_key || null,
      seoDescription: settings.seo_description ?? '',
      faviconKey: settings.favicon_key || null,
      affiliateDisclosure: settings.affiliate_disclosure ?? '',
      language: normalizeLanguage(settings.language),
      themeColor:
        normalizeHexColor(settings.theme_color ?? DEFAULT_THEME_COLOR) ??
        DEFAULT_THEME_COLOR,
      currency: normalizeCurrency(settings.currency ?? DEFAULT_CURRENCY),
      productsPerPage: normalizeProductsPerPage(settings.products_per_page),
      modules,
      qrisConfigured: Boolean((settings.qris_static_payload || '').trim()),
      creatorName: settings.creator_name || siteName,
      creatorBio: settings.creator_bio ?? '',
      creatorAvatarKey: settings.creator_avatar_key || null,
      creatorBannerKey: settings.creator_banner_key || null,
    },
    categories: (categoriesResult.results ?? []).map(toCategory),
    topProducts: (topsResult.results ?? []).map(toPublicProduct),
  })
})

const SORTS: Record<string, string> = {
  popular: '(p.click_count + p.sales_count * 5) DESC, p.created_at DESC',
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
}

publicRoutes.get('/products', async (c) => {
  const settings = await getSettingsMap(c.env.DB, [
    'products_per_page',
    'module_affiliate_enabled',
    'module_commerce_enabled',
    'module_donation_enabled',
    'homepage_mode',
  ])
  const modules = resolveModuleConfig(settings)
  const enabledTypes: ProductType[] = []
  if (modules.affiliate) enabledTypes.push('affiliate')
  if (modules.commerce) enabledTypes.push('digital')

  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const rawLimit = c.req.query('limit')
  let limit: number
  if (rawLimit !== undefined && rawLimit !== '') {
    limit = Math.min(
      MAX_PRODUCTS_PER_PAGE,
      Math.max(1, Math.trunc(Number(rawLimit)) || 24),
    )
  } else {
    limit = normalizeProductsPerPage(settings.products_per_page)
  }
  const q = (c.req.query('q') ?? '').trim()
  const sort = SORTS[c.req.query('sort') ?? 'popular']
    ? (c.req.query('sort') ?? 'popular')
    : 'popular'
  const categorySlug = c.req.query('category')
  const excludeTopParam = c.req.query('excludeTop')
  const excludeTop = excludeTopParam === '1' || excludeTopParam === 'true'
  const requestedType = c.req.query('type')

  let category: CategoryRow | null = null
  let categoryIds: number[] = []
  let subcategories: CategoryRow[] = []
  let parent: { slug: string; name: string } | null = null

  const categoryCountSql = `(SELECT COUNT(*) FROM products p
    WHERE p.status = 'published' AND (
      p.category_id = c.id OR p.category_id IN (
        SELECT child.id FROM categories child WHERE child.parent_id = c.id
      )
    )) AS product_count`

  if (categorySlug) {
    category = await c.env.DB.prepare(
      `SELECT c.*, ${categoryCountSql}
       FROM categories c WHERE c.slug = ?1`,
    )
      .bind(categorySlug)
      .first<CategoryRow>()

    if (!category) {
      return apiError(c, 'NOT_FOUND', 'Kategori tidak ditemukan.', 404)
    }

    const rootId = category.parent_id ?? category.id
    const childrenResult = await c.env.DB.prepare(
      `SELECT c.*, ${categoryCountSql}
       FROM categories c WHERE c.parent_id = ?1
       ORDER BY c.sort_order ASC, c.name ASC`,
    )
      .bind(rootId)
      .all<CategoryRow>()
    subcategories = childrenResult.results ?? []

    if (category.parent_id === null) {
      categoryIds = [category.id, ...subcategories.map((child) => child.id)]
    } else {
      categoryIds = [category.id]
      parent = await c.env.DB.prepare(
        'SELECT slug, name FROM categories WHERE id = ?1',
      )
        .bind(category.parent_id)
        .first<{ slug: string; name: string }>()
    }
  }

  const conditions = ["p.status = 'published'"]
  const values: unknown[] = []

  const typeFilter = buildTypeCondition(enabledTypes, requestedType)
  if (typeFilter.sql) {
    if (typeFilter.values.length) {
      values.push(typeFilter.values[0])
      conditions.push(typeFilter.sql.replace('?', `?${values.length}`))
    } else {
      conditions.push(typeFilter.sql)
    }
  }

  if (excludeTop) {
    conditions.push('p.is_top = 0')
  }
  if (q) {
    values.push(`%${q}%`)
    conditions.push(`p.title LIKE ?${values.length}`)
  }
  if (categoryIds.length) {
    const placeholders = categoryIds
      .map((_, index) => `?${values.length + index + 1}`)
      .join(',')
    conditions.push(`p.category_id IN (${placeholders})`)
    values.push(...categoryIds)
  }

  const where = `WHERE ${conditions.join(' AND ')}`

  const totalRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total FROM products p ${where}`,
  )
    .bind(...values)
    .first<{ total: number }>()

  const rows = await c.env.DB.prepare(
    `${PRODUCT_SELECT} ${where}
     ORDER BY ${SORTS[sort]}
     LIMIT ?${values.length + 1} OFFSET ?${values.length + 2}`,
  )
    .bind(...values, limit, (page - 1) * limit)
    .all<PublicProductRow>()

  return c.json({
    products: (rows.results ?? []).map(toPublicProduct),
    total: totalRow?.total ?? 0,
    page,
    limit,
    category: category ? toCategory(category) : null,
    parent,
    subcategories: subcategories.map(toCategory),
  })
})

/** Detail publik untuk produk digital (`/api/public/products/:slug`). */
publicRoutes.get('/products/:slug', async (c) => {
  const settings = await getSettingsMap(c.env.DB, ['module_commerce_enabled'])
  if (settings.module_commerce_enabled === 'false') {
    return apiError(c, 'MODULE_DISABLED', 'Toko produk digital sedang tidak aktif.', 404)
  }

  const slug = c.req.param('slug').trim()
  const row = await c.env.DB.prepare(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ?1 AND p.product_type = 'digital' AND p.status = 'published'`,
  )
    .bind(slug)
    .first<{
      id: number
      slug: string
      title: string
      description: string | null
      price: number
      compare_price: number | null
      image_key: string | null
      is_top: number
      sales_count: number
      sold_text: string | null
      delivery_type: string | null
      digital_file_name: string | null
      digital_file_size: number | null
      download_limit: number
      download_expiry_days: number
      category_slug: string | null
      category_name: string | null
    }>()

  if (!row) {
    return apiError(c, 'NOT_FOUND', 'Produk digital tidak ditemukan.', 404)
  }

  const product: PublicDigitalProduct = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? '',
    price: row.price,
    comparePrice: row.compare_price,
    imageKey: row.image_key,
    isTop: row.is_top === 1,
    salesCount: row.sales_count ?? 0,
    soldText: row.sold_text,
    deliveryType: (row.delivery_type ?? 'file') as DeliveryType,
    digitalFileName: row.digital_file_name,
    digitalFileSize: row.digital_file_size,
    downloadLimit: row.download_limit || 5,
    downloadExpiryDays: row.download_expiry_days || 7,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
  }

  return c.json({ product })
})

export const clickRoutes = new Hono<{ Bindings: Env }>()

clickRoutes.post('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return apiError(c, 'VALIDATION', 'Produk tidak valid.', 400)
  }

  const product = await c.env.DB.prepare(
    "SELECT id FROM products WHERE id = ?1 AND status = 'published'",
  )
    .bind(id)
    .first<{ id: number }>()
  if (!product) {
    return apiError(c, 'NOT_FOUND', 'Produk tidak ditemukan.', 404)
  }

  const now = Math.floor(Date.now() / 1000)
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO clicks (product_id, at) VALUES (?1, ?2)').bind(
      id,
      now,
    ),
    c.env.DB.prepare(
      'UPDATE products SET click_count = click_count + 1 WHERE id = ?1',
    ).bind(id),
  ])

  return c.json({ ok: true }, 202)
})
