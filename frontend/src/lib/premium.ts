import { useEffect, useState } from 'react'

const STORAGE_KEY = 'cmn.demo-premium-membership'
const CHANGE_EVENT = 'cmn-demo-premium-change'

export type DemoPlanId = 'monthly' | 'annual' | 'lifetime'

export interface DemoMembership {
  planId: DemoPlanId
  activatedAt: string
  expiresAt: string | null
}

function storageKey(userId: number | null) {
  return userId === null ? null : `${STORAGE_KEY}:${userId}`
}

function readMembership(userId: number | null): DemoMembership | null {
  const key = storageKey(userId)
  if (!key) return null
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return null
    const value = raw as Record<string, unknown>
    if (value.planId !== 'monthly' && value.planId !== 'annual' && value.planId !== 'lifetime') return null
    if (typeof value.activatedAt !== 'string') return null
    if (value.expiresAt !== null && typeof value.expiresAt !== 'string') return null
    if (value.expiresAt && Date.parse(value.expiresAt) <= Date.now()) return null
    return { planId: value.planId, activatedAt: value.activatedAt, expiresAt: value.expiresAt }
  } catch {
    return null
  }
}

function notifyMembershipChange() {
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function activateDemoMembership(userId: number, planId: DemoPlanId): DemoMembership {
  const activatedAt = new Date()
  const expiresAt = planId === 'lifetime'
    ? null
    : new Date(activatedAt.getTime() + (planId === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000).toISOString()
  const membership = { planId, activatedAt: activatedAt.toISOString(), expiresAt }
  localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(membership))
  notifyMembershipChange()
  return membership
}

export function cancelDemoMembership(userId: number) {
  localStorage.removeItem(`${STORAGE_KEY}:${userId}`)
  notifyMembershipChange()
}

export function useDemoMembership(userId: number | null) {
  const [, setRevision] = useState(0)

  useEffect(() => {
    const refresh = () => setRevision((revision) => revision + 1)
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  return readMembership(userId)
}
