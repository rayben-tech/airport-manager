import { Link } from 'react-router-dom'
import { ErrorCard, Skeleton } from './States'
import { getOffers } from '../lib/api'
import { formatPrice } from '../lib/format'
import { useApi } from '../lib/useApi'
import { useTranslation } from '../lib/i18n'

export default function OfferCarousel({ className = '' }: { className?: string }) {
  // Sliding list of travel offers
  const { t } = useTranslation()
  const offers = useApi(getOffers, [])
  return (
    <section className={className}>
      <h2 className="mb-3 text-title font-bold text-white drop-shadow-[0_2px_6px_rgba(20,10,60,0.8)]">{t('Vols en promotion')}</h2>
      {offers.loading && <Skeleton className="h-36 rounded-panel" />}
      {offers.error && <ErrorCard message={offers.error.message} onRetry={offers.reload} className="rounded-panel" />}
      {offers.data?.length === 0 && <p className="rounded-2xl bg-white/75 p-4 text-small text-ink-soft">{t('Aucune promotion disponible pour le moment.')}</p>}
      {offers.data && offers.data.length > 0 && <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
        {offers.data.map((offer) => (
          <Link key={offer.id} to={`/recherche?q=${encodeURIComponent(offer.destination.city)}`} className="glass-light relative h-36 w-[85%] shrink-0 snap-start overflow-hidden rounded-3xl text-ink">
            <img src={offer.imagePath} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none' }} />
            <div className="absolute inset-0 bg-linear-to-r from-ink/90 via-ink/65 to-ink/10" />
            <div className="relative flex h-full flex-col justify-center p-4 text-white">
              <span className="text-small font-semibold">{t('Destination en promotion')}</span>
              <span className="mt-1 text-dest font-extrabold">{offer.destination.city}</span>
              <span className="mt-1 text-body font-bold">{t('À partir de')} {formatPrice(offer.priceMad)}</span>
              <span className="mt-1 text-tiny font-semibold text-white/90">{t('Voir les vols')}</span>
            </div>
          </Link>
        ))}
      </div>}
    </section>
  )
}
