import { ChevronRight, Crown } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Same look as the banner on /profil. */
export default function PremiumBanner({ subtitle, title = 'Voyageur Premium' }: { subtitle: string; title?: string }) {
  // Banner advertising the premium offer
  return (
    <Link to="/premium" aria-label={`${title} — ${subtitle}`} className="premium flex h-16 items-center gap-3 rounded-3xl border border-white/30 px-4 text-left text-white shadow-nav-glow transition-transform active:scale-[0.99]">
      <Crown size={32} className="stroke-amber-500 text-gold" fill="currentColor" strokeWidth={1.5} />
      <div className="flex-1">
        <p className="text-value font-bold leading-tight">{title}</p>
        <p className="text-small text-white/80">{subtitle}</p>
      </div>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
        <ChevronRight size={18} />
      </span>
    </Link>
  )
}
