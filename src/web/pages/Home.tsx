import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../components/PublicLayout'
import CategorySlider from '../components/CategorySlider'
import Hero from '../components/Hero'
import InfiniteScrollTrigger from '../components/InfiniteScrollTrigger'
import LayoutToggle from '../components/LayoutToggle'
import ProductGrid from '../components/ProductGrid'
import { ProductGridSkeleton } from '../components/Skeleton'
import { HeartIcon } from '../components/icons'
import DonationPage from './Donation'
import { api, ApiError } from '../lib/api'
import { imageUrl } from '../lib/format'
import { useLanguage } from '../lib/language'
import { useProductLayout } from '../lib/productLayout'
import { usePageMeta } from '../lib/seo'
import type { PublicProduct } from '../../shared/types'

export default function Home() {
  const { settings } = useSite()
  if (settings.modules.homepageMode === 'donation') {
    return <DonationPage />
  }
  return <CatalogHome />
}

function CatalogHome() {
  const { settings, categories, topProducts } = useSite()
  const { t } = useLanguage()
  const { layout, setLayout } = useProductLayout()

  const heroImage = imageUrl(settings.heroImageKey)

  usePageMeta({
    title: settings.siteName,
    description:
      settings.seoDescription ||
      settings.heroDescription ||
      t('Temukan produk digital eksklusif dan rekomendasi kurasi pilihan kami.'),
    canonicalPath: '/',
    imageUrl: heroImage,
  })

  const parents = categories.filter((category) => category.parentId === null)
  const limit = settings.productsPerPage
  const bothCatalogModules =
    settings.modules.affiliate && settings.modules.commerce
  const defaultTypeFilter: 'all' | 'digital' | 'affiliate' =
    settings.modules.homepageMode === 'commerce'
      ? 'digital'
      : settings.modules.homepageMode === 'affiliate'
        ? 'affiliate'
        : 'all'

  const [typeFilter, setTypeFilter] = useState<'all' | 'digital' | 'affiliate'>(
    defaultTypeFilter,
  )
  const [otherProducts, setOtherProducts] = useState<PublicProduct[]>([])
  const [totalOther, setTotalOther] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loadingOther, setLoadingOther] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [otherError, setOtherError] = useState<string | null>(null)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const filteredTop =
    typeFilter === 'all'
      ? topProducts
      : topProducts.filter((p) => p.productType === typeFilter)

  useEffect(() => {
    const requestId = ++requestIdRef.current
    setLoadingOther(true)
    setOtherError(null)
    setLoadMoreError(null)
    setOtherProducts([])
    setPage(1)
    setHasMore(false)

    api
      .publicProducts({
        excludeTop: true,
        sort: 'newest',
        type: typeFilter === 'all' ? undefined : typeFilter,
        page: 1,
        limit,
      })
      .then((result) => {
        if (requestIdRef.current !== requestId) return
        setOtherProducts(result.products)
        setTotalOther(result.total)
        setPage(1)
        setHasMore(
          result.products.length > 0 && result.products.length < result.total,
        )
      })
      .catch((err) => {
        if (requestIdRef.current !== requestId) return
        setOtherError(
          err instanceof ApiError
            ? err.message
            : t('Gagal memuat produk lainnya.'),
        )
      })
      .finally(() => {
        if (requestIdRef.current === requestId) setLoadingOther(false)
      })
  }, [limit, typeFilter, t])

  async function loadMoreOther() {
    if (loadingOther || loadingMore || !hasMore) return
    const requestId = requestIdRef.current
    const nextPage = page + 1
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const result = await api.publicProducts({
        excludeTop: true,
        sort: 'newest',
        type: typeFilter === 'all' ? undefined : typeFilter,
        page: nextPage,
        limit,
      })
      if (requestIdRef.current !== requestId) return
      const seen = new Set(otherProducts.map((item) => item.id))
      const nextLength =
        otherProducts.length +
        result.products.filter((item) => !seen.has(item.id)).length
      setOtherProducts((items) => {
        const existing = new Set(items.map((item) => item.id))
        return [
          ...items,
          ...result.products.filter((item) => !existing.has(item.id)),
        ]
      })
      setTotalOther(result.total)
      setPage(nextPage)
      setHasMore(result.products.length > 0 && nextLength < result.total)
    } catch (err) {
      if (requestIdRef.current !== requestId) return
      setLoadMoreError(
        err instanceof ApiError
          ? err.message
          : t('Gagal memuat produk lainnya.'),
      )
    } finally {
      if (requestIdRef.current === requestId) setLoadingMore(false)
    }
  }

  const showOtherSection =
    loadingOther ||
    Boolean(otherError) ||
    otherProducts.length > 0 ||
    filteredTop.length === 0

  return (
    <div>
      <Hero
        eyebrow={settings.siteName}
        title={
          settings.heroTitle || t('Karya digital & pilihan terbaik untuk Anda')
        }
        description={
          settings.heroDescription ||
          t('Temukan produk digital eksklusif dan rekomendasi kurasi pilihan kami.')
        }
        backgroundImageUrl={heroImage}
        action={
          settings.modules.donation ? (
            <Link
              to="/donasi"
              className="bg-primary inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-extrabold text-on-primary shadow-sm transition hover:opacity-90 active:opacity-80"
            >
              <HeartIcon className="h-4 w-4 shrink-0" />
              <span>{t('Dukung Sekarang')}</span>
            </Link>
          ) : undefined
        }
      />

      {parents.length > 0 && <CategorySlider categories={parents} />}

      {bothCatalogModules && (
        <div
          role="group"
          aria-label={t('Filter tipe produk')}
          className="mt-8 flex flex-wrap items-center gap-2"
        >
          {(
            [
              { value: 'all', label: t('Semua') },
              { value: 'digital', label: t('Produk Digital') },
              { value: 'affiliate', label: t('Rekomendasi Afiliasi') },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={typeFilter === item.value}
              onClick={() => setTypeFilter(item.value)}
              className={`min-h-11 rounded-full px-4 text-sm font-bold transition ${
                typeFilter === item.value
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'border-line border bg-card text-muted hover:border-primary/40 hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {filteredTop.length > 0 && (
        <section className="mt-8" aria-labelledby="top-heading">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="top-heading" className="text-lg font-extrabold tracking-tight">
                {t('Pilihan Teratas')}
              </h2>
              <p className="text-muted mt-0.5 text-sm">
                {t('Produk andalan yang paling sering dipilih.')}
              </p>
            </div>
            <LayoutToggle layout={layout} onChange={setLayout} />
          </div>
          <div className="mt-4">
            <ProductGrid products={filteredTop} layout={layout} />
          </div>
        </section>
      )}

      {showOtherSection && (
        <section className="mt-10" aria-labelledby="other-products-heading">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2
                id="other-products-heading"
                className="text-lg font-extrabold tracking-tight"
              >
                {filteredTop.length > 0
                  ? t('Produk Lainnya')
                  : t('Katalog Produk')}
              </h2>
              <p className="text-muted mt-0.5 text-sm">
                {t('Jelajahi koleksi produk pilihan lainnya.')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!loadingOther && totalOther > 0 && (
                <span className="text-muted shrink-0 text-xs font-semibold tabular-nums">
                  {t('{count} produk', { count: totalOther })}
                </span>
              )}
              {filteredTop.length === 0 && (
                <LayoutToggle layout={layout} onChange={setLayout} />
              )}
            </div>
          </div>

          <div className="mt-4">
            {otherError ? (
              <div className="border-line rounded-2xl border bg-card px-5 py-10 text-center">
                <p className="font-semibold">{otherError}</p>
              </div>
            ) : loadingOther ? (
              <ProductGridSkeleton
                count={Math.min(limit, 8)}
                layout={layout}
              />
            ) : (
              <ProductGrid products={otherProducts} layout={layout} />
            )}
          </div>

          {!loadingOther && !otherError && (
            <InfiniteScrollTrigger
              hasMore={hasMore}
              loading={loadingMore}
              error={loadMoreError}
              layout={layout}
              skeletonCount={limit}
              onLoadMore={loadMoreOther}
            />
          )}
        </section>
      )}
    </div>
  )
}
