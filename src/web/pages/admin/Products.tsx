import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/format'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import IconButton from '../../components/IconButton'
import {
  PencilIcon,
  PlusIcon,
  RefreshIcon,
  EyeIcon,
  EyeOffIcon,
  TrashIcon,
} from '../../components/icons'
import type { Category, Product } from '../../../shared/types'

const LIMIT = 20

export default function Products() {
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [productType, setProductType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    api
      .categories()
      .then((data) => setCategories(data.categories))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api
      .products({
        q: search,
        category,
        status,
        type: productType,
        page,
        limit: LIMIT,
      })
      .then((data) => {
        if (!active) return
        setProducts(data.products)
        setTotal(data.total)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError ? err.message : t('Gagal memuat produk.'),
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [search, category, status, productType, page, t])

  async function toggleStatus(product: Product) {
    setBusyId(product.id)
    try {
      const next = product.status === 'published' ? 'hidden' : 'published'
      const data = await api.updateProduct(product.id, { status: next })
      setProducts((items) =>
        items.map((item) => (item.id === product.id ? data.product : item)),
      )
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal mengubah status.'),
      )
    } finally {
      setBusyId(null)
    }
  }

  async function sync(product: Product) {
    setBusyId(product.id)
    setError(null)
    try {
      const data = await api.syncProduct(product.id)
      setProducts((items) =>
        items.map((item) => (item.id === product.id ? data.product : item)),
      )
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t('Gagal sinkron ulang produk.'),
      )
    } finally {
      setBusyId(null)
    }
  }

  async function remove(product: Product) {
    const confirmed = window.confirm(
      t(
        'Hapus produk "{title}"? Gambar dan data terkait ikut dihapus. Tindakan ini tidak bisa dibatalkan.',
        { title: product.title },
      ),
    )
    if (!confirmed) return
    setBusyId(product.id)
    try {
      await api.deleteProduct(product.id)
      setProducts((items) => items.filter((item) => item.id !== product.id))
      setTotal((value) => Math.max(0, value - 1))
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal menghapus produk.'),
      )
    } finally {
      setBusyId(null)
    }
  }

  function resetFilters() {
    setQuery('')
    setSearch('')
    setCategory('')
    setStatus('')
    setProductType('')
    setPage(1)
  }

  const hasFilters = Boolean(query || category || status || productType)
  const totalPages = Math.max(1, Math.ceil(total / LIMIT))

  const renderActions = (product: Product) => (
    <div className="flex justify-end gap-1">
      <IconButton
        to={`/admin/produk/${product.id}`}
        label={t('Edit')}
        icon={<PencilIcon />}
      />
      {product.productType === 'affiliate' &&
        product.shopeeUrl.includes('shopee') && (
          <IconButton
            label={t('Sinkron')}
            icon={<RefreshIcon />}
            onClick={() => sync(product)}
            disabled={busyId === product.id}
          />
        )}
      <IconButton
        label={
          product.status === 'published' ? t('Sembunyikan') : t('Tampilkan')
        }
        icon={product.status === 'published' ? <EyeOffIcon /> : <EyeIcon />}
        onClick={() => toggleStatus(product)}
        disabled={busyId === product.id}
      />
      <IconButton
        label={t('Hapus')}
        icon={<TrashIcon />}
        tone="danger"
        onClick={() => remove(product)}
        disabled={busyId === product.id}
      />
    </div>
  )

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {t('Produk')}
          </h1>
          <p className="text-muted mt-1 text-sm tabular-nums">
            {t('{count} produk tersimpan.', { count: total })}
          </p>
        </div>
        <Link
          to="/admin/produk/baru"
          className="bg-primary inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-on-primary shadow-xs transition hover:opacity-90"
        >
          <PlusIcon className="h-4 w-4" />
          <span>{t('Tambah Produk')}</span>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="border-line flex flex-col gap-2.5 rounded-2xl border bg-card p-3 sm:flex-row sm:flex-wrap">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('Cari nama produk…')}
          aria-label={t('Cari produk')}
          className="border-line focus:border-primary focus:ring-primary/20 min-h-11 min-w-[200px] flex-1 rounded-xl border bg-page/50 px-3.5 text-sm outline-none transition focus:bg-card focus:ring-2"
        />
        <select
          value={productType}
          onChange={(event) => {
            setProductType(event.target.value)
            setPage(1)
          }}
          aria-label={t('Filter tipe')}
          className="border-line focus:border-primary focus:ring-primary/20 min-h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-2"
        >
          <option value="">{t('Semua tipe')}</option>
          <option value="digital">{t('Produk Digital')}</option>
          <option value="affiliate">{t('Afiliasi')}</option>
        </select>
        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
          aria-label={t('Filter kategori')}
          className="border-line focus:border-primary focus:ring-primary/20 min-h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-2"
        >
          <option value="">{t('Semua kategori')}</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          aria-label={t('Filter status')}
          className="border-line focus:border-primary focus:ring-primary/20 min-h-11 rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-2"
        >
          <option value="">{t('Semua status')}</option>
          <option value="published">{t('Tampil')}</option>
          <option value="hidden">{t('Disembunyikan')}</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="border-line min-h-11 rounded-xl border px-3.5 text-xs font-bold text-muted transition hover:bg-page hover:text-ink"
          >
            {t('Reset filter')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="border-line space-y-3 rounded-2xl border bg-card p-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="bg-line/50 h-12 w-12 animate-pulse rounded-xl" />
              <div className="bg-line/50 h-4 flex-1 animate-pulse rounded" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="border-line rounded-2xl border bg-card px-5 py-14 text-center">
          <p className="font-bold">{t('Belum ada produk.')}</p>
          <p className="text-muted mt-1 text-sm">
            {hasFilters
              ? t('Tidak ada produk yang cocok dengan filter saat ini.')
              : t('Tambahkan produk digital sendiri atau produk afiliasi pertama Anda.')}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="border-line mt-4 inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-bold hover:bg-page"
            >
              {t('Reset filter')}
            </button>
          ) : (
            <Link
              to="/admin/produk/baru"
              className="bg-primary mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-on-primary"
            >
              <PlusIcon className="h-4 w-4" />
              <span>{t('Tambah Produk')}</span>
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Tampilan kartu mobile agar tidak perlu scroll horizontal */}
          <div className="space-y-3 md:hidden">
            {products.map((product) => (
              <div
                key={product.id}
                className="border-line rounded-2xl border bg-card p-4 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  {imageUrl(product.imageKey) ? (
                    <img
                      src={imageUrl(product.imageKey)!}
                      alt=""
                      width={56}
                      height={56}
                      className="border-line h-14 w-14 shrink-0 rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="bg-page text-muted flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-xs">
                      —
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          product.productType === 'digital'
                            ? 'bg-ink text-white'
                            : 'bg-primary-soft text-primary-ink'
                        }`}
                      >
                        {product.productType === 'digital'
                          ? t('Digital')
                          : product.platformLabel || t('Afiliasi')}
                      </span>
                      {product.isTop && (
                        <span className="bg-primary-soft text-primary-ink rounded-md px-1.5 py-0.5 text-[10px] font-bold">
                          TOP
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          product.status === 'published'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-page text-muted'
                        }`}
                      >
                        {product.status === 'published'
                          ? t('Tampil')
                          : t('Disembunyikan')}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm font-bold">
                      {product.title}
                    </p>
                    <p className="text-primary-text mt-1 text-base font-extrabold tabular-nums">
                      {formatPrice(product.price)}
                    </p>
                  </div>
                </div>

                <div className="border-line mt-3 flex items-center justify-between border-t pt-2.5 text-xs">
                  <span className="text-muted tabular-nums">
                    {product.categoryName ?? '—'} ·{' '}
                    {product.productType === 'digital'
                      ? t('{count} terjual', { count: product.salesCount })
                      : t('{count} klik', { count: product.clickCount })}
                  </span>
                  {renderActions(product)}
                </div>
              </div>
            ))}
          </div>

          {/* Tampilan tabel desktop */}
          <div className="border-line hidden overflow-hidden rounded-2xl border bg-card shadow-2xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="bg-page text-muted text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">{t('Produk')}</th>
                    <th className="px-4 py-3.5 font-bold">{t('Tipe')}</th>
                    <th className="px-4 py-3.5 font-bold">{t('Harga')}</th>
                    <th className="px-4 py-3.5 font-bold">{t('Kategori')}</th>
                    <th className="px-4 py-3.5 font-bold">{t('Status')}</th>
                    <th className="px-4 py-3.5 font-bold">{t('Performa')}</th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      {t('Aksi')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-line divide-y">
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-page/60 transition"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {imageUrl(product.imageKey) ? (
                            <img
                              src={imageUrl(product.imageKey)!}
                              alt=""
                              width={48}
                              height={48}
                              className="border-line h-12 w-12 shrink-0 rounded-xl border object-cover"
                            />
                          ) : (
                            <div className="bg-page text-muted flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xs">
                              —
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="line-clamp-1 max-w-[260px] font-semibold">
                              {product.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {product.isTop && (
                                <span className="bg-primary-soft text-primary-ink rounded px-1.5 py-0.5 text-[10px] font-bold">
                                  TOP
                                </span>
                              )}
                              {product.productType === 'digital' &&
                                product.slug && (
                                  <Link
                                    to={`/p/${product.slug}`}
                                    target="_blank"
                                    className="text-muted text-[11px] hover:text-primary-text"
                                  >
                                    /p/{product.slug}
                                  </Link>
                                )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            product.productType === 'digital'
                              ? 'bg-ink text-white'
                              : 'bg-primary-soft text-primary-ink'
                          }`}
                        >
                          {product.productType === 'digital'
                            ? t('Digital')
                            : product.platformLabel || t('Afiliasi')}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums">
                        {formatPrice(product.price)}
                      </td>
                      <td className="text-muted px-4 py-3">
                        {product.categoryName ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            product.status === 'published'
                              ? 'bg-green-50 text-green-700'
                              : 'bg-page text-muted'
                          }`}
                        >
                          {product.status === 'published'
                            ? t('Tampil')
                            : t('Disembunyikan')}
                        </span>
                      </td>
                      <td className="text-muted px-4 py-3 text-xs font-semibold tabular-nums">
                        {product.productType === 'digital'
                          ? t('{count} terjual', { count: product.salesCount })
                          : t('{count} klik', { count: product.clickCount })}
                      </td>
                      <td className="px-4 py-3">{renderActions(product)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={page <= 1}
            className="border-line min-h-11 rounded-xl border bg-card px-4 font-semibold transition hover:bg-page disabled:opacity-40"
          >
            {t('Sebelumnya')}
          </button>
          <span className="text-muted tabular-nums">
            {t('Halaman {page} dari {total}', {
              page,
              total: totalPages,
            })}
          </span>
          <button
            type="button"
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            disabled={page >= totalPages}
            className="border-line min-h-11 rounded-xl border bg-card px-4 font-semibold transition hover:bg-page disabled:opacity-40"
          >
            {t('Berikutnya')}
          </button>
        </div>
      )}
    </section>
  )
}
