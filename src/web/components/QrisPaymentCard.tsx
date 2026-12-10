import { useEffect, useState } from 'react'
import { useLanguage } from '../lib/language'
import { useCurrency } from '../lib/currency'
import { downloadQrisCardPng, renderQrisDataUrl } from '../lib/qrisBrowser'
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  UploadIcon,
} from './icons'
import type { PaymentStatus } from '../../shared/types'

interface Props {
  qrisPayload: string
  merchantName: string
  siteName?: string
  referenceCode: string
  baseAmount: number
  uniqueCode: number
  payableAmount: number
  status: PaymentStatus
  hasProof: boolean
  expiresAt: number
  onClaimPaid: () => Promise<void>
  onUploadProof: (file: File) => Promise<void>
}

function formatCountdown(secondsLeft: number): string {
  const s = Math.max(0, Math.floor(secondsLeft))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function QrisPaymentCard({
  qrisPayload,
  merchantName,
  siteName,
  referenceCode,
  baseAmount,
  uniqueCode,
  payableAmount,
  status,
  hasProof,
  expiresAt,
  onClaimPaid,
  onUploadProof,
}: Props) {
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [qrUrl, setQrUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [claiming, setClaiming] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000))

  useEffect(() => {
    let active = true
    renderQrisDataUrl(qrisPayload, 320)
      .then((url) => {
        if (active) setQrUrl(url)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [qrisPayload])

  useEffect(() => {
    if (status !== 'pending' && status !== 'awaiting_verification') return
    const timer = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [status])

  const secondsLeft = Math.max(0, expiresAt - nowSec)

  async function copyAmount() {
    try {
      await navigator.clipboard.writeText(String(payableAmount))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Abaikan jika browser menolak clipboard
    }
  }

  async function handleClaim() {
    setError(null)
    setClaiming(true)
    try {
      await onClaimPaid()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('Gagal mengirim konfirmasi pembayaran.'),
      )
    } finally {
      setClaiming(false)
    }
  }

  async function handleProof(file: File | undefined) {
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      await onUploadProof(file)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('Gagal mengunggah bukti pembayaran.'),
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleDownloadQris() {
    await downloadQrisCardPng({
      payload: qrisPayload,
      merchantName,
      amountText: formatPrice(payableAmount),
      referenceCode,
      siteName,
      headerLabel: t('QRIS PEMBAYARAN DINAMIS'),
      totalLabel: t('TOTAL BAYAR'),
    })
  }

  return (
    <div className="border-line rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-primary-text text-xs font-extrabold tracking-wide uppercase">
            QRIS {t('Dinamis')}
          </p>
          <p className="text-base font-extrabold">{merchantName}</p>
        </div>
        {status === 'pending' && (
          <span className="bg-primary-soft text-primary-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold tabular-nums">
            <span
              aria-hidden="true"
              className="bg-primary h-2 w-2 animate-pulse rounded-full"
            />
            {t('Batas bayar')} {formatCountdown(secondsLeft)}
          </span>
        )}
        {status === 'awaiting_verification' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <span
              aria-hidden="true"
              className="h-2 w-2 animate-pulse rounded-full bg-amber-500"
            />
            {t('Menunggu verifikasi')}
          </span>
        )}
      </div>

      {/* Ringkasan nominal di bagian atas agar langsung terbaca */}
      <div className="bg-primary-soft/50 border-primary/15 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3">
        <div>
          <p className="text-muted text-xs font-semibold">{t('Total Bayar')}</p>
          <p className="text-primary-text text-2xl font-extrabold tracking-tight tabular-nums">
            {formatPrice(payableAmount)}
          </p>
        </div>
        <button
          type="button"
          onClick={copyAmount}
          className="border-line inline-flex min-h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-bold text-ink shadow-2xs transition hover:bg-page"
        >
          {copied ? (
            <CheckIcon className="h-3.5 w-3.5 text-green-600" />
          ) : (
            <CopyIcon className="h-3.5 w-3.5" />
          )}
          <span>{copied ? t('Tersalin') : t('Salin')}</span>
        </button>
      </div>

      {/* Area QRIS */}
      <div className="bg-page border-line mt-4 flex flex-col items-center rounded-xl border p-4">
        {qrUrl ? (
          <img
            src={qrUrl}
            alt={`QRIS ${referenceCode}`}
            width={240}
            height={240}
            className="h-60 w-60 rounded-xl bg-white p-2.5 shadow-xs"
          />
        ) : (
          <div className="bg-line/40 h-60 w-60 animate-pulse rounded-xl" />
        )}

        <p className="text-muted mt-3 text-center text-xs leading-relaxed font-medium">
          {t('Pindai dengan DANA, GoPay, OVO, ShopeePay, atau Mobile Banking')}
        </p>

        <button
          type="button"
          onClick={handleDownloadQris}
          className="border-line mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 text-xs font-bold text-ink transition hover:border-primary/40 hover:bg-page"
        >
          <DownloadIcon className="h-4 w-4" />
          <span>{t('Simpan Gambar QRIS')}</span>
        </button>
      </div>

      {/* Rincian transaksi */}
      <div className="border-line mt-4 space-y-2 rounded-xl border p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">{t('Nomor Referensi')}</span>
          <span className="font-mono text-xs font-bold">{referenceCode}</span>
        </div>
        {uniqueCode > 0 && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">{t('Subtotal')}</span>
              <span className="tabular-nums">{formatPrice(baseAmount)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">{t('Kode unik')}</span>
              <span className="tabular-nums">
                {payableAmount >= baseAmount ? '+' : '-'}
                {formatPrice(uniqueCode)}
              </span>
            </div>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {status === 'awaiting_verification' ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
          <p className="font-bold">{t('Konfirmasi pembayaran diterima.')}</p>
          <p className="mt-1">
            {t('Halaman ini otomatis memperbarui status begitu pembayaran diverifikasi.')}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClaim}
          disabled={claiming}
          className="bg-primary mt-4 min-h-12 w-full rounded-xl px-4 text-sm font-extrabold text-on-primary shadow-xs transition hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {claiming ? t('Mengirim…') : t('Saya Sudah Membayar')}
        </button>
      )}

      <div className="border-line mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5 text-xs">
        <span className="text-muted flex-1 leading-relaxed">
          {hasProof
            ? t('Bukti transfer sudah diunggah.')
            : t('Opsional: unggah bukti transfer agar verifikasi lebih cepat.')}
        </span>
        <label className="border-line inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3.5 font-semibold transition hover:bg-page">
          <UploadIcon className="h-3.5 w-3.5" />
          <span>
            {uploading
              ? t('Mengunggah…')
              : hasProof
                ? t('Ganti Bukti')
                : t('Unggah Bukti')}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => handleProof(e.target.files?.[0])}
          />
        </label>
      </div>
    </div>
  )
}
