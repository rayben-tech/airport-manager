import { ArrowRight, CarFront, Clock3, MapPin, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { useTranslation } from '../lib/i18n'

export default function CarRental() {
  // Car rental page
  const { t } = useTranslation()
  return (
    <main className="px-5 pb-6">
      <PageHeader title={t('Location de voiture')} />
      <section className="glass-light mt-5 overflow-hidden rounded-panel text-ink">
        <div className="bg-linear-to-br from-primary to-nav-to p-6 text-white">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20"><CarFront size={30} /></span>
          <h2 className="mt-4 text-title font-bold">{t('Votre voiture vous attend à l’arrivée')}</h2>
          <p className="mt-2 text-label leading-relaxed text-white/90">{t('Recherchez les voitures disponibles à l’aéroport Mohammed V et réservez directement auprès du loueur.')}</p>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><MapPin size={19} /></span><div><p className="text-body font-bold">{t('Lieu de prise en charge')}</p><p className="mt-0.5 text-small text-ink-soft">Aéroport Mohammed V (CMN), Casablanca</p></div></div>
          <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Clock3 size={19} /></span><div><p className="text-body font-bold">{t('Choisissez votre heure d’arrivée')}</p><p className="mt-0.5 text-small text-ink-soft">{t('Sur Booking.com, indiquez la date et l’heure d’atterrissage ainsi que le retour du véhicule.')}</p></div></div>
          <a href="https://www.booking.com/cars/" target="_blank" rel="noreferrer" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid px-4 text-body font-bold text-white shadow-search">
            {t('Rechercher une voiture sur Booking.com')} <ArrowRight size={18} />
          </a>
          <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-small leading-relaxed text-emerald-900"><ShieldCheck size={17} className="mt-0.5 shrink-0" />{t('La réservation, le prix et la confirmation sont gérés par Booking.com et le loueur.')}</p>
        </div>
      </section>
      <Link to="/carte?location=40" className="mt-4 flex min-h-12 items-center justify-center rounded-full border border-white/70 bg-white/20 font-semibold text-white backdrop-blur-md">{t('Voir le comptoir de location sur le plan')}</Link>
    </main>
  )
}
