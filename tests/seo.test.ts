import { describe, expect, it } from 'vitest'
import {
  buildFallbackFaviconSvg,
  buildRobotsTxt,
  injectSeoIntoHtml,
  stripMarkdown,
  type PageSeoMeta,
} from '../src/worker/lib/seo'
import { validateFavicon } from '../src/worker/lib/images'

const BASE_HTML = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="theme-color" content="#FAF7F5" />
    <title>Makinship</title>
  </head>
  <body><div id="root"></div></body>
</html>`

describe('SEO HTML injection & helpers', () => {
  it('menyuntikkan title sesuai nama site, lang, canonical, favicon, OG, dan JSON-LD', () => {
    const meta: PageSeoMeta = {
      lang: 'en',
      siteName: 'Moncer Studio',
      title: 'UI Kit Pro — Moncer Studio',
      description: 'Premium Figma & Tailwind UI kit.',
      canonicalUrl: 'https://moncer.id/p/ui-kit-pro',
      ogType: 'product',
      imageUrl: 'https://moncer.id/img/products/1/main.png',
      faviconUrl: '/img/site/favicon.png',
      themeColor: '#1E293B',
      noindex: false,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'UI Kit </script><script>alert(1)</script>',
        },
      ],
    }

    const out = injectSeoIntoHtml(BASE_HTML, meta)
    expect(out).toContain('<html lang="en">')
    expect(out).toContain('<title>UI Kit Pro — Moncer Studio</title>')
    expect(out).toContain('<meta name="theme-color" content="#1E293B" />')
    expect(out).toContain(
      '<meta name="description" content="Premium Figma &amp; Tailwind UI kit." />',
    )
    expect(out).toContain(
      '<link rel="canonical" href="https://moncer.id/p/ui-kit-pro" />',
    )
    expect(out).toContain(
      '<link rel="icon" type="image/png" href="/img/site/favicon.png" />',
    )
    expect(out).toContain('<meta property="og:site_name" content="Moncer Studio" />')
    expect(out).toContain('<meta property="og:type" content="product" />')
    expect(out).toContain(
      '<meta name="twitter:card" content="summary_large_image" />',
    )
    expect(out).toContain('<meta name="robots" content="index, follow" />')
    // Mencegah XSS penutupan tag script pada JSON-LD
    expect(out).not.toContain('</script><script>')
    expect(out).toContain('\\u003c/script>')
  })

  it('menyembunyikan canonical dan menyetel noindex pada halaman privat', () => {
    const out = injectSeoIntoHtml(BASE_HTML, {
      lang: 'id',
      siteName: 'Toko Saya',
      title: 'Admin — Toko Saya',
      description: 'Panel admin',
      canonicalUrl: 'https://toko.id/admin',
      ogType: 'website',
      imageUrl: null,
      faviconUrl: '/favicon.ico',
      themeColor: '#F2542D',
      noindex: true,
      jsonLd: [],
    })
    expect(out).toContain('<meta name="robots" content="noindex, nofollow" />')
    expect(out).not.toContain('rel="canonical"')
    expect(out).toContain('<meta name="twitter:card" content="summary" />')
  })

  it('membersihkan markdown untuk meta description', () => {
    const result = stripMarkdown(
      '## Judul **Tebal**\n- Item [tautan](https://example.com) dan `kode`',
    )
    expect(result).toBe('Judul Tebal Item tautan dan kode')
  })

  it('menghasilkan fallback favicon SVG dan robots.txt valid', () => {
    const svg = buildFallbackFaviconSvg('Moncer', '#2563EB')
    expect(svg).toContain('#2563EB')
    expect(svg).toContain('>M<')

    const robots = buildRobotsTxt('https://moncer.id')
    expect(robots).toContain('Disallow: /admin')
    expect(robots).toContain('Sitemap: https://moncer.id/sitemap.xml')
  })
})

describe('validasi favicon', () => {
  it('menerima berkas ICO valid', () => {
    const ico = new Uint8Array([0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x10, 0x10])
    const res = validateFavicon(ico, 'image/x-icon')
    expect('error' in res).toBe(false)
    if (!('error' in res)) {
      expect(res.extension).toBe('ico')
      expect(res.contentType).toBe('image/x-icon')
    }
  })

  it('menerima berkas PNG valid', () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ])
    const res = validateFavicon(png, 'image/png')
    expect('error' in res).toBe(false)
    if (!('error' in res)) {
      expect(res.extension).toBe('png')
    }
  })

  it('menolak format tidak didukung', () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')
    const res = validateFavicon(svg, 'image/svg+xml')
    expect('error' in res).toBe(true)
  })
})
