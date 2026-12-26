import { API_URL } from './api'
import type { MT } from '../i18n/missions'

// Missions by link: types, API calls, the creator's saved boards and helpers.
// No auth: the board token is in the URL; the owner token travels in the
// X-Owner-Token header and lives in localStorage (and in the #k= fragment of
// the follow link, which never reaches any server).

export const MISSION_ICONS = {
  errand: '📌',
  shopping: '🛒',
  food: '☕',
  delivery: '📦',
  home: '🏠',
  repair: '🔧',
  car: '🚗',
  pet: '🐾',
  gift: '🎁',
  study: '📚',
  work: '💼',
  health: '💊',
  other: '⭐',
} as const

export type MissionIcon = keyof typeof MISSION_ICONS

export const MAX_MISSIONS = 10
export const POINT_CHOICES = [0, 1, 2, 3, 5, 10] as const

export type Mission = {
  id: string
  title: string
  note: string | null
  icon: MissionIcon
  points: number
  location_lat: number | null
  location_lng: number | null
  location_label: string | null
  done_at: string | null
  done_note: string | null
}

export type Board = {
  token: string
  sender_name: string
  recipient_name: string | null
  missions: Mission[]
  done_count: number
  points_earned: number
  expires_at: string
  created_at: string
  updated_at: string
  is_owner?: boolean
}

// What the form sends (id only for missions that already exist).
export type MissionInput = {
  id?: string
  title: string
  note: string
  icon: MissionIcon
  points: number
  location_lat: number | null
  location_lng: number | null
  location_label: string | null
}

export type BoardInput = {
  sender_name: string
  recipient_name: string
  missions: MissionInput[]
}

// What POST /missions/draft answers: missions read from one message. `place`
// is the place as the user said it; the form offers it as a map search.
export type MissionDraft = {
  title: string
  note: string | null
  icon: MissionIcon
  points: number
  place: string | null
}

export type MissionDraftResponse = {
  sender_name: string | null
  recipient_name: string | null
  missions: MissionDraft[]
  notes: string[]
}

export class MissionApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function call<T>(
  path: string,
  { method = 'GET', body, ownerToken }: { method?: string; body?: unknown; ownerToken?: string | null } = {}
): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (ownerToken) headers['X-Owner-Token'] = ownerToken
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new MissionApiError(res.status, data?.error ?? `HTTP ${res.status}`)
  return data as T
}

export const missionsApi = {
  create: (input: BoardInput) =>
    call<{ owner_token: string; board: Board }>('/missions', { method: 'POST', body: input }),
  draft: (text: string) =>
    call<MissionDraftResponse>('/missions/draft', { method: 'POST', body: { text } }),
  get: (token: string, ownerToken?: string | null) =>
    call<Board>(`/missions/${encodeURIComponent(token)}`, { ownerToken }),
  update: (token: string, ownerToken: string, input: BoardInput) =>
    call<Board>(`/missions/${encodeURIComponent(token)}`, { method: 'PUT', body: input, ownerToken }),
  remove: (token: string, ownerToken: string) =>
    call<void>(`/missions/${encodeURIComponent(token)}`, { method: 'DELETE', ownerToken }),
  setDone: (token: string, itemId: string, done: boolean, note?: string, ownerToken?: string | null) =>
    call<Board>(`/missions/${encodeURIComponent(token)}/items/${encodeURIComponent(itemId)}/done`, {
      method: done ? 'PUT' : 'DELETE',
      body: done ? { note: note ?? '' } : undefined,
      ownerToken,
    }),
}

// ─── Boards this browser created ─────────────────────────────────────────────

const OWNED_KEY = 'lalatask.missionBoards'

export type OwnedBoard = {
  token: string
  ownerToken: string
  recipient: string | null
  count: number
  createdAt: string
}

export function listOwnedBoards(): OwnedBoard[] {
  try {
    const raw = JSON.parse(localStorage.getItem(OWNED_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter(b => b && typeof b.token === 'string') : []
  } catch {
    return []
  }
}

export function saveOwnedBoard(board: OwnedBoard) {
  const rest = listOwnedBoards().filter(b => b.token !== board.token)
  localStorage.setItem(OWNED_KEY, JSON.stringify([board, ...rest].slice(0, 30)))
}

export function forgetOwnedBoard(token: string) {
  localStorage.setItem(
    OWNED_KEY,
    JSON.stringify(listOwnedBoards().filter(b => b.token !== token))
  )
}

export function ownerTokenFor(token: string): string | null {
  return listOwnedBoards().find(b => b.token === token)?.ownerToken ?? null
}

// ─── Links ───────────────────────────────────────────────────────────────────

export function boardUrl(token: string) {
  return `${window.location.origin}/m/${token}`
}

// The follow link carries the owner token in the fragment (#k=…), which the
// browser never sends to a server.
export function ownerUrl(token: string, ownerToken: string) {
  return `${boardUrl(token)}#k=${ownerToken}`
}

// The WhatsApp message that carries the board link.
export function shareMessage(t: MT, board: Board) {
  const n = board.missions.length
  return t('shareText', {
    sender: board.sender_name,
    count: n === 1 ? t('shareCountOne') : t('shareCountMany', { n }),
    url: boardUrl(board.token),
  })
}

export function whatsAppUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export function mapsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
}

// ─── Geography ───────────────────────────────────────────────────────────────

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatDistance(meters: number, locale: string) {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`
  const km = meters / 1000
  return `${km.toLocaleString(locale, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`
}

export type PlaceResult = { lat: number; lng: number; name: string; full: string }

// Address search on OpenStreetMap's Nominatim (free; 1 request a second, no
// autocomplete: we only search when the user presses the button).
export async function searchPlaces(
  query: string,
  locale: string,
  near?: { lat: number; lng: number } | null
): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: query,
    limit: '5',
    'accept-language': locale === 'pt' ? 'pt-BR,pt' : 'en',
  })
  if (near) {
    const d = 0.5
    params.set('viewbox', `${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`)
  }
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`)
  if (!res.ok) throw new Error(`search ${res.status}`)
  const rows = (await res.json()) as { lat: string; lon: string; name?: string; display_name: string }[]
  return rows.map(r => ({
    lat: Number(r.lat),
    lng: Number(r.lon),
    name: r.name || r.display_name.split(',')[0],
    full: r.display_name,
  }))
}
