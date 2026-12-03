import { Activity, ArrowRight, Bell, CarFront, MapPin, Plane, PlaneTakeoff, Search, SlidersHorizontal } from 'lucide-react'
import type { ComponentType } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState, ErrorCard, Skeleton } from '../components/States'
import {
  BriefcaseDuo,
  DotsDuo,
  LuggageDuo,
  PlaneDuo,
  ScanQrDuo,
} from '../components/icons'
import { getNextFlight, getNotifications, getProfile } from '../lib/api'
import { STATUS_LABEL, formatTime } from '../lib/format'
import { useApi } from '../lib/useApi'
import type { FlightStatus } from '../types'
import { useTranslation } from '../lib/i18n'
import OfferCarousel from '../components/OfferCarousel'

/** Solid status pill colors for the flight card. */
const STATUS_PILL: Record<FlightStatus, string> = {
  on_time: 'bg-success-bg',
  boarding: 'bg-success-bg',
  delayed: 'bg-warning-bg',
  cancelled: 'bg-danger',
  departed: 'bg-ink-soft',
  landed: 'bg-ink-soft',
}

type Tile = {
  to: string
  label: string
  icon: ComponentType<{ size?: number; className?: string }>
  tone: keyof typeof TILE_TONES
}

const TILE_TONES = {
  blue: 'bg-[#d9e3fb] text-[#4f639f]',
  lavender: 'bg-[#e9dcf6] text-[#75459a]',
  amber: 'bg-[#ffe8c5] text-[#95620e]',
  mint: 'bg-[#d7eedf] text-[#28745d]',
  rose: 'bg-[#f2d9e7] text-[#914266]',
  cyan: 'bg-[#d5ecef] text-[#1c737d]',
} as const

const travelActions: Tile[] = [
  { to: '/vols', label: 'Mes vols', icon: PlaneDuo, tone: 'mint' },
  { to: '/vols', label: 'Check-in', icon: BriefcaseDuo, tone: 'blue' },
  { to: '/profil', label: 'Scanner billet', icon: ScanQrDuo, tone: 'lavender' },
  { to: '/bagages', label: 'Bagages', icon: LuggageDuo, tone: 'amber' },
]
const airportActions: Tile[] = [
  { to: '/carte', label: 'Carte', icon: MapPin, tone: 'lavender' },
  { to: '/services', label: 'Services', icon: DotsDuo, tone: 'cyan' },
  { to: '/voitures', label: 'Louer une voiture', icon: CarFront, tone: 'rose' },
  { to: '/activites', label: 'Activités', icon: Activity, tone: 'blue' },
]

function QuickTile({ to, label, icon: Icon, tone }: Tile) {
  const { t } = useTranslation()
  return (
    <Link
      to={to}
      className="group flex min-h-[104px] flex-col items-center justify-start gap-1.5 px-0.5 text-ink"
    >
      <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/80 ${TILE_TONES[tone]} shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_5px_14px_rgba(60,40,140,0.10)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95`}>
        <Icon size={29} />
      </span>
      <span className="max-w-full text-center text-tiny font-bold leading-tight text-ink">{t(label)}</span>
    </Link>
  )
}

export default function Home() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const profile = useApi(getProfile, [])
  const next = useApi(getNextFlight, [])
  const notifications = useApi(getNotifications, [])
  const unread = notifications.data?.filter((n) => !n.isRead).length ?? 0
  const flight = next.data?.flight
  const noUpcoming = next.error?.status === 404

  return (
    <div className="px-5 pt-10 text-ink">
      <div className="flex items-center justify-between px-1">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-btn-to shadow-nav-glow">
          <Plane size={28} strokeWidth={2} className="text-white" fill="currentColor" />
        </div>
        <Link
          to="/parametres"
          aria-label={unread ? `Notifications (${unread} non lues)` : t('Notifications')}
          className="glass-light relative flex h-11 w-11 items-center justify-center rounded-full"
        >
          <Bell size={22} strokeWidth={2} className="text-ink" />
          {unread > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-white" />}
        </Link>
      </div>

      <div className="mt-7 px-1">
        {profile.data || profile.error ? (
          <h1 className="text-greeting font-bold leading-tight text-white [text-shadow:0_2px_8px_rgba(20,10,60,0.9)]">{t('Bonjour')}{profile.data ? ` ${profile.data.firstName}` : ''} !</h1>
        ) : (
          <Skeleton className="h-8 w-52 rounded-full" />
        )}
        <p className="mt-0.5 flex items-center gap-1.5 text-body font-semibold text-white [text-shadow:0_2px_6px_rgba(20,10,60,0.95)]">
          {t('Bon voyage')} <Plane size={16} className="text-primary" fill="currentColor" />
        </p>
      </div>

      <OfferCarousel className="mt-6" />

      <Link to="/recherche?q=CMN" className="mt-4 flex min-h-[68px] items-center gap-3 rounded-2xl bg-linear-to-r from-btn-from to-btn-mid px-4 py-3 text-white shadow-search">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"><PlaneTakeoff size={23} /></span>
        <span className="min-w-0 flex-1"><span className="block text-body font-bold">{t('Consulter les vols')}</span><span className="mt-0.5 block text-small text-white/85">{t('Départs, arrivées et statuts des vols')}</span></span>
        <ArrowRight size={19} className="shrink-0" />
      </Link>

      <button
        type="button"
        onClick={() => navigate('/recherche')}
        className="glass-light mt-6 flex h-[52px] w-full items-center gap-3 rounded-full px-5 text-left text-body text-ink-soft"
      >
        <Search size={20} />
        <span className="flex-1">{t('Rechercher un vol...')}</span>
        <SlidersHorizontal size={20} className="text-ink" />
      </button>

      {next.loading && <Skeleton className="mt-3 h-[140px] rounded-panel" />}
      {noUpcoming && (
        <EmptyState
          icon={PlaneTakeoff}
          title="Aucun vol à venir"
          text="Vos prochains vols apparaîtront ici."
          className="mt-3 rounded-panel"
          action={
            <Link to="/recherche-vol" className="mt-3 text-label font-bold text-primary">
              Rechercher un vol →
            </Link>
          }
        />
      )}
      {next.error && !noUpcoming && <ErrorCard message={next.error.message} onRetry={next.reload} className="mt-3 rounded-panel" />}
      {flight && (
        <Link to={`/vols/${flight.id}`} className="glass-light mt-3 block rounded-panel p-4">
          <div className="flex items-end justify-between">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-small font-bold text-white ${STATUS_PILL[flight.status]}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              {STATUS_LABEL[flight.status]}
            </span>
            <span className="text-small font-semibold">Départ</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <p className="text-flight-lg font-bold leading-tight">{flight.flightNumber}</p>
            <p className="text-flight font-bold leading-tight">{formatTime(flight.departsAt)}</p>
          </div>
          <p className="text-label text-ink-soft/80">
            {flight.origin.city} ({flight.origin.iataCode}) → {flight.destination.city} ({flight.destination.iataCode})
          </p>
          <p className="mt-3 text-center text-body font-bold text-primary">Voir les détails →</p>
        </Link>
      )}

      <section className="glass-light mt-3 rounded-panel p-4 [--glass-light-blur:32px]">
        <h2 className="mb-3 text-title font-bold">{t('Accès rapide')}</h2>
        <h3 className="mb-2 text-small font-bold text-ink-soft">{t('Voyage')}</h3>
        <div className="grid grid-cols-4 gap-2.5">
          {travelActions.map((tile) => (
            <QuickTile key={tile.label} {...tile} />
          ))}
        </div>
        <h3 className="mb-2 mt-3 text-small font-bold text-ink-soft">{t('Aéroport')}</h3>
        <div className="grid grid-cols-4 gap-2.5">
          {airportActions.map((tile) => (
            <QuickTile key={tile.label} {...tile} />
          ))}
        </div>
      </section>
    </div>
  )
}
