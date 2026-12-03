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
  if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') return body.detail
  return FALLBACK[status] ?? 'Une erreur est survenue. Réessayez.'
}

async function send(path: string, init: { method?: string; body?: unknown; query?: Query } = {}): Promise<unknown> {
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
  return (await send(path, { query })) as T
}
async function write<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown): Promise<T> {
  return (await send(path, { method, body: body ?? {} })) as T
}
async function remove(path: string, body?: unknown): Promise<void> {
  await send(path, { method: 'DELETE', body })
}

// ---- auth
export const login = (email: string, password: string) => write<TokenResponse>('POST', '/auth/login', { email, password })
export const register = (body: { email: string; password: string; firstName: string; lastName: string; phone?: string }) =>
  write<TokenResponse>('POST', '/auth/register', body)
export const logout = () => write<void>('POST', '/auth/logout')
export const getCurrentUser = () => get<User>('/auth/me')
export const changePassword = (currentPassword: string, newPassword: string) =>
  write<void>('POST', '/auth/change-password', { currentPassword, newPassword })

// ---- me
export const getProfile = () => get<Profile>('/me')
export const getNextFlight = () => get<Booking>('/me/next-flight')
export const getBookings = (status: BookingTab) => get<Booking[]>('/me/bookings', { status })
export const getBaggage = () => get<BaggageOverview>('/me/baggage')
export const getNotifications = () => get<Notification[]>('/me/notifications')
export const readNotification = (id: number) => write<Notification>('PATCH', `/me/notifications/${id}/read`)
export const updateProfile = (body: { firstName?: string; lastName?: string; phone?: string | null; nationality?: string | null }) =>
  write<Profile>('PUT', '/me', body)
export const getAccountDataExport = () => get<AccountDataExport>('/me/data-export')
export const deleteAccount = (currentPassword: string) => remove('/me', { currentPassword })
export const getFavorite = (flightId: number) => get<FavoriteState>(`/me/favorites/${flightId}`)
export const addFavorite = (flightId: number) => write<FavoriteState>('POST', `/me/favorites/${flightId}`)
export const removeFavorite = (flightId: number) => remove(`/me/favorites/${flightId}`)
export const getSavedLocations = () => get<Location[]>('/me/saved-locations')
export const saveLocation = (locationId: number) => write<SavedState>('POST', `/me/saved-locations/${locationId}`)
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
export const getFlights = (query: FlightQuery = {}) => get<FlightPage>('/flights', { ...query })
export const getFlight = (id: number) => get<FlightDetail>(`/flights/${id}`)
export const getLocations = (query: { type?: LocationType; level?: number; q?: string } = {}) => get<Location[]>('/locations', query)
export const getLocation = (id: number) => get<LocationDetail>(`/locations/${id}`)
export const getShops = (category?: ShopCategory) => get<Location[]>('/shops', { category })
export const search = (q: string) => get<SearchResult>('/search', { q })
export const getOffers = () => get<Offer[]>('/offers')
export const getRoute = (toLocationId: number, fromNodeId?: number) => get<Route>('/navigation/route', { toLocationId, fromNodeId })

// ---- admin
export const getAdminStats = () => get<AdminStats>('/admin/stats')
export const getAdminAirlines = () => get<Airline[]>('/admin/airlines')
export const getAdminAircraft = () => get<AdminAircraft[]>('/admin/aircraft')
export const getAdminAircraftModels = () => get<AircraftModel[]>('/admin/aircraft-models')
export const saveAdminAircraft = (body: { registration: string; modelId: number; airlineId: number }, id?: number) =>
  write<AdminAircraft>(id === undefined ? 'POST' : 'PUT', `/admin/aircraft${id === undefined ? '' : `/${id}`}`, body)
export const deleteAdminAircraft = (id: number) => remove(`/admin/aircraft/${id}`)
export const getAdminGates = () => get<AdminGate[]>('/admin/gates')
export const saveAdminGate = (body: { gateCode: string; locationId: number }, id?: number) =>
  write<AdminGate>(id === undefined ? 'POST' : 'PUT', `/admin/gates${id === undefined ? '' : `/${id}`}`, body)
export const deleteAdminGate = (id: number) => remove(`/admin/gates/${id}`)
export const getAdminTerminals = () => get<AdminTerminal[]>('/admin/terminals')
export const saveAdminTerminal = (body: { name: string; terminalCode: string }, id?: number) =>
  write<AdminTerminal>(id === undefined ? 'POST' : 'PUT', `/admin/terminals${id === undefined ? '' : `/${id}`}`, body)
export const deleteAdminTerminal = (id: number) => remove(`/admin/terminals/${id}`)
export const getAdminUsers = () => get<AdminUser[]>('/admin/users')
export const updateAdminFlight = (id: number, body: { status?: FlightStatus; gateId?: number | null }) =>
  write<unknown>('PUT', `/admin/flights/${id}`, body)
export const getAdminFlightChanges = (limit = 50) => get<AdminFlightChange[]>('/admin/flight-changes', { limit })
export const sendAdminAlert = (title: string, message: string) =>
  write<AdminAlertResult>('POST', '/admin/alerts', { title, message })
export const getAdminAlerts = (limit = 50) => get<AdminAlert[]>('/admin/alerts', { limit })
export const closeAdminAlert = (id: number) => write<AdminAlert>('PATCH', `/admin/alerts/${id}/close`, {})
