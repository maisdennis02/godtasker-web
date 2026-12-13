import { useState } from 'react'
import type { FormEvent } from 'react'
import { MissionPlacePicker } from './MissionPlacePicker'
import { MAX_MISSIONS, MISSION_ICONS, POINT_CHOICES } from '../lib/missions'
import type { BoardInput, MissionIcon, MissionInput } from '../lib/missions'
import type { MT } from '../i18n/missions'

type Draft = MissionInput & { key: string }

let keySeq = 0
const nextKey = () => `m${++keySeq}`

function blankMission(): Draft {
  return {
    key: nextKey(),
    title: '',
    note: '',
    icon: 'errand',
    points: 0,
    location_lat: null,
    location_lng: null,
    location_label: null,
  }
}

const field =
  'w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none'

// The create/edit form for a board. `initial` (edit) keeps mission ids so the
// server preserves their done state.
export function MissionBoardForm({
  t,
  locale,
  initial,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
  showIdeas = false,
}: {
  t: MT
  locale: string
  initial?: BoardInput
  submitLabel: string
  pendingLabel: string
  onSubmit: (input: BoardInput) => Promise<void>
  onCancel?: () => void
  showIdeas?: boolean
}) {
  const [sender, setSender] = useState(initial?.sender_name ?? '')
  const [recipient, setRecipient] = useState(initial?.recipient_name ?? '')
  const [missions, setMissions] = useState<Draft[]>(() =>
    initial?.missions.length
      ? initial.missions.map(m => ({ ...m, note: m.note ?? '', key: nextKey() }))
      : [blankMission()]
  )
  const [picking, setPicking] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const patch = (key: string, change: Partial<Draft>) =>
    setMissions(ms => ms.map(m => (m.key === key ? { ...m, ...change } : m)))

  const ideas = t('ideas')
    .split(';')
    .map(s => {
      const [title, icon] = s.split('|')
      return { title, icon: (icon in MISSION_ICONS ? icon : 'other') as MissionIcon }
    })

  function applyIdea(idea: { title: string; icon: MissionIcon }) {
    setMissions(ms => {
      const emptyIdx = ms.findIndex(m => !m.title.trim())
      if (emptyIdx >= 0) {
        return ms.map((m, i) => (i === emptyIdx ? { ...m, title: idea.title, icon: idea.icon } : m))
      }
      if (ms.length >= MAX_MISSIONS) return ms
      return [...ms, { ...blankMission(), title: idea.title, icon: idea.icon }]
    })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending) return
    setError(null)
    setPending(true)
    try {
      await onSubmit({
        sender_name: sender.trim(),
        recipient_name: recipient.trim(),
        missions: missions
          .filter(m => m.title.trim())
          .map(m => ({
            id: m.id,
            title: m.title.trim(),
            note: m.note.trim(),
            icon: m.icon,
            points: m.points,
            location_lat: m.location_lat,
            location_lng: m.location_lng,
            location_label: m.location_label,
          })),
      })
    } catch (err) {
      const status = (err as { status?: number }).status
      setError(status === 429 ? t('errorRateLimit') : t('errorGeneric'))
    } finally {
      setPending(false)
    }
  }

  const canSubmit = sender.trim() && missions.some(m => m.title.trim())

  return (
    <form
      onSubmit={submit}
      // Enter in a text field must not send the whole board half-written.
      onKeyDown={e => {
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault()
      }}
      className="space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-300">
          {t('yourName')}
          <input
            value={sender}
            onChange={e => setSender(e.target.value)}
            maxLength={40}
            required
            autoComplete="given-name"
            placeholder={t('yourNamePlaceholder')}
            className={`mt-1.5 ${field}`}
          />
        </label>
        <label className="block text-sm font-medium text-slate-300">
          {t('recipientName')}
          <input
            value={recipient}
            onChange={e => setRecipient(e.target.value)}
            maxLength={40}
            placeholder={t('recipientNamePlaceholder')}
            className={`mt-1.5 ${field}`}
          />
        </label>
      </div>

      <ol className="space-y-4">
        {missions.map((m, i) => {
          const hasPlace = m.location_lat !== null && m.location_lng !== null
          return (
            <li
              key={m.key}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/40"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold tracking-widest text-amber-300 uppercase">
                  {MISSION_ICONS[m.icon]} {t('missionN', { n: i + 1 })}
                </span>
                {missions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMissions(ms => ms.filter(x => x.key !== m.key))}
                    className="text-xs text-slate-500 hover:text-rose-300"
                  >
                    {t('removeMission')}
                  </button>
                )}
              </div>

              <label className="mt-3 block text-xs font-medium text-slate-400">
                {t('missionTitle')}
                <input
                  value={m.title}
                  onChange={e => patch(m.key, { title: e.target.value })}
                  maxLength={80}
                  placeholder={t('missionTitlePlaceholder')}
                  className={`mt-1 ${field}`}
                />
              </label>
              <label className="mt-3 block text-xs font-medium text-slate-400">
                {t('missionNote')}
                <textarea
                  value={m.note}
                  onChange={e => patch(m.key, { note: e.target.value })}
                  maxLength={300}
                  rows={2}
                  placeholder={t('missionNotePlaceholder')}
                  className={`mt-1 resize-y ${field}`}
                />
              </label>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-400">
                  {t('missionIcon')}
                  <select
                    value={m.icon}
                    onChange={e => patch(m.key, { icon: e.target.value as MissionIcon })}
                    className={`mt-1 ${field}`}
                  >
                    {(Object.keys(MISSION_ICONS) as MissionIcon[]).map(icon => (
                      <option key={icon} value={icon}>
                        {MISSION_ICONS[icon]} {t(`icon_${icon}` as const)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="text-xs font-medium text-slate-400">
                  {t('missionPoints')}
                  <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label={t('missionPoints')}>
                    {POINT_CHOICES.map(p => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={m.points === p}
                        onClick={() => patch(m.key, { points: p })}
                        className={`rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition ${
                          m.points === p
                            ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                            : 'border-slate-700 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {p === 0 ? '—' : `+${p}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {picking === m.key ? (
                <MissionPlacePicker
                  initial={
                    hasPlace
                      ? { lat: m.location_lat!, lng: m.location_lng!, label: m.location_label ?? '' }
                      : null
                  }
                  icon={m.icon}
                  t={t}
                  locale={locale}
                  onCancel={() => setPicking(null)}
                  onDone={place => {
                    patch(m.key, {
                      location_lat: place.lat,
                      location_lng: place.lng,
                      location_label: place.label || null,
                    })
                    setPicking(null)
                  }}
                />
              ) : (
                <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  {hasPlace && (
                    <span className="text-slate-300">
                      📍 {m.location_label || `${m.location_lat!.toFixed(4)}, ${m.location_lng!.toFixed(4)}`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPicking(m.key)}
                    className="font-medium text-indigo-300 hover:text-indigo-200"
                  >
                    {hasPlace ? t('changePlace') : `🗺️ ${t('addPlace')}`}
                  </button>
                  {hasPlace && (
                    <button
                      type="button"
                      onClick={() =>
                        patch(m.key, { location_lat: null, location_lng: null, location_label: null })
                      }
                      className="text-slate-500 hover:text-rose-300"
                    >
                      {t('removePlace')}
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {missions.length < MAX_MISSIONS ? (
        <button
          type="button"
          onClick={() => setMissions(ms => [...ms, blankMission()])}
          className="w-full rounded-xl border border-dashed border-slate-700 py-3 text-sm font-semibold text-slate-300 transition hover:border-indigo-500 hover:text-white"
        >
          {t('addMission')}
        </button>
      ) : (
        <p className="text-center text-xs text-slate-500">{t('maxMissions', { n: MAX_MISSIONS })}</p>
      )}

      {showIdeas && (
        <div>
          <p className="text-xs font-medium text-slate-400">{t('ideasTitle')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ideas.map(idea => (
              <button
                key={idea.title}
                type="button"
                onClick={() => applyIdea(idea)}
                className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-indigo-500 hover:text-white"
              >
                {MISSION_ICONS[idea.icon]} {idea.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            {t('cancel')}
          </button>
        )}
        <button
          type="submit"
          disabled={!canSubmit || pending}
          className="rounded-xl bg-amber-400 px-6 py-3 text-base font-bold text-slate-950 shadow-lg shadow-amber-950/40 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}
