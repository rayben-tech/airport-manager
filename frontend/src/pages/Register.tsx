import { Lock, Mail, Phone, Plane, UserRound } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { LanguageSelect, useTranslation } from '../lib/i18n'

export default function Register() {
  // Sign-up page
  const { t } = useTranslation()
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={user.userRole === 'admin' ? '/admin' : (from ?? '/')} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    // Sends the form
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError(t('Les mots de passe ne correspondent pas.'))
      return
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(t('Le mot de passe ne peut pas dépasser 72 octets.'))
      return
    }
    setSubmitting(true)
    try {
      const created = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
      })
      navigate(created.userRole === 'admin' ? '/admin' : (from ?? '/'), { replace: true })
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t('Inscription impossible. Réessayez.'))
      setSubmitting(false)
    }
  }

  const field = 'frost-field h-[52px] w-full'
  return (
    <main className="flex min-h-full flex-col justify-center px-5 py-8">
      <LanguageSelect className="mb-4 justify-end" />
      <form onSubmit={(event) => void submit(event)} className="frost-card rounded-panel px-5 pb-6 pt-7">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-btn-from to-nav-to text-white shadow-nav-glow ring-4 ring-white/60"><Plane size={30} fill="currentColor" /></div>
        <h1 className="mt-4 text-center text-heading font-bold text-ink">{t('Créer un compte passager')}</h1>
        <p className="mt-1 text-center text-label text-ink-soft">{t('Créez votre compte pour retrouver vos réservations et vos bagages.')}</p>

        <label className={`${field} mt-5`}><UserRound size={19} className="shrink-0 text-ink-soft" /><input required autoComplete="given-name" maxLength={60} value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder={t('Prénom')} aria-label={t('Prénom')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <label className={`${field} mt-3`}><UserRound size={19} className="shrink-0 text-ink-soft" /><input required autoComplete="family-name" maxLength={60} value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder={t('Nom')} aria-label={t('Nom')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <label className={`${field} mt-3`}><Mail size={19} className="shrink-0 text-ink-soft" /><input required type="email" autoComplete="email" maxLength={190} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('Email')} aria-label={t('Email')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <label className={`${field} mt-3`}><Phone size={19} className="shrink-0 text-ink-soft" /><input type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={`${t('Téléphone')} (${t('facultatif')})`} aria-label={t('Téléphone')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <label className={`${field} mt-3`}><Lock size={19} className="shrink-0 text-ink-soft" /><input required type="password" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t('Mot de passe (8 caractères minimum)')} aria-label={t('Mot de passe (8 caractères minimum)')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <label className={`${field} mt-3`}><Lock size={19} className="shrink-0 text-ink-soft" /><input required type="password" autoComplete="new-password" minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder={t('Confirmer le mot de passe')} aria-label={t('Confirmer le mot de passe')} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-soft" /></label>
        <p className="mt-2 text-small text-ink-soft">{t('Minimum 8 caractères. Ne réutilisez pas un mot de passe important.')}</p>
        {error && <p role="alert" className="mt-3 rounded-chip bg-danger/12 px-3 py-2 text-label font-semibold text-red-700">{error}</p>}
        <button type="submit" disabled={submitting || !firstName.trim() || !lastName.trim() || !email || !password || !confirmPassword} className="btn-cta mt-5 disabled:opacity-60">
          {submitting ? t('Création du compte…') : t('Créer mon compte')}
        </button>
        <p className="mt-4 text-center text-small text-ink-soft">{t('Vous avez déjà un compte ?')} <Link to="/login" state={location.state} className="font-bold text-primary underline underline-offset-2">{t('Se connecter')}</Link></p>
        <Link to="/confidentialite" className="mt-3 flex min-h-11 items-center justify-center text-small font-semibold text-primary underline underline-offset-4">{t('Confidentialité et données personnelles')}</Link>
      </form>
    </main>
  )
}
