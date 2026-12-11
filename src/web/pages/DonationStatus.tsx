import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useCurrency } from '../lib/currency'
import { useLanguage } from '../lib/language'
import { usePageMeta } from '../lib/seo'
import { useSite } from '../components/PublicLayout'
import QrisPaymentCard from '../components/QrisPaymentCard'
import { HeartIcon } from '../components/icons'
import type { PublicDonationOrder } from '../../shared/types'

export default function DonationStatus() {
  const { code } = useParams()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { settings } = useSite()
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()

  const [donation, setDonation] = useState<PublicDonationOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  usePageMeta({
    title: `${t('Status Dukungan')} — ${settings.siteName}`,
    noindex: true,
  })

  const loadDonation = useCallback(
    async (silent = false) => {
      if (!code || !token) {
        setError(t('Tautan donasi tidak valid.'))
        setLoading(false)
        return
      }
      if (!silent) setLoading(true)
      try {
        const data = await api.getPublicDonation(code, token)
        setDonation(data.donation)
        setError(null)
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof ApiError
              ? err.message
              : t('Data donasi tidak ditemukan.'),
          )
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [code, token, t],
  )

  useEffect(() => {
    loadDonation(false)
  }, [loadDonation])

  useEffect(() => {
    if (!donation) return
    if (
      donation.status !== 'pending' &&
      donation.status !== 'awaiting_verification'
    ) {
      return
    }
    const timer = window.setInterval(() => {
      loadDonation(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [donation, loadDonation])

  if (loading) {
    return (
      <div className="mx-auto mt-8 max-w-lg space-y-4">
        <div className="bg-line/40 h-10 w-48 animate-pulse rounded-lg" />
        <div className="bg-line/40 h-96 animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (error || !donation) {
    return (
      <div className="border-line mx-auto mt-10 max-w-lg rounded-2xl border bg-card p-8 text-center">
        <h1 className="text-lg font-bold">{t('Data dukungan tidak ditemukan')}</h1>
        <p className="text-muted mt-1 text-sm">{error}</p>
        <Link
          to={settings.modules.homepageMode === 'donation' ? '/' : '/donasi'}
          className="bg-primary mt-5 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold text-on-primary"
        >
          {t('Kembali ke halaman dukungan')}
        </Link>
      </div>
    )
  }

  const backHref = settings.modules.homepageMode === 'donation' ? '/' : '/donasi'

  return (
    <div className="mx-auto mt-6 max-w-lg space-y-5">
      <div className="border-line rounded-2xl border bg-card p-5 shadow-xs">
        <p className="text-muted font-mono text-xs font-semibold">
          {t('Dukungan')} {donation.donationCode}
        </p>
        <h1 className="mt-0.5 text-lg font-extrabold tabular-nums">
          {t('Dari {name} · {amount}', {
            name: donation.isAnonymous ? t('Anonim') : donation.supporterName,
            amount: formatPrice(donation.baseAmount),
          })}
        </h1>
        {donation.message && (
          <p className="text-muted mt-1.5 text-xs">“{donation.message}”</p>
        )}
      </div>

      {(donation.status === 'pending' ||
        donation.status === 'awaiting_verification') && (
        <QrisPaymentCard
          qrisPayload={donation.qrisPayload}
          merchantName={donation.merchantName}
          siteName={settings.siteName}
          referenceCode={donation.donationCode}
          baseAmount={donation.baseAmount}
          uniqueCode={donation.uniqueCode}
          payableAmount={donation.payableAmount}
          status={donation.status}
          hasProof={donation.hasProof}
          expiresAt={donation.expiresAt}
          onClaimPaid={async () => {
            await api.claimDonationPaid(donation.donationCode, token)
            await loadDonation(true)
          }}
          onUploadProof={async (file) => {
            await api.uploadDonationProof(donation.donationCode, token, file)
            await loadDonation(true)
          }}
        />
      )}

      {donation.status === 'paid' && (
        <div className="border-line rounded-2xl border bg-card p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
            <HeartIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold">
            {t('Terima Kasih Banyak!')}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {t(
              'Dukungan Anda sebesar {amount} telah terkonfirmasi dan tampil di halaman dukungan.',
              { amount: formatPrice(donation.baseAmount) },
            )}
          </p>
          <Link
            to={backHref}
            className="bg-primary mt-5 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold text-on-primary"
          >
            {t('Lihat Halaman Dukungan')}
          </Link>
        </div>
      )}

      {(donation.status === 'expired' || donation.status === 'cancelled') && (
        <div className="border-line rounded-2xl border bg-card p-6 text-center">
          <h2 className="text-base font-bold">
            {donation.status === 'expired'
              ? t('Waktu pembayaran telah habis')
              : t('Transaksi dibatalkan')}
          </h2>
          <Link
            to={backHref}
            className="bg-primary mt-4 inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold text-on-primary"
          >
            {t('Kirim Dukungan Baru')}
          </Link>
        </div>
      )}
    </div>
  )
}
