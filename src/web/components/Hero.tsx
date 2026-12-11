import type { ReactNode } from 'react'

export default function Hero({
  title,
  description,
  eyebrow,
  action,
  backgroundImageUrl,
}: {
  title: string
  description: string
  eyebrow?: string
  action?: ReactNode
  backgroundImageUrl?: string | null
}) {
  const hasImage = Boolean(backgroundImageUrl)

  return (
    <section
      className={`relative mt-5 overflow-hidden rounded-2xl border shadow-xs sm:mt-6 ${
        hasImage
          ? 'border-line bg-slate-900 px-5 py-9 sm:px-8 sm:py-12'
          : 'border-primary/15 from-primary-soft via-card to-card bg-gradient-to-br px-5 py-7 sm:px-8 sm:py-10'
      }`}
    >
      {hasImage ? (
        <>
          <img
            src={backgroundImageUrl!}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/60 to-slate-950/35"
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="bg-primary/10 pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full blur-2xl"
        />
      )}

      <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          {eyebrow && (
            <p
              className={`mb-3 inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${
                hasImage
                  ? 'border-white/25 bg-white/15 text-white backdrop-blur-sm'
                  : 'bg-card/90 text-primary-ink border-primary/15'
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h1
            className={`text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl lg:text-4xl ${
              hasImage ? 'text-white drop-shadow-xs' : ''
            }`}
          >
            {title}
          </h1>
          {description && (
            <p
              className={`mt-3 max-w-xl text-sm leading-relaxed sm:mt-3.5 sm:text-base ${
                hasImage ? 'text-white/90' : 'text-muted'
              }`}
            >
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  )
}
