import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { supportPhone, supportTel } from '../lib/support'

const privacy = {
  controller: import.meta.env.VITE_PRIVACY_CONTROLLER_NAME?.trim() ?? '',
  contact: import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim() ?? '',
  purposes: import.meta.env.VITE_PRIVACY_PURPOSES?.trim() ?? '',
  basis: import.meta.env.VITE_PRIVACY_LEGAL_BASIS?.trim() ?? '',
  recipients: import.meta.env.VITE_PRIVACY_RECIPIENTS?.trim() ?? '',
  hosting: import.meta.env.VITE_PRIVACY_HOSTING_LOCATION?.trim() ?? '',
  retention: import.meta.env.VITE_PRIVACY_RETENTION?.trim() ?? '',
  transfers: import.meta.env.VITE_PRIVACY_TRANSFERS?.trim() ?? '',
  cndp: import.meta.env.VITE_PRIVACY_CNDP_REFERENCE?.trim() ?? '',
  updated: import.meta.env.VITE_PRIVACY_EFFECTIVE_DATE?.trim() ?? '',
}

const complete = Object.values(privacy).every(Boolean)

function Section({ title, children }: { title: string; children: ReactNode }) {
  // A titled block of text
  return (
    <section className="frost-card rounded-panel p-4">
      <h2 className="text-value font-bold text-ink">{title}</h2>
      <div className="mt-2 space-y-2 text-label leading-relaxed text-ink-soft">{children}</div>
    </section>
  )
}

export default function PrivacyNotice() {
  // Privacy notice page
  return (
    <main className="px-5 pb-8">
      <PageHeader title="Confidentialité" />
      {import.meta.env.DEV && !complete && (
        <p role="status" className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/95 p-4 text-label text-amber-950">
          Brouillon de démonstration : faites confirmer les informations sur le responsable, l’hébergement, les transferts et la CNDP avant toute mise en ligne ou collecte réelle.
        </p>
      )}

      <div className="mt-4 space-y-3">
        <p className="px-1 text-label leading-relaxed text-white/90">Cette notice décrit les données que l’application est conçue pour traiter. Vérifiez qu’elle correspond à votre exploitation réelle.</p>

        <Section title="Responsable du traitement">
          <p><strong className="text-ink">Responsable :</strong> {privacy.controller || 'À compléter avant publication'}</p>
          <p><strong className="text-ink">Contact confidentialité :</strong> {privacy.contact || 'À compléter avant publication'}</p>
          <p><strong className="text-ink">Mise à jour :</strong> {privacy.updated || 'À compléter avant publication'}</p>
        </Section>

        <Section title="Données et utilisation">
          <p>Le compte comprend le prénom, le nom et l’adresse e-mail. Le mot de passe est stocké sous forme de hash bcrypt et n’est jamais inclus dans l’export.</p>
          <p>Le profil passager peut comprendre un numéro de téléphone et une nationalité, tous deux facultatifs.</p>
          <p>Selon les fonctions utilisées, l’application associe au compte des réservations, sièges, références de billet, informations de bagage, vols favoris, lieux enregistrés et notifications.</p>
          <p>La session de connexion est conservée dans un cookie HttpOnly. Les préférences d’alertes sont enregistrées dans le stockage local de ce navigateur.</p>
          <p><strong className="text-ink">Finalités :</strong> {privacy.purposes || 'À définir et confirmer avant publication'}</p>
          <p><strong className="text-ink">Base juridique définie par le responsable :</strong> {privacy.basis || 'À confirmer avec un conseil compétent avant publication'}</p>
        </Section>

        <Section title="Destinataires et hébergement">
          <p><strong className="text-ink">Prestataires et destinataires :</strong> {privacy.recipients || 'À compléter avant publication'}</p>
          <p><strong className="text-ink">Hébergement et pays de stockage :</strong> {privacy.hosting || 'À compléter avant publication'}</p>
          <p><strong className="text-ink">Transferts hors du Maroc :</strong> {privacy.transfers || 'À évaluer et documenter avant publication'}</p>
          <p><strong className="text-ink">Durées de conservation :</strong> {privacy.retention || 'À définir avant publication'}</p>
        </Section>

        <Section title="Assistance téléphonique">
          {supportPhone ? <p>Pour un problème avec l’application, appelez le <a href={`tel:${supportTel}`} className="font-bold text-primary underline underline-offset-2">{supportPhone}</a>.</p> : <p>Le numéro d’assistance reste à configurer avant publication.</p>}
        </Section>

        <Section title="Conservation et suppression du compte">
          <p>Dans cette démo, aucune purge automatique selon une durée n’est configurée : les données liées au compte restent dans la base de démonstration jusqu’à la suppression du compte ou au nettoyage de la base par son opérateur.</p>
          <p>La suppression est disponible dans Paramètres → Mes informations. Après confirmation du mot de passe, les données associées au compte, dont le profil, les réservations et bagages, les favoris, les lieux enregistrés et les notifications, sont supprimées de la base active.</p>
          <p>Les alertes générales et le journal opérationnel des changements de vols sont conservés comme historique partagé; le lien vers le compte qui les a créés est retiré. Les exports déjà téléchargés ne peuvent pas être effacés par l’application.</p>
          <p>Ce comportement décrit uniquement la démo. Avant un déploiement, définissez et configurez les durées applicables pour chaque finalité et chaque catégorie de données.</p>
        </Section>

        <Section title="Vos demandes et vos droits">
          <p>Vous pouvez contacter le responsable à l’adresse indiquée ci-dessus pour demander l’accès à vos données, leur rectification et exercer les droits prévus par la loi applicable.</p>
          <p>L’export est disponible dans Paramètres → Mes informations. Il contient les données de compte, le profil, les réservations, les bagages, les favoris, les lieux enregistrés, les notifications et les préférences locales.</p>
          <p><strong className="text-ink">Référence de déclaration ou autorisation CNDP (à confirmer) :</strong> {privacy.cndp || 'À compléter après vérification de la procédure applicable'}</p>
          <a href="https://www.cndp.ma/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">Consulter la CNDP</a>
        </Section>

        <p className="rounded-2xl bg-white/15 p-4 text-small leading-relaxed text-white/90">Cette application contient des fonctions et des données de démonstration. N’y saisissez pas de données réelles tant que le responsable, les finalités, les durées, les prestataires, les transferts et les formalités applicables n’ont pas été confirmés.</p>
        <Link to="/login" className="flex min-h-11 items-center justify-center rounded-full border border-white/50 bg-white/10 text-label font-bold text-white">Retour à la connexion</Link>
      </div>
    </main>
  )
}
