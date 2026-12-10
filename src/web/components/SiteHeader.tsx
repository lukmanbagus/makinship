import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import type { Category, ModuleConfig } from '../../shared/types'
import { useLanguage } from '../lib/language'
import CategoryChips from './CategoryChips'
import { HeartIcon } from './icons'

export default function SiteHeader({
  siteName,
  categories,
  modules,
}: {
  siteName: string
  categories: Category[]
  modules: ModuleConfig
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const urlQuery = params.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)

  useEffect(() => {
    setQuery(urlQuery)
  }, [urlQuery])

  const hasCatalog = modules.affiliate || modules.commerce
  const isDonationRoute =
    location.pathname.startsWith('/donasi') ||
    (location.pathname === '/' && modules.homepageMode === 'donation')

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    navigate(`/cari?q=${encodeURIComponent(value)}`)
  }

  return (
    <header className="border-line sticky top-0 z-20 border-b bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 sm:py-3.5">
        <Link
          to="/"
          className="shrink-0 text-xl font-extrabold tracking-tight transition hover:opacity-85"
          aria-label={t('{siteName} — beranda', { siteName })}
        >
          {siteName}
          <span className="text-primary-text">.</span>
        </Link>

        {hasCatalog && (
          <form
            onSubmit={handleSearch}
            role="search"
            className="order-last flex w-full min-w-0 basis-full sm:order-none sm:w-auto sm:basis-auto sm:flex-1"
          >
            <label htmlFor="search-input" className="sr-only">
              {t('Cari produk')}
            </label>
            <input
              id="search-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Cari produk pilihan…')}
              className="border-line focus:border-primary focus:ring-primary/20 min-h-11 w-full min-w-0 rounded-l-full border-2 border-r-0 bg-page/60 pr-3 pl-4 text-sm outline-none transition focus:bg-card focus:ring-2"
            />
            <button
              type="submit"
              aria-label={t('Cari')}
              className="bg-primary flex min-h-11 min-w-11 items-center justify-center rounded-r-full px-4 text-on-primary transition hover:opacity-90 active:opacity-80"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
            </button>
          </form>
        )}

        <nav
          aria-label={t('Navigasi utama')}
          className={`flex items-center gap-2 ${hasCatalog ? 'ml-auto sm:ml-0' : 'ml-auto'}`}
        >
          {hasCatalog && modules.homepageMode !== 'donation' && (
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hidden min-h-11 items-center rounded-full px-3.5 text-sm font-semibold transition sm:inline-flex ${
                  isActive
                    ? 'bg-primary-soft text-primary-ink'
                    : 'text-muted hover:bg-page hover:text-ink'
                }`
              }
            >
              {t('Etalase')}
            </NavLink>
          )}
          {modules.donation && (
            <NavLink
              to={modules.homepageMode === 'donation' ? '/' : '/donasi'}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-primary-soft text-primary-ink hover:opacity-90'
                }`
              }
            >
              <HeartIcon className="h-4 w-4 shrink-0" />
              <span>{t('Dukung')}</span>
            </NavLink>
          )}
        </nav>
      </div>

      {hasCatalog && !isDonationRoute && categories.length > 0 && (
        <div className="mx-auto w-full max-w-6xl px-4 pb-2.5">
          <CategoryChips categories={categories} />
        </div>
      )}
    </header>
  )
}
