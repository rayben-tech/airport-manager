import {
  Building2,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  DoorOpen,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Pencil,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Plus,
  Send,
  Save,
  Search,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ComingSoon from '../components/ComingSoon'
import { EmptyState, ErrorCard, Skeleton } from '../components/States'
import { Duotone } from '../components/icons'
import { closeAdminAlert, deleteAdminAircraft, deleteAdminGate, deleteAdminTerminal, getAdminAircraft, getAdminAircraftModels, getAdminAlerts, getAdminAirlines, getAdminFlightChanges, getAdminGates, getAdminStats, getAdminTerminals, getAdminUsers, getFlights, getLocations, saveAdminAircraft, saveAdminGate, saveAdminTerminal, sendAdminAlert, updateAdminFlight } from '../lib/api'
import { useAuth } from '../lib/auth'
import { STATUS_LABEL, formatDate, formatTime } from '../lib/format'
import { type ApiState, useApi } from '../lib/useApi'
import type { AdminStats, FlightPage, FlightStatus, LocationType } from '../types'

const menu: { label: string; icon: LucideIcon }[] = [
  { label: 'Tableau de bord', icon: LayoutDashboard },
  { label: 'Vols', icon: Plane },
  { label: 'Compagnies', icon: Building2 },
  { label: 'Avions', icon: Plane },
  { label: 'Portes', icon: DoorOpen },
  { label: 'Terminaux', icon: Building2 },
  { label: 'Emplacements', icon: MapPin },
  { label: 'Utilisateurs', icon: Users },
  { label: 'Alertes', icon: Megaphone },
  { label: 'Historique vols', icon: History },
]

/** Chart palette per flight status. */
const STATUS_COLOR: Record<FlightStatus, string> = {
  on_time: '#3b6fe0',
  boarding: '#22c55e',
  delayed: '#f5a94b',
  cancelled: '#ef6f7a',
  departed: '#8e94b5',
  landed: '#c4c8dc',
}

function Dashboard({ stats }: { stats: AdminStats }) {
  // Admin dashboard: stats, flight status chart and top gates
  const cards: { label: string; value: number; icon: LucideIcon; tile: string }[] = [
    { label: 'Vols au total', value: stats.total, icon: Plane, tile: 'bg-primary/12 text-primary' },
    { label: 'Départs', value: stats.departures, icon: PlaneTakeoff, tile: 'bg-green-500/15 text-green-600' },
    { label: 'Arrivées', value: stats.arrivals, icon: PlaneLanding, tile: 'bg-violet-500/15 text-violet-600' },
    { label: 'Retardés', value: stats.delayed, icon: Clock, tile: 'bg-orange-500/15 text-orange-600' },
  ]
  const stops = stats.statusDistribution.map((s, i) => {
    const from = stats.statusDistribution.slice(0, i).reduce((sum, x) => sum + x.percent, 0)
    return `${STATUS_COLOR[s.status]} ${from}% ${from + s.percent}%`
  })
  const maxGate = Math.max(1, ...stats.topGates.map((g) => g.departures))

  return (
    <>
      <div className="grid grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="frost-card flex items-center gap-4 p-5">
            <span className={`flex h-12 w-12 items-center justify-center rounded-chip ${c.tile}`}>
              <Duotone icon={c.icon} size={26} />
            </span>
            <div>
              <p className="text-flight-lg font-extrabold leading-none">{c.value}</p>
              <p className="mt-1 text-label text-ink-soft">{c.label}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <div className="frost-card col-span-2 rounded-panel p-6">
          <h2 className="text-title font-bold">Statistiques des vols</h2>
          {stats.total === 0 ? (
            <p className="mt-4 text-body text-ink-soft">Aucun vol ce jour-là.</p>
          ) : (
            <div className="mt-4 flex items-center gap-10">
              <div className="relative h-44 w-44">
                <div
                  className="h-full w-full rounded-full"
                  style={{
                    background: `conic-gradient(${stops.join(', ')})`,
                    mask: 'radial-gradient(circle, transparent 56%, #000 57%)',
                    WebkitMask: 'radial-gradient(circle, transparent 56%, #000 57%)',
                  }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-flight-lg font-extrabold leading-none">{stats.total}</span>
                  <span className="text-small text-ink-soft">vols</span>
                </div>
              </div>
              <ul className="space-y-3">
                {stats.statusDistribution.map((s) => (
                  <li key={s.status} className="flex items-center gap-3 text-body">
                    <span className="h-3 w-3 rounded-full" style={{ background: STATUS_COLOR[s.status] }} />
                    <span className="w-24 text-ink-soft">{STATUS_LABEL[s.status]}</span>
                    <b>{String(s.percent).replace('.', ',')}%</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="frost-card rounded-panel p-6">
          <h2 className="text-title font-bold">Top portes</h2>
          {stats.topGates.length === 0 && <p className="mt-4 text-body text-ink-soft">Aucun départ ce jour-là.</p>}
          <ul className="mt-4 space-y-4">
            {stats.topGates.map((g) => (
              <li key={g.gateCode}>
                <div className="flex justify-between text-body">
                  <b>{g.gateCode}</b>
                  <span className="text-ink-soft">{g.departures} vols</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-ink/8">
                  <div className="h-full rounded-full bg-linear-to-r from-btn-from to-nav-to" style={{ width: `${(g.departures / maxGate) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  // Reusable table with a header row
  return (
    <div className="frost-card overflow-hidden rounded-panel">
      <table className="w-full text-left text-body">
        <thead className="bg-white/40 text-small font-semibold text-ink-soft">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-5 py-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/8">{children}</tbody>
      </table>
    </div>
  )
}

function Loading({ state, children }: { state: ApiState<unknown>; children: ReactNode }) {
  // Shows a loader or an error until the data is ready
  if (state.loading) return <Skeleton className="h-96 rounded-panel" />
  if (state.error) return <ErrorCard message={state.error.message} onRetry={state.reload} className="mx-auto max-w-md rounded-panel" />
  return <>{children}</>
}

function FlightRow({ flight, gates, onSaved }: { flight: FlightPage['items'][number]; gates: { id: number; gateCode: string }[]; onSaved: () => void }) {
  // One row of the admin flights table (can be edited)
  const initialGateId = gates.find((gate) => gate.gateCode === flight.gateCode)?.id ?? null
  const [status, setStatus] = useState<FlightStatus>(flight.status)
  const [gateId, setGateId] = useState<number | null>(initialGateId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => { setStatus(flight.status); setGateId(initialGateId) }, [flight.status, initialGateId])
  const dirty = status !== flight.status || gateId !== initialGateId

  async function save() {
    // Saves the changes
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const changes: { status?: FlightStatus; gateId?: number | null } = {}
      if (status !== flight.status) changes.status = status
      if (gateId !== initialGateId) changes.gateId = gateId
      await updateAdminFlight(flight.id, changes)
      setSaved(true)
      onSaved()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Modification impossible.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <tr>
      <td className="px-5 py-3 font-bold">{flight.flightNumber}</td>
      <td className="px-5 py-3">{flight.airline.name}</td>
      <td className="px-5 py-3">{flight.origin.city} → {flight.destination.city}</td>
      <td className="px-5 py-3 font-semibold">{formatTime(flight.direction === 'departure' ? flight.departsAt : flight.arrivesAt)}</td>
      <td className="px-3 py-3"><select aria-label={`Porte de ${flight.flightNumber}`} value={gateId ?? ''} onChange={(event) => setGateId(event.target.value ? Number(event.target.value) : null)} className="h-10 max-w-28 rounded-xl border border-ink/10 bg-white/70 px-2"><option value="">À confirmer</option>{gates.map((gate) => <option key={gate.id} value={gate.id}>{gate.gateCode}</option>)}</select></td>
      <td className="px-3 py-3"><select aria-label={`Statut de ${flight.flightNumber}`} value={status} onChange={(event) => setStatus(event.target.value as FlightStatus)} className="h-10 rounded-xl border border-ink/10 bg-white/70 px-2">{(['on_time', 'delayed', 'boarding', 'departed', 'landed', 'cancelled'] as FlightStatus[]).map((value) => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}</select></td>
      <td className="px-3 py-3"><button type="button" onClick={() => void save()} disabled={!dirty || saving} className="flex h-10 items-center gap-2 rounded-full bg-primary px-3 text-small font-bold text-white disabled:opacity-45"><Save size={15} />{saving ? 'Enregistrement…' : 'Enregistrer'}</button>{error && <p role="alert" className="mt-1 max-w-40 text-small text-red-700">{error}</p>}{saved && <p role="status" className="mt-1 text-small text-emerald-700">Enregistré</p>}</td>
    </tr>
  )
}

function FlightsTable({ flights, gates, onSaved }: { flights: FlightPage; gates: { id: number; gateCode: string }[]; onSaved: () => void }) {
  // Table of all flights
  if (!flights.items.length) return <EmptyState icon={Plane} title="Aucun vol ce jour-là" className="mx-auto max-w-md" />
  return <div className="overflow-x-auto"><Table head={['Vol', 'Compagnie', 'Trajet', 'Heure', 'Porte', 'Statut', 'Action']}>
    {flights.items.map((flight) => <FlightRow key={flight.id} flight={flight} gates={gates} onSaved={onSaved} />)}
  </Table></div>
}

function BroadcastAlertForm() {
  // Form to send an alert to users
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function prepare(event: FormEvent<HTMLFormElement>) {
    // Prepares the alert before sending
    event.preventDefault()
    setError('')
    setSuccess('')
    setConfirming(true)
  }

  async function send() {
    // Sends the alert
    setSending(true)
    setError('')
    try {
      const result = await sendAdminAlert(title.trim(), message.trim())
      setSuccess(`Alerte envoyee a ${result.recipients} compte(s). Elle apparait dans les notifications.`)
      setTitle('')
      setMessage('')
      setConfirming(false)
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Envoi impossible. Reessayez.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <section className="frost-card rounded-panel p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800"><Bell size={23} /></span>
          <div>
            <h2 className="text-title font-bold">Alerte pour tous les comptes</h2>
            <p className="mt-1 text-body leading-relaxed text-ink-soft">Le message sera ajoute au centre de notifications de chaque utilisateur. Les alertes generales restent visibles meme si les preferences de notifications sont desactivees.</p>
          </div>
        </div>
      </section>

      <form onSubmit={prepare} className="frost-card space-y-5 rounded-panel p-6">
        <label className="block text-body font-semibold text-ink">
          Titre
          <input required minLength={3} maxLength={110} value={title} onChange={(event) => { setTitle(event.target.value); setConfirming(false); setSuccess('') }} className="mt-2 h-12 w-full rounded-2xl border border-ink/10 bg-white/70 px-4 outline-none focus:ring-2 focus:ring-primary/35" placeholder="Ex. Fermeture temporaire d'une zone" />
          <span className="mt-1 block text-small font-normal text-ink-soft">{title.length}/110 caracteres. Le prefixe "ALERTE -" sera ajoute automatiquement.</span>
        </label>
        <label className="block text-body font-semibold text-ink">
          Message
          <textarea required minLength={3} maxLength={255} rows={5} value={message} onChange={(event) => { setMessage(event.target.value); setConfirming(false); setSuccess('') }} className="mt-2 w-full resize-y rounded-2xl border border-ink/10 bg-white/70 px-4 py-3 outline-none focus:ring-2 focus:ring-primary/35" placeholder="Redigez une information claire et utile aux voyageurs." />
          <span className="mt-1 block text-right text-small font-normal text-ink-soft">{message.length}/255 caracteres</span>
        </label>

        {error && <p role="alert" className="rounded-2xl bg-red-100 px-4 py-3 text-body text-red-800">{error}</p>}
        {success && <p role="status" className="flex items-start gap-2 rounded-2xl bg-emerald-100 px-4 py-3 text-body text-emerald-900"><CheckCircle2 size={19} className="mt-0.5 shrink-0" />{success}</p>}

        {!confirming ? (
          <button type="submit" disabled={title.trim().length < 3 || message.trim().length < 3} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid px-5 text-body font-bold text-white shadow-search disabled:opacity-50 sm:w-auto">
            <Megaphone size={18} /> Previsualiser l'envoi
          </button>
        ) : (
          <div role="alertdialog" aria-labelledby="broadcast-confirm-title" className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <h3 id="broadcast-confirm-title" className="font-bold text-amber-950">Confirmer l'envoi a tous les comptes ?</h3>
            <p className="mt-1 text-label leading-relaxed text-amber-900">Cette alerte sera ajoutee aux notifications de tous les utilisateurs. L'envoi ne peut pas etre annule.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => void send()} disabled={sending} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-amber-800 px-4 font-bold text-white disabled:opacity-60">
                <Send size={17} /> {sending ? 'Envoi en cours...' : 'Confirmer et envoyer a tous'}
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={sending} className="min-h-12 rounded-full border border-amber-800/30 px-5 font-bold text-amber-950">Annuler</button>
            </div>
          </div>
        )}
      </form>

      <aside className="rounded-2xl bg-white/15 p-4 text-label leading-relaxed text-white/90">Utilise cette fonction pour les informations importantes concernant les voyageurs. Ne partage aucune donnee personnelle dans une alerte globale.</aside>
      <AlertHistory key={success} />
    </div>
  )
}

function AlertHistory() {
  // List of the alerts already sent
  const alerts = useApi(getAdminAlerts, [])
  const [closingId, setClosingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function close(id: number) {
    // Closes the alert
    setClosingId(id)
    setError('')
    try { await closeAdminAlert(id); alerts.reload() }
    catch (cause: unknown) { setError(cause instanceof Error ? cause.message : 'Impossible de fermer cette alerte.') }
    finally { setClosingId(null) }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-title font-bold text-white">Historique des alertes</h2>
      {alerts.loading && <Skeleton className="h-36 rounded-panel" />}
      {alerts.error && <ErrorCard message={alerts.error.message} onRetry={alerts.reload} />}
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-label text-red-800">{error}</p>}
      {alerts.data?.length === 0 && <div className="frost-card rounded-panel p-5 text-label text-ink-soft">Aucune alerte n’a été envoyée.</div>}
      {alerts.data?.map((alert) => (
        <article key={alert.id} className="frost-card flex flex-wrap items-start gap-3 rounded-panel p-4">
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-ink">{alert.title}</h3><span className={`rounded-full px-2.5 py-1 text-small font-bold ${alert.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/10 text-ink-soft'}`}>{alert.isActive ? 'Active' : 'Terminée'}</span></div><p className="mt-1 whitespace-pre-wrap text-label text-ink-soft">{alert.body}</p><p className="mt-2 text-small text-ink-soft">{formatDate(alert.createdAt)} · {alert.recipients} compte(s){alert.expiresAt ? ` · Expire ${formatDate(alert.expiresAt)}` : ''}</p></div>
          {alert.isActive && <button type="button" onClick={() => void close(alert.id)} disabled={closingId === alert.id} className="min-h-10 rounded-full border border-ink/15 px-4 text-small font-bold text-ink disabled:opacity-50">{closingId === alert.id ? 'Fermeture…' : 'Fermer l’alerte'}</button>}
        </article>
      ))}
    </section>
  )
}

function FlightChangesHistory() {
  // List of the changes made to flights
  const changes = useApi(getAdminFlightChanges, [])
  const fieldLabel: Record<string, string> = { status: 'Statut', gate_id: 'Porte' }
  return (
    <section className="space-y-4">
      <p className="text-label text-white/80">Journal récent des changements de statut et de porte, avec l’administrateur et les valeurs avant/après.</p>
      {changes.loading && <Skeleton className="h-56 rounded-panel" />}
      {changes.error && <ErrorCard message={changes.error.message} onRetry={changes.reload} />}
      {changes.data?.length === 0 && <div className="frost-card rounded-panel p-5 text-label text-ink-soft">Aucun changement de vol enregistré.</div>}
      {!!changes.data?.length && <div className="overflow-x-auto"><Table head={['Heure', 'Vol', 'Champ', 'Avant', 'Après', 'Administrateur']}>
        {changes.data.map((change) => <tr key={change.id}><td className="px-4 py-3">{formatDate(change.changedAt)} {formatTime(change.changedAt)}</td><td className="px-4 py-3 font-bold">{change.flightNumber}</td><td className="px-4 py-3">{fieldLabel[change.fieldName] ?? change.fieldName}</td><td className="px-4 py-3">{change.oldValue ?? '—'}</td><td className="px-4 py-3 font-semibold">{change.newValue ?? '—'}</td><td className="px-4 py-3">{change.changedByEmail ?? 'Compte supprimé'}</td></tr>)}
      </Table></div>}
    </section>
  )
}

type ManagerRow = { id: number; [key: string]: unknown }
type ManagerField = { key: string; label: string; kind?: 'text' | 'number' | 'select'; required?: boolean; options?: { value: string | number; label: string }[] }
type ManagerColumn = { key: string; label: string; render?: (row: ManagerRow) => ReactNode }

function ResourceManager({ title, description, rows, fields, columns, loading, error: loadError, reload, save, remove }: {
  title: string
  description: string
  rows: ManagerRow[]
  fields: ManagerField[]
  columns: ManagerColumn[]
  loading: boolean
  error?: string
  reload: () => void
  save: (payload: Record<string, string | number>, id?: number) => Promise<unknown>
  remove: (id: number) => Promise<void>
}) {
  // Generic admin screen to list, add, edit and delete items
  const [editing, setEditing] = useState<ManagerRow | null | undefined>(undefined)
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  function startEdit(row?: ManagerRow) {
    // Starts editing a row
    setEditing(row ?? null)
    setValues(Object.fromEntries(fields.map((field) => [field.key, row ? String(row[field.key] ?? '') : ''])))
    setActionError('')
    setSuccess('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    // Sends the form
    event.preventDefault()
    setSaving(true)
    setActionError('')
    setSuccess('')
    try {
      const payload = Object.fromEntries(fields.map((field) => [field.key, field.kind === 'number' ? Number(values[field.key]) : values[field.key].trim()]))
      await save(payload, editing?.id)
      setEditing(undefined)
      setSuccess(editing ? 'Modifications enregistrées.' : 'Élément ajouté.')
      reload()
    } catch (cause: unknown) {
      setActionError(cause instanceof Error ? cause.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteRow(row: ManagerRow) {
    // Deletes a row
    if (!window.confirm(`Supprimer « ${String(row[columns[0].key] ?? title)} » ?`)) return
    setDeletingId(row.id)
    setActionError('')
    setSuccess('')
    try { await remove(row.id); setSuccess('Élément supprimé.'); reload() }
    catch (cause: unknown) { setActionError(cause instanceof Error ? cause.message : 'Suppression impossible.') }
    finally { setDeletingId(null) }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-title font-bold text-white">{title}</h2><p className="mt-1 text-label text-white/80">{description}</p><p className="mt-1 text-small text-white/65">{rows.length} élément(s)</p></div><button type="button" onClick={() => startEdit()} className="flex h-11 items-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid px-5 text-body font-bold text-white"><Plus size={18} />Ajouter</button></div>
      {loadError && <ErrorCard message={loadError} onRetry={reload} />}
      {actionError && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-label text-red-800">{actionError}</p>}
      {success && <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-label text-emerald-800">{success}</p>}
      {editing !== undefined && <form onSubmit={(event) => void submit(event)} className="frost-card rounded-panel p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-value font-bold text-ink">{editing ? 'Modifier' : 'Nouvel élément'}</h2><button type="button" aria-label="Fermer le formulaire" onClick={() => setEditing(undefined)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink"><X size={18} /></button></div><div className="grid gap-3 sm:grid-cols-2">{fields.map((field) => <label key={field.key} className="text-label font-semibold text-ink">{field.label}{field.kind === 'select' ? <select required={field.required !== false} value={values[field.key] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-ink/10 bg-white/75 px-3">{!field.required && <option value="">—</option>}{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input required={field.required !== false} type={field.kind === 'number' ? 'number' : 'text'} min={field.kind === 'number' ? 0 : undefined} value={values[field.key] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-ink/10 bg-white/75 px-3" />}</label>)}</div><div className="mt-4 flex gap-2"><button type="submit" disabled={saving} className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-white disabled:opacity-50"><Save size={16} />{saving ? 'Enregistrement…' : 'Enregistrer'}</button><button type="button" onClick={() => setEditing(undefined)} className="h-11 rounded-full border border-ink/15 px-5 font-semibold text-ink">Annuler</button></div></form>}
      {loading ? <Skeleton className="h-64 rounded-panel" /> : rows.length === 0 ? <EmptyState icon={Plane} title="Aucun élément enregistré" className="mx-auto max-w-md" /> : <div className="overflow-x-auto"><Table head={[...columns.map((column) => column.label), 'Actions']}>{rows.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column.key} className="px-4 py-3">{column.render ? column.render(row) : String(row[column.key] ?? '—')}</td>)}<td className="px-3 py-2"><div className="flex gap-2"><button type="button" aria-label={`Modifier ${String(row[columns[0].key])}`} onClick={() => startEdit(row)} className="flex h-10 items-center gap-2 rounded-full border border-ink/15 px-3 text-small font-semibold"><Pencil size={14} />Modifier</button><button type="button" aria-label={`Supprimer ${String(row[columns[0].key])}`} disabled={deletingId === row.id} onClick={() => void deleteRow(row)} className="flex h-10 items-center gap-2 rounded-full border border-red-200 px-3 text-small font-semibold text-red-700 disabled:opacity-50"><Trash2 size={14} />Supprimer</button></div></td></tr>)}</Table></div>}
    </section>
  )
}

function AircraftPanel() {
  // Admin section: aircraft
  const aircraft = useApi(getAdminAircraft, [])
  const models = useApi(getAdminAircraftModels, [])
  const airlines = useApi(getAdminAirlines, [])
  // Builds the table rows
  const rows = (aircraft.data ?? []).map((item) => ({ ...item, model: models.data?.find((model) => model.id === item.modelId)?.name ?? `Modèle ${item.modelId}`, airline: airlines.data?.find((airline) => airline.id === item.airlineId)?.name ?? `Compagnie ${item.airlineId}` })) as unknown as ManagerRow[]
  return <ResourceManager title="Avions" description="Gérez les immatriculations et leur compagnie et modèle associés." rows={rows} loading={aircraft.loading || models.loading || airlines.loading} error={aircraft.error?.message ?? models.error?.message ?? airlines.error?.message} reload={() => { aircraft.reload(); models.reload(); airlines.reload() }} fields={[{ key: 'registration', label: 'Immatriculation' }, { key: 'modelId', label: 'Modèle', kind: 'select', options: (models.data ?? []).map((model) => ({ value: model.id, label: `${model.name} · ${model.seats} sièges` })) }, { key: 'airlineId', label: 'Compagnie', kind: 'select', options: (airlines.data ?? []).map((airline) => ({ value: airline.id, label: airline.name })) }]} columns={[{ key: 'registration', label: 'Immatriculation' }, { key: 'model', label: 'Modèle' }, { key: 'airline', label: 'Compagnie' }]} save={(payload, id) => saveAdminAircraft(payload as { registration: string; modelId: number; airlineId: number }, id)} remove={deleteAdminAircraft} />
}

function GatesPanel() {
  // Admin section: gates
  const gates = useApi(getAdminGates, [])
  const locations = useApi(getLocations, [])
  // Builds the table rows
  const rows = (gates.data ?? []).map((gate) => ({ ...gate, locationName: locations.data?.find((location) => location.id === gate.locationId)?.name ?? `Lieu ${gate.locationId}` })) as unknown as ManagerRow[]
  return <ResourceManager title="Portes" description="Associez les codes de porte aux emplacements du terminal." rows={rows} loading={gates.loading || locations.loading} error={gates.error?.message ?? locations.error?.message} reload={() => { gates.reload(); locations.reload() }} fields={[{ key: 'gateCode', label: 'Code de porte' }, { key: 'locationId', label: 'Emplacement', kind: 'select', options: (locations.data ?? []).map((location) => ({ value: location.id, label: `${location.name} · N${location.floorLevel}` })) }]} columns={[{ key: 'gateCode', label: 'Porte' }, { key: 'locationName', label: 'Emplacement' }]} save={(payload, id) => saveAdminGate(payload as { gateCode: string; locationId: number }, id)} remove={deleteAdminGate} />
}

function TerminalsPanel() {
  // Admin section: terminals
  const terminals = useApi(getAdminTerminals, [])
  return <ResourceManager title="Terminaux" description="Gérez les terminaux utilisés par les emplacements de l’aéroport." rows={(terminals.data ?? []) as unknown as ManagerRow[]} loading={terminals.loading} error={terminals.error?.message} reload={terminals.reload} fields={[{ key: 'name', label: 'Nom du terminal' }, { key: 'terminalCode', label: 'Code terminal' }]} columns={[{ key: 'terminalCode', label: 'Code' }, { key: 'name', label: 'Nom' }]} save={(payload, id) => saveAdminTerminal(payload as { name: string; terminalCode: string }, id)} remove={deleteAdminTerminal} />
}

function LocationsPanel() {
  // Admin section: locations
  const locations = useApi(getLocations, [])
  const [query, setQuery] = useState('')
  const [type, setType] = useState<LocationType | ''>('')
  const rows = useMemo(() => (locations.data ?? []).filter((location) => (!type || location.locationType === type) && (!query.trim() || `${location.name} ${location.terminal.name} ${location.gateCode ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))), [locations.data, query, type])
  const typeLabel: Record<LocationType, string> = { gate: 'Porte', shop: 'Commerce', service: 'Service', baggage_belt: 'Tapis bagages', checkpoint: 'Contrôle', entrance: 'Entrée' }
  return <section className="space-y-4"><p className="text-label text-white/80">Répertoire des portes, commerces et services présents sur la carte.</p><div className="flex flex-wrap gap-3"><label className="flex h-11 min-w-64 flex-1 items-center gap-2 rounded-full bg-white/85 px-4 text-ink"><Search size={17} className="text-ink-soft"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un emplacement" className="min-w-0 flex-1 bg-transparent outline-none"/></label><select aria-label="Filtrer par type" value={type} onChange={(event) => setType(event.target.value as LocationType | '')} className="h-11 rounded-full bg-white/85 px-4 text-ink"><option value="">Tous les types</option>{Object.entries(typeLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>{locations.error && <ErrorCard message={locations.error.message} onRetry={locations.reload}/ >}{locations.loading ? <Skeleton className="h-64 rounded-panel"/> : rows.length === 0 ? <EmptyState icon={MapPin} title="Aucun emplacement trouvé" className="mx-auto max-w-md"/> : <div className="overflow-x-auto"><Table head={['Nom','Type','Terminal / niveau','Repère','Description']}>{rows.map((location) => <tr key={location.id}><td className="px-4 py-3 font-semibold">{location.name}</td><td className="px-4 py-3">{typeLabel[location.locationType]}</td><td className="px-4 py-3">{location.terminal.name} · N{location.floorLevel}</td><td className="px-4 py-3">{location.gateCode ?? (location.beltNumber ? `Tapis ${location.beltNumber}` : '—')}</td><td className="max-w-72 px-4 py-3 text-small text-ink-soft">{location.description ?? '—'}</td></tr>)}</Table></div>}<p className="text-small text-white/70">{rows.length} emplacement(s) affiché(s)</p></section>
}

function UsersPanel() {
  // Admin section: users
  const users = useApi(getAdminUsers, [])
  const roleLabel = { passenger: 'Passager', employee: 'Personnel', admin: 'Administrateur' }
  return <section className="space-y-4"><p className="text-label text-white/80">Comptes en lecture seule. Les mots de passe et données d’authentification ne sont jamais affichés.</p>{users.loading ? <Skeleton className="h-64 rounded-panel"/> : users.error ? <ErrorCard message={users.error.message} onRetry={users.reload}/> : <div className="overflow-x-auto"><Table head={['Nom','E-mail','Rôle','Profil','Créé le']}>{(users.data ?? []).map((user) => <tr key={user.id}><td className="px-4 py-3 font-semibold">{user.firstName} {user.lastName}</td><td className="px-4 py-3">{user.email}</td><td className="px-4 py-3">{roleLabel[user.userRole]}</td><td className="px-4 py-3">{user.jobTitle ?? user.loyaltyTier ?? '—'}</td><td className="px-4 py-3">{formatDate(user.createdAt)}</td></tr>)}</Table></div>}<p className="text-small text-white/70">{users.data?.length ?? 0} compte(s)</p></section>
}

export default function Admin() {
  // Admin page: side menu + the selected section
  const { logout } = useAuth()
  const [active, setActive] = useState('Tableau de bord')
  const current = menu.find((m) => m.label === active) ?? menu[0]
  const stats = useApi(getAdminStats, [])
  const day = stats.data?.date // the day chosen by the server, never the browser's clock
  const flights = useApi(() => (day ? getFlights({ date: day, pageSize: 200 }) : Promise.resolve(null)), [day])
  const airlines = useApi(getAdminAirlines, [])
  const gates = useApi(getAdminGates, [])

  const perAirline = useMemo(() => {
    const counts = new Map<number, number>()
    for (const f of flights.data?.items ?? []) counts.set(f.airline.id, (counts.get(f.airline.id) ?? 0) + 1)
    return counts
  }, [flights.data])

  return (
    <div className="flex min-h-full text-ink">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-white/10 bg-sidebar/70 p-5 text-white backdrop-blur-xl">
        <Link to="/" className="mb-8 flex items-center gap-3 text-heading font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-nav-to shadow-nav-glow">
            <Plane size={20} fill="currentColor" />
          </span>
          Admin
        </Link>
        <nav className="flex-1 space-y-1">
          {menu.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => setActive(label)}
              className={`flex h-10 w-full items-center gap-3 rounded-full px-4 text-left text-body ${
                active === label ? 'bg-linear-to-r from-btn-from to-nav-to font-bold shadow-nav-glow' : 'font-medium text-white/75 hover:bg-white/10'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <button type="button" onClick={logout} className="flex h-10 items-center gap-3 rounded-full px-4 text-left text-body font-medium text-white/75 hover:bg-white/10">
          <LogOut size={18} /> Déconnexion
        </button>
      </aside>

      <main className="flex-1 p-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-greeting font-bold text-white">{active}</h1>
          <span className="glass-light flex h-10 items-center gap-2 rounded-full px-4 text-body font-semibold">
            <CalendarDays size={18} className="text-primary" /> {day ? formatDate(day) : '…'}
          </span>
        </div>
        {active === 'Tableau de bord' && <Loading state={stats}>{stats.data && <Dashboard stats={stats.data} />}</Loading>}
        {active === 'Vols' && <>
          {gates.error && <ErrorCard message={gates.error.message} onRetry={gates.reload} className="mb-4" />}
          <Loading state={stats.error ? stats : flights}>{flights.data && <FlightsTable flights={flights.data} gates={gates.data ?? []} onSaved={() => { flights.reload(); stats.reload() }} />}</Loading>
        </>}
        {active === 'Compagnies' && (
          <Loading state={airlines}>
            {airlines.data && (
              <Table head={['Compagnie', 'Code', 'Vols du jour']}>
                {airlines.data.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3 font-semibold">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: a.brandColor }} />
                      {a.name}
                    </td>
                    <td className="px-5 py-3">{a.iataCode}</td>
                    <td className="px-5 py-3">{flights.data ? (perAirline.get(a.id) ?? 0) : '…'}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Loading>
        )}
        {active === 'Avions' && <AircraftPanel />}
        {active === 'Portes' && <GatesPanel />}
        {active === 'Terminaux' && <TerminalsPanel />}
        {active === 'Emplacements' && <LocationsPanel />}
        {active === 'Utilisateurs' && <UsersPanel />}
        {active === 'Alertes' && <BroadcastAlertForm />}
        {active === 'Historique vols' && <FlightChangesHistory />}
        {!['Tableau de bord', 'Vols', 'Compagnies', 'Avions', 'Portes', 'Terminaux', 'Emplacements', 'Utilisateurs', 'Alertes', 'Historique vols'].includes(active) && (
          <div className="pt-10">
            <ComingSoon icon={current.icon} title={active} onBack={() => setActive('Tableau de bord')} />
          </div>
        )}
      </main>
    </div>
  )
}
