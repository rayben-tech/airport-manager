import type { ComponentPropsWithoutRef } from 'react'

/** Frosted white card with dark text (shared passenger style). */
export default function GlassCard({ className = '', ...props }: ComponentPropsWithoutRef<'div'>) {
  // A card with a frosted-glass look, used as a container
  return <div className={`frost-card p-4 ${className}`} {...props} />
}
