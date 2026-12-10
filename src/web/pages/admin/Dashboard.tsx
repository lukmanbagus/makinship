import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/format'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import {
  AlertTriangleIcon,
  ChevronRightIcon,
  HeartIcon,
  MousePointerClickIcon,
  PackageIcon,
  PlusIcon,
  ReceiptIcon,
  SlidersIcon,
} from '../../components/icons'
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
        <div className="bg-line/40 h-7 w-44 animate-pulse rounded-lg" />
        <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="bg-line/40 h-28 animate-pulse rounded-2xl"
            />
          ))}
        </div>
        <div className="bg-line/40 mt-6 h-56 animate-pulse rounded-2xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="border-line rounded-2xl border bg-card px-5 py-10 text-center">
        <p className="font-semibold">{error}</p>
      </div>
    )
  }

  const d = data!
  const hasPending = d.pendingOrders > 0 || d.pendingDonations > 0

  const cards: Array<{
    label: string
    value: string
    sub: string
    to: string
    icon: ReactNode
  }> = [
    {
      label: t('Penjualan Digital (30h)'),
      value: formatPrice(d.ordersRevenue30),
      sub: t('{count} pesanan lunas', { count: d.ordersPaidCount }),
      to: '/admin/pesanan',
      icon: <ReceiptIcon className="h-5 w-5" />,
    },
    {
      label: t('Donasi Masuk (30h)'),
      value: formatPrice(d.donationsTotal30),
      sub: t('Total {all} ({count}x)', {
        all: formatPrice(d.donationsTotalAll),
        count: d.donationsPaidCount,
      }),
      to: '/admin/donasi',
      icon: <HeartIcon className="h-5 w-5" />,
    },
    {
      label: t('Total Produk'),
      value: String(d.totalProducts),
      sub: t('{digital} digital · {aff} afiliasi', {
        digital: d.totalDigitalProducts,
        aff: d.totalAffiliateProducts,
      }),
      to: '/admin/produk',
      icon: <PackageIcon className="h-5 w-5" />,
    },
    {
      label: t('Klik Afiliasi (30h)'),
      value: String(d.clicks30),
      sub: t('{count} klik 7 hari terakhir', { count: d.clicks7 }),
      to: '/admin/produk',
      icon: <MousePointerClickIcon className="h-5 w-5" />,
    },
  ]

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {t('Dashboard')}
          </h1>
          <p className="text-muted mt-1 text-sm">
            {t('Ringkasan performa toko digital, afiliasi, dan donasi Anda.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/pengaturan"
            className="border-line inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold text-ink transition hover:bg-page"
          >
            <SlidersIcon className="h-4 w-4" />
            <span>{t('Pengaturan')}</span>
          </Link>
          <Link
            to="/admin/produk/baru"
            className="bg-primary inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-on-primary shadow-xs transition hover:opacity-90"
          >
            <PlusIcon className="h-4 w-4" />
            <span>{t('Tambah Produk')}</span>
          </Link>
        </div>
      </div>

      {hasPending && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangleIcon className="h-5 w-5 shrink-0 text-amber-700" />
            <p className="font-semibold">
              {t('Ada transaksi menunggu pembayaran / verifikasi:')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {d.pendingOrders > 0 && (
              <Link
                to="/admin/pesanan"
                className="inline-flex min-h-10 items-center rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                {t('{count} Pesanan', { count: d.pendingOrders })}
              </Link>
            )}
            {d.pendingDonations > 0 && (
              <Link
                to="/admin/donasi"
                className="inline-flex min-h-10 items-center rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                {t('{count} Donasi', { count: d.pendingDonations })}
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group border-line hover:border-primary/40 flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-2xs transition hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted text-xs font-bold">{card.label}</p>
              <span className="bg-primary-soft text-primary-ink flex h-9 w-9 items-center justify-center rounded-xl transition group-hover:scale-105">
                {card.icon}
              </span>
            </div>
            <p className="text-ink mt-3 text-2xl font-extrabold tracking-tight tabular-nums">
              {card.value}
            </p>
            <p className="text-muted mt-1 text-xs">{card.sub}</p>
          </Link>
        ))}
      </div>

      <div className="border-line overflow-hidden rounded-2xl border bg-card shadow-2xs">
        <div className="border-line flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-base font-extrabold">{t('Produk Terpopuler')}</h2>
          <Link
            to="/admin/produk"
            className="text-primary-text inline-flex items-center gap-1 text-xs font-bold hover:underline"
          >
            <span>{t('Kelola produk')}</span>
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
        {d.topProducts.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-semibold">{t('Belum ada produk.')}</p>
            <p className="text-muted mt-1 text-sm">
              {t('Tambahkan produk digital atau afiliasi untuk mulai.')}
            </p>
            <Link
              to="/admin/produk/baru"
              className="bg-primary mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-on-primary"
            >
              <PlusIcon className="h-4 w-4" />
              <span>{t('Tambah Produk')}</span>
            </Link>
          </div>
        ) : (
          <ul className="divide-line divide-y">
            {d.topProducts.map((product, index) => (
              <li key={product.id}>
                <Link
                  to={`/admin/produk/${product.id}`}
                  className="hover:bg-page/70 flex items-center gap-3.5 px-5 py-3.5 transition"
                >
                  <span className="text-muted w-5 text-sm font-bold tabular-nums">
                    {index + 1}
                  </span>
                  {imageUrl(product.imageKey) ? (
                    <img
                      src={imageUrl(product.imageKey)!}
                      alt=""
                      width={44}
                      height={44}
                      className="border-line h-11 w-11 shrink-0 rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="bg-page text-muted flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs">
                      —
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          product.productType === 'digital'
                            ? 'bg-ink text-white'
                            : 'bg-primary-soft text-primary-ink'
                        }`}
                      >
                        {product.productType === 'digital'
                          ? t('Digital')
                          : t('Afiliasi')}
                      </span>
                      <p className="truncate text-sm font-semibold text-ink">
                        {product.title}
                      </p>
                    </div>
                    <p className="text-muted mt-0.5 text-xs tabular-nums">
                      {formatPrice(product.price)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-ink tabular-nums">
                    {product.productType === 'digital'
                      ? t('{count} terjual', { count: product.salesCount })
                      : t('{count} klik', { count: product.clickCount })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
