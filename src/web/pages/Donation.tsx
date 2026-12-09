import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { imageUrl } from '../lib/format'
import { useCurrency } from '../lib/currency'
import { useLanguage } from '../lib/language'
import type { PublicDonationPageData } from '../../shared/types'

function formatRelativeTime(unix: number, lang: 'en' | 'id'): string {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - unix)
  if (diff < 60) return lang === 'en' ? 'just now' : 'baru saja'
  if (diff < 3600) {
    const mins = Math.floor(diff / 60)
    return lang === 'en' ? `${mins}m ago` : `${mins} menit lalu`
  }
  if (diff < 86400) {
    const hrs = Math.floor(diff / 3600)
    return lang === 'en' ? `${hrs}h ago` : `${hrs} jam lalu`
  }
  const days = Math.floor(diff / 86400)
  return lang === 'en' ? `${days}d ago` : `${days} hari lalu`
}

export default function DonationPage() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()

  const [data, setData] = useState<PublicDonationPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [amount, setAmount] = useState<number>(15000)
  const [customAmount, setCustomAmount] = useState<string>('')
  const [unitQty, setUnitQty] = useState<number>(1)
  const [supporterName, setSupporterName] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [supporterEmail, setSupporterEmail] = useState('')
  const [message, setMessage] = useState('')
  const [leaderTab, setLeaderTab] = useState<'month' | 'all'>('month')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .donationPage()
      .then((res) => {
        if (!active) return
        setData(res)
        if (res.inputStyle === 'unit') {
          setUnitQty(1)
          setAmount(res.unitPrice)
        } else {
          setAmount(res.presets[1] ?? res.presets[0] ?? 10000)
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : t('Gagal memuat halaman dukungan.'),
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [t])

  const effectiveAmount = customAmount.trim()
    ? Math.trunc(Number(customAmount.replace(/[^\d]/g, '')) || 0)
    : amount

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!data) return
    setFormError(null)

    if (effectiveAmount < data.minAmount || effectiveAmount > data.maxAmount) {
      setFormError(
        t('Nominal dukungan harus antara {min} sampai {max}.', {
          min: formatPrice(data.minAmount),
          max: formatPrice(data.maxAmount),
        }),
      )
      return
    }
    if (!isAnonymous && !supporterName.trim()) {
      setFormError(t('Masukkan nama Anda atau centang kirim sebagai anonim.'))
      return
    }

    setSubmitting(true)
    try {
      const res = await api.createDonation({
        supporterName: isAnonymous ? undefined : supporterName.trim(),
        isAnonymous,
        supporterEmail: supporterEmail.trim() || undefined,
        amount: effectiveAmount,
        message: message.trim() || undefined,
      })
      navigate(
        `/donasi/${encodeURIComponent(res.donation.donationCode)}?token=${encodeURIComponent(res.accessToken)}`,
      )
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : t('Gagal membuat transaksi dukungan.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto mt-6 max-w-4xl space-y-4">
        <div className="bg-line/40 h-32 animate-pulse rounded-2xl" />
        <div className="grid gap-6 md:grid-cols-12">
          <div className="bg-line/40 h-96 animate-pulse rounded-2xl md:col-span-7" />
          <div className="bg-line/40 h-80 animate-pulse rounded-2xl md:col-span-5" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="border-line mx-auto mt-10 max-w-lg rounded-2xl border bg-card p-8 text-center">
        <p className="font-bold">{error || t('Halaman dukungan gagal dimuat.')}</p>
      </div>
    )
  }

  if (!data.enabled) {
    return (
      <div className="border-line mx-auto mt-10 max-w-lg rounded-2xl border bg-card p-8 text-center">
        <h1 className="text-lg font-bold">{t('Halaman dukungan tidak aktif')}</h1>
        <p className="text-muted mt-1 text-sm">
          {t('Pemilik situs belum mengaktifkan modul donasi.')}
        </p>
      </div>
    )
  }

  const avatar = imageUrl(data.creatorAvatarKey)
  const milestonePct = data.milestone
    ? Math.min(
        100,
        Math.round(
          (data.milestone.currentAmount /
            Math.max(1, data.milestone.targetAmount)) *
            100,
        ),
      )
    : 0
  const leaderboard =
    leaderTab === 'month' ? data.leaderboardMonth : data.leaderboardAll

  return (
    <div className="mx-auto mt-6 max-w-4xl space-y-6">
      {/* Profil Kreator */}
      <section className="border-line rounded-2xl border bg-card p-6 text-center shadow-xs">
        <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-primary/30 bg-primary-soft text-2xl font-extrabold text-primary-ink">
          {avatar ? (
            <img
              src={avatar}
              alt={data.creatorName}
              className="h-full w-full object-cover"
            />
          ) : (
            data.creatorName.slice(0, 1).toUpperCase()
          )}
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight">
          {data.creatorName}
        </h1>
        {data.creatorBio && (
          <p className="text-muted mx-auto mt-1.5 max-w-xl text-sm leading-relaxed">
            {data.creatorBio}
          </p>
        )}
        {data.creatorSocialLinks.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {data.creatorSocialLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="border-line bg-page rounded-full border px-3 py-1 text-xs font-semibold hover:border-primary hover:text-primary-text"
              >
                {link.label} ↗
              </a>
            ))}
          </div>
        )}

        {data.milestone && (
          <div className="bg-page border-line mx-auto mt-5 max-w-xl rounded-xl border p-4 text-left">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span>{data.milestone.title}</span>
              <span className="text-primary-text">{milestonePct}%</span>
            </div>
            <div className="bg-line/70 mt-2 h-2.5 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-all"
                style={{ width: `${milestonePct}%` }}
              />
            </div>
            <p className="text-muted mt-1.5 text-xs">
              {formatPrice(data.milestone.currentAmount)} /{' '}
              {formatPrice(data.milestone.targetAmount)}
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Dukungan (ala Buy Me a Coffee / Saweria) */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="border-line rounded-2xl border bg-card p-5 shadow-xs sm:p-6"
            noValidate
          >
            <h2 className="text-lg font-extrabold">
              {data.inputStyle === 'unit'
                ? t('Traktir {name} {unit}', {
                    name: data.creatorName,
                    unit: data.unitName,
                  })
                : t('Kirim Dukungan untuk {name}', { name: data.creatorName })}
            </h2>

            {!data.qrisConfigured && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {t('Pembayaran QRIS belum dikonfigurasi oleh kreator.')}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {formError}
              </div>
            )}

            {/* Pemilih Nominal: Unit (Buy Me a Coffee) atau Preset (Saweria) */}
            {data.inputStyle === 'unit' ? (
              <div className="bg-primary-soft/60 border-primary/20 mt-4 rounded-xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl" aria-hidden="true">
                      {data.unitEmoji || '☕'}
                    </span>
                    <span className="text-sm font-bold">
                      × {formatPrice(data.unitPrice)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 3, 5, 10].map((qty) => {
                      const active = !customAmount.trim() && unitQty === qty
                      return (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => {
                            setCustomAmount('')
                            setUnitQty(qty)
                            setAmount(qty * data.unitPrice)
                          }}
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold transition ${
                            active
                              ? 'bg-primary text-on-primary'
                              : 'border-line border bg-card hover:border-primary'
                          }`}
                        >
                          {qty}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {data.presets.map((preset) => {
                  const active = !customAmount.trim() && amount === preset
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setCustomAmount('')
                        setAmount(preset)
                      }}
                      className={`min-h-11 rounded-xl border px-3 text-sm font-extrabold transition ${
                        active
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-line bg-card hover:border-primary'
                      }`}
                    >
                      {formatPrice(preset)}
                    </button>
                  )
                })}
              </div>
            )}

            <div className="mt-4">
              <label
                htmlFor="customAmount"
                className="block text-xs font-semibold"
              >
                {t('Atau masukkan nominal lain')}
              </label>
              <input
                id="customAmount"
                inputMode="numeric"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder={t('Minimal {min}', {
                  min: formatPrice(data.minAmount),
                })}
                className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none"
              />
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="supporterName"
                    className="text-sm font-semibold"
                  >
                    {t('Nama Anda')}
                  </label>
                  <label className="text-muted flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="accent-[var(--color-primary)]"
                    />
                    {t('Kirim sebagai Anonim')}
                  </label>
                </div>
                <input
                  id="supporterName"
                  value={supporterName}
                  onChange={(e) => setSupporterName(e.target.value)}
                  disabled={isAnonymous}
                  maxLength={60}
                  placeholder={isAnonymous ? t('Anonim') : t('Nama atau @handle Anda')}
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none disabled:bg-page disabled:text-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="supporterEmail"
                  className="block text-sm font-semibold"
                >
                  {t('Email')}{' '}
                  <span className="text-muted font-normal">
                    ({t('opsional, untuk tanda terima')})
                  </span>
                </label>
                <input
                  id="supporterEmail"
                  type="email"
                  value={supporterEmail}
                  onChange={(e) => setSupporterEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="border-line focus:border-primary mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="message" className="text-sm font-semibold">
                    {t('Pesan Dukungan')}{' '}
                    <span className="text-muted font-normal">({t('opsional')})</span>
                  </label>
                  <span className="text-muted text-[11px]">
                    {message.length}/250
                  </span>
                </div>
                <textarea
                  id="message"
                  rows={3}
                  maxLength={250}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('Tulis pesan semangat atau catatan singkat…')}
                  className="border-line focus:border-primary mt-1 w-full rounded-xl border p-3 text-sm outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !data.qrisConfigured}
              className="bg-primary mt-5 min-h-12 w-full rounded-xl px-4 text-sm font-extrabold text-on-primary transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting
                ? t('Menyiapkan QRIS…')
                : t('Dukung {amount} via QRIS', {
                    amount: formatPrice(effectiveAmount),
                  })}
            </button>
          </form>
        </div>

        {/* Feed Dukungan & Leaderboard */}
        <div className="space-y-5 lg:col-span-5">
          {data.showLeaderboard && (
            <section className="border-line rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold tracking-wide uppercase">
                  {t('Pendukung Teratas')}
                </h2>
                <div className="bg-page flex rounded-lg p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setLeaderTab('month')}
                    className={`rounded-md px-2.5 py-1 ${
                      leaderTab === 'month'
                        ? 'bg-card text-ink shadow-xs'
                        : 'text-muted'
                    }`}
                  >
                    {t('Bulan Ini')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderTab('all')}
                    className={`rounded-md px-2.5 py-1 ${
                      leaderTab === 'all'
                        ? 'bg-card text-ink shadow-xs'
                        : 'text-muted'
                    }`}
                  >
                    {t('Semua')}
                  </button>
                </div>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-muted mt-4 text-center text-xs">
                  {t('Jadilah pendukung pertama!')}
                </p>
              ) : (
                <ol className="mt-3 space-y-2.5">
                  {leaderboard.slice(0, 5).map((item, idx) => (
                    <li
                      key={`${item.supporterName}-${idx}`}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="bg-primary-soft text-primary-ink flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold">
                          {idx + 1}
                        </span>
                        <span className="truncate font-semibold">
                          {item.supporterName}
                        </span>
                      </div>
                      <span className="text-primary-text shrink-0 font-bold">
                        {formatPrice(item.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          <section className="border-line rounded-2xl border bg-card p-5">
            <h2 className="text-sm font-extrabold tracking-wide uppercase">
              {t('Dukungan Terbaru')}
            </h2>

            {data.recentDonations.length === 0 ? (
              <p className="text-muted mt-4 text-center text-xs">
                {t('Belum ada dukungan yang tampil.')}
              </p>
            ) : (
              <ul className="divide-line mt-3 divide-y">
                {data.recentDonations.map((item) => (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-bold">{item.supporterName}</p>
                      <span className="text-primary-text text-xs font-extrabold">
                        {formatPrice(item.amount)}
                      </span>
                    </div>
                    {item.message && (
                      <p className="mt-1 text-xs leading-relaxed text-ink">
                        “{item.message}”
                      </p>
                    )}
                    {item.creatorReply && (
                      <div className="bg-page border-line mt-2 rounded-lg border px-3 py-2 text-xs">
                        <span className="text-primary-text font-bold">
                          {data.creatorName}:{' '}
                        </span>
                        <span>{item.creatorReply}</span>
                      </div>
                    )}
                    <p className="text-muted mt-1 text-[11px]">
                      {formatRelativeTime(item.paidAt, language)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
