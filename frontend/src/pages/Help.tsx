import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { HelpSection } from './Settings'

export default function Help() {
  // Help page
  return (
    <main className="px-5 pb-8">
      <PageHeader title="Aide & Support" />
      <div className="mt-5">
        <HelpSection />
      </div>
      <Link to="/carte" className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-white/15 text-label font-bold text-white">
        Retour à la carte
      </Link>
    </main>
  )
}
