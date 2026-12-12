import type {
  AccountDataExport,
  AdminAlert,
  AdminAlertResult,
  AdminAircraft,
  AdminGate,
  AdminFlightChange,
  AdminStats,
  AdminTerminal,
  AdminUser,
  Airline,
  AircraftModel,
  BaggageOverview,
  Booking,
  BookingTab,
  Direction,
  FavoriteState,
  FlightDetail,
  FlightPage,
  FlightStatus,
  Location,
  LocationDetail,
  LocationType,
  Notification,
  Offer,
  Profile,
  Route,
  SavedState,
  SearchResult,
  ShopCategory,
  TokenResponse,
  User,
} from '../types'

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const LEGACY_TOKEN_KEY = 'cmn.token'

function clearLegacyToken() {
  // Removes an old login token
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // Storage may be unavailable; the server session is an HttpOnly cookie.
  }
}

clearLegacyToken()

/** Error carrying the French message sent by the server. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let unauthorizedHandler: (() => void) | null = null
/** Called when an authenticated request gets a 401 (expired or invalid session). */
export function onUnauthorized(handler: (() => void) | null) {
  // Sets what to do when the server says we're not logged in
  unauthorizedHandler = handler
}

type Query = Record<string, string | number | null | undefined>

const FALLBACK: Record<number, string> = {
  0: 'Impossible de joindre le serveur. Vérifiez que l’API est démarrée.',
  401: 'Authentification requise.',
  403: 'Accès refusé.',
  404: 'Ressource introuvable.',
  422: 'Données invalides.',
  503: 'Service momentanément indisponible. Réessayez plus tard.',
}

function messageFrom(body: unknown, status: number): string {
  // Gets the error message from the server's answer
  if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') return body.detail
  return FALLBACK[status] ?? 'Une erreur est survenue. Réessayez.'
}

async function send(path: string, init: { method?: string; body?: unknown; query?: Query } = {}): Promise<unknown> {
  // Sends a request to the backend (adds the token, handles errors)
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(init.query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const url = `${BASE_URL}${path}${params.size ? `?${params}` : ''}`
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(url, { method: init.method ?? 'GET', headers, credentials: 'include', body: init.body === undefined ? undefined : JSON.stringify(init.body) })
  } catch {
    throw new ApiError(0, FALLBACK[0])
  }
  const text = res.status === 204 ? '' : await res.text()
  let body: unknown = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
      unauthorizedHandler?.()
    }
    throw new ApiError(res.status, messageFrom(body, res.status))
  }
  return body
}

/** Typed JSON request. The backend schema is the contract, so the cast is the single trust boundary. */
async function get<T>(path: string, query?: Query): Promise<T> {
  // Sends a GET request (read data)
  return (await send(path, { query })) as T
}
async function write<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown): Promise<T> {
  // Sends a POST/PUT/PATCH request (create or change data)
  return (await send(path, { method, body: body ?? {} })) as T
}
async function remove(path: string, body?: unknown): Promise<void> {
  // Sends a DELETE request (remove data)
  await send(path, { method: 'DELETE', body })
}

// ---- auth
// Logs in with email and password
export const login = (email: string, password: string) => write<TokenResponse>('POST', '/auth/login', { email, password })
// Creates a new account
export const register = (body: { email: string; password: string; firstName: string; lastName: string; phone?: string }) =>
  write<TokenResponse>('POST', '/auth/register', body)
// Logs the user out
export const logout = () => write<void>('POST', '/auth/logout')
// Gets the logged-in user
export const getCurrentUser = () => get<User>('/auth/me')
// Changes the password
export const changePassword = (currentPassword: string, newPassword: string) =>
  write<void>('POST', '/auth/change-password', { currentPassword, newPassword })

// ---- me
// Gets the user's profile
export const getProfile = () => get<Profile>('/me')
// Gets the user's next flight
export const getNextFlight = () => get<Booking>('/me/next-flight')
// Gets the user's bookings (upcoming, past or cancelled)
export const getBookings = (status: BookingTab) => get<Booking[]>('/me/bookings', { status })
// Gets the user's baggage
export const getBaggage = () => get<BaggageOverview>('/me/baggage')
// Gets the user's notifications
export const getNotifications = () => get<Notification[]>('/me/notifications')
// Marks a notification as read
export const readNotification = (id: number) => write<Notification>('PATCH', `/me/notifications/${id}/read`)
// Updates the profile
export const updateProfile = (body: { firstName?: string; lastName?: string; phone?: string | null; nationality?: string | null }) =>
  write<Profile>('PUT', '/me', body)
// Gets a copy of the user's data
export const getAccountDataExport = () => get<AccountDataExport>('/me/data-export')
// Deletes the account
export const deleteAccount = (currentPassword: string) => remove('/me', { currentPassword })
// Checks if a flight is in favorites
export const getFavorite = (flightId: number) => get<FavoriteState>(`/me/favorites/${flightId}`)
// Adds a flight to favorites
export const addFavorite = (flightId: number) => write<FavoriteState>('POST', `/me/favorites/${flightId}`)
// Removes a flight from favorites
export const removeFavorite = (flightId: number) => remove(`/me/favorites/${flightId}`)
// Gets the user's saved places
export const getSavedLocations = () => get<Location[]>('/me/saved-locations')
// Saves a place
export const saveLocation = (locationId: number) => write<SavedState>('POST', `/me/saved-locations/${locationId}`)
// Removes a saved place
export const unsaveLocation = (locationId: number) => remove(`/me/saved-locations/${locationId}`)

// ---- flights and places
export interface FlightQuery {
  direction?: Direction
  status?: FlightStatus
  date?: string
  origin?: string
  destination?: string
  q?: string
  page?: number
  pageSize?: number
}
// Gets the list of flights (with filters)
export const getFlights = (query: FlightQuery = {}) => get<FlightPage>('/flights', { ...query })
// Gets the details of one flight
export const getFlight = (id: number) => get<FlightDetail>(`/flights/${id}`)
// Gets the places of the airport (with filters)
export const getLocations = (query: { type?: LocationType; level?: number; q?: string } = {}) => get<Location[]>('/locations', query)
// Gets the details of one place
export const getLocation = (id: number) => get<LocationDetail>(`/locations/${id}`)
// Gets the shops (optionally by category)
export const getShops = (category?: ShopCategory) => get<Location[]>('/shops', { category })
// Searches flights and places
export const search = (q: string) => get<SearchResult>('/search', { q })
// Gets the travel offers
export const getOffers = () => get<Offer[]>('/offers')
// Gets the walking route to a place
export const getRoute = (toLocationId: number, fromNodeId?: number) => get<Route>('/navigation/route', { toLocationId, fromNodeId })

// ---- admin
// Gets the admin dashboard stats
export const getAdminStats = () => get<AdminStats>('/admin/stats')
// Gets the airlines (admin)
export const getAdminAirlines = () => get<Airline[]>('/admin/airlines')
// Gets the aircraft (admin)
export const getAdminAircraft = () => get<AdminAircraft[]>('/admin/aircraft')
// Gets the aircraft models (admin)
export const getAdminAircraftModels = () => get<AircraftModel[]>('/admin/aircraft-models')
// Creates or updates an aircraft (admin)
export const saveAdminAircraft = (body: { registration: string; modelId: number; airlineId: number }, id?: number) =>
  write<AdminAircraft>(id === undefined ? 'POST' : 'PUT', `/admin/aircraft${id === undefined ? '' : `/${id}`}`, body)
// Deletes an aircraft (admin)
export const deleteAdminAircraft = (id: number) => remove(`/admin/aircraft/${id}`)
// Gets the gates (admin)
export const getAdminGates = () => get<AdminGate[]>('/admin/gates')
// Creates or updates a gate (admin)
export const saveAdminGate = (body: { gateCode: string; locationId: number }, id?: number) =>
  write<AdminGate>(id === undefined ? 'POST' : 'PUT', `/admin/gates${id === undefined ? '' : `/${id}`}`, body)
// Deletes a gate (admin)
export const deleteAdminGate = (id: number) => remove(`/admin/gates/${id}`)
// Gets the terminals (admin)
export const getAdminTerminals = () => get<AdminTerminal[]>('/admin/terminals')
// Creates or updates a terminal (admin)
export const saveAdminTerminal = (body: { name: string; terminalCode: string }, id?: number) =>
  write<AdminTerminal>(id === undefined ? 'POST' : 'PUT', `/admin/terminals${id === undefined ? '' : `/${id}`}`, body)
// Deletes a terminal (admin)
export const deleteAdminTerminal = (id: number) => remove(`/admin/terminals/${id}`)
// Gets the users (admin)
export const getAdminUsers = () => get<AdminUser[]>('/admin/users')
// Updates a flight (admin)
export const updateAdminFlight = (id: number, body: { status?: FlightStatus; gateId?: number | null }) =>
  write<unknown>('PUT', `/admin/flights/${id}`, body)
// Gets the flight change history (admin)
export const getAdminFlightChanges = (limit = 50) => get<AdminFlightChange[]>('/admin/flight-changes', { limit })
// Sends an alert (admin)
export const sendAdminAlert = (title: string, message: string) =>
  write<AdminAlertResult>('POST', '/admin/alerts', { title, message })
// Gets the alerts sent (admin)
export const getAdminAlerts = (limit = 50) => get<AdminAlert[]>('/admin/alerts', { limit })
// Closes an alert (admin)
export const closeAdminAlert = (id: number) => write<AdminAlert>('PATCH', `/admin/alerts/${id}/close`, {})
