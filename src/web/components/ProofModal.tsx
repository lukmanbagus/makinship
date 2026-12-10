import { useEffect } from 'react'
import { useLanguage } from '../lib/language'
import { CloseIcon } from './icons'

export default function ProofModal({
  url,
  onClose,
}: {
  url: string | null
  onClose: () => void
}) {
  const { t } = useLanguage()

  useEffect(() => {
    if (!url) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [url, onClose])

  if (!url) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Bukti Pembayaran')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="border-line max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border bg-card p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">{t('Bukti Pembayaran')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Tutup')}
            className="border-line inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border bg-card text-ink transition hover:bg-page"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <img
          src={url}
          alt={t('Bukti Pembayaran')}
          className="w-full rounded-xl"
        />
      </div>
    </div>
  )
}
