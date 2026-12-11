import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/format'
import { useLanguage } from '../../lib/language'
import { ArrowLeftIcon, CheckIcon, ExternalLinkIcon } from '../../components/icons'
import type { Category, DeliveryType, ProductType } from '../../../shared/types'

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function ProductForm() {
  const { id } = useParams()
  const productId = id ? Number(id) : null
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [categories, setCategories] = useState<Category[]>([])
  const [productType, setProductType] = useState<ProductType>('digital')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [comparePrice, setComparePrice] = useState('')
  const [platformLabel, setPlatformLabel] = useState('')

  const [shopeeUrl, setShopeeUrl] = useState('')
  const [affiliateUrl, setAffiliateUrl] = useState('')

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('file')
  const [digitalFileKey, setDigitalFileKey] = useState<string | null>(null)
  const [digitalFileName, setDigitalFileName] = useState<string | null>(null)
  const [digitalFileSize, setDigitalFileSize] = useState<number | null>(null)
  const [digitalFileMime, setDigitalFileMime] = useState<string | null>(null)
  const [digitalExternalUrl, setDigitalExternalUrl] = useState('')
  const [digitalNote, setDigitalNote] = useState('')
  const [downloadLimit, setDownloadLimit] = useState('5')
  const [downloadExpiryDays, setDownloadExpiryDays] = useState('7')

  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [soldText, setSoldText] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [imageKey, setImageKey] = useState<string | null>(null)
  const [isTop, setIsTop] = useState(false)
  const [status, setStatus] = useState<'published' | 'hidden'>('published')

  const [loading, setLoading] = useState(Boolean(productId))
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingDigital, setUploadingDigital] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<{
    tone: 'ok' | 'warn'
    text: string
  } | null>(null)

  async function handleFetch() {
    if (!shopeeUrl.trim()) {
      setNotice({ tone: 'warn', text: t('Tempel link Shopee terlebih dahulu.') })
      return
    }
    setNotice(null)
    setFetching(true)
    try {
      const data = await api.fetchShopee(shopeeUrl.trim())
      setTitle(data.title)
      setPrice(String(data.price))
      if (data.soldText) setSoldText(data.soldText)
      if (data.affiliateUrl) setAffiliateUrl(data.affiliateUrl)
      if (data.imageKey) setImageKey(data.imageKey)
      if (!platformLabel) setPlatformLabel('Shopee')
      setNotice({
        tone: 'ok',
        text:
          data.source === 'affiliate_api'
            ? t('Data berhasil diambil melalui Shopee Affiliate API.')
            : t('Data berhasil diambil dari halaman publik Shopee.'),
      })
    } catch (err) {
      setNotice({
        tone: 'warn',
        text:
          err instanceof ApiError
            ? err.message
            : t('Data tidak dapat diambil otomatis. Silakan isi detail produk secara manual.'),
      })
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => {
    let active = true
    api
      .categories()
      .then((data) => {
        if (active) setCategories(data.categories)
      })
      .catch(() => undefined)
    if (productId) {
      api
        .product(productId)
        .then(({ product }) => {
          if (!active) return
          setProductType(product.productType)
          setSlug(product.slug ?? '')
          setDescription(product.description ?? '')
          setComparePrice(
            product.comparePrice !== null ? String(product.comparePrice) : '',
          )
          setPlatformLabel(product.platformLabel ?? '')
          setShopeeUrl(product.shopeeUrl)
          setAffiliateUrl(product.affiliateUrl ?? '')
          setDeliveryType(product.deliveryType ?? 'file')
          setDigitalFileKey(product.digitalFileKey)
          setDigitalFileName(product.digitalFileName)
          setDigitalFileSize(product.digitalFileSize)
          setDigitalFileMime(product.digitalFileMime)
          setDigitalExternalUrl(product.digitalExternalUrl ?? '')
          setDigitalNote(product.digitalNote ?? '')
          setDownloadLimit(String(product.downloadLimit ?? 5))
          setDownloadExpiryDays(String(product.downloadExpiryDays ?? 7))
          setTitle(product.title)
          setPrice(String(product.price))
          setSoldText(product.soldText ?? '')
          setCategoryId(product.categoryId ? String(product.categoryId) : '')
          setImageKey(product.imageKey)
          setIsTop(product.isTop)
          setStatus(product.status)
        })
        .catch((err) => {
          setError(
            err instanceof ApiError ? err.message : t('Gagal memuat produk.'),
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }
    return () => {
      active = false
    }
  }, [productId, t])

  async function handleUploadImage(file: File | undefined) {
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      const data = await api.upload(file)
      setImageKey(data.key)
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal mengunggah gambar.'),
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleUploadDigital(file: File | undefined) {
    if (!file) return
    setError(null)
    setUploadingDigital(true)
    try {
      const data = await api.uploadDigital(file)
      setDigitalFileKey(data.key)
      setDigitalFileName(data.fileName)
      setDigitalFileSize(data.fileSize)
      setDigitalFileMime(data.fileMime)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t('Gagal mengunggah berkas digital.'),
      )
    } finally {
      setUploadingDigital(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const parsedPrice = Number(price.replace(/[^\d]/g, ''))
    if (!title.trim()) {
      setError(t('Nama produk wajib diisi.'))
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError(t('Harga produk tidak valid.'))
      return
    }

    const parsedCompare = comparePrice.trim()
      ? Number(comparePrice.replace(/[^\d]/g, ''))
      : null

    const payload: Record<string, unknown> = {
      productType,
      title: title.trim(),
      price: Math.trunc(parsedPrice),
      comparePrice:
        parsedCompare !== null && Number.isFinite(parsedCompare)
          ? Math.trunc(parsedCompare)
          : null,
      categoryId: categoryId ? Number(categoryId) : null,
      imageKey,
      isTop,
      status,
      soldText: soldText.trim() || null,
    }

    if (productType === 'affiliate') {
      payload.shopeeUrl = shopeeUrl.trim() || null
      payload.affiliateUrl = affiliateUrl.trim() || null
      payload.platformLabel = platformLabel.trim() || null
    } else {
      payload.slug = slug.trim() || null
      payload.description = description.trim() || null
      payload.deliveryType = deliveryType
      payload.digitalFileKey = digitalFileKey
      payload.digitalFileName = digitalFileName
      payload.digitalFileSize = digitalFileSize
      payload.digitalFileMime = digitalFileMime
      payload.digitalExternalUrl = digitalExternalUrl.trim() || null
      payload.digitalNote = digitalNote.trim() || null
      payload.downloadLimit = Math.max(1, Math.trunc(Number(downloadLimit) || 5))
      payload.downloadExpiryDays = Math.max(
        1,
        Math.trunc(Number(downloadExpiryDays) || 7),
      )
    }

    setSaving(true)
    try {
      if (productId) {
        await api.updateProduct(productId, payload)
      } else {
        await api.createProduct(payload)
      }
      navigate('/admin/produk')
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal menyimpan produk.'),
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-3">
        <div className="bg-line/40 h-7 w-40 animate-pulse rounded" />
        <div className="bg-line/40 h-80 animate-pulse rounded-xl" />
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            to="/admin/produk"
            className="text-muted hover:text-primary-text inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold transition"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>{t('Kembali ke Produk')}</span>
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
            {productId ? t('Edit Produk') : t('Tambah Produk')}
          </h1>
        </div>
        {productId && productType === 'digital' && slug && (
          <Link
            to={`/p/${slug}`}
            target="_blank"
            className="border-line inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-card px-3.5 text-xs font-semibold transition hover:bg-page"
          >
            <span>{t('Lihat Halaman Produk')}</span>
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-line mt-4 space-y-6 rounded-2xl border bg-card p-5 shadow-2xs sm:p-6"
        noValidate
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Pemilih Tipe Produk */}
        <div>
          <span className="block text-sm font-semibold">{t('Tipe Produk')}</span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setProductType('digital')}
              className={`min-h-12 rounded-xl border p-3 text-left transition ${
                productType === 'digital'
                  ? 'border-primary bg-primary-soft text-primary-ink'
                  : 'border-line bg-card hover:bg-page'
              }`}
            >
              <p className="text-sm font-bold">{t('Produk Digital')}</p>
              <p className="text-muted mt-0.5 text-xs">
                {t('Jual sendiri, bayar QRIS & kirim via email')}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setProductType('affiliate')}
              className={`min-h-12 rounded-xl border p-3 text-left transition ${
                productType === 'affiliate'
                  ? 'border-primary bg-primary-soft text-primary-ink'
                  : 'border-line bg-card hover:bg-page'
              }`}
            >
              <p className="text-sm font-bold">{t('Link Afiliasi')}</p>
              <p className="text-muted mt-0.5 text-xs">
                {t('Tanpa transaksi, keluar ke Shopee / link lain')}
              </p>
            </button>
          </div>
        </div>

        {/* Bagian khusus Afiliasi */}
        {productType === 'affiliate' && (
          <div className="bg-page border-line space-y-3 rounded-xl border p-4">
            <div>
              <label className="block text-sm font-semibold" htmlFor="shopeeUrl">
                {t('Link Produk (Shopee atau URL lain)')}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="shopeeUrl"
                  type="url"
                  value={shopeeUrl}
                  onChange={(e) => setShopeeUrl(e.target.value)}
                  placeholder="https://shopee.co.id/... atau https://tokopedia.com/..."
                  className="border-line focus:border-primary min-h-11 flex-1 rounded-lg border bg-card px-3 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={handleFetch}
                  disabled={fetching}
                  className="bg-primary min-h-11 shrink-0 rounded-lg px-4 text-sm font-bold text-on-primary disabled:opacity-60"
                >
                  {fetching ? t('Mengambil…') : t('Ambil Shopee')}
                </button>
              </div>
              {notice && (
                <p
                  className={`mt-2 rounded-lg px-3 py-2 text-xs ${
                    notice.tone === 'ok'
                      ? 'bg-green-50 text-green-800'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {notice.text}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-semibold"
                  htmlFor="affiliateUrl"
                >
                  {t('Link Afiliasi Tujuan')}{' '}
                  <span className="text-muted font-normal">({t('opsional')})</span>
                </label>
                <input
                  id="affiliateUrl"
                  type="url"
                  value={affiliateUrl}
                  onChange={(e) => setAffiliateUrl(e.target.value)}
                  placeholder="https://s.shopee.co.id/..."
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-semibold"
                  htmlFor="platformLabel"
                >
                  {t('Label Platform')}{' '}
                  <span className="text-muted font-normal">({t('opsional')})</span>
                </label>
                <input
                  id="platformLabel"
                  value={platformLabel}
                  onChange={(e) => setPlatformLabel(e.target.value)}
                  placeholder="Shopee, Tokopedia, Amazon…"
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Detail Utama Produk */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold" htmlFor="title">
              {t('Nama Produk')}
            </label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
              className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border px-3 text-sm outline-none"
            />
          </div>

          {productType === 'digital' && (() => {
            const autoSlug = title
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .trim()
              .replace(/\s+/g, '-')
              .replace(/-+/g, '-')
              .slice(0, 60)
            const effectiveSlug = slug.trim() || autoSlug || 'ebook-desain-ui'
            return (
              <div>
                <label className="block text-sm font-semibold" htmlFor="slug">
                  {t('Slug URL')}{' '}
                  <span className="text-muted font-normal">
                    ({t('opsional, otomatis dari nama')})
                  </span>
                </label>
                <div className="border-line focus-within:border-primary focus-within:ring-primary/20 mt-1 flex items-stretch overflow-hidden rounded-lg border bg-card transition focus-within:ring-2">
                  <span className="border-line bg-page text-muted flex shrink-0 items-center border-r px-3 font-mono text-sm whitespace-nowrap select-none">
                    /p/
                  </span>
                  <input
                    id="slug"
                    type="text"
                    value={slug}
                    onChange={(e) =>
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-\s]/g, '')
                          .replace(/\s+/g, '-'),
                      )
                    }
                    onBlur={() =>
                      setSlug((prev) =>
                        prev.replace(/-+/g, '-').replace(/^-|-$/g, ''),
                      )
                    }
                    placeholder={autoSlug || 'ebook-desain-ui'}
                    className="min-h-11 w-full min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none focus-visible:outline-none"
                  />
                </div>
                <p className="text-muted mt-1.5 truncate font-mono text-[11px]">
                  {window.location.origin}/p/
                  <span className="text-ink font-semibold">{effectiveSlug}</span>
                </p>
              </div>
            )
          })()}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="price">
                {t('Harga')}
              </label>
              <input
                id="price"
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                placeholder="49000"
                className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border px-3 text-sm outline-none"
              />
            </div>

            {productType === 'digital' ? (
              <div>
                <label
                  className="block text-sm font-semibold"
                  htmlFor="comparePrice"
                >
                  {t('Harga Coret')}{' '}
                  <span className="text-muted font-normal">({t('opsional')})</span>
                </label>
                <input
                  id="comparePrice"
                  inputMode="numeric"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  placeholder="99000"
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border px-3 text-sm outline-none"
                />
              </div>
            ) : (
              <div>
                <label
                  className="block text-sm font-semibold"
                  htmlFor="soldText"
                >
                  {t('Teks Terjual')}{' '}
                  <span className="text-muted font-normal">({t('opsional')})</span>
                </label>
                <input
                  id="soldText"
                  value={soldText}
                  onChange={(e) => setSoldText(e.target.value)}
                  placeholder="1,2rb terjual"
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border px-3 text-sm outline-none"
                />
              </div>
            )}
          </div>

          {productType === 'digital' && (
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="description"
              >
                {t('Deskripsi Produk')}
              </label>
              <textarea
                id="description"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('Jelaskan isi produk, format berkas, dan manfaatnya. Mendukung **tebal**, ## judul, dan - daftar.')}
                className="border-line focus:border-primary mt-1 w-full rounded-lg border p-3 text-sm outline-none"
              />
            </div>
          )}

          {/* Pengiriman Produk Digital */}
          {productType === 'digital' && (
            <div className="bg-page border-line space-y-4 rounded-xl border p-4">
              <div>
                <label
                  className="block text-sm font-semibold"
                  htmlFor="deliveryType"
                >
                  {t('Tipe Pengiriman Produk Digital')}
                </label>
                <select
                  id="deliveryType"
                  value={deliveryType}
                  onChange={(e) =>
                    setDeliveryType(e.target.value as DeliveryType)
                  }
                  className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
                >
                  <option value="file">{t('Unggah File (Disimpan Privat di R2)')}</option>
                  <option value="link">{t('Tautan Eksternal (Google Drive / Notion / Figma)')}</option>
                  <option value="text">{t('Teks / Kode Lisensi / Instruksi')}</option>
                  <option value="mixed">{t('Gabungan (File + Tautan / Catatan)')}</option>
                </select>
              </div>

              {(deliveryType === 'file' || deliveryType === 'mixed') && (
                <div>
                  <span className="block text-sm font-semibold">
                    {t('Berkas Produk Digital (Maks 90 MB)')}
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <label className="border-line inline-flex min-h-10 cursor-pointer items-center rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-page">
                      {uploadingDigital
                        ? t('Mengunggah berkas…')
                        : digitalFileKey
                          ? t('Ganti Berkas')
                          : t('Pilih & Unggah Berkas')}
                      <input
                        type="file"
                        className="sr-only"
                        disabled={uploadingDigital}
                        onChange={(e) =>
                          handleUploadDigital(e.target.files?.[0])
                        }
                      />
                    </label>
                    {digitalFileKey && (
                      <div className="text-xs">
                        <p className="inline-flex items-center gap-1 font-bold text-green-700">
                          <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{digitalFileName}</span>
                        </p>
                        {digitalFileSize && (
                          <p className="text-muted">
                            {formatBytes(digitalFileSize)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <label
                        className="block text-xs font-semibold"
                        htmlFor="downloadLimit"
                      >
                        {t('Batas Unduhan per Pesanan')}
                      </label>
                      <input
                        id="downloadLimit"
                        type="number"
                        min={1}
                        max={100}
                        value={downloadLimit}
                        onChange={(e) => setDownloadLimit(e.target.value)}
                        className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-semibold"
                        htmlFor="downloadExpiryDays"
                      >
                        {t('Masa Berlaku Link (Hari)')}
                      </label>
                      <input
                        id="downloadExpiryDays"
                        type="number"
                        min={1}
                        max={365}
                        value={downloadExpiryDays}
                        onChange={(e) => setDownloadExpiryDays(e.target.value)}
                        className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(deliveryType === 'link' || deliveryType === 'mixed') && (
                <div>
                  <label
                    className="block text-sm font-semibold"
                    htmlFor="digitalExternalUrl"
                  >
                    {t('Tautan Eksternal Produk')}
                  </label>
                  <input
                    id="digitalExternalUrl"
                    type="url"
                    value={digitalExternalUrl}
                    onChange={(e) => setDigitalExternalUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none"
                  />
                </div>
              )}

              {(deliveryType === 'text' || deliveryType === 'mixed') && (
                <div>
                  <label
                    className="block text-sm font-semibold"
                    htmlFor="digitalNote"
                  >
                    {t('Catatan / Kode Lisensi / Panduan Akses')}
                  </label>
                  <textarea
                    id="digitalNote"
                    rows={3}
                    value={digitalNote}
                    onChange={(e) => setDigitalNote(e.target.value)}
                    placeholder={t('Teks ini akan dikirim ke email pembeli setelah pembayaran dikonfirmasi.')}
                    className="border-line focus:border-primary mt-1 w-full rounded-lg border bg-card p-3 text-sm outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Kategori, Gambar, Status */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                className="block text-sm font-semibold"
                htmlFor="categoryId"
              >
                {t('Kategori')}
              </label>
              <select
                id="categoryId"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                <option value="">{t('Tanpa kategori')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.parentId ? `— ${cat.name}` : cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold" htmlFor="status">
                {t('Status')}
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'published' | 'hidden')
                }
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                <option value="published">{t('Tampil')}</option>
                <option value="hidden">{t('Disembunyikan')}</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold">
              {t('Gambar Produk')}
            </span>
            <div className="mt-2 flex items-center gap-4">
              {imageUrl(imageKey) ? (
                <img
                  src={imageUrl(imageKey)!}
                  alt=""
                  className="border-line h-20 w-20 rounded-xl border object-cover"
                />
              ) : (
                <div className="bg-page border-line text-muted flex h-20 w-20 items-center justify-center rounded-xl border text-xs">
                  {t('Belum ada')}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <label className="border-line inline-flex min-h-10 cursor-pointer items-center rounded-lg border px-3 text-sm font-semibold hover:bg-page">
                  {uploading ? t('Mengunggah…') : t('Unggah Gambar')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(e) => handleUploadImage(e.target.files?.[0])}
                  />
                </label>
                {imageKey && (
                  <button
                    type="button"
                    onClick={() => setImageKey(null)}
                    className="border-line min-h-10 rounded-lg border px-3 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    {t('Hapus')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={isTop}
              onChange={(e) => setIsTop(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            <span>{t('Tandai sebagai Pilihan Teratas (TOP)')}</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate('/admin/produk')}
            className="border-line min-h-11 rounded-lg border px-4 text-sm font-semibold hover:bg-page"
          >
            {t('Batal')}
          </button>
          <button
            type="submit"
            disabled={saving || uploading || uploadingDigital}
            className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {saving ? t('Menyimpan…') : t('Simpan Produk')}
          </button>
        </div>
      </form>
    </section>
  )
}
