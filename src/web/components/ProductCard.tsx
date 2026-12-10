import { Link } from 'react-router-dom'
import { imageUrl } from '../lib/format'
import { useCurrency } from '../lib/currency'
import { trackClick } from '../lib/track'
import { useLanguage } from '../lib/language'
import { ExternalLinkIcon } from './icons'
import type { PublicProduct } from '../../shared/types'

export type ProductLayout = 'grid' | 'list'

export default function ProductCard({
  product,
  layout = 'grid',
}: {
  product: PublicProduct
  layout?: ProductLayout
}) {
  const { t } = useLanguage()
  const { formatPrice } = useCurrency()
  const image = imageUrl(product.imageKey)
  const isDigital = product.productType === 'digital'
  const hasDiscount =
    isDigital &&
    product.comparePrice !== null &&
    product.comparePrice > product.price
  const discountPct = hasDiscount
    ? Math.round(
        ((product.comparePrice! - product.price) / product.comparePrice!) * 100,
      )
    : 0

  const cardInner =
    layout === 'list' ? (
      <>
        <div className="bg-page relative h-24 w-24 shrink-0 overflow-hidden rounded-lg sm:h-28 sm:w-28">
          {image ? (
            <img
              src={image}
              alt={product.title}
              width={224}
              height={224}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="text-muted flex h-full w-full items-center justify-center text-xs">
              {t('Tanpa gambar')}
            </div>
          )}
          {product.isTop && (
            <span className="bg-primary absolute top-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-on-primary uppercase shadow-xs">
              TOP
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {isDigital ? (
              <span className="bg-primary-soft text-primary-ink rounded-md px-2 py-0.5 text-[10px] font-bold uppercase">
                {t('Digital')}
              </span>
            ) : (
              product.platformLabel && (
                <span className="bg-page text-muted border-line rounded-md border px-2 py-0.5 text-[10px] font-semibold">
                  {product.platformLabel}
                </span>
              )
            )}
            {hasDiscount && discountPct > 0 && (
              <span className="rounded-md bg-green-50 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                -{discountPct}%
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-ink sm:text-base">
            {product.title}
          </h3>
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="text-primary-text text-lg font-extrabold tracking-tight tabular-nums sm:text-xl">
              {formatPrice(product.price)}
            </p>
            {hasDiscount && (
              <span className="text-muted text-xs line-through tabular-nums">
                {formatPrice(product.comparePrice!)}
              </span>
            )}
          </div>
          <div className="text-muted flex items-center justify-between gap-2 text-xs">
            <span>
              {isDigital
                ? product.salesCount > 0
                  ? t('{count} terjual', { count: product.salesCount })
                  : t('Produk digital · Beli langsung')
                : product.soldText || t('Tautan rekomendasi')}
            </span>
            {!isDigital && (
              <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 opacity-60 transition group-hover:opacity-100" />
            )}
          </div>
        </div>
      </>
    ) : (
      <>
        <div className="bg-page relative aspect-square w-full overflow-hidden">
          {image ? (
            <img
              src={image}
              alt={product.title}
              width={400}
              height={400}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="text-muted flex h-full w-full items-center justify-center text-xs">
              {t('Tanpa gambar')}
            </div>
          )}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {product.isTop && (
              <span className="bg-primary rounded-md px-2 py-0.5 text-[10px] font-extrabold text-on-primary uppercase shadow-xs">
                TOP
              </span>
            )}
            {isDigital && (
              <span className="rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-bold text-white uppercase backdrop-blur-xs">
                {t('Digital')}
              </span>
            )}
          </div>
          {hasDiscount && discountPct > 0 && (
            <span className="absolute top-2 right-2 rounded-md bg-green-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
              -{discountPct}%
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-3">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-snug font-semibold text-ink">
            {product.title}
          </h3>
          <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1">
            <p className="text-primary-text text-base font-extrabold tracking-tight tabular-nums sm:text-lg">
              {formatPrice(product.price)}
            </p>
            {hasDiscount && (
              <span className="text-muted text-xs line-through tabular-nums">
                {formatPrice(product.comparePrice!)}
              </span>
            )}
          </div>
          <div className="text-muted flex items-center justify-between gap-1 text-xs">
            <span className="truncate">
              {isDigital
                ? product.salesCount > 0
                  ? t('{count} terjual', { count: product.salesCount })
                  : t('Beli sekarang')
                : product.soldText || product.platformLabel || t('Lihat produk')}
            </span>
            {!isDigital && (
              <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0 opacity-50 transition group-hover:opacity-100" />
            )}
          </div>
        </div>
      </>
    )

  const className =
    layout === 'list'
      ? 'group border-line hover:border-primary/35 flex flex-row items-center gap-3.5 overflow-hidden rounded-2xl border bg-card p-3 transition hover:shadow-md sm:gap-4 sm:p-3.5'
      : 'group border-line hover:border-primary/35 flex flex-col overflow-hidden rounded-2xl border bg-card transition hover:shadow-md'

  if (isDigital) {
    return (
      <Link to={product.url} className={className}>
        {cardInner}
      </Link>
    )
  }

  return (
    <a
      href={product.url}
      target="_blank"
      rel="sponsored nofollow noopener"
      onClick={() => trackClick(product.id)}
      className={className}
    >
      {cardInner}
    </a>
  )
}
