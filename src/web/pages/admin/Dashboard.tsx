import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/format'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import type { DashboardData } from '../../../shared/types'

export default function Dashboard() {
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .dashboard()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : t('Dashboard gagal dimuat.'),
          )
        }
      })
    return () => {
      active = false
    }
  }, [t])

  if (!data && !error) {
    return (
      <div>
        <div className="bg-line/40 h-6 w-40 animate-pulse rounded" />
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-line/40 h-24 animate-pulse rounded-xl"
            />
          ))}
        </div>
        <div className="bg-line/40 mt-6 h-52 animate-pulse rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="border-line rounded-xl border bg-card px-5 py-10 text-center">
        <p className="font-semibold">{error}</p>
      </div>
    )
  }

  const d = data!
  const hasPending = d.pendingOrders > 0 || d.pendingDonations > 0

  const cards = [
    {
      label: t('Penjualan Digital (30h)'),
      value: formatPrice(d.ordersRevenue30),
      sub: t('{count} pesanan lunas', { count: d.ordersPaidCount }),
    },
    {
      label: t('Donasi Masuk (30h)'),
      value: formatPrice(d.donationsTotal30),
      sub: t('Total {all} ({count}x)', {
        all: formatPrice(d.donationsTotalAll),
        count: d.donationsPaidCount,
      }),
    },
    {
      label: t('Total Produk'),
      value: String(d.totalProducts),
      sub: t('{digital} digital · {aff} afiliasi', {
        digital: d.totalDigitalProducts,
        aff: d.totalAffiliateProducts,
      }),
    },
    {
      label: t('Klik Afiliasi (30h)'),
      value: String(d.clicks30),
      sub: t('{count} klik 7 hari terakhir', { count: d.clicks7 }),
    },
  ]

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{t('Dashboard')}</h1>
          <p className="text-muted mt-1 text-sm">
            {t('Ringkasan performa toko digital, afiliasi, dan donasi Anda.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/produk/baru"
            className="bg-primary flex min-h-11 items-center rounded-lg px-4 text-sm font-bold text-on-primary hover:opacity-90"
          >
            {t('Tambah Produk')}
          </Link>
        </div>
      </div>

      {hasPending && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">
            {t('Ada transaksi menunggu pembayaran / verifikasi:')}
          </p>
          <div className="flex flex-wrap gap-2">
            {d.pendingOrders > 0 && (
              <Link
                to="/admin/pesanan"
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
              >
                {t('{count} Pesanan', { count: d.pendingOrders })}
              </Link>
            )}
            {d.pendingDonations > 0 && (
              <Link
                to="/admin/donasi"
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
              >
                {t('{count} Donasi', { count: d.pendingDonations })}
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="border-line rounded-xl border bg-card p-4"
          >
            <p className="text-muted text-xs font-semibold">{card.label}</p>
            <p className="text-primary-text mt-1 text-2xl font-extrabold tabular-nums">
              {card.value}
            </p>
            <p className="text-muted mt-1 text-xs">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="border-line mt-6 rounded-xl border bg-card">
        <div className="border-line flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-bold">{t('Produk Terpopuler')}</h2>
          <Link
            to="/admin/produk"
            className="text-primary-text text-sm font-semibold"
          >
            {t('Kelola produk')}
          </Link>
        </div>
        {d.topProducts.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="font-semibold">{t('Belum ada produk.')}</p>
            <p className="text-muted mt-1 text-sm">
              {t('Tambahkan produk digital atau afiliasi untuk mulai.')}
            </p>
          </div>
        ) : (
          <ul className="divide-line divide-y">
            {d.topProducts.map((product, index) => (
              <li
                key={product.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <span className="text-muted w-5 text-sm font-bold">
                  {index + 1}
                </span>
                {imageUrl(product.imageKey) ? (
                  <img
                    src={imageUrl(product.imageKey)!}
                    alt=""
                    width={40}
                    height={40}
                    className="border-line h-10 w-10 rounded-lg border object-cover"
                  />
                ) : (
                  <div className="bg-page text-muted flex h-10 w-10 items-center justify-center rounded-lg text-xs">
                    —
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        product.productType === 'digital'
                          ? 'bg-ink text-white'
                          : 'bg-primary-soft text-primary-ink'
                      }`}
                    >
                      {product.productType === 'digital'
                        ? t('Digital')
                        : t('Afiliasi')}
                    </span>
                    <p className="truncate text-sm font-semibold">
                      {product.title}
                    </p>
                  </div>
                  <p className="text-muted text-xs">
                    {formatPrice(product.price)}
                  </p>
                </div>
                <span className="text-sm font-bold">
                  {product.productType === 'digital'
                    ? t('{count} terjual', { count: product.salesCount })
                    : t('{count} klik', { count: product.clickCount })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
