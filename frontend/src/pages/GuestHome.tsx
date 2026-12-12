import { Activity, ArrowRight, BedDouble, CarFront, ExternalLink, MapPin, Plane, PlaneTakeoff, Store } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from '../lib/i18n'
import { enterGuestMode } from '../lib/guestMode'
import OfferCarousel from '../components/OfferCarousel'

const destinations = [
  { to: '/carte', label: 'Plan', icon: MapPin },
  { to: '/services', label: 'Services', icon: Store },
  { to: '/voitures', label: 'Voiture', icon: CarFront },
  { to: '/activites', label: 'Activités', icon: Activity },
]

function dateOffset(days: number) {
  // Gives a date a number of days from today
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function GuestHome() {
  // Home page for guests
  const { t } = useTranslation()
  const [checkin, setCheckin] = useState(() => dateOffset(1))
  const [checkout, setCheckout] = useState(() => dateOffset(2))
  const [adults, setAdults] = useState(2)
  useEffect(() => { enterGuestMode() }, [])

  function searchHotels(event: FormEvent<HTMLFormElement>) {
    // Opens the hotel search
    event.preventDefault()
    const params = new URLSearchParams({
      ss: 'Hotels near Mohammed V International Airport, Casablanca, Morocco',
      checkin,
      checkout,
      group_adults: String(adults),
      no_rooms: '1',
    })
    window.open(`https://www.booking.com/searchresults.html?${params}`, '_blank', 'noopener,noreferrer')
  }
  return (
    <main className="px-5 pt-10 text-ink">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-nav-to text-white shadow-nav-glow">
        <Plane size={30} fill="currentColor" />
      </div>
      <section className="mt-5 text-center text-white drop-shadow-[0_2px_8px_rgba(20,10,60,0.7)]">
        <h1 className="text-heading font-bold">{t('Bienvenue à l’aéroport')}</h1>
        <p className="mt-2 text-body">{t('Explorez les informations publiques sans créer de compte.')}</p>
        <p className="mt-2 text-small text-white/85">{t('Un compte est nécessaire pour accéder à vos réservations et à votre profil.')}</p>
      </section>
      <OfferCarousel className="mt-6" />
      <Link to="/recherche?q=CMN" className="mt-4 flex min-h-[76px] items-center gap-3 rounded-2xl bg-linear-to-r from-btn-from to-btn-mid px-4 py-3 text-white shadow-search">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20"><PlaneTakeoff size={24} /></span>
        <span className="min-w-0 flex-1"><span className="block text-body font-bold">{t('Consulter les vols')}</span><span className="mt-1 block text-small text-white/85">{t('Départs, arrivées et statuts des vols')}</span></span>
        <ArrowRight size={20} className="shrink-0" />
      </Link>
      <section className="mt-6">
        <h2 className="mb-3 text-title font-bold text-white drop-shadow-[0_2px_6px_rgba(20,10,60,0.8)]">{t('Explorer')}</h2>
        <div className="grid grid-cols-4 gap-1.5">
          {destinations.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="group flex min-h-[92px] flex-col items-center gap-1.5 px-0.5 text-center text-white">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/75 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_5px_14px_rgba(20,10,60,0.22)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"><Icon size={25} /></span>
              <span className="text-tiny font-bold leading-tight drop-shadow-[0_1px_4px_rgba(20,10,60,0.9)]">{t(label)}</span>
            </Link>
          ))}
        </div>
      </section>
      <form onSubmit={searchHotels} className="glass-light mt-5 rounded-2xl p-4 text-ink">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary"><BedDouble size={23} /></span>
          <span><span className="block text-body font-bold">{t('Hôtels à proximité')}</span><span className="mt-1 block text-small text-ink-soft">{t('Rechercher sur Booking.com')}</span></span>
          <ExternalLink size={18} className="ml-auto shrink-0 text-primary" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <label className="text-small font-semibold text-ink-soft">{t('Arrivée')}
            <input required type="date" min={dateOffset(0)} value={checkin} onChange={(event) => { const next = event.target.value; setCheckin(next); if (next >= checkout) { const date = new Date(`${next}T12:00:00`); date.setDate(date.getDate() + 1); setCheckout(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`) } }} className="mt-1 h-11 w-full rounded-xl border border-ink/10 bg-white/75 px-2 text-small text-ink" />
          </label>
          <label className="text-small font-semibold text-ink-soft">{t('Départ')}
            <input required type="date" min={checkin} value={checkout} onChange={(event) => setCheckout(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-ink/10 bg-white/75 px-2 text-small text-ink" />
          </label>
          <label className="col-span-2 text-small font-semibold text-ink-soft">{t('Voyageurs')}
            <select value={adults} onChange={(event) => setAdults(Number(event.target.value))} className="mt-1 h-11 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-small text-ink">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} {t(count === 1 ? 'adulte' : 'adultes')}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid text-body font-bold text-white shadow-search">
          {t('Rechercher des hôtels')} <ExternalLink size={16} />
        </button>
      </form>
      <Link to="/login" className="mt-5 flex min-h-12 items-center justify-center rounded-full border border-white/70 bg-white/20 font-bold text-white backdrop-blur-md">
        {t('Se connecter ou créer un compte')}
      </Link>
    </main>
  )
}
