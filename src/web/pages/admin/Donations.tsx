import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api, ApiError } from '../../lib/api'
import { useCurrency } from '../../lib/currency'
import { useLanguage } from '../../lib/language'
import ProofModal from '../../components/ProofModal'
import type { Donation, DonationMilestone } from '../../../shared/types'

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

export default function AdminDonations() {
  const { t, language } = useLanguage()
  const { formatPrice } = useCurrency()

  const [tab, setTab] = useState<'list' | 'milestones'>('list')
  const [donations, setDonations] = useState<Donation[]>([])
  const [total, setTotal] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [totalRaised, setTotalRaised] = useState(0)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({})
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'err'
    text: string
  } | null>(null)

  const [milestones, setMilestones] = useState<DonationMilestone[]>([])
  const [msTitle, setMsTitle] = useState('')
  const [msTarget, setMsTarget] = useState('')
  const [msStart, setMsStart] = useState('0')
  const [msActive, setMsActive] = useState(true)

  const loadDonations = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.adminDonations({ status, page, limit: 20 })
      setDonations(data.donations)
      setTotal(data.total)
      setPendingCount(data.pendingCount)
      setTotalRaised(data.totalRaised)
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal memuat donasi.'),
      })
    } finally {
      setLoading(false)
    }
  }, [status, page, t])

  const loadMilestones = useCallback(async () => {
    try {
      const data = await api.milestones()
      setMilestones(data.milestones)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    loadDonations()
    loadMilestones()
  }, [loadDonations, loadMilestones])

  async function handleConfirm(d: Donation) {
    if (
      !window.confirm(
        t('Konfirmasi donasi {code} sebesar {amount}?', {
          code: d.donationCode,
          amount: formatPrice(d.payableAmount),
        }),
      )
    ) {
      return
    }
    setBusyId(d.id)
    try {
      await api.confirmDonation(d.id)
      await loadDonations()
      await loadMilestones()
    } finally {
      setBusyId(null)
    }
  }

  async function handleCancel(d: Donation) {
    if (!window.confirm(t('Batalkan transaksi donasi ini?'))) return
    setBusyId(d.id)
    try {
      await api.cancelDonation(d.id)
      await loadDonations()
    } finally {
      setBusyId(null)
    }
  }

  async function handleTogglePublic(d: Donation) {
    setBusyId(d.id)
    try {
      await api.updateDonation(d.id, { isPublic: !d.isPublic })
      await loadDonations()
    } finally {
      setBusyId(null)
    }
  }

  async function handleSaveReply(d: Donation) {
    setBusyId(d.id)
    setFeedback(null)
    try {
      const text = (replyDrafts[d.id] ?? d.creatorReply ?? '').trim()
      await api.updateDonation(d.id, { creatorReply: text || null })
      setFeedback({ tone: 'ok', text: t('Balasan kreator berhasil disimpan.') })
      await loadDonations()
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal menyimpan balasan.'),
      })
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreateMilestone(e: FormEvent) {
    e.preventDefault()
    const targetAmount = Math.trunc(Number(msTarget.replace(/[^\d]/g, '')))
    const startingAmount = Math.trunc(Number(msStart.replace(/[^\d]/g, '')) || 0)
    if (!msTitle.trim() || !targetAmount || targetAmount < 1000) return
    await api.createMilestone({
      title: msTitle.trim(),
      targetAmount,
      startingAmount,
      isActive: msActive,
    })
    setMsTitle('')
    setMsTarget('')
    setMsStart('0')
    await loadMilestones()
  }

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
            {t('Donasi & Dukungan')}
          </h1>
          <p className="text-muted mt-1 text-sm tabular-nums">
            {t('Terkumpul {raised} · {pending} menunggu konfirmasi', {
              raised: formatPrice(totalRaised),
              pending: pendingCount,
            })}
          </p>
        </div>
        <div
          role="tablist"
          aria-label={t('Donasi & Dukungan')}
          className="bg-card border-line flex rounded-xl border p-1 text-xs font-bold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'list'}
            onClick={() => setTab('list')}
            className={`min-h-9 rounded-lg px-3.5 transition ${
              tab === 'list'
                ? 'bg-primary text-on-primary shadow-2xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            {t('Daftar Donasi')} ({total})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'milestones'}
            onClick={() => setTab('milestones')}
            className={`min-h-9 rounded-lg px-3.5 transition ${
              tab === 'milestones'
                ? 'bg-primary text-on-primary shadow-2xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            {t('Target / Milestone')}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-sm ${
            feedback.tone === 'ok'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'list' && (
        <>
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

          <div className="space-y-3">
            {loading ? (
              <div className="border-line rounded-2xl border bg-card p-6">
                <div className="bg-line/40 h-20 animate-pulse rounded-xl" />
              </div>
            ) : donations.length === 0 ? (
              <div className="border-line rounded-2xl border bg-card px-5 py-12 text-center">
                <p className="font-bold">{t('Belum ada dukungan masuk.')}</p>
              </div>
            ) : (
              donations.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-2xl border p-4 shadow-2xs transition ${
                    d.status === 'awaiting_verification'
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-line bg-card'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold">
                          {d.donationCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            d.status === 'paid'
                              ? 'bg-green-50 text-green-700'
                              : d.status === 'awaiting_verification'
                                ? 'bg-amber-100 text-amber-900'
                                : d.status === 'pending'
                                  ? 'bg-primary-soft text-primary-ink'
                                  : 'bg-page text-muted'
                          }`}
                        >
                          {d.status === 'paid'
                            ? t('Lunas')
                            : d.status === 'awaiting_verification'
                              ? t('Menunggu verifikasi')
                              : d.status === 'pending'
                                ? t('Menunggu bayar')
                                : d.status === 'expired'
                                  ? t('Kedaluwarsa')
                                  : t('Dibatalkan')}
                        </span>
                        {!d.isPublic && (
                          <span className="bg-page text-muted rounded-full px-2 py-0.5 text-[11px] font-semibold">
                            {t('Disembunyikan')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-bold">
                        {d.isAnonymous ? t('Anonim') : d.supporterName}
                        {d.supporterEmail && (
                          <span className="text-muted ml-2 text-xs font-normal">
                            {d.supporterEmail}
                          </span>
                        )}
                      </p>
                      {d.message && (
                        <p className="mt-1 text-sm text-ink">“{d.message}”</p>
                      )}
                      <p className="text-muted mt-1 text-[11px]">
                        {formatDate(d.createdAt, language)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-primary-text text-lg font-extrabold tabular-nums">
                        {formatPrice(d.payableAmount)}
                      </p>
                      {d.uniqueCode > 0 && (
                        <p className="text-muted text-[11px]">
                          {t('Donasi {amount} (kode {code})', {
                            amount: formatPrice(d.baseAmount),
                            code: d.uniqueCode,
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  {d.status === 'paid' && (
                    <div className="mt-3 flex gap-2">
                      <input
                        value={replyDrafts[d.id] ?? d.creatorReply ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [d.id]: e.target.value,
                          }))
                        }
                        placeholder={t('Tulis balasan terima kasih dari kreator…')}
                        className="border-line focus:border-primary focus:ring-primary/20 min-h-10 flex-1 rounded-lg border px-3 text-xs outline-none transition focus:ring-2"
                      />
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={() => handleSaveReply(d)}
                        className="border-line min-h-10 rounded-lg border px-3.5 text-xs font-semibold transition hover:bg-page"
                      >
                        {t('Simpan Balasan')}
                      </button>
                    </div>
                  )}

                  <div className="border-line mt-3 flex flex-wrap gap-2 border-t pt-3">
                    {(d.status === 'pending' ||
                      d.status === 'awaiting_verification') && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleConfirm(d)}
                          className="bg-primary min-h-10 rounded-lg px-3.5 text-xs font-bold text-on-primary transition hover:opacity-90"
                        >
                          {t('Konfirmasi Lunas')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleCancel(d)}
                          className="border-line min-h-10 rounded-lg border px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          {t('Batalkan')}
                        </button>
                      </>
                    )}
                    {d.status === 'paid' && (
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={() => handleTogglePublic(d)}
                        className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-page"
                      >
                        {d.isPublic
                          ? t('Sembunyikan dari Feed')
                          : t('Tampilkan di Feed')}
                      </button>
                    )}
                    {d.proofImageKey && (
                      <button
                        type="button"
                        onClick={() =>
                          setProofUrl(`/api/admin/proofs/${d.proofImageKey}`)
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

          {Math.ceil(total / 20) > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => setPage((v) => Math.max(1, v - 1))}
                disabled={page <= 1}
                className="border-line min-h-10 rounded-lg border bg-card px-3 font-semibold disabled:opacity-40"
              >
                {t('Sebelumnya')}
              </button>
              <span className="text-muted">
                {t('Halaman {page} dari {total}', {
                  page,
                  total: Math.max(1, Math.ceil(total / 20)),
                })}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((v) =>
                    Math.min(Math.max(1, Math.ceil(total / 20)), v + 1),
                  )
                }
                disabled={page >= Math.max(1, Math.ceil(total / 20))}
                className="border-line min-h-10 rounded-lg border bg-card px-3 font-semibold disabled:opacity-40"
              >
                {t('Berikutnya')}
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'milestones' && (
        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleCreateMilestone}
            className="border-line space-y-3 rounded-xl border bg-card p-5 lg:col-span-5"
          >
            <h2 className="font-bold">{t('Buat Target / Milestone Baru')}</h2>
            <div>
              <label className="block text-xs font-semibold" htmlFor="msTitle">
                {t('Judul Target')}
              </label>
              <input
                id="msTitle"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                required
                placeholder={t('Contoh: Biaya Server 1 Tahun')}
                className="border-line mt-1 min-h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold" htmlFor="msTarget">
                {t('Nominal Target')}
              </label>
              <input
                id="msTarget"
                inputMode="numeric"
                value={msTarget}
                onChange={(e) => setMsTarget(e.target.value)}
                required
                placeholder="1000000"
                className="border-line mt-1 min-h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold" htmlFor="msStart">
                {t('Saldo Awal (opsional)')}
              </label>
              <input
                id="msStart"
                inputMode="numeric"
                value={msStart}
                onChange={(e) => setMsStart(e.target.value)}
                className="border-line mt-1 min-h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={msActive}
                onChange={(e) => setMsActive(e.target.checked)}
                className="accent-[var(--color-primary)]"
              />
              {t('Jadikan target aktif di halaman donasi')}
            </label>
            <button
              type="submit"
              className="bg-primary min-h-10 w-full rounded-lg px-4 text-sm font-bold text-on-primary"
            >
              {t('Simpan Target')}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {milestones.length === 0 ? (
              <div className="border-line rounded-xl border bg-card p-8 text-center text-sm text-muted">
                {t('Belum ada target milestone.')}
              </div>
            ) : (
              milestones.map((m) => (
                <div
                  key={m.id}
                  className="border-line flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{m.title}</p>
                      {m.isActive && (
                        <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-bold text-green-700">
                          {t('Aktif')}
                        </span>
                      )}
                    </div>
                    <p className="text-muted mt-0.5 text-xs">
                      {formatPrice(m.currentAmount ?? m.startingAmount)} /{' '}
                      {formatPrice(m.targetAmount)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateMilestone(m.id, {
                          isActive: !m.isActive,
                        })
                        await loadMilestones()
                      }}
                      className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-page"
                    >
                      {m.isActive ? t('Nonaktifkan') : t('Aktifkan')}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteMilestone(m.id)
                        await loadMilestones()
                      }}
                      className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      {t('Hapus')}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ProofModal url={proofUrl} onClose={() => setProofUrl(null)} />
    </section>
  )
}
