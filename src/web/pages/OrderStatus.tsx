import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useCurrency } from '../lib/currency'
import { useLanguage } from '../lib/language'
import { usePageMeta } from '../lib/seo'
import { useSite } from '../components/PublicLayout'
import QrisPaymentCard from '../components/QrisPaymentCard'
import {
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
} from '../components/icons'
import type { PublicOrder } from '../../shared/types'

export default function OrderStatus() {
  const { code } = useParams()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { settings } = useSite()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()

  const [order, setOrder] = useState<PublicOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  usePageMeta({
    title: `${t('Status Pesanan')} — ${settings.siteName}`,
    noindex: true,
  })

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!code || !token) {
        setError(t('Tautan pesanan tidak valid.'))
        setLoading(false)
        return
      }
      if (!silent) setLoading(true)
      try {
        const data = await api.getPublicOrder(code, token)
        setOrder(data.order)
        setError(null)
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof ApiError
              ? err.message
              : t('Pesanan tidak ditemukan.'),
          )
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [code, token, t],
  )

  useEffect(() => {
    loadOrder(false)
  }, [loadOrder])

  useEffect(() => {
    if (!order) return
    if (order.status !== 'pending' && order.status !== 'awaiting_verification') {
      return
    }
    const timer = window.setInterval(() => {
      loadOrder(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [order, loadOrder])

  if (loading) {
    return (
      <div className="mx-auto mt-8 max-w-lg space-y-4">
        <div className="bg-line/40 h-10 w-48 animate-pulse rounded-lg" />
        <div className="bg-line/40 h-96 animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="border-line mx-auto mt-10 max-w-lg rounded-2xl border bg-card p-8 text-center">
        <h1 className="text-lg font-bold">{t('Pesanan tidak ditemukan')}</h1>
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

  return (
    <div className="mx-auto mt-6 max-w-lg space-y-5">
      <div className="border-line rounded-2xl border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-muted font-mono text-xs font-semibold">
              {t('Pesanan')} {order.orderCode}
            </p>
            <h1 className="mt-0.5 text-lg font-extrabold">
              {order.productTitle}
            </h1>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              order.status === 'paid'
                ? 'bg-green-50 text-green-700'
                : order.status === 'expired' || order.status === 'cancelled'
                  ? 'bg-red-50 text-red-700'
                  : order.status === 'awaiting_verification'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-primary-soft text-primary-ink'
            }`}
          >
            {order.status === 'paid'
              ? t('Lunas')
              : order.status === 'awaiting_verification'
                ? t('Menunggu verifikasi')
                : order.status === 'expired'
                  ? t('Kedaluwarsa')
                  : order.status === 'cancelled'
                    ? t('Dibatalkan')
                    : t('Menunggu pembayaran')}
          </span>
        </div>
        <p className="text-muted mt-2 text-xs">
          {order.buyerName} · {order.buyerEmail}
        </p>
      </div>

      {(order.status === 'pending' ||
        order.status === 'awaiting_verification') && (
        <QrisPaymentCard
          qrisPayload={order.qrisPayload}
          merchantName={order.merchantName}
          siteName={settings.siteName}
          referenceCode={order.orderCode}
          baseAmount={order.baseAmount}
          uniqueCode={order.uniqueCode}
          payableAmount={order.payableAmount}
          status={order.status}
          hasProof={order.hasProof}
          expiresAt={order.expiresAt}
          onClaimPaid={async () => {
            await api.claimOrderPaid(order.orderCode, token)
            await loadOrder(true)
          }}
          onUploadProof={async (file) => {
            await api.uploadOrderProof(order.orderCode, token, file)
            await loadOrder(true)
          }}
        />
      )}

      {order.status === 'paid' && (
        <div className="border-line rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">
                {t('Pembayaran Berhasil!')}
              </h2>
              <p className="text-muted text-xs">
                {t('Detail akses produk juga telah dikirim ke {email}.', {
                  email: order.buyerEmail,
                })}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {order.downloadUrl && (
              <div className="bg-page border-line rounded-xl border p-4">
                <p className="text-xs font-bold tracking-wide uppercase">
                  {t('Unduh Produk Digital')}
                </p>
                {order.downloadFileName && (
                  <p className="text-muted mt-1 text-xs">
                    {order.downloadFileName}
                  </p>
                )}
                <a
                  href={order.downloadUrl}
                  className="bg-primary mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-on-primary shadow-xs transition hover:opacity-90"
                >
                  <DownloadIcon className="h-4 w-4" />
                  <span>{t('Unduh Sekarang')}</span>
                </a>
                <p className="text-muted mt-2 text-center text-xs tabular-nums">
                  {t('Kuota unduhan: {used} / {max} kali', {
                    used: order.downloadCount,
                    max: order.maxDownloads,
                  })}
                </p>
              </div>
            )}

            {order.digitalExternalUrl && (
              <div className="bg-page border-line rounded-xl border p-4">
                <p className="text-xs font-bold tracking-wide uppercase">
                  {t('Tautan Akses Produk')}
                </p>
                <a
                  href={order.digitalExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-text mt-2 inline-flex items-center gap-1.5 break-all text-sm font-bold underline underline-offset-2"
                >
                  <span>{order.digitalExternalUrl}</span>
                  <ExternalLinkIcon className="h-4 w-4 shrink-0" />
                </a>
              </div>
            )}

            {order.digitalNote && (
              <div className="bg-page border-line rounded-xl border p-4">
                <p className="text-xs font-bold tracking-wide uppercase">
                  {t('Catatan & Info Akses')}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                  {order.digitalNote}
                </p>
              </div>
            )}
          </div>

          <div className="border-line mt-5 flex items-center justify-between border-t pt-4 text-xs">
            <span className="text-muted">{t('Total dibayar')}</span>
            <span className="font-bold tabular-nums">
              {formatPrice(order.payableAmount)}
            </span>
          </div>
        </div>
      )}

      {(order.status === 'expired' || order.status === 'cancelled') && (
        <div className="border-line rounded-2xl border bg-card p-6 text-center">
          <h2 className="text-base font-bold">
            {order.status === 'expired'
              ? t('Waktu pembayaran telah habis')
              : t('Pesanan dibatalkan')}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {t('Silakan buat pesanan baru jika Anda masih ingin membeli produk ini.')}
          </p>
          {order.productSlug && (
            <Link
              to={`/p/${order.productSlug}`}
              className="bg-primary mt-4 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold text-on-primary"
            >
              {t('Pesan Ulang')}
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
