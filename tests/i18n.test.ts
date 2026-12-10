import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LANGUAGE,
  languageFromHeader,
  normalizeLanguage,
  translate,
} from '../src/shared/i18n'

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collectTsFiles(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

function loadEnKeys(): Set<string> {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'src/shared/i18n.ts'),
    'utf8',
  )
  const block = src.match(/const EN: Record<string, string> = \{([\s\S]*?)\n\}/)
  const keys = new Set<string>()
  const regex = /^\s*'((?:\\'|[^'])*)'\s*:/gm
  let match: RegExpExecArray | null
  while (block && (match = regex.exec(block[1])) !== null) {
    keys.add(match[1].replace(/\\'/g, "'"))
  }
  return keys
}

describe('i18n', () => {
  it('memakai Bahasa Inggris sebagai default', () => {
    expect(DEFAULT_LANGUAGE).toBe('en')
    expect(normalizeLanguage(undefined)).toBe('en')
    expect(normalizeLanguage('fr')).toBe('en')
    expect(normalizeLanguage('id')).toBe('id')
  })

  it('menerjemahkan teks sumber Bahasa Indonesia ke Inggris', () => {
    expect(translate('en', 'Produk')).toBe('Products')
    expect(translate('id', 'Produk')).toBe('Produk')
  })

  it('mendukung interpolasi variabel', () => {
    expect(translate('en', '{count} produk', { count: 3 })).toBe('3 products')
    expect(translate('id', '{count} produk', { count: 3 })).toBe('3 produk')
    expect(
      translate('en', 'Halaman {page} dari {total}', { page: 2, total: 5 }),
    ).toBe('Page 2 of 5')
  })

  it('mengembalikan teks asli untuk kunci yang belum diterjemahkan', () => {
    expect(translate('en', 'Teks yang belum ada terjemahannya')).toBe(
      'Teks yang belum ada terjemahannya',
    )
  })

  it('membaca Accept-Language dengan fallback Inggris', () => {
    expect(languageFromHeader('id-ID,id;q=0.9')).toBe('id')
    expect(languageFromHeader('id')).toBe('id')
    expect(languageFromHeader('en-US,en;q=0.9')).toBe('en')
    expect(languageFromHeader(null)).toBe('en')
  })

  it('memastikan seluruh kunci t() di frontend dan apiError() di worker punya terjemahan EN', () => {
    const enKeys = loadEnKeys()
    const missing: string[] = []

    for (const file of collectTsFiles(path.resolve(process.cwd(), 'src/web'))) {
      const src = fs.readFileSync(file, 'utf8')
      const regex = /\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1/g
      let match: RegExpExecArray | null
      while ((match = regex.exec(src)) !== null) {
        const key = match[2].replace(/\\(['"])/g, '$1')
        if (!enKeys.has(key)) missing.push(`web:${path.basename(file)}:${key}`)
      }
    }

    for (const file of collectTsFiles(
      path.resolve(process.cwd(), 'src/worker'),
    )) {
      const src = fs.readFileSync(file, 'utf8')
      const regex = /apiError\(\s*[^,]+,\s*[^,]+,\s*(['"])((?:\\.|(?!\1).)*)\1/g
      let match: RegExpExecArray | null
      while ((match = regex.exec(src)) !== null) {
        const key = match[2].replace(/\\(['"])/g, '$1')
        if (!enKeys.has(key)) missing.push(`worker:${path.basename(file)}:${key}`)
      }
    }

    expect(missing).toEqual([])
  })
})
