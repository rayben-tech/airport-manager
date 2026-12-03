const GUEST_MODE_KEY = 'airport-manager-guest-session'

export function isGuestMode() {
  try { return sessionStorage.getItem(GUEST_MODE_KEY) === 'true' } catch { return false }
}

export function enterGuestMode() {
  try { sessionStorage.setItem(GUEST_MODE_KEY, 'true') } catch { /* This tab can still continue without an account. */ }
}

export function leaveGuestMode() {
  try { sessionStorage.removeItem(GUEST_MODE_KEY) } catch { /* The authenticated server session takes precedence. */ }
}
