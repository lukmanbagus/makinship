import type { ReactNode } from 'react'

export default function Hero({
  title,
  description,
  eyebrow,
  action,
}: {
  title: string
  description: string
  eyebrow?: string
  action?: ReactNode
}) {
  return (
    <section className="border-primary/15 relative mt-5 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary-soft via-card to-card px-5 py-7 shadow-xs sm:mt-6 sm:px-8 sm:py-10">
      <div
        aria-hidden="true"
        className="bg-primary/10 pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full blur-2xl"
      />
      <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="bg-card/90 text-primary-ink border-primary/15 mb-3 inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wide">
              {eyebrow}
            </p>
          )}
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl lg:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="text-muted mt-3 max-w-xl text-sm leading-relaxed sm:mt-3.5 sm:text-base">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  )
}
