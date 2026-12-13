import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MISSION_ICONS } from '../lib/missions'
import type { MissionIcon } from '../lib/missions'

// A Leaflet map on OpenStreetMap tiles. Two uses:
//   - board: show every mission as an emoji pin (done ones turn green)
//   - picker: one pin the user drops by tapping (onPick)
// Pins are divIcons, so no marker image files are needed.

export type MapPin = {
  id: string
  lat: number
  lng: number
  icon: MissionIcon
  done?: boolean
  title?: string
  // Position in the mission list (1-based), shown on the pin and on the card.
  n?: number
}

type Props = {
  pins: MapPin[]
  me?: { lat: number; lng: number } | null
  onPick?: (lat: number, lng: number) => void
  onSelect?: (id: string) => void
  // The selected pin is drawn bigger, on top, and the map centers on it.
  selectedId?: string | null
  // Fly here when it changes (search result, "use where I am").
  focus?: { lat: number; lng: number; zoom?: number } | null
  className?: string
}

const BRAZIL: L.LatLngExpression = [-15.8, -47.9]

function pinIcon(pin: MapPin, selected = false) {
  const emoji = MISSION_ICONS[pin.icon] ?? MISSION_ICONS.other
  return L.divIcon({
    className: '',
    html: `<div class="mission-pin${pin.done ? ' is-done' : ''}${selected ? ' is-selected' : ''}"><span>${pin.done ? '✓' : emoji}</span>${
      pin.n ? `<b class="mission-pin-n">${pin.n}</b>` : ''
    }</div>`,
    iconSize: [40, 48],
    iconAnchor: [20, 46],
  })
}

const meIcon = L.divIcon({
  className: '',
  html: '<div class="mission-me"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

export function MissionMap({
  pins,
  me,
  onPick,
  onSelect,
  selectedId = null,
  focus,
  className = '',
}: Props) {
  const el = useRef<HTMLDivElement | null>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const fitted = useRef(false)
  const pickRef = useRef(onPick)
  const selectRef = useRef(onSelect)
  useEffect(() => {
    pickRef.current = onPick
    selectRef.current = onSelect
  })

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView(BRAZIL, 4)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    m.on('click', e => pickRef.current?.(e.latlng.lat, e.latlng.lng))
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    // The map may mount inside a container that is still sizing (modal).
    const t = window.setTimeout(() => m.invalidateSize(), 150)
    return () => {
      window.clearTimeout(t)
      m.remove()
      map.current = null
      layer.current = null
      fitted.current = false
    }
  }, [])

  useEffect(() => {
    const m = map.current
    const group = layer.current
    if (!m || !group) return
    group.clearLayers()
    for (const pin of pins) {
      const selected = pin.id === selectedId
      const marker = L.marker([pin.lat, pin.lng], {
        icon: pinIcon(pin, selected),
        title: pin.title,
        zIndexOffset: selected ? 1000 : 0,
      })
      marker.on('click', () => selectRef.current?.(pin.id))
      marker.addTo(group)
    }
    if (me) L.marker([me.lat, me.lng], { icon: meIcon, interactive: false }).addTo(group)

    // Frame the pins the first time there are any (later updates keep the
    // user's pan/zoom).
    if (!fitted.current && pins.length > 0) {
      fitted.current = true
      const points = pins.map(p => L.latLng(p.lat, p.lng))
      if (me) points.push(L.latLng(me.lat, me.lng))
      if (points.length === 1) m.setView(points[0], 16)
      else m.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 })
    }
  }, [pins, me, selectedId])

  // Center on the selected pin (keeping a closer zoom if the user has one).
  useEffect(() => {
    const m = map.current
    const pin = pins.find(p => p.id === selectedId)
    if (!m || !pin) return
    const zoom = Math.max(m.getZoom(), 16)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) m.setView([pin.lat, pin.lng], zoom)
    else m.flyTo([pin.lat, pin.lng], zoom, { duration: 0.6 })
    // Only when the selection changes, not on every refresh of the pins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  useEffect(() => {
    if (focus && map.current) map.current.setView([focus.lat, focus.lng], focus.zoom ?? 17)
  }, [focus])

  return (
    <div
      ref={el}
      className={`mission-map z-0 overflow-hidden rounded-xl border border-slate-700 ${onPick ? 'cursor-crosshair' : ''} ${className}`}
    />
  )
}
