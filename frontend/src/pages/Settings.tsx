import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BadgeCheck,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  Eye,
  EyeOff,
  Info,
  LogOut,
  Megaphone,
  Pencil,
  Search,
  Phone,
  SlidersHorizontal,
  Trash2,
  User,
  type LucideIcon,
} from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorCard, Skeleton } from '../components/States'
import PageHeader from '../components/PageHeader'
import PremiumBanner from '../components/PremiumBanner'
import { changePassword, deleteAccount, getAccountDataExport, getNotifications, getProfile, readNotification, updateProfile } from '../lib/api'
import { formatDate, formatTime } from '../lib/format'
import { useAuth } from '../lib/auth'
import { cancelDemoMembership, useDemoMembership } from '../lib/premium'
import { useApi } from '../lib/useApi'
import { supportPhone, supportTel } from '../lib/support'
import { LanguageSelect } from '../lib/i18n'
import type { Notification, Profile } from '../types'

type Item = { label: string; icon: LucideIcon; key: SectionKey; notifications?: boolean }
type SectionKey = 'information' | 'preferences' | 'notifications' | 'help' | 'about'
type Preferences = { flightAlerts: boolean; serviceAlerts: boolean }

const items: Item[] = [
  { label: 'Mes informations', icon: User, key: 'information' },
  { label: 'Mes préférences', icon: SlidersHorizontal, key: 'preferences' },
  { label: 'Notifications', icon: Bell, key: 'notifications', notifications: true },
  { label: 'Aide & Support', icon: CircleHelp, key: 'help' },
  { label: 'À propos', icon: Info, key: 'about' },
]

const PREFERENCE_KEY = 'cmn.passenger-preferences'
const DEFAULT_PREFERENCES: Preferences = { flightAlerts: true, serviceAlerts: true }

function readPreferences(): Preferences {
  // Reads the saved preferences
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(PREFERENCE_KEY) ?? 'null')
    if (typeof raw === 'object' && raw !== null) {
      const value = raw as Record<string, unknown>
      return {
        flightAlerts: typeof value.flightAlerts === 'boolean' ? value.flightAlerts : true,
        serviceAlerts: typeof value.serviceAlerts === 'boolean' ? value.serviceAlerts : true,
      }
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
  return DEFAULT_PREFERENCES
}

function errorMessage(error: unknown) {
  // Gets a readable error message
  return error instanceof Error ? error.message : 'Une erreur est survenue. Réessayez.'
}

function ProfileSection({ profile, onSaved, onDeleted }: { profile: Profile; onSaved: () => void; onDeleted: () => void }) {
  // Settings section: profile
  const [firstName, setFirstName] = useState(profile.firstName)
  const [lastName, setLastName] = useState(profile.lastName)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [nationality, setNationality] = useState(profile.nationality ?? '')
  const [saving, setSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [deletionOpen, setDeletionOpen] = useState(false)
  const [deletionPassword, setDeletionPassword] = useState('')
  const [deletionConfirmation, setDeletionConfirmation] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deletionError, setDeletionError] = useState('')
  const [emailCopied, setEmailCopied] = useState(false)
  const [emailCopyError, setEmailCopyError] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const profileDirty = firstName !== profile.firstName || lastName !== profile.lastName || phone !== (profile.phone ?? '') || nationality !== (profile.nationality ?? '')
  const passwordCharacters = Array.from(newPassword).length
  const passwordBytes = new TextEncoder().encode(newPassword).length

  async function copyEmail() {
    // Copies the email to the clipboard
    try {
      await navigator.clipboard.writeText(profile.email)
      setEmailCopied(true)
      setEmailCopyError(false)
      window.setTimeout(() => setEmailCopied(false), 1800)
    } catch {
      setEmailCopied(false)
      setEmailCopyError(true)
    }
  }

  async function downloadProfile() {
    // Downloads the user's data as a file
    try {
      const exportData = {
        accountData: await getAccountDataExport(),
        browserPreferences: readPreferences(),
        format: 'airport-manager-profile-v1',
        exportedAt: new Date().toISOString(),
        profile: {
          firstName: profile.firstName,
          lastName: profile.lastName,
          email: profile.email,
          phone: profile.phone,
          nationality: profile.nationality,
          role: profile.userRole,
          loyaltyTier: profile.loyaltyTier,
          createdAt: profile.createdAt,
        },
        activity: profile.stats,
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'airport-manager-mes-informations.json'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportMessage('Votre copie des données du compte a été téléchargée.')
    } catch {
      setExportMessage('Le téléchargement est indisponible dans ce navigateur.')
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    // Saves the profile
    event.preventDefault()
    setSaving(true)
    setProfileMessage('')
    setProfileError('')
    try {
      const updated = await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim() || null, nationality: nationality.trim() || null })
      setFirstName(updated.firstName)
      setLastName(updated.lastName)
      setPhone(updated.phone ?? '')
      setNationality(updated.nationality ?? '')
      setProfileMessage('Vos informations ont été mises à jour.')
      onSaved()
    } catch (cause: unknown) {
      setProfileError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    // Saves the new password
    event.preventDefault()
    setPasswordMessage('')
    setPasswordError('')
    if (newPassword !== confirmPassword) {
      setPasswordError('Les deux nouveaux mots de passe ne correspondent pas.')
      return
    }
    if (passwordBytes > 72) {
      setPasswordError('Le nouveau mot de passe ne peut pas dépasser 72 octets.')
      return
    }
    setPasswordBusy(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage('Votre mot de passe a été modifié.')
    } catch (cause: unknown) {
      setPasswordError(errorMessage(cause))
    } finally {
      setPasswordBusy(false)
    }
  }

  async function removeAccount(event: FormEvent<HTMLFormElement>) {
    // Deletes the account
    event.preventDefault()
    setDeletionError('')
    setDeleting(true)
    try {
      await deleteAccount(deletionPassword)
      try { cancelDemoMembership(profile.id) } catch { /* Local storage may be unavailable. */ }
      try { localStorage.removeItem(PREFERENCE_KEY) } catch { /* Local storage may be unavailable. */ }
      onDeleted()
    } catch (cause: unknown) {
      setDeletionError(errorMessage(cause))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="frost-card rounded-panel p-5">
        <p className="text-label font-semibold uppercase tracking-wide text-primary">Mon compte</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-nav-to text-value font-bold text-white shadow-nav-glow">{profile.firstName.charAt(0).toLocaleUpperCase('fr')}{profile.lastName.charAt(0).toLocaleUpperCase('fr')}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-body font-bold text-ink">{profile.firstName} {profile.lastName}</p><p className="truncate text-small text-ink-soft">{profile.email}</p></div>
          <button type="button" onClick={() => void copyEmail()} aria-label="Copier l’adresse e-mail" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70 text-primary"><Copy size={17} /></button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-small font-semibold text-primary"><BadgeCheck size={15} />{profile.userRole === 'admin' ? 'Administrateur' : profile.userRole === 'employee' ? 'Personnel aéroportuaire' : 'Passager'}</span>
          {profile.loyaltyTier && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/70 px-3 py-1.5 text-small font-semibold text-amber-800"><Award size={15} />Fidélité {profile.loyaltyTier === 'premium' ? 'Premium' : 'Standard'}</span>}
          <span className="ml-auto text-small text-ink-soft">Membre depuis {formatDate(profile.createdAt)}</span>
        </div>
        {emailCopied && <p role="status" className="mt-2 text-small font-medium text-emerald-700">Adresse e-mail copiée.</p>}
        {emailCopyError && <p role="alert" className="mt-2 text-small text-red-700">Impossible de copier l’adresse e-mail depuis ce navigateur.</p>}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: 'Vols effectués', value: profile.stats.completedFlights },
            { label: 'Réservations confirmées', value: profile.stats.confirmedReservations },
            { label: 'Annulations', value: profile.stats.cancelledBookings },
          ].map((stat) => <div key={stat.label} className="rounded-2xl bg-white/45 px-2 py-3 text-center"><p className="text-value font-bold text-ink">{stat.value}</p><p className="mt-1 text-small leading-tight text-ink-soft">{stat.label}</p></div>)}
        </div>
        <button type="button" onClick={downloadProfile} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-primary/25 bg-white/55 text-label font-bold text-primary"><Download size={17} />Télécharger mes informations</button>
        <p role={exportMessage.startsWith('Le téléchargement') ? 'alert' : 'status'} className="mt-2 text-center text-small text-ink-soft">{exportMessage || 'Export JSON sans mot de passe ni donnée de connexion.'}</p>
      </div>

      <form onSubmit={saveProfile} className="frost-card space-y-4 rounded-panel p-5">
        <h2 className="text-value font-bold text-ink">Informations personnelles</h2>
        <label className="block text-label font-semibold text-ink">Prénom
          <input required autoComplete="given-name" maxLength={60} value={firstName} onChange={(event) => setFirstName(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-white/70 bg-white/55 px-4 text-body text-ink outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
        <label className="block text-label font-semibold text-ink">Nom
          <input required autoComplete="family-name" maxLength={60} value={lastName} onChange={(event) => setLastName(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-white/70 bg-white/55 px-4 text-body text-ink outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
        <label className="block text-label font-semibold text-ink">Adresse e-mail
          <input readOnly type="email" autoComplete="email" value={profile.email} aria-describedby="email-help" className="mt-1 h-12 w-full rounded-2xl border border-white/50 bg-white/35 px-4 text-body text-ink-soft" />
          <span id="email-help" className="mt-1 block text-small font-normal text-ink-soft">L’adresse e-mail sert à la connexion et ne peut pas être modifiée ici.</span>
        </label>
        <label className="block text-label font-semibold text-ink">Téléphone
          <input type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-white/70 bg-white/55 px-4 text-body text-ink outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
        <label className="block text-label font-semibold text-ink">Nationalité
          <input autoComplete="country-name" maxLength={60} value={nationality} onChange={(event) => setNationality(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-white/70 bg-white/55 px-4 text-body text-ink outline-none focus:ring-2 focus:ring-primary/40" />
        </label>
        <StatusMessage message={profileMessage} error={profileError} />
        <div className="flex flex-col gap-2 sm:flex-row">
        <button disabled={saving || !profileDirty} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-linear-to-r from-btn-from to-btn-mid font-bold text-white shadow-search disabled:opacity-50">
            <Check size={18} /> {saving ? 'Enregistrement…' : 'Enregistrer mes informations'}
          </button>
          <button type="button" disabled={saving} onClick={() => { setFirstName(profile.firstName); setLastName(profile.lastName); setPhone(profile.phone ?? ''); setNationality(profile.nationality ?? ''); setProfileMessage(''); setProfileError('') }} className="h-12 rounded-full border border-primary/25 bg-white/45 px-5 text-label font-bold text-primary disabled:opacity-60">Réinitialiser</button>
        </div>
      </form>

      <form onSubmit={savePassword} className="frost-card space-y-4 rounded-panel p-5">
        <h2 className="text-value font-bold text-ink">Changer le mot de passe</h2>
        <PasswordField label="Mot de passe actuel" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" visible={showCurrentPassword} onToggleVisibility={() => setShowCurrentPassword((value) => !value)} />
        <PasswordField label="Nouveau mot de passe" value={newPassword} onChange={setNewPassword} minLength={8} autoComplete="new-password" visible={showNewPassword} onToggleVisibility={() => setShowNewPassword((value) => !value)} />
        <div>
          <PasswordField label="Confirmer le nouveau mot de passe" value={confirmPassword} onChange={setConfirmPassword} minLength={8} autoComplete="new-password" visible={showConfirmPassword} onToggleVisibility={() => setShowConfirmPassword((value) => !value)} />
          {confirmPassword && <p className={`mt-1 text-small ${newPassword === confirmPassword ? 'text-emerald-700' : 'text-red-700'}`}>{newPassword === confirmPassword ? 'Les mots de passe correspondent.' : 'Les mots de passe ne correspondent pas.'}</p>}
        </div>
        <div>
          <div className="flex justify-between text-small text-ink-soft"><span>{passwordCharacters >= 8 ? 'Longueur minimale atteinte' : '8 caractères minimum'}</span><span>{passwordBytes}/72 octets</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className={`h-full rounded-full transition-[width] ${passwordCharacters >= 8 ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, (passwordCharacters / 8) * 100)}%` }} /></div>
        </div>
        <StatusMessage message={passwordMessage} error={passwordError} />
        <button disabled={passwordBusy} className="h-12 w-full rounded-full border border-primary/30 bg-white/50 font-bold text-primary disabled:opacity-60">
          {passwordBusy ? 'Modification…' : 'Modifier le mot de passe'}
        </button>
      </form>

      <section className="rounded-panel border border-red-200/70 bg-red-50/95 p-5 text-ink">
        <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700"><Trash2 size={20} /></span><div><h2 className="text-value font-bold text-red-900">Supprimer mon compte</h2><p className="mt-1 text-label leading-relaxed text-red-900/80">La suppression est immédiate et irréversible. Elle efface le profil, les réservations et bagages, les favoris, les lieux enregistrés et les notifications associés à ce compte.</p><p className="mt-2 text-small leading-relaxed text-red-900/75">Les alertes générales et le journal des changements de vols restent dans l’historique partagé, mais le lien vers le compte créateur est retiré. Les préférences locales de ce navigateur seront effacées.</p></div></div>
        {!deletionOpen ? <button type="button" onClick={() => { setDeletionOpen(true); setDeletionError('') }} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-4 font-bold text-red-800"><Trash2 size={16} />Continuer vers la suppression</button> : <form onSubmit={(event) => void removeAccount(event)} className="mt-4 space-y-3 rounded-2xl border border-red-200 bg-white/75 p-4">
          <p className="text-label font-semibold text-red-950">Confirme ton mot de passe et saisis SUPPRIMER pour valider.</p>
          <label className="block text-label font-semibold text-ink">Mot de passe actuel<input required type="password" autoComplete="current-password" maxLength={72} value={deletionPassword} onChange={(event) => setDeletionPassword(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-red-300" /></label>
          <label className="block text-label font-semibold text-ink">Confirmation<input required value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} autoComplete="off" className="mt-1 h-11 w-full rounded-xl border border-ink/15 bg-white px-3 text-ink outline-none focus:ring-2 focus:ring-red-300" /></label>
          {deletionError && <p role="alert" className="rounded-xl bg-red-100 px-3 py-2 text-label text-red-900">{deletionError}</p>}
          <div className="flex flex-col gap-2 sm:flex-row"><button type="submit" disabled={deleting || deletionConfirmation !== 'SUPPRIMER' || !deletionPassword} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-red-700 px-4 font-bold text-white disabled:opacity-45"><Trash2 size={16} />{deleting ? 'Suppression…' : 'Supprimer définitivement'}</button><button type="button" disabled={deleting} onClick={() => { setDeletionOpen(false); setDeletionPassword(''); setDeletionConfirmation(''); setDeletionError('') }} className="min-h-11 rounded-full border border-ink/15 px-5 font-semibold text-ink">Annuler</button></div>
        </form>}
      </section>
    </div>
  )
}

function PasswordField({ label, value, onChange, minLength, autoComplete, visible, onToggleVisibility }: { label: string; value: string; onChange: (value: string) => void; minLength?: number; autoComplete: 'current-password' | 'new-password'; visible: boolean; onToggleVisibility: () => void }) {
  // Password input field
  const inputId = useId()
  return (
    <div>
      <label htmlFor={inputId} className="block text-label font-semibold text-ink">{label}</label>
      <span className="relative mt-1 block">
        <input id={inputId} required type={visible ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} maxLength={72} value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-full rounded-2xl border border-white/70 bg-white/55 px-4 pr-12 text-body text-ink outline-none focus:ring-2 focus:ring-primary/40" />
        <button type="button" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={onToggleVisibility} className="absolute inset-y-0 right-2 flex w-9 items-center justify-center text-ink-soft">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
    </div>
  )
}

function StatusMessage({ message, error }: { message: string; error: string }) {
  // Success or error message
  if (error) return <p role="alert" className="rounded-2xl bg-red-100/70 px-4 py-3 text-label font-medium text-red-800">{error}</p>
  if (message) return <p role="status" className="rounded-2xl bg-emerald-100/70 px-4 py-3 text-label font-medium text-emerald-800">{message}</p>
  return null
}

function PreferencesSection() {
  // Settings section: preferences
  const [preferences, setPreferences] = useState(readPreferences)
  const [saved, setSaved] = useState(true)

  function changePreference(key: keyof Preferences, checked: boolean) {
    // Changes one preference
    const updated = { ...preferences, [key]: checked }
    setPreferences(updated)
    try {
      localStorage.setItem(PREFERENCE_KEY, JSON.stringify(updated))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }

  const options: { key: keyof Preferences; title: string; description: string }[] = [
    { key: 'flightAlerts', title: 'Alertes sur mes vols', description: 'Retards, annulations et changements de porte.' },
    { key: 'serviceAlerts', title: 'Informations de l’aéroport', description: 'Actualités sur les services et commerces.' },
  ]

  return (
    <div className="space-y-4">
      <div className="frost-card flex items-center justify-between gap-3 rounded-panel p-5">
        <div><h2 className="text-value font-bold text-ink">Language / Langue / اللغة</h2><p className="mt-1 text-small text-ink-soft">Saved on this device / Mémorisée sur cet appareil</p></div>
        <LanguageSelect className="flex-col items-start gap-1" />
      </div>
      <div className="frost-card rounded-panel p-5">
        <h2 className="text-value font-bold text-ink">Préférences de notifications</h2>
        <p className="mt-1 text-label text-ink-soft">Choisissez les alertes affichées dans votre espace passager. Ces choix sont enregistrés sur cet appareil.</p>
        <div className="mt-4 divide-y divide-ink/8">
          {options.map((option) => (
            <label key={option.key} className="flex cursor-pointer items-center gap-3 py-4">
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-ink">{option.title}</span>
                <span className="mt-0.5 block text-small text-ink-soft">{option.description}</span>
              </span>
              <input type="checkbox" checked={preferences[option.key]} onChange={(event) => changePreference(option.key, event.target.checked)} className="h-5 w-5 accent-primary" />
            </label>
          ))}
        </div>
      </div>
      <p role="status" className="px-2 text-small text-white/85">{saved ? 'Préférences enregistrées.' : 'Le stockage local est indisponible sur cet appareil.'}</p>
    </div>
  )
}

function NotificationsSection({ onRead }: { onRead: () => void }) {
  // Settings section: notifications
  const notifications = useApi(getNotifications, [])
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [markingAll, setMarkingAll] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  async function markRead(item: Notification) {
    // Marks one notification as read
    setBusyId(item.id)
    setActionError('')
    try {
      await readNotification(item.id)
      notifications.reload()
      onRead()
    } catch (cause: unknown) {
      setActionError(errorMessage(cause))
    } finally {
      setBusyId(null)
    }
  }

  async function markAllRead() {
    // Marks all notifications as read
    // Gets the unread notifications
    const unreadItems = (notifications.data ?? []).filter((item) => !item.isRead)
    if (unreadItems.length === 0) return
    setMarkingAll(true)
    setActionError('')
    try {
      await Promise.all(unreadItems.map((item) => readNotification(item.id)))
      notifications.reload()
      onRead()
    } catch (cause: unknown) {
      setActionError(errorMessage(cause))
      notifications.reload()
      onRead()
    } finally {
      setMarkingAll(false)
    }
  }

  if (notifications.loading) return <Skeleton className="h-48 rounded-panel" />
  if (notifications.error) return <ErrorCard message={notifications.error.message} onRetry={notifications.reload} className="rounded-panel" />
  const preferences = readPreferences()
  // List of the available preferences
  const preferenceEntries = (notifications.data ?? []).filter((item) => {
    if (item.title.startsWith('ALERTE - ')) return true
    const flightAlert = /vol|flight|porte|gate|retard|annul|embarquement|boarding/i.test(`${item.title} ${item.body}`)
    return flightAlert ? preferences.flightAlerts : preferences.serviceAlerts
  })
  const unreadCount = preferenceEntries.filter((item) => !item.isRead).length
  const entries = filter === 'unread' ? preferenceEntries.filter((item) => !item.isRead) : preferenceEntries
  return (
    <div className="space-y-3">
      <div className="frost-card rounded-panel p-4">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-body font-bold text-ink">Centre de notifications</p><p className="mt-0.5 text-small text-ink-soft">{unreadCount} non lue{unreadCount === 1 ? '' : 's'}</p></div>
          <button type="button" onClick={() => void markAllRead()} disabled={unreadCount === 0 || markingAll} className="flex shrink-0 items-center gap-1.5 text-small font-bold text-primary disabled:opacity-45"><CheckCheck size={17} />{markingAll ? 'Mise à jour…' : 'Tout lire'}</button>
        </div>
        <div role="group" aria-label="Filtrer les notifications" className="mt-3 flex gap-2">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={filter === 'all' ? 'chip-active' : 'chip'}>Toutes</button>
          <button type="button" aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')} className={filter === 'unread' ? 'chip-active' : 'chip'}>Non lues{unreadCount > 0 ? ` · ${unreadCount}` : ''}</button>
        </div>
      </div>
      {actionError && <p role="alert" className="rounded-2xl bg-red-100/80 px-4 py-3 text-label text-red-800">{actionError}</p>}
      {entries.length === 0 && <div className="frost-card rounded-panel p-6 text-center"><Bell size={28} className="mx-auto text-primary" /><p className="mt-3 text-value font-bold text-ink">{filter === 'unread' && preferenceEntries.length ? 'Tout est à jour' : notifications.data?.length ? 'Aucune notification selon vos préférences' : 'Aucune notification'}</p><p className="mt-1 text-label text-ink-soft">{filter === 'unread' && preferenceEntries.length ? 'Vous avez consulté toutes vos notifications.' : notifications.data?.length ? 'Modifiez vos préférences pour afficher d’autres alertes.' : 'Les informations importantes sur vos vols apparaîtront ici.'}</p></div>}
      {entries.map((item) => (
        <article key={item.id} className={`frost-card rounded-panel p-4 ${item.title.startsWith('ALERTE - ') ? 'ring-1 ring-amber-500/45' : item.isRead ? 'opacity-75' : 'ring-1 ring-primary/25'}`}>
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.title.startsWith('ALERTE - ') ? 'bg-amber-100 text-amber-800' : 'bg-primary/12 text-primary'}`}>{item.title.startsWith('ALERTE - ') ? <Megaphone size={19} /> : <Bell size={19} />}</span>
            <div className="min-w-0 flex-1">
              {item.title.startsWith('ALERTE - ') && <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-small font-bold text-amber-900">Alerte generale</span>}
              <h2 className="text-body font-bold text-ink">{item.title}</h2>
              <p className="mt-1 whitespace-pre-wrap text-label text-ink-soft">{item.body}</p>
              <p className="mt-2 text-small text-ink-soft">{formatDate(item.createdAt)}{formatTime(item.createdAt) ? ` · ${formatTime(item.createdAt)}` : ''}</p>
              {!item.isRead && <button type="button" disabled={busyId === item.id || markingAll} onClick={() => void markRead(item)} className="mt-3 text-label font-bold text-primary disabled:opacity-60">{busyId === item.id ? 'Mise à jour…' : 'Marquer comme lue'}</button>}
              {item.isRead && <p className="mt-3 text-small font-semibold text-ink-soft">Déjà lue</p>}
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

export function HelpSection() {
  // Settings section: help
  const [opened, setOpened] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const questions = [
    { question: 'Où trouver ma porte d’embarquement ?', answer: 'Consultez la section Mes vols. La porte et les éventuels changements sont également indiqués dans les notifications.' },
    { question: 'Quand dois-je arriver à l’aéroport ?', answer: 'Suivez l’horaire recommandé par votre compagnie aérienne et prévoyez du temps pour l’enregistrement, les contrôles et l’embarquement.' },
    { question: 'Comment consulter mes réservations ?', answer: 'Ouvrez Mes vols depuis la navigation en bas de l’écran pour retrouver vos réservations et leur statut.' },
    { question: 'Comment activer ou masquer des alertes ?', answer: 'Ouvrez Mes préférences et choisissez les catégories de notifications à afficher sur cet appareil.' },
    { question: 'Comment retrouver un commerce ou un service ?', answer: 'Ouvrez la carte de l’aéroport pour consulter les lieux, leur terminal et leur niveau.' },
    { question: 'Comment modifier mes informations personnelles ?', answer: 'Dans Paramètres, ouvrez Mes informations puis enregistrez les changements souhaités.' },
    { question: 'Comment changer mon mot de passe ?', answer: 'Dans Mes informations, utilisez le formulaire de changement de mot de passe. Votre mot de passe actuel est nécessaire.' },
    { question: 'Que faire si mon vol est retardé ou annulé ?', answer: 'Consultez les informations de votre vol et adressez-vous à votre compagnie aérienne ou à un comptoir d’information de l’aéroport.' },
  ]

  const filteredQuestions = questions.filter((item) => `${item.question} ${item.answer}`.toLocaleLowerCase('fr').includes(query.trim().toLocaleLowerCase('fr')))

  return (
    <div className="space-y-4">
      <label className="frost-card flex h-12 items-center gap-2 rounded-2xl px-4 text-ink-soft">
        <Search size={18} />
        <input value={query} onChange={(event) => { setQuery(event.target.value); setOpened(null) }} placeholder="Rechercher une réponse" className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" />
      </label>
      <div className="frost-card divide-y divide-ink/8 rounded-panel px-4">
        {filteredQuestions.length === 0 && <p className="py-5 text-center text-label text-ink-soft">Aucune réponse ne correspond à cette recherche.</p>}
        {filteredQuestions.map((item, index) => (
          <div key={item.question}>
            <button type="button" aria-expanded={opened === index} onClick={() => setOpened(opened === index ? null : index)} className="flex min-h-14 w-full items-center gap-3 py-3 text-left">
              <span className="flex-1 text-body font-semibold text-ink">{item.question}</span>
              <ChevronDown size={18} className={`shrink-0 text-primary transition-transform ${opened === index ? 'rotate-180' : ''}`} />
            </button>
            {opened === index && <p className="pb-4 pr-6 text-label leading-relaxed text-ink-soft">{item.answer}</p>}
          </div>
        ))}
      </div>
      <Link to="/carte" className="frost-card flex items-center gap-3 rounded-panel p-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/12 text-primary"><CircleHelp size={21} /></span>
        <span className="flex-1"><span className="block text-body font-bold text-ink">Explorer la carte de l’aéroport</span><span className="text-small text-ink-soft">Retrouver les portes et services</span></span>
        <ChevronRight size={19} />
      </Link>
      <div className="frost-card rounded-panel p-4 text-label text-ink-soft">
        <div className="flex items-center gap-2 font-bold text-ink"><Info size={17} /> Besoin d’aide sur place ?</div>
        <p className="mt-2">Adressez-vous à un comptoir d’information ou à votre compagnie aérienne dans le terminal.</p>
        <div className="mt-4 border-t border-ink/10 pt-4">
          <p className="font-bold text-ink">Assistance téléphonique</p>
          {supportPhone ? <a href={`tel:${supportTel}`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary/10 px-4 font-bold text-primary"><Phone size={17} />Appeler {supportPhone}</a> : <p className="mt-1">Numéro à configurer dans <code>VITE_SUPPORT_PHONE</code>.</p>}
        </div>
      </div>
    </div>
  )
}

function AboutSection() {
  // Settings section: about
  return (
    <div className="frost-card rounded-panel p-5 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/12 text-primary"><Info size={30} /></span>
      <h2 className="mt-4 text-value font-bold text-ink">Airport Manager</h2>
      <p className="mt-1 text-label text-ink-soft">Votre compagnon de voyage à l’aéroport Mohammed V de Casablanca.</p>
      <div className="mt-5 rounded-2xl bg-white/45 p-4 text-left text-label text-ink-soft">
        <p><strong className="text-ink">Aéroport :</strong> Mohammed V (CMN)</p>
        <p className="mt-2"><strong className="text-ink">Fonctions :</strong> vols, carte, services et assistance passager</p>
      </div>
    </div>
  )
}

function SectionContent({ section, profile, profileError, onSaved, onRead, onDeleted }: { section: SectionKey; profile: Profile | undefined; profileError: string | undefined; onSaved: () => void; onRead: () => void; onDeleted: () => void }) {
  // Shows the selected settings section
  if (section === 'information') {
    if (profileError) return <ErrorCard message={profileError} onRetry={onSaved} className="rounded-panel" />
    if (!profile) return <Skeleton className="h-96 rounded-panel" />
    return <ProfileSection profile={profile} onSaved={onSaved} onDeleted={onDeleted} />
  }
  if (section === 'preferences') return <PreferencesSection />
  if (section === 'notifications') return <NotificationsSection onRead={onRead} />
  if (section === 'help') return <HelpSection />
  return <AboutSection />
}

export default function Settings() {
  // Settings page
  const { logout } = useAuth()
  const [open, setOpen] = useState<Item | null>(null)
  const profile = useApi(getProfile, [])
  const notifications = useApi(getNotifications, [])
  const demoMembership = useDemoMembership(profile.data?.id ?? null)
  const unread = notifications.data?.filter((item) => !item.isRead).length ?? 0
  const selected = open

  if (selected) {
    return (
      <div className="px-5 pb-5">
        <PageHeader title={selected.label} left={<button type="button" aria-label="Retour" onClick={() => setOpen(null)} className="round-glass"><ArrowLeft size={22} /></button>} />
        <div className="mt-5">
          <SectionContent section={selected.key} profile={profile.data} profileError={profile.error?.message} onSaved={profile.reload} onRead={notifications.reload} onDeleted={logout} />
        </div>
      </div>
    )
  }

  const p = profile.data
  return (
    <div className="px-5 pb-5">
      <PageHeader title="Paramètres" />
      {profile.loading && <Skeleton className="mt-5 h-16 rounded-full" />}
      {profile.error && <ErrorCard message={profile.error.message} onRetry={profile.reload} className="mt-5" />}
      {p && (
        <button type="button" onClick={() => setOpen(items[0])} className="mt-5 flex w-full items-center gap-4 text-left text-white">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-nav-to text-greeting font-bold shadow-nav-glow ring-2 ring-white/50">{p.firstName.charAt(0)}</span>
          <span className="min-w-0 flex-1"><span className="block text-dest font-bold">{p.firstName} {p.lastName}</span><span className="block truncate text-label text-white/80">{p.email}</span></span>
          <span className="round-glass"><Pencil size={18} /></span>
        </button>
      )}
      {p && <div className="mt-4"><PremiumBanner title="Premium (démo)" subtitle={demoMembership ? 'Simulation locale · aucun avantage réel' : 'Aperçu sans abonnement réel'} /></div>}
      <div className="frost-card mt-4 divide-y divide-ink/8 rounded-panel">
        {items.map((item) => (
          <button key={item.key} type="button" onClick={() => setOpen(item)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70"><item.icon size={20} strokeWidth={2} /></span>
            <span className="flex-1 text-strong font-semibold">{item.label}</span>
            {item.notifications && unread > 0 ? <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-danger px-1.5 text-small font-bold text-white">{unread}</span> : <ChevronRight size={20} strokeWidth={2.25} />}
          </button>
        ))}
      </div>
      <button type="button" onClick={logout} className="glass-light mt-4 flex h-14 w-full items-center gap-3 rounded-3xl px-4 text-left font-bold text-rose-700 [--glass-light-bg:rgba(255,120,150,0.3)]">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70"><LogOut size={20} strokeWidth={2} /></span>
        <span className="flex-1 text-strong">Se déconnecter</span><ArrowRight size={20} strokeWidth={2.25} />
      </button>
      <Link to="/confidentialite" className="mt-4 flex min-h-11 items-center justify-center text-small font-semibold text-white underline underline-offset-4">Confidentialité et données personnelles</Link>
    </div>
  )
}
