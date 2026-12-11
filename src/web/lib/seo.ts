import { useEffect } from 'react'

export interface ClientPageMeta {
  title: string
  description?: string
  canonicalPath?: string
  imageUrl?: string | null
  noindex?: boolean
}

function upsertMeta(
  attr: 'name' | 'property',
  key: string,
  content: string,
): void {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  )
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  const el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (el) el.remove()
}

function upsertLink(rel: string, href: string, type?: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  if (type) {
    el.setAttribute('type', type)
  } else {
    el.removeAttribute('type')
  }
  el.setAttribute('href', href)
}

function removeLink(rel: string): void {
  const el = document.head.querySelector(`link[rel="${rel}"]`)
  if (el) el.remove()
}

function faviconMime(href: string): string {
  const lower = href.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.svg')) return 'image/svg+xml'
  return 'image/x-icon'
}

export function applyFavicon(faviconKey: string | null | undefined): void {
  const href = faviconKey ? `/img/${faviconKey}` : '/favicon.ico'
  upsertLink('icon', href, faviconMime(href))
  upsertLink('apple-touch-icon', href)
}

export function applyThemeMeta(themeColor: string): void {
  upsertMeta('name', 'theme-color', themeColor)
}

export function stripMarkdownClient(value: string, maxLength = 160): string {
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

export function usePageMeta(meta: ClientPageMeta): void {
  const { title, description, canonicalPath, imageUrl, noindex } = meta

  useEffect(() => {
    if (title) {
      document.title = title
      upsertMeta('property', 'og:title', title)
      upsertMeta('name', 'twitter:title', title)
    }

    if (description !== undefined) {
      const clean = stripMarkdownClient(description)
      if (clean) {
        upsertMeta('name', 'description', clean)
        upsertMeta('property', 'og:description', clean)
        upsertMeta('name', 'twitter:description', clean)
      }
    }

    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')

    const origin = window.location.origin
    const canonical = `${origin}${canonicalPath ?? window.location.pathname}`
    if (noindex) {
      removeLink('canonical')
    } else {
      upsertLink('canonical', canonical)
    }
    upsertMeta('property', 'og:url', canonical)

    if (imageUrl !== undefined) {
      if (imageUrl) {
        const abs = imageUrl.startsWith('http')
          ? imageUrl
          : `${origin}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
        upsertMeta('property', 'og:image', abs)
        upsertMeta('name', 'twitter:image', abs)
        upsertMeta('name', 'twitter:card', 'summary_large_image')
      } else {
        removeMeta('property', 'og:image')
        removeMeta('name', 'twitter:image')
        upsertMeta('name', 'twitter:card', 'summary')
      }
    }
  }, [title, description, canonicalPath, imageUrl, noindex])
}
