import { normalizeLanguage, translate, type Language } from '../../shared/i18n'
import { DEFAULT_THEME_COLOR, normalizeHexColor } from '../../shared/theme'
import { DEFAULT_CURRENCY, normalizeCurrency } from '../../shared/currency'
import { DEFAULT_SITE_NAME, resolveModuleConfig } from './config'
import { getSettingsMap } from './schema'

export interface PageSeoMeta {
  lang: Language
  siteName: string
  title: string
  description: string
  canonicalUrl: string
  ogType: 'website' | 'product' | 'profile'
  imageUrl: string | null
  faviconUrl: string
  themeColor: string
  noindex: boolean
  jsonLd: Array<Record<string, unknown>>
}

const SEO_SETTING_KEYS = [
  'site_name',
  'hero_title',
  'hero_description',
  'hero_image_key',
  'seo_description',
  'favicon_key',
  'language',
  'theme_color',
  'currency',
  'module_affiliate_enabled',
  'module_commerce_enabled',
  'module_donation_enabled',
  'homepage_mode',
  'creator_name',
  'creator_bio',
  'creator_avatar_key',
  'creator_banner_key',
]

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function stripMarkdown(value: string, maxLength = 160): string {
  const plain = value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (plain.length <= maxLength) return plain
  const sliced = plain.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`
}

export function buildFallbackFaviconSvg(
  siteName: string,
  themeColor: string,
): string {
  const safeColor = normalizeHexColor(themeColor) ?? DEFAULT_THEME_COLOR
  const letter = (siteName.trim().slice(0, 1) || 'M').toUpperCase()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${safeColor}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="34" font-weight="800">${escapeHtml(letter)}</text></svg>`
}

function faviconMimeFromKey(url: string): string {
  const lower = url.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.svg')) return 'image/svg+xml'
  return 'image/x-icon'
}

export function buildSeoHeadTags(meta: PageSeoMeta): string {
  const lines: string[] = []
  const robots = meta.noindex ? 'noindex, nofollow' : 'index, follow'
  const ogLocale = meta.lang === 'id' ? 'id_ID' : 'en_US'
  const iconType = faviconMimeFromKey(meta.faviconUrl)

  lines.push(`<meta name="description" content="${escapeHtml(meta.description)}" />`)
  lines.push(`<meta name="robots" content="${robots}" />`)
  if (!meta.noindex) {
    lines.push(`<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`)
  }
  lines.push(
    `<link rel="icon" type="${iconType}" href="${escapeHtml(meta.faviconUrl)}" />`,
  )
  lines.push(
    `<link rel="apple-touch-icon" href="${escapeHtml(meta.faviconUrl)}" />`,
  )
  lines.push(`<meta property="og:site_name" content="${escapeHtml(meta.siteName)}" />`)
  lines.push(`<meta property="og:type" content="${meta.ogType}" />`)
  lines.push(`<meta property="og:title" content="${escapeHtml(meta.title)}" />`)
  lines.push(
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
  )
  lines.push(`<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`)
  lines.push(`<meta property="og:locale" content="${ogLocale}" />`)
  if (meta.imageUrl) {
    lines.push(`<meta property="og:image" content="${escapeHtml(meta.imageUrl)}" />`)
  }

  lines.push(
    `<meta name="twitter:card" content="${meta.imageUrl ? 'summary_large_image' : 'summary'}" />`,
  )
  lines.push(`<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`)
  lines.push(
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
  )
  if (meta.imageUrl) {
    lines.push(
      `<meta name="twitter:image" content="${escapeHtml(meta.imageUrl)}" />`,
    )
  }

  for (const schema of meta.jsonLd) {
    const json = JSON.stringify(schema).replace(/</g, '\\u003c')
    lines.push(`<script type="application/ld+json">${json}</script>`)
  }

  return lines.join('\n    ')
}

export function injectSeoIntoHtml(html: string, meta: PageSeoMeta): string {
  let out = html
  out = out.replace(/<html\b[^>]*>/i, `<html lang="${meta.lang}">`)
  out = out.replace(
    /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="theme-color" content="${escapeHtml(meta.themeColor)}" />`,
  )
  out = out.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.title)}</title>`,
  )
  const headTags = buildSeoHeadTags(meta)
  if (/<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `    ${headTags}\n  </head>`)
  }
  return out
}

function assetAbsoluteUrl(origin: string, key: string | null | undefined): string | null {
  if (!key) return null
  return `${origin}/img/${key}`
}

export async function resolvePageSeo(
  db: D1Database,
  url: URL,
): Promise<PageSeoMeta> {
  const settings = await getSettingsMap(db, SEO_SETTING_KEYS)
  const lang = normalizeLanguage(settings.language)
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(lang, source, vars)

  const siteName = (settings.site_name || DEFAULT_SITE_NAME).trim()
  const themeColor =
    normalizeHexColor(settings.theme_color ?? DEFAULT_THEME_COLOR) ??
    DEFAULT_THEME_COLOR
  const currency = normalizeCurrency(settings.currency ?? DEFAULT_CURRENCY)
  const modules = resolveModuleConfig(settings)
  const origin = url.origin
  const pathname = url.pathname
  const canonicalUrl = `${origin}${pathname}`

  const faviconUrl = settings.favicon_key
    ? `/img/${settings.favicon_key}`
    : '/favicon.ico'

  const defaultDescription = stripMarkdown(
    settings.seo_description ||
      settings.hero_description ||
      t('Temukan produk digital eksklusif dan rekomendasi kurasi pilihan kami.'),
  )
  const defaultImage =
    assetAbsoluteUrl(origin, settings.hero_image_key) ||
    assetAbsoluteUrl(origin, settings.creator_banner_key) ||
    assetAbsoluteUrl(origin, settings.creator_avatar_key)

  const base: PageSeoMeta = {
    lang,
    siteName,
    title: siteName,
    description: defaultDescription,
    canonicalUrl,
    ogType: 'website',
    imageUrl: defaultImage,
    faviconUrl,
    themeColor,
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteName,
        url: origin,
        description: defaultDescription,
      },
    ],
  }

  // Halaman privat / transaksional / admin / pencarian -> noindex
  const isDonationStatusPath =
    pathname.startsWith('/donasi/') && pathname !== '/donasi/'
  if (
    pathname === '/setup' ||
    pathname.startsWith('/setup/') ||
    pathname === '/masuk' ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/pesanan/') ||
    isDonationStatusPath ||
    pathname === '/cari'
  ) {
    let section = siteName
    if (pathname === '/setup' || pathname.startsWith('/setup/')) {
      section = `${t('Pengaturan Awal')} — ${siteName}`
    } else if (pathname === '/masuk' || pathname === '/admin/login') {
      section = `${t('Masuk')} — ${siteName}`
    } else if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      section = `${t('Admin')} — ${siteName}`
    } else if (pathname.startsWith('/pesanan/')) {
      section = `${t('Status Pesanan')} — ${siteName}`
    } else if (isDonationStatusPath) {
      section = `${t('Status Dukungan')} — ${siteName}`
    } else if (pathname === '/cari') {
      const q = (url.searchParams.get('q') ?? '').trim()
      section = q
        ? `${t('Cari')} "${q}" — ${siteName}`
        : `${t('Cari')} — ${siteName}`
    }
    return {
      ...base,
      title: section,
      noindex: true,
      jsonLd: [],
    }
  }

  // Halaman detail produk digital: /p/:slug
  const productMatch = pathname.match(/^\/p\/([^/]+)\/?$/)
  if (productMatch) {
    let slug = productMatch[1]
    try {
      slug = decodeURIComponent(slug)
    } catch {
      // biarkan mentah jika invalid
    }
    const product = await db
      .prepare(
        `SELECT p.id, p.slug, p.title, p.description, p.price, p.image_key,
                c.name AS category_name, c.slug AS category_slug
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.status = 'published' AND p.product_type = 'digital'
           AND (p.slug = ?1 OR CAST(p.id AS TEXT) = ?1)
         LIMIT 1`,
      )
      .bind(slug)
      .first<{
        id: number
        slug: string | null
        title: string
        description: string | null
        price: number
        image_key: string | null
        category_name: string | null
        category_slug: string | null
      }>()

    if (product) {
      const productCanonical = `${origin}/p/${encodeURIComponent(product.slug ?? String(product.id))}`
      const productImage =
        assetAbsoluteUrl(origin, product.image_key) || defaultImage
      const productDesc = stripMarkdown(
        product.description || defaultDescription,
      )
      const breadcrumbs: Array<Record<string, unknown>> = [
        { '@type': 'ListItem', position: 1, name: siteName, item: origin },
      ]
      if (product.category_slug && product.category_name) {
        breadcrumbs.push({
          '@type': 'ListItem',
          position: 2,
          name: product.category_name,
          item: `${origin}/k/${encodeURIComponent(product.category_slug)}`,
        })
      }
      breadcrumbs.push({
        '@type': 'ListItem',
        position: breadcrumbs.length + 1,
        name: product.title,
        item: productCanonical,
      })

      return {
        ...base,
        title: `${product.title} — ${siteName}`,
        description: productDesc,
        canonicalUrl: productCanonical,
        ogType: 'product',
        imageUrl: productImage,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.title,
            description: productDesc,
            ...(productImage ? { image: [productImage] } : {}),
            offers: {
              '@type': 'Offer',
              price: product.price,
              priceCurrency: currency,
              availability: 'https://schema.org/InStock',
              url: productCanonical,
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbs,
          },
        ],
      }
    }
  }

  // Halaman kategori: /k/:slug
  const catMatch = pathname.match(/^\/k\/([^/]+)\/?$/)
  if (catMatch) {
    let slug = catMatch[1]
    try {
      slug = decodeURIComponent(slug)
    } catch {
      // abaikan
    }
    const category = await db
      .prepare('SELECT slug, name, image_key FROM categories WHERE slug = ?1 LIMIT 1')
      .bind(slug)
      .first<{ slug: string; name: string; image_key: string | null }>()

    if (category) {
      const catCanonical = `${origin}/k/${encodeURIComponent(category.slug)}`
      const catDesc = stripMarkdown(
        t('Jelajahi produk pilihan dalam kategori {name} di {siteName}.', {
          name: category.name,
          siteName,
        }),
      )
      return {
        ...base,
        title: `${category.name} — ${siteName}`,
        description: catDesc,
        canonicalUrl: catCanonical,
        imageUrl: assetAbsoluteUrl(origin, category.image_key) || defaultImage,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: category.name,
            description: catDesc,
            url: catCanonical,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: siteName, item: origin },
              {
                '@type': 'ListItem',
                position: 2,
                name: category.name,
                item: catCanonical,
              },
            ],
          },
        ],
      }
    }
  }

  // Halaman donasi (/donasi atau / jika homepageMode === 'donation')
  if (
    pathname === '/donasi' ||
    pathname === '/donasi/' ||
    (pathname === '/' && modules.homepageMode === 'donation')
  ) {
    const creatorName = (settings.creator_name || siteName).trim()
    const creatorBio = stripMarkdown(
      settings.creator_bio ||
        t('Kirim dukungan dan pesan semangat untuk {name}.', {
          name: creatorName,
        }),
    )
    const donationImage =
      assetAbsoluteUrl(origin, settings.creator_banner_key) ||
      assetAbsoluteUrl(origin, settings.creator_avatar_key) ||
      defaultImage
    const title =
      pathname === '/'
        ? siteName
        : `${t('Dukung')} ${creatorName} — ${siteName}`

    return {
      ...base,
      title,
      description: creatorBio,
      ogType: 'profile',
      imageUrl: donationImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          name: title,
          url: canonicalUrl,
          mainEntity: {
            '@type': 'Person',
            name: creatorName,
            description: creatorBio,
            ...(settings.creator_avatar_key
              ? { image: assetAbsoluteUrl(origin, settings.creator_avatar_key) }
              : {}),
          },
        },
      ],
    }
  }

  return base
}

export function buildRobotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /donasi$',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /pesanan/',
    'Disallow: /donasi/',
    'Disallow: /cari',
    'Disallow: /setup',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n')
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function buildSitemapXml(
  db: D1Database,
  origin: string,
): Promise<string> {
  const settings = await getSettingsMap(db, [
    'module_affiliate_enabled',
    'module_commerce_enabled',
    'module_donation_enabled',
    'homepage_mode',
  ])
  const modules = resolveModuleConfig(settings)

  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${origin}/`, priority: '1.0' },
  ]

  if (modules.donation && modules.homepageMode !== 'donation') {
    urls.push({ loc: `${origin}/donasi`, priority: '0.8' })
  }

  const [categories, digitalProducts] = await Promise.all([
    modules.affiliate || modules.commerce
      ? db
          .prepare('SELECT slug FROM categories ORDER BY sort_order ASC, id ASC')
          .all<{ slug: string }>()
      : Promise.resolve({ results: [] }),
    modules.commerce
      ? db
          .prepare(
            `SELECT id, slug, updated_at FROM products
             WHERE status = 'published' AND product_type = 'digital'
             ORDER BY updated_at DESC LIMIT 500`,
          )
          .all<{ id: number; slug: string | null; updated_at: number }>()
      : Promise.resolve({ results: [] }),
  ])

  for (const cat of categories.results ?? []) {
    urls.push({
      loc: `${origin}/k/${encodeURIComponent(cat.slug)}`,
      priority: '0.7',
    })
  }

  for (const prod of digitalProducts.results ?? []) {
    const lastmod = prod.updated_at
      ? new Date(prod.updated_at * 1000).toISOString().slice(0, 10)
      : undefined
    urls.push({
      loc: `${origin}/p/${encodeURIComponent(prod.slug ?? String(prod.id))}`,
      lastmod,
      priority: '0.9',
    })
  }

  const entries = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${
          u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''
        }\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
}
