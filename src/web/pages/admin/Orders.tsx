import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import ProofModal from '../../components/ProofModal'
import { DownloadIcon } from '../../components/icons'
import type { Order } from '../../../shared/types'

const LIMIT = 20

function formatDate(unix: number | null, lang: 'en' | 'id'): string {
  if (!unix) return '—'
  return new Date(unix * 1000).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminOrders() {
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()
  const [orders, setOrders] = useState<Order[]>([])
  const [total, setTotal] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null,
  )
  const [proofUrl, setProofUrl] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.adminOrders({
        status,
        q: search,
        page,
        limit: LIMIT,
      })
      setOrders(data.orders)
      setTotal(data.total)
      setPendingCount(data.pendingCount)
    } catch (err) {
      setMessage({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal memuat pesanan.'),
      })
    } finally {
      setLoading(false)
    }
  }, [status, search, page, t])

  useEffect(() => {
    load()
  }, [load])

  async function handleConfirm(order: Order) {
    if (
      !window.confirm(
        t(
          'Konfirmasi pembayaran pesanan {code} sebesar {amount}? File digital akan otomatis dikirim ke {email}.',
          {
            code: order.orderCode,
            amount: formatPrice(order.payableAmount),
            email: order.buyerEmail,
          },
        ),
      )
    ) {
      return
    }
    setBusyId(order.id)
    setMessage(null)
    try {
      const res = await api.confirmOrder(order.id)
      setMessage({
        tone: res.emailError ? 'err' : 'ok',
        text: res.emailError
          ? t('Pesanan ditandai lunas, namun email gagal terkirim: {err}', {
              err: res.emailError,
            })
          : t('Pesanan dikonfirmasi lunas dan email pengiriman telah dikirim.'),
      })
      await load()
    } catch (err) {
      setMessage({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal konfirmasi pesanan.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  async function handleResend(order: Order) {
    setBusyId(order.id)
    setMessage(null)
    try {
      await api.resendOrderEmail(order.id)
      setMessage({ tone: 'ok', text: t('Email produk berhasil dikirim ulang.') })
      await load()
    } catch (err) {
      setMessage({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mengirim ulang email.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  async function handleResetDownload(order: Order) {
    setBusyId(order.id)
    setMessage(null)
    try {
      await api.resetOrderDownload(order.id)
      setMessage({
        tone: 'ok',
        text: t('Kuota & masa berlaku unduhan telah diperbarui.'),
      })
      await load()
    } catch (err) {
      setMessage({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mereset unduhan.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  async function handleCancel(order: Order) {
    if (!window.confirm(t('Batalkan pesanan {code}?', { code: order.orderCode }))) {
      return
    }
    setBusyId(order.id)
    try {
      await api.cancelOrder(order.id)
      await load()
    } catch (err) {
      setMessage({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal membatalkan pesanan.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT))
  const statusPills: Array<{ value: string; label: string }> = [
    { value: '', label: t('Semua status') },
    { value: 'awaiting_verification', label: t('Menunggu verifikasi') },
    { value: 'pending', label: t('Menunggu pembayaran') },
    { value: 'paid', label: t('Lunas') },
    { value: 'expired', label: t('Kedaluwarsa') },
    { value: 'cancelled', label: t('Dibatalkan') },
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {t('Pesanan Produk Digital')}
          </h1>
          <p className="text-muted mt-1 text-sm tabular-nums">
            {t('{total} pesanan · {pending} menunggu pembayaran/verifikasi', {
              total,
              pending: pendingCount,
            })}
          </p>
        </div>
        <a
          href="/api/admin/orders/export"
          className="border-line inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold transition hover:bg-page"
        >
          <DownloadIcon className="h-4 w-4" />
          <span>{t('Ekspor CSV')}</span>
        </a>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-sm ${
            message.tone === 'ok'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-2.5">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('Cari kode pesanan, nama, email, atau produk…')}
          aria-label={t('Cari kode pesanan, nama, email, atau produk…')}
          className="border-line focus:border-primary focus:ring-primary/20 min-h-11 w-full rounded-xl border bg-card px-3.5 text-sm outline-none transition focus:ring-2"
        />
        <div
          role="group"
          aria-label={t('Filter status')}
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
        >
          {statusPills.map((pill) => (
            <button
              key={pill.value || 'all'}
              type="button"
              aria-pressed={status === pill.value}
              onClick={() => {
                setStatus(pill.value)
                setPage(1)
              }}
              className={`min-h-10 shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
                status === pill.value
                  ? 'bg-primary text-on-primary shadow-2xs'
                  : 'border-line border bg-card text-muted hover:border-primary/40 hover:text-ink'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="border-line rounded-2xl border bg-card p-6">
            <div className="bg-line/40 h-20 animate-pulse rounded-xl" />
          </div>
        ) : orders.length === 0 ? (
          <div className="border-line rounded-2xl border bg-card px-5 py-12 text-center">
            <p className="font-bold">{t('Belum ada pesanan.')}</p>
            <p className="text-muted mt-1 text-sm">
              {t('Pesanan produk digital dari pengunjung akan muncul di sini.')}
            </p>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className={`rounded-2xl border p-4 shadow-2xs transition ${
                order.status === 'awaiting_verification'
                  ? 'border-amber-300 bg-amber-50/20'
                  : 'border-line bg-card'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold">
                      {order.orderCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        order.status === 'paid'
                          ? 'bg-green-50 text-green-700'
                          : order.status === 'awaiting_verification'
                            ? 'bg-amber-100 text-amber-900'
                            : order.status === 'pending'
                              ? 'bg-primary-soft text-primary-ink'
                              : 'bg-page text-muted'
                      }`}
                    >
                      {order.status === 'paid'
                        ? t('Lunas')
                        : order.status === 'awaiting_verification'
                          ? t('Menunggu verifikasi')
                          : order.status === 'pending'
                            ? t('Menunggu bayar')
                            : order.status === 'expired'
                              ? t('Kedaluwarsa')
                              : t('Dibatalkan')}
                    </span>
                    {order.verifiedBy && (
                      <span className="text-muted text-[11px]">
                        ({order.verifiedBy})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-bold">{order.productTitle}</p>
                  <p className="text-muted text-xs">
                    {order.buyerName} · {order.buyerEmail}
                    {order.buyerNote ? ` · ${order.buyerNote}` : ''}
                  </p>
                  <p className="text-muted mt-1 text-[11px]">
                    {t('Dibuat')}: {formatDate(order.createdAt, language)}
                    {order.paidAt
                      ? ` · ${t('Lunas')}: ${formatDate(order.paidAt, language)}`
                      : ''}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-primary-text text-lg font-extrabold tabular-nums">
                    {formatPrice(order.payableAmount)}
                  </p>
                  {order.uniqueCode > 0 && (
                    <p className="text-muted text-[11px]">
                      {t('Harga {price} (kode {code})', {
                        price: formatPrice(order.baseAmount),
                        code: order.uniqueCode,
                      })}
                    </p>
                  )}
                  {order.status === 'paid' && order.digitalFileName && (
                    <p className="text-muted mt-1 text-[11px]">
                      {t('Unduhan')}: {order.downloadCount}/{order.maxDownloads}
                    </p>
                  )}
                </div>
              </div>

              {order.emailError && (
                <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                  Email error: {order.emailError}
                </p>
              )}

              <div className="border-line mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                {(order.status === 'pending' ||
                  order.status === 'awaiting_verification') && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleConfirm(order)}
                      className="bg-primary min-h-10 rounded-lg px-3.5 text-xs font-bold text-on-primary transition hover:opacity-90 disabled:opacity-50"
                    >
                      {t('Konfirmasi Lunas & Kirim Email')}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleCancel(order)}
                      className="border-line min-h-10 rounded-lg border px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {t('Batalkan')}
                    </button>
                  </>
                )}

                {order.status === 'paid' && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleResend(order)}
                      className="border-line min-h-10 rounded-lg border px-3 text-xs font-semibold transition hover:bg-page disabled:opacity-50"
                    >
                      {t('Kirim Ulang Email')}
                    </button>
                    {order.digitalFileName && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleResetDownload(order)}
                        className="border-line min-h-10 rounded-lg border px-3 text-xs font-semibold transition hover:bg-page disabled:opacity-50"
                      >
                        {t('Reset Unduhan')}
                      </button>
                    )}
                  </>
                )}

                {order.proofImageKey && (
                  <button
                    type="button"
                    onClick={() =>
                      setProofUrl(`/api/admin/proofs/${order.proofImageKey}`)
                    }
                    className="border-line min-h-10 rounded-lg border px-3 text-xs font-semibold transition hover:bg-page"
                  >
                    {t('Lihat Bukti Bayar')}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            onClick={() => setPage((v) => Math.max(1, v - 1))}
            disabled={page <= 1}
            className="border-line min-h-10 rounded-lg border bg-card px-3 font-semibold disabled:opacity-40"
          >
            {t('Sebelumnya')}
          </button>
          <span className="text-muted">
            {t('Halaman {page} dari {total}', { page, total: totalPages })}
          </span>
          <button
            onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
            disabled={page >= totalPages}
            className="border-line min-h-10 rounded-lg border bg-card px-3 font-semibold disabled:opacity-40"
          >
            {t('Berikutnya')}
          </button>
        </div>
      )}

      <ProofModal url={proofUrl} onClose={() => setProofUrl(null)} />
    </section>
  )
}
