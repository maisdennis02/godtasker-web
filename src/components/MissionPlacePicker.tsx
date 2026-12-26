import { useEffect, useRef, useState } from 'react'
import { MissionMap } from './MissionMap'
import { searchPlaces } from '../lib/missions'
import type { MissionIcon, PlaceResult } from '../lib/missions'
import type { MT } from '../i18n/missions'

export type Place = { lat: number; lng: number; label: string }

// Inline "where is the mission?" panel: search an address (OpenStreetMap's
// Nominatim) or tap the map, then name the place. If the search service is
// down, tapping the map still works.
export function MissionPlacePicker({
  initial,
  initialQuery = '',
  icon,
  t,
  locale,
  onDone,
  onCancel,
}: {
  initial: Place | null
  // A place the user said (fill with AI): searched as soon as the panel opens.
  initialQuery?: string
  icon: MissionIcon
  t: MT
  locale: string
  onDone: (place: Place) => void
  onCancel: () => void
}) {
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    initial ? { lat: initial.lat, lng: initial.lng } : null
  )
  const [label, setLabel] = useState(initial?.label ?? '')
  const [query, setQuery] = useState(initial ? '' : initialQuery)
  const [results, setResults] = useState<PlaceResult[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number } | null>(
    initial ? { lat: initial.lat, lng: initial.lng, zoom: 16 } : null
  )

  // Not a <form>: this panel lives inside the board's form, and nested forms
  // submit the outer one.
  async function onSearch() {
    const q = query.trim()
    if (q.length < 3 || searching) return
    setSearching(true)
    setMessage(null)
    try {
      const rows = await searchPlaces(q, locale, pin)
      setResults(rows)
      if (rows.length === 0) setMessage(t('placeNoResults'))
    } catch {
      setResults(null)
      setMessage(t('placeSearchFailed'))
    } finally {
      setSearching(false)
    }
  }

  const searchedInitial = useRef(false)
  useEffect(() => {
    if (searchedInitial.current || initial || initialQuery.trim().length < 3) return
    searchedInitial.current = true
    void onSearch()
    // Once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function choose(r: PlaceResult) {
    setPin({ lat: r.lat, lng: r.lng })
    setFocus({ lat: r.lat, lng: r.lng, zoom: 17 })
    if (!label.trim()) setLabel(r.name.slice(0, 200))
    setResults(null)
    setMessage(null)
  }

  function useMine() {
    if (!navigator.geolocation) return setMessage(t('locationDenied'))
    navigator.geolocation.getCurrentPosition(
      pos => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setPin(p)
        setFocus({ ...p, zoom: 17 })
        setMessage(null)
      },
      () => setMessage(t('locationDenied')),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div className="mt-3 rounded-xl border border-indigo-500/30 bg-slate-950/60 p-3">
      <p className="text-sm font-semibold text-white">{t('placeTitle')}</p>
      <p className="mt-0.5 text-xs text-slate-400">{t('placeHint')}</p>

      <div className="mt-3 flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onSearch()
            }
          }}
          enterKeyHint="search"
          placeholder={t('placeSearchPlaceholder')}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white sm:text-sm placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={onSearch}
          disabled={searching || query.trim().length < 3}
          className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:opacity-50"
        >
          {searching ? t('placeSearching') : t('placeSearch')}
        </button>
      </div>

      {results && results.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-800 overflow-hidden rounded-lg border border-slate-800">
          {results.map(r => (
            <li key={`${r.lat},${r.lng}`}>
              <button
                type="button"
                onClick={() => choose(r)}
                className="block w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
              >
                <span className="font-medium text-white">{r.name}</span>
                <span className="block truncate text-xs text-slate-500">{r.full}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {message && <p className="mt-2 text-xs text-amber-300">{message}</p>}

      <MissionMap
        className="mt-3 h-64"
        pins={pin ? [{ id: 'pick', ...pin, icon }] : []}
        onPick={(lat, lng) => {
          setPin({ lat, lng })
          setMessage(null)
        }}
        focus={focus}
      />
      <button
        type="button"
        onClick={useMine}
        className="mt-2 text-xs font-medium text-indigo-300 hover:text-indigo-200"
      >
        📍 {t('placeUseMine')}
      </button>

      <label className="mt-3 block text-xs font-medium text-slate-400">
        {t('placeLabel')}
        <input
          value={label}
          onChange={e => setLabel(e.target.value)}
          maxLength={200}
          placeholder={t('placeLabelPlaceholder')}
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white sm:text-sm placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
      </label>

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          onClick={() =>
            pin ? onDone({ ...pin, label: label.trim() }) : setMessage(t('placeNeedPin'))
          }
          className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          {t('placeConfirm')}
        </button>
      </div>
    </div>
  )
}
