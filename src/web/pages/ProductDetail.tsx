import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { imageUrl } from '../lib/format'
import { useCurrency } from '../lib/currency'
import { useLanguage } from '../lib/language'
import { usePageMeta } from '../lib/seo'
import { useSite } from '../components/PublicLayout'
import SafeMarkdown from '../components/SafeMarkdown'
import { MailIcon, QrCodeIcon, ShieldCheckIcon } from '../components/icons'
import type { PublicDigitalProduct } from '../../shared/types'

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { settings } = useSite()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()

  const [product, setProduct] = useState<PublicDigitalProduct | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerNote, setBuyerNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<'name' | 'email' | null>(null)

  usePageMeta({
    title: product
      ? `${product.title} — ${settings.siteName}`
      : settings.siteName,
    description:
      product?.description ||
      settings.seoDescription ||
      settings.heroDescription ||
      undefined,
    canonicalPath: product ? `/p/${product.slug}` : undefined,
    imageUrl:
      imageUrl(product?.imageKey) ?? imageUrl(settings.heroImageKey),
  })

  useEffect(() => {
    if (!slug) return
    let active = true
    setLoading(true)
    setError(null)
    api
      .publicDigitalProduct(slug)
      .then((data) => {
        if (active) setProduct(data.product)
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : t('Produk digital tidak ditemukan.'),
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug, t])

  async function handleCheckout(event: FormEvent) {
    event.preventDefault()
    if (!product) return
    setFormError(null)
    setInvalidField(null)

    if (buyerName.trim().length < 2) {
      setInvalidField('name')
      setFormError(t('Nama lengkap minimal 2 karakter.'))
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())) {
      setInvalidField('email')
      setFormError(t('Masukkan alamat email yang valid untuk pengiriman file.'))
      return
    }

    setSubmitting(true)
    try {
      const result = await api.createOrder({
        productSlug: product.slug,
        buyerName: buyerName.trim(),
        buyerEmail: buyerEmail.trim(),
        buyerNote: buyerNote.trim() || undefined,
      })
      navigate(
        `/pesanan/${encodeURIComponent(result.order.orderCode)}?token=${encodeURIComponent(result.accessToken)}`,
      )
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : t('Gagal membuat pesanan. Silakan coba lagi.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto mt-6 max-w-5xl space-y-4">
        <div className="bg-line/40 h-6 w-32 animate-pulse rounded" />
        <div className="grid gap-6 md:grid-cols-12">
          <div className="bg-line/40 aspect-square animate-pulse rounded-2xl md:col-span-5" />
          <div className="bg-line/40 h-96 animate-pulse rounded-2xl md:col-span-7" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="border-line mx-auto mt-10 max-w-lg rounded-2xl border bg-card p-8 text-center">
        <h1 className="text-lg font-bold">{t('Produk tidak ditemukan')}</h1>
        <p className="text-muted mt-1 text-sm">{error}</p>
        <Link
          to="/"
          className="bg-primary mt-5 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold text-on-primary"
        >
          {t('Kembali ke etalase')}
        </Link>
      </div>
    )
  }

  const image = imageUrl(product.imageKey)
  const hasDiscount =
    product.comparePrice !== null && product.comparePrice > product.price
  const discountPct = hasDiscount
    ? Math.round(
        ((product.comparePrice! - product.price) / product.comparePrice!) * 100,
      )
    : 0

  return (
    <div className="mx-auto mt-6 max-w-5xl">
      <nav
        aria-label="Breadcrumb"
        className="text-muted mb-4 flex items-center gap-2 text-xs"
      >
        <Link to="/" className="hover:text-primary-text">
          {t('Beranda')}
        </Link>
        <span aria-hidden="true">/</span>
        {product.categorySlug && product.categoryName && (
          <>
            <Link
              to={`/k/${product.categorySlug}`}
              className="hover:text-primary-text"
            >
              {product.categoryName}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="truncate font-semibold text-ink">{product.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="border-line overflow-hidden rounded-2xl border bg-card shadow-xs">
            <div className="bg-page relative aspect-[4/3] w-full overflow-hidden">
              {image ? (
                <img
                  src={image}
                  alt={product.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-muted flex h-full w-full items-center justify-center text-sm">
                  {t('Produk Digital')}
                </div>
              )}
              <span className="bg-ink/85 absolute top-3 left-3 rounded-lg px-2.5 py-1 text-xs font-bold text-white uppercase backdrop-blur-xs">
                {t('Produk Digital')}
              </span>
              {hasDiscount && discountPct > 0 && (
                <span className="absolute top-3 right-3 rounded-lg bg-green-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-xs">
                  -{discountPct}%
                </span>
              )}
            </div>

            <div className="p-5 sm:p-6">
              <h1 className="text-xl leading-snug font-extrabold tracking-tight text-balance sm:text-2xl">
                {product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className="text-primary-text text-2xl font-extrabold tabular-nums sm:text-3xl">
                  {formatPrice(product.price)}
                </span>
                {hasDiscount && (
                  <span className="text-muted text-sm line-through tabular-nums">
                    {formatPrice(product.comparePrice!)}
                  </span>
                )}
              </div>

              <div className="border-line bg-page mt-4 flex flex-wrap gap-x-5 gap-y-2 rounded-xl border px-4 py-3 text-xs">
                <span>
                  <strong className="text-ink">{t('Pengiriman')}:</strong>{' '}
                  <span className="text-muted">{t('Otomatis via Email')}</span>
                </span>
                {product.digitalFileName && (
                  <span>
                    <strong className="text-ink">{t('Berkas')}:</strong>{' '}
                    <span className="text-muted">
                      {product.digitalFileName}
                      {product.digitalFileSize
                        ? ` (${formatBytes(product.digitalFileSize)})`
                        : ''}
                    </span>
                  </span>
                )}
                {product.salesCount > 0 && (
                  <span>
                    <strong className="text-ink">{t('Terjual')}:</strong>{' '}
                    <span className="text-muted tabular-nums">
                      {product.salesCount}
                    </span>
                  </span>
                )}
              </div>

              {product.description && (
                <div className="border-line mt-5 border-t pt-5">
                  <h2 className="mb-3 text-sm font-bold tracking-wide uppercase">
                    {t('Deskripsi Produk')}
                  </h2>
                  <SafeMarkdown content={product.description} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleCheckout}
            className="border-line sticky top-28 rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
            noValidate
          >
            <h2 className="text-lg font-extrabold">{t('Beli Langsung')}</h2>
            <p className="text-muted mt-1 text-xs leading-relaxed">
              {t('Tanpa perlu daftar akun. Bayar cepat via QRIS dan file langsung dikirim ke email Anda.')}
            </p>

            {!settings.qrisConfigured && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {t('Pembayaran QRIS belum dikonfigurasi oleh pemilik situs.')}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="buyerName"
                  className="block text-sm font-semibold"
                >
                  {t('Nama Lengkap')}
                </label>
                <input
                  id="buyerName"
                  value={buyerName}
                  onChange={(e) => {
                    setBuyerName(e.target.value)
                    if (invalidField === 'name') setInvalidField(null)
                  }}
                  aria-invalid={invalidField === 'name'}
                  autoComplete="name"
                  required
                  placeholder={t('Nama Anda')}
                  className={`focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2 ${
                    invalidField === 'name'
                      ? 'border-red-400 bg-red-50/40'
                      : 'border-line focus:border-primary'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="buyerEmail"
                  className="block text-sm font-semibold"
                >
                  {t('Alamat Email')}
                </label>
                <input
                  id="buyerEmail"
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => {
                    setBuyerEmail(e.target.value)
                    if (invalidField === 'email') setInvalidField(null)
                  }}
                  aria-invalid={invalidField === 'email'}
                  autoComplete="email"
                  required
                  placeholder="nama@email.com"
                  className={`focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2 ${
                    invalidField === 'email'
                      ? 'border-red-400 bg-red-50/40'
                      : 'border-line focus:border-primary'
                  }`}
                />
                <p className="text-muted mt-1 text-xs">
                  {t('Tautan unduhan produk digital akan dikirim ke email ini.')}
                </p>
              </div>

              <div>
                <label
                  htmlFor="buyerNote"
                  className="block text-sm font-semibold"
                >
                  {t('WhatsApp / Catatan')}{' '}
                  <span className="text-muted font-normal">
                    ({t('opsional')})
                  </span>
                </label>
                <input
                  id="buyerNote"
                  value={buyerNote}
                  onChange={(e) => setBuyerNote(e.target.value)}
                  placeholder={t('Nomor WA atau catatan tambahan')}
                  className="border-line focus:border-primary focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2"
                />
              </div>
            </div>

            <div className="border-line bg-page mt-5 rounded-xl border p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">{t('Harga produk')}</span>
                <span className="font-bold tabular-nums">
                  {formatPrice(product.price)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-muted">{t('Metode pembayaran')}</span>
                <span className="font-semibold">
                  {t('QRIS (DANA / Semua Bank)')}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !settings.qrisConfigured}
              className="bg-primary mt-4 min-h-12 w-full rounded-xl px-4 text-sm font-extrabold text-on-primary shadow-xs transition hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? t('Menyiapkan QRIS…')
                : t('Bayar Sekarang · {price}', {
                    price: formatPrice(product.price),
                  })}
            </button>

            <ul className="text-muted border-line mt-4 space-y-2 border-t pt-4 text-xs">
              <li className="flex items-center gap-2">
                <QrCodeIcon className="text-primary-text h-4 w-4 shrink-0" />
                <span>{t('Scan QRIS dari DANA, GoPay, OVO, atau Mobile Banking')}</span>
              </li>
              <li className="flex items-center gap-2">
                <MailIcon className="text-primary-text h-4 w-4 shrink-0" />
                <span>{t('Akses produk langsung dikirim ke email Anda')}</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheckIcon className="text-primary-text h-4 w-4 shrink-0" />
                <span>{t('Checkout instan tanpa perlu membuat akun')}</span>
              </li>
            </ul>
          </form>
        </div>
      </div>
    </div>
  )
}
