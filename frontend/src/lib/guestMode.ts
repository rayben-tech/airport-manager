const GUEST_MODE_KEY = 'airport-manager-guest-session'

export function isGuestMode() {
  // Checks if the user is browsing as a guest
  try { return sessionStorage.getItem(GUEST_MODE_KEY) === 'true' } catch { return false }
}

export function enterGuestMode() {
  // Starts guest mode
  try { sessionStorage.setItem(GUEST_MODE_KEY, 'true') } catch { /* This tab can still continue without an account. */ }
}

export function leaveGuestMode() {
  // Leaves guest mode
  try { sessionStorage.removeItem(GUEST_MODE_KEY) } catch { /* The authenticated server session takes precedence. */ }
}
