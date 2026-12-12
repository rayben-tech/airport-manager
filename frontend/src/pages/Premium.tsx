import { ArrowRight, BadgeCheck, CalendarDays, Check, ChevronRight, Crown, CreditCard, MapPin, PlaneTakeoff, ShieldCheck, Sparkles, Ticket, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { ErrorCard, Skeleton } from '../components/States'
import { getBookings, getProfile, getSavedLocations } from '../lib/api'
import { formatDate, formatTime, STATUS_LABEL } from '../lib/format'
import { activateDemoMembership, cancelDemoMembership, type DemoPlanId, useDemoMembership } from '../lib/premium'
import { useApi } from '../lib/useApi'
import type { Profile } from '../types'

const plans: { id: DemoPlanId; name: string; price: number; period: string; duration: string; description: string; featured?: boolean }[] = [
  { id: 'monthly', name: 'Mensuel', price: 49, period: '/ mois', duration: '30 jours', description: 'Un statut démo de 30 jours, renouvelable manuellement.' },
  { id: 'annual', name: 'Annuel', price: 399, period: '/ an', duration: '12 mois', description: 'Un statut démo de 12 mois, renouvelable manuellement.', featured: true },
  { id: 'lifetime', name: 'À vie', price: 999, period: 'une fois', duration: 'Sans expiration', description: 'Un paiement unique pour le statut Premium.' },
]

const dateLabel = (value: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date(value))

function PremiumTravelDashboard({ profile }: { profile: Profile }) {
  // Premium member dashboard
  const bookings = useApi(() => getBookings('upcoming'), [])
  const saved = useApi(getSavedLocations, [])
  const nextBooking = bookings.data?.[0]

  return (
    <section className="mt-4 space-y-3" aria-label="Tableau de bord voyageur Premium">
      <div className="frost-card rounded-panel p-4">
        <div className="flex items-center gap-2 text-primary"><Sparkles size={18} /><h2 className="text-body font-bold">Votre espace voyageur</h2></div>
        <p className="mt-1 text-small text-ink-soft">Bonjour {profile.firstName}, retrouvez ici l’essentiel de votre parcours.</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: 'Vols effectués', value: profile.stats.completedFlights },
            { label: 'Réservations', value: profile.stats.confirmedReservations },
            { label: 'Lieux favoris', value: saved.loading ? '…' : saved.data?.length ?? 0 },
          ].map((stat) => <div key={stat.label} className="rounded-2xl bg-white/55 px-2 py-3 text-center"><p className="text-value font-extrabold text-ink">{stat.value}</p><p className="mt-1 text-small leading-tight text-ink-soft">{stat.label}</p></div>)}
        </div>
      </div>

      <div className="frost-card rounded-panel p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-body font-bold text-ink"><PlaneTakeoff size={18} className="text-primary" />Prochain voyage</h2>
          <Link to="/vols" className="text-small font-bold text-primary">Tous mes vols</Link>
        </div>
        {bookings.loading && <Skeleton className="mt-3 h-20 rounded-2xl" />}
        {bookings.error && <ErrorCard message={bookings.error.message} onRetry={bookings.reload} className="mt-3" />}
        {nextBooking && (
          <Link to="/vols" className="mt-3 flex items-center gap-3 rounded-2xl bg-white/55 p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary"><Ticket size={21} /></span>
            <span className="min-w-0 flex-1"><span className="block text-body font-extrabold text-ink">{nextBooking.flight.flightNumber} · {nextBooking.flight.origin.iataCode} → {nextBooking.flight.destination.iataCode}</span><span className="block text-small text-ink-soft">{formatDate(nextBooking.flight.departsAt)} à {formatTime(nextBooking.flight.departsAt)} · {nextBooking.flight.gateCode ? `Porte ${nextBooking.flight.gateCode}` : 'Porte à confirmer'}</span></span>
            <span className="shrink-0"><span className="block text-small font-bold text-primary">{STATUS_LABEL[nextBooking.flight.status]}</span><ChevronRight size={17} className="ml-auto mt-1 text-ink-soft" /></span>
          </Link>
        )}
        {!bookings.loading && !bookings.error && !nextBooking && <p className="mt-3 rounded-2xl bg-white/55 p-4 text-label text-ink-soft">Aucun voyage à venir. Vos prochaines réservations apparaîtront ici.</p>}
      </div>

      <div className="frost-card rounded-panel p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-body font-bold text-ink"><MapPin size={18} className="text-primary" />Mes lieux enregistrés</h2>
          <Link to="/carte" className="text-small font-bold text-primary">Ouvrir la carte</Link>
        </div>
        {saved.loading && <Skeleton className="mt-3 h-16 rounded-2xl" />}
        {saved.error && <ErrorCard message={saved.error.message} onRetry={saved.reload} className="mt-3" />}
        {saved.data?.length === 0 && <p className="mt-3 rounded-2xl bg-white/55 p-4 text-label text-ink-soft">Enregistrez vos portes et services favoris depuis la carte pour les retrouver rapidement.</p>}
        {saved.data && saved.data.length > 0 && <div className="mt-3 divide-y divide-ink/8 rounded-2xl bg-white/45 px-3">{saved.data.slice(0, 4).map((place) => <Link key={place.id} to={`/carte?location=${place.id}`} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><span className="block truncate text-label font-bold text-ink">{place.name}</span><span className="text-small text-ink-soft">{place.terminal.name} · Niveau {place.floorLevel}</span></span><ChevronRight size={17} className="text-ink-soft" /></Link>)}</div>}
      </div>
    </section>
  )
}

function PremiumPreview() {
  // Preview of the premium offer
  return (
    <section className="frost-card mt-4 rounded-panel p-5">
      <div className="flex items-center gap-2 text-primary"><Sparkles size={19} /><p className="text-label font-bold uppercase tracking-wide">Espace fidélité</p></div>
      <h2 className="mt-2 text-heading font-extrabold text-ink">Un espace dédié à vos voyages</h2>
      <p className="mt-2 text-label leading-relaxed text-ink-soft">Le statut Premium regroupe votre activité de voyage et vos raccourcis utiles dans un tableau de bord personnalisé.</p>
      <div className="mt-4 space-y-3 text-label text-ink">
        <p className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-primary" /><span><strong>Votre activité</strong><span className="block text-small text-ink-soft">Statistiques de voyage et réservations à venir.</span></span></p>
        <p className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-primary" /><span><strong>Vos lieux favoris</strong><span className="block text-small text-ink-soft">Accès direct aux portes et services enregistrés sur la carte.</span></span></p>
        <p className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-primary" /><span><strong>Votre adhésion</strong><span className="block text-small text-ink-soft">Formule, durée et statut affichés dans votre espace Premium.</span></span></p>
      </div>
    </section>
  )
}

export default function Premium() {
  // Premium page
  const profile = useApi(getProfile, [])
  const demoBuild = import.meta.env.DEV
  const membership = useDemoMembership(demoBuild ? profile.data?.id ?? null : null)
  const [selectedPlan, setSelectedPlan] = useState<DemoPlanId | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const selected = plans.find((plan) => plan.id === selectedPlan)
  // This local browser flag controls only the demo preview below. It is never
  // sent to the API and must not be treated as an entitlement.
  const showDemoDashboard = demoBuild && membership !== null

  function confirmDemoPayment() {
    // Confirms the demo payment
    if (!selected) return
    setError('')
    try {
      if (!profile.data) throw new Error('Profil indisponible.')
      activateDemoMembership(profile.data.id, selected.id)
      setMessage(`Formule ${selected.name} activée en mode démonstration.`)
      setSelectedPlan(null)
    } catch {
      setError('Le navigateur ne peut pas enregistrer cette activation de démonstration.')
      setSelectedPlan(null)
    }
  }

  function removeDemoMembership() {
    // Removes the demo membership
    try {
      if (!profile.data) throw new Error('Profil indisponible.')
      cancelDemoMembership(profile.data.id)
      setMessage('Votre statut Premium de démonstration a été désactivé.')
      setError('')
    } catch {
      setError('Impossible de désactiver le statut dans ce navigateur.')
    }
  }

  return (
    <div className="px-5 pb-6">
      <PageHeader title="Voyageur Premium" />

      {profile.loading && <Skeleton className="mt-5 h-24 rounded-panel" />}
      {profile.error && <ErrorCard message={profile.error.message} onRetry={profile.reload} className="mt-5" />}

      {demoBuild && membership && (
        <section className="premium mt-5 rounded-panel border border-white/30 p-5 text-white shadow-nav-glow" aria-label="Simulation locale Premium active">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-gold"><Crown size={28} fill="currentColor" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-value font-bold">Simulation Premium activée sur cet appareil</p>
              <p className="mt-1 text-label text-white/85">Demonstration locale uniquement. Aucun avantage reel n est accorde.</p>
              <p className="mt-1 text-label text-white/85">Statut fictif enregistré uniquement dans ce navigateur. Aucun avantage réel n’est accordé.</p>
              {membership.expiresAt && <p className="mt-2 flex items-center gap-1.5 text-small text-white/80"><CalendarDays size={15} />Simulation jusqu’au {dateLabel(membership.expiresAt)}</p>}
              {membership && !membership.expiresAt && <p className="mt-2 text-small text-white/80">Accès de démonstration sans expiration.</p>}
              <p className="mt-1 text-small text-white/70">Simulation commencée le {dateLabel(membership.activatedAt)}</p>
            </div>
            <BadgeCheck size={22} className="shrink-0 text-emerald-200" />
          </div>
          {membership && <button type="button" onClick={removeDemoMembership} className="mt-4 text-small font-semibold text-white/85 underline decoration-white/50 underline-offset-4">Désactiver la formule de démonstration</button>}
        </section>
      )}

      {profile.data && showDemoDashboard ? <PremiumTravelDashboard profile={profile.data} /> : <PremiumPreview />}

      {message && <p role="status" className="mt-4 rounded-2xl bg-emerald-100/80 px-4 py-3 text-label font-semibold text-emerald-800">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-100/80 px-4 py-3 text-label font-semibold text-red-800">{error}</p>}

      {demoBuild && <>
      <div className="mt-5 flex items-end justify-between gap-3">
        <div><h2 className="text-value font-bold text-white">Tester la simulation Premium</h2><p className="mt-1 text-small text-white/80">Montants fictifs en MAD · aucun achat possible</p></div>
        <span className="flex items-center gap-1 text-small text-white/80"><ShieldCheck size={16} />Sans débit réel</span>
      </div>

      <div className="mt-3 space-y-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`frost-card relative rounded-panel p-4 ${plan.featured ? 'ring-2 ring-primary/50' : ''}`}>
            {plan.featured && <span className="absolute -top-2.5 right-4 rounded-full bg-linear-to-r from-btn-from to-btn-mid px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Populaire</span>}
            <div className="flex items-start justify-between gap-3">
              <div><h3 className="text-body font-bold text-ink">{plan.name}</h3><p className="mt-1 text-small text-ink-soft">{plan.description}</p></div>
              <div className="shrink-0 text-right"><p className="text-value font-extrabold text-ink">{plan.price} MAD</p><p className="text-small text-ink-soft">{plan.period}</p></div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink/8 pt-3">
              <span className="text-small text-ink-soft">{plan.duration}</span>
              <button type="button" disabled={!profile.data} onClick={() => { setSelectedPlan(plan.id); setMessage(''); setError('') }} className="flex h-10 items-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid px-4 text-label font-bold text-white shadow-search disabled:opacity-50">
                Choisir <ArrowRight size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-4 rounded-2xl bg-white/15 px-4 py-3 text-small leading-relaxed text-white/90"><strong>Démo uniquement :</strong> ces formules et prix sont fictifs. Aucun paiement ni abonnement n’est créé. La simulation reste dans ce navigateur, n’est pas vérifiée par le serveur et ne donne aucun droit ni avantage réel.</p>
      <Link to="/profil" className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full border border-white/50 bg-white/10 text-label font-bold text-white">Retour au profil <ArrowRight size={16} /></Link>

      {selected && (
        <div className="absolute inset-0 z-50 flex items-end bg-ink/50 p-4 backdrop-blur-sm sm:items-center sm:justify-center" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedPlan(null) }}>
          <section role="dialog" aria-modal="true" aria-labelledby="demo-payment-title" className="glass-light w-full rounded-panel bg-white p-5 text-ink sm:max-w-sm">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-small font-bold uppercase tracking-wide text-primary">Simulation · aucun paiement</p><h2 id="demo-payment-title" className="mt-1 text-value font-extrabold">{selected.name}</h2></div>
              <button type="button" aria-label="Fermer" onClick={() => setSelectedPlan(null)} className="flex h-9 w-9 items-center justify-center rounded-full bg-ink/8"><X size={18} /></button>
            </div>
            <div className="mt-4 rounded-2xl bg-white/70 p-4">
              <div className="flex items-center justify-between text-label"><span>Formule</span><span className="font-semibold">{selected.duration}</span></div>
              <div className="mt-2 flex items-center justify-between text-label"><span>Montant de démonstration</span><span className="font-bold">{selected.price} MAD {selected.period}</span></div>
            </div>
            <p className="mt-3 text-small leading-relaxed text-ink-soft">Aucune carte ne sera débitée. Continuer enregistre seulement une simulation locale; elle ne crée ni abonnement, ni paiement, ni droit Premium réel.</p>
            <button type="button" onClick={confirmDemoPayment} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid font-bold text-white shadow-search"><CreditCard size={18} />Activer la simulation locale</button>
            <button type="button" onClick={() => setSelectedPlan(null)} className="mt-2 h-11 w-full rounded-full text-label font-semibold text-ink-soft">Annuler</button>
          </section>
        </div>
      )}
      </>}
    </div>
  )
}
