import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { Home, MapPin, PlaneTakeoff, Search, Store, User, type LucideIcon } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from '../lib/i18n'
import { isGuestMode } from '../lib/guestMode'
import { useAuth } from '../lib/auth'

type Tab = { to: string; label: string; icon: LucideIcon }

const left: Tab[] = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/carte', label: 'Carte', icon: MapPin },
]
const right: Tab[] = [
  { to: '/vols', label: 'Mes vols', icon: PlaneTakeoff },
  { to: '/profil', label: 'Profil', icon: User },
]

function Item({ to, label, icon: Icon }: Tab) {
  // One button of the bottom menu (icon + label)
  const { t } = useTranslation()
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex w-16 flex-col items-center gap-1 text-tiny leading-none ${
          isActive ? 'font-bold text-primary' : 'font-medium text-ink-soft'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={24} strokeWidth={isActive ? 2 : 1.75} fill={isActive ? 'currentColor' : 'none'} />
          {t(label)}
          <span className={`h-[3px] w-5 rounded-full ${isActive ? 'bg-primary' : 'bg-transparent'}`} />
        </>
      )}
    </NavLink>
  )
}

export default function Navbar() {
  // The bottom navigation menu
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const searchRef = useRef<SVGSVGElement>(null)
  const guest = !user && (isGuestMode() || location.pathname === '/visiteur')

  useEffect(() => {
    const icon = searchRef.current
    if (!icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tween = gsap.fromTo(icon, { scale: 0.8, opacity: 0.6 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.7)' })
    return () => {
      tween.kill()
    }
  }, [])

  if (guest) return (
    <nav aria-label={t('Navigation visiteur')} className="glass-light absolute inset-x-4 bottom-4 z-20 flex h-16 items-center rounded-nav pt-2 [--glass-light-bg:rgba(255,255,255,0.65)]">
      <div className="flex flex-1 justify-evenly">
        <Item to="/visiteur" label="Explorer" icon={Home} />
        <Item to="/carte" label="Carte" icon={MapPin} />
      </div>
      <div className="w-[72px] shrink-0" />
      <div className="flex flex-1 justify-evenly">
        <Item to="/services" label="Services" icon={Store} />
        <Link to="/login" className="flex w-16 flex-col items-center gap-1 text-tiny font-medium leading-none text-ink-soft"><User size={24} /><span>{t('Connexion')}</span></Link>
      </div>
      <Link to="/recherche-vol" aria-label={t('Rechercher un vol')} className="btn-plane absolute -top-[22px] left-1/2 flex h-[60px] w-[60px] -translate-x-1/2 items-center justify-center rounded-full text-white shadow-nav-glow ring-[5px] ring-white/60">
        <Search ref={searchRef} size={28} strokeWidth={2.25} aria-hidden="true" />
      </Link>
    </nav>
  )

  return (
    <nav className="glass-light absolute inset-x-4 bottom-4 z-20 flex h-16 items-center rounded-nav pt-2 [--glass-light-bg:rgba(255,255,255,0.65)]">
      <div className="flex flex-1 justify-evenly">
        {left.map((t) => (
          <Item key={t.to} {...t} />
        ))}
      </div>
      <div className="w-[72px] shrink-0" />
      <div className="flex flex-1 justify-evenly">
        {right.map((t) => (
          <Item key={t.to} {...t} />
        ))}
      </div>
      <Link
        to="/recherche-vol"
        aria-label={t('Rechercher un vol')}
        className="btn-plane absolute -top-[22px] left-1/2 flex h-[60px] w-[60px] -translate-x-1/2 items-center justify-center rounded-full text-white shadow-nav-glow ring-[5px] ring-white/60"
      >
        <Search ref={searchRef} size={28} strokeWidth={2.25} aria-hidden="true" />
      </Link>
    </nav>
  )
}
