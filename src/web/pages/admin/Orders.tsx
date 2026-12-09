import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import type { Order } from '../../../shared/types'

const LIMIT = 20

function formatDate(unix: number | null): string {
  if (!unix) return '—'
  return new Date(unix * 1000).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminOrders() {
  const { t } = useLanguage()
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

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{t('Pesanan Produk Digital')}</h1>
          <p className="text-muted mt-1 text-sm">
            {t('{total} pesanan · {pending} menunggu pembayaran/verifikasi', {
              total,
              pending: pendingCount,
            })}
          </p>
        </div>
        <a
          href="/api/admin/orders/export"
          className="border-line flex min-h-10 items-center rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-page"
        >
          {t('Ekspor CSV')}
        </a>
      </div>

      {message && (
        <div
          role="status"
          className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
            message.tone === 'ok'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('Cari kode pesanan, nama, email, atau produk…')}
          className="border-line focus:border-primary min-h-11 flex-1 rounded-lg border bg-card px-3 text-sm outline-none"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="border-line min-h-11 rounded-lg border bg-card px-3 text-sm"
        >
          <option value="">{t('Semua status')}</option>
          <option value="awaiting_verification">{t('Menunggu verifikasi')}</option>
          <option value="pending">{t('Menunggu pembayaran')}</option>
          <option value="paid">{t('Lunas')}</option>
          <option value="expired">{t('Kedaluwarsa')}</option>
          <option value="cancelled">{t('Dibatalkan')}</option>
        </select>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <div className="border-line rounded-xl border bg-card p-6">
            <div className="bg-line/40 h-20 animate-pulse rounded-lg" />
          </div>
        ) : orders.length === 0 ? (
          <div className="border-line rounded-xl border bg-card px-5 py-12 text-center">
            <p className="font-semibold">{t('Belum ada pesanan.')}</p>
            <p className="text-muted mt-1 text-sm">
              {t('Pesanan produk digital dari pengunjung akan muncul di sini.')}
            </p>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="border-line rounded-xl border bg-card p-4"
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
                    {t('Dibuat')}: {formatDate(order.createdAt)}
                    {order.paidAt ? ` · ${t('Lunas')}: ${formatDate(order.paidAt)}` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-primary-text text-lg font-extrabold">
                    {formatPrice(order.payableAmount)}
                  </p>
                  {order.uniqueCode > 0 && (
                    <p className="text-muted text-[11px]">
                      {t('Harga')} {formatPrice(order.baseAmount)} (kode{' '}
                      {order.uniqueCode})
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
                      className="bg-primary min-h-9 rounded-lg px-3.5 text-xs font-bold text-on-primary hover:opacity-90 disabled:opacity-50"
                    >
                      {t('Konfirmasi Lunas & Kirim Email')}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleCancel(order)}
                      className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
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
                      className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-page disabled:opacity-50"
                    >
                      {t('Kirim Ulang Email')}
                    </button>
                    {order.digitalFileName && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleResetDownload(order)}
                        className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-page disabled:opacity-50"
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
                    className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-page"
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

      {proofUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setProofUrl(null)}
        >
          <div
            className="max-h-[90vh] max-w-lg overflow-auto rounded-2xl bg-card p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold">{t('Bukti Pembayaran')}</p>
              <button
                type="button"
                onClick={() => setProofUrl(null)}
                className="border-line rounded-lg border px-2.5 py-1 text-xs font-semibold"
              >
                {t('Tutup')}
              </button>
            </div>
            <img src={proofUrl} alt="Bukti pembayaran" className="w-full rounded-xl" />
          </div>
        </div>
      )}
    </section>
  )
}
