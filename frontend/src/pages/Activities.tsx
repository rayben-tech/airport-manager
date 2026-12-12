import { Compass, ExternalLink, TicketCheck } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useTranslation } from '../lib/i18n'

const activityTypes = [
  { label: 'Toutes les activités à Casablanca', url: 'https://www.booking.com/things-to-do/city/ma/casablanca.html', icon: Compass },
  { label: 'Visites guidées et circuits', url: 'https://www.booking.com/things-to-do/city/ma/casablanca/city-tours-and-sightseeing.html', icon: Compass },
  { label: 'Billets et attractions', url: 'https://www.booking.com/things-to-do/city/ma/casablanca/entertainment-and-tickets.html', icon: TicketCheck },
]

export default function Activities() {
  // Activities page
  const { t } = useTranslation()
  return (
    <main className="px-5 pb-6">
      <PageHeader title={t('Activités')} />
      <section className="glass-light mt-5 rounded-panel p-5 text-ink">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary"><Compass size={29} /></span>
        <h2 className="mt-4 text-title font-bold">{t('Découvrez Casablanca')}</h2>
        <p className="mt-2 text-label leading-relaxed text-ink-soft">{t('Parcourez les visites, excursions et attractions proposées à Casablanca. Consultez les disponibilités et réservez sur Booking.com.')}</p>
      </section>
      <div className="mt-4 space-y-3">
        {activityTypes.map(({ label, url, icon: Icon }) => (
          <a key={label} href={url} target="_blank" rel="noreferrer" className="glass-light flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-ink">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary"><Icon size={21} /></span>
            <span className="min-w-0 flex-1 text-body font-bold">{t(label)}</span>
            <ExternalLink size={18} className="shrink-0 text-primary" />
          </a>
        ))}
      </div>
      <p className="mt-4 rounded-xl bg-white/65 p-3 text-small leading-relaxed text-ink-soft">{t('Les activités, prix, disponibilités et conditions de réservation sont fournis par Booking.com et les organisateurs.')}</p>
    </main>
  )
}
