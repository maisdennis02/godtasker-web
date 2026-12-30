import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MissionShell } from '../components/MissionShell'
import { MissionMap } from '../components/MissionMap'
import type { MapPin } from '../components/MissionMap'
import { MissionBoardForm } from '../components/MissionBoardForm'
import { CopyButton } from '../components/MissionCopyButton'
import { useMissionsLocale } from '../i18n/missions'
import type { MT } from '../i18n/missions'
import { count } from '../lib/count'
import {
  MISSION_ICONS,
  MissionApiError,
  boardUrl,
  distanceMeters,
  forgetOwnedBoard,
  formatDistance,
  mapsUrl,
  missionsApi,
  ownerTokenFor,
  ownerUrl,
  saveOwnedBoard,
  shareMessage,
  whatsAppUrl,
} from '../lib/missions'
import type { Board, Mission } from '../lib/missions'

// The follow link is /m/<token>#k=<ownerToken>: adopt the owner token into
// this browser and drop it from the address bar.
function adoptOwnerTokenFromHash(token: string) {
  const m = window.location.hash.match(/k=([A-Za-z0-9_-]+)/)
  if (!m) return
  if (!ownerTokenFor(token)) {
    saveOwnedBoard({
      token,
      ownerToken: m[1],
      recipient: null,
      count: 0,
      createdAt: new Date().toISOString(),
    })
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
}

type Celebration = { mission: Mission; allDone: boolean; board: Board }

// /m/:token — the missions someone sent. Anyone with the link can tick them;
// the creator (owner token in this browser) also edits and deletes.
export function MissionBoardPage() {
  const { token = '' } = useParams()
  const { locale, setLocale, t } = useMissionsLocale()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [ownerToken] = useState(() => {
    adoptOwnerTokenFromHash(token)
    return ownerTokenFor(token)
  })
  const [editing, setEditing] = useState(false)
  const [finishing, setFinishing] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [celebration, setCelebration] = useState<Celebration | null>(null)
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null)
  const [locMessage, setLocMessage] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  const queryKey = ['mission-board', token]
  const { data: board, error, isLoading } = useQuery({
    queryKey,
    queryFn: () => missionsApi.get(token, ownerToken),
    // The other side may be ticking missions right now.
    refetchInterval: 15000,
    retry: (count, err) => !(err instanceof MissionApiError && err.status === 404) && count < 2,
  })

  const isOwner = !!board?.is_owner
  const gone = error instanceof MissionApiError && error.status === 404

  // Once per opening, only for whoever received the link.
  const openedByRecipient = !!board && !isOwner
  useEffect(() => {
    if (openedByRecipient) count('mission_opened')
  }, [openedByRecipient])

  // An expired or deleted board leaves the creator's saved list.
  useEffect(() => {
    if (gone) forgetOwnedBoard(token)
  }, [gone, token])

  // Keep the creator's saved list in sync (recipient name, count).
  useEffect(() => {
    if (board && isOwner && ownerToken) {
      saveOwnedBoard({
        token,
        ownerToken,
        recipient: board.recipient_name,
        count: board.missions.length,
        createdAt: board.created_at,
      })
    }
  }, [board, isOwner, ownerToken, token])

  const doneMutation = useMutation({
    mutationFn: ({ id, done, note }: { id: string; done: boolean; note?: string }) =>
      missionsApi.setDone(token, id, done, note, ownerToken),
    onSuccess: (updated, vars) => {
      queryClient.setQueryData(queryKey, updated)
      setFinishing(null)
      setNote('')
      if (vars.done && !isOwner) {
        const mission = updated.missions.find(m => m.id === vars.id)
        const allDone = updated.done_count === updated.missions.length
        if (allDone) count('mission_completed')
        if (mission) {
          setCelebration({
            mission,
            allDone,
            board: updated,
          })
        }
      }
    },
  })

  const pins: MapPin[] = useMemo(
    () =>
      (board?.missions ?? [])
        .map((m, i) => ({ m, n: i + 1 }))
        .filter(({ m }) => m.location_lat !== null && m.location_lng !== null)
        .map(({ m, n }) => ({
          n,
          id: m.id,
          lat: m.location_lat!,
          lng: m.location_lng!,
          icon: m.icon,
          done: !!m.done_at,
          title: m.title,
        })),
    [board]
  )

  function locate() {
    if (!navigator.geolocation) return setLocMessage(t('locationDenied'))
    navigator.geolocation.getCurrentPosition(
      pos => {
        setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocMessage(null)
      },
      () => setLocMessage(t('locationDenied')),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  // Tapping a pin selects its mission and brings the card into view (below
  // the sticky map); tapping a card selects it and the map centers on its pin.
  function selectFromMap(id: string) {
    setSelected(id)
    document.getElementById(`mission-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const docTitle = board ? t('boardDocTitle', { sender: board.sender_name }) : 'LalaTask'

  if (isLoading) {
    return (
      <MissionShell locale={locale} setLocale={setLocale} t={t} title={docTitle} noindex>
        <p className="py-20 text-center text-slate-400">{t('boardLoading')}</p>
      </MissionShell>
    )
  }

  if (error || !board) {
    const notFound = gone
    return (
      <MissionShell locale={locale} setLocale={setLocale} t={t} title={docTitle} noindex>
        <div className="py-16 text-center">
          <p className="text-5xl" aria-hidden>
            🗺️
          </p>
          <h1 className="mt-4 text-2xl font-bold text-white">
            {notFound ? t('boardNotFound') : t('errorGeneric')}
          </h1>
          {notFound && <p className="mt-2 text-slate-400">{t('boardNotFoundBody')}</p>}
          <Link
            to="/missao"
            className="mt-8 inline-block rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-950 hover:bg-amber-300"
          >
            {t('ctaCreate')}
          </Link>
        </div>
      </MissionShell>
    )
  }

  const total = board.missions.length
  const pct = total ? Math.round((board.done_count / total) * 100) : 0

  if (editing && isOwner && ownerToken) {
    return (
      <MissionShell locale={locale} setLocale={setLocale} t={t} title={docTitle} noindex>
        <h1 className="mb-8 text-2xl font-bold text-white">{t('edit')}</h1>
        <MissionBoardForm
          t={t}
          locale={locale}
          initial={{
            sender_name: board.sender_name,
            recipient_name: board.recipient_name ?? '',
            missions: board.missions.map(m => ({
              id: m.id,
              title: m.title,
              note: m.note ?? '',
              icon: m.icon,
              points: m.points,
              location_lat: m.location_lat,
              location_lng: m.location_lng,
              location_label: m.location_label,
            })),
          }}
          submitLabel={t('saveButton')}
          pendingLabel={t('saving')}
          onCancel={() => setEditing(false)}
          onSubmit={async input => {
            const updated = await missionsApi.update(token, ownerToken, input)
            queryClient.setQueryData(queryKey, updated)
            setEditing(false)
          }}
        />
      </MissionShell>
    )
  }

  return (
    <MissionShell locale={locale} setLocale={setLocale} t={t} title={docTitle} noindex>
      {isOwner && (
        <div className="mb-6 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-sm text-indigo-100">
          <p>{t('ownerBanner')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={whatsAppUrl(shareMessage(t, board))}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              {t('shareAgain')}
            </a>
            <CopyButton small text={boardUrl(token)} label={t('copyLink')} doneLabel={t('copied')} />
            {ownerToken && (
              <CopyButton small text={ownerUrl(token, ownerToken)} label={t('copyOwnerLink')} doneLabel={t('copied')} />
            )}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-400"
            >
              {t('edit')}
            </button>
            <DeleteButton
              t={t}
              onConfirm={async () => {
                await missionsApi.remove(token, ownerToken!)
                forgetOwnedBoard(token)
                navigate('/missao')
              }}
            />
          </div>
        </div>
      )}

      <p className="text-xs font-bold tracking-widest text-amber-300 uppercase">
        🎯 {total === 1 ? t('shareCountOne') : t('shareCountMany', { n: total })}
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
        {board.recipient_name
          ? t('boardTitleTo', { sender: board.sender_name, recipient: board.recipient_name })
          : t('boardTitle', { sender: board.sender_name })}
      </h1>

      <div className="mt-5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold text-slate-200">
            {t('progress', { done: board.done_count, total })}
          </span>
          <span className="font-bold text-amber-300">⭐ {t('pointsEarned', { n: board.points_earned })}</span>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {pins.length > 0 && (
        // Sticky so the map stays in view while the list scrolls under it.
        <div className="sticky top-0 z-10 -mx-4 mt-6 bg-slate-950/95 px-4 pt-2 pb-2 backdrop-blur sm:-mx-6 sm:px-6">
          <MissionMap
            className="h-52 sm:h-72"
            pins={pins}
            me={me}
            onSelect={selectFromMap}
            selectedId={selected}
          />
          {!me && (
            <button
              type="button"
              onClick={locate}
              className="mt-2 text-xs font-medium text-indigo-300 hover:text-indigo-200"
            >
              📍 {t('showDistance')}
            </button>
          )}
          {locMessage && <p className="mt-1 text-xs text-amber-300">{locMessage}</p>}
        </div>
      )}

      <ol className="mt-8 space-y-4">
        {board.missions.map((m, index) => {
          const done = !!m.done_at
          const hasPlace = m.location_lat !== null && m.location_lng !== null
          const dist =
            hasPlace && me
              ? formatDistance(
                  distanceMeters(me, { lat: m.location_lat!, lng: m.location_lng! }),
                  locale === 'pt' ? 'pt-BR' : 'en'
                )
              : null
          return (
            <li
              id={`mission-${m.id}`}
              key={m.id}
              onClick={() => setSelected(m.id)}
              aria-current={selected === m.id ? 'true' : undefined}
              className={`cursor-pointer rounded-2xl border p-4 transition duration-300 ${
                pins.length > 0 ? 'scroll-mt-72 sm:scroll-mt-[22rem]' : ''
              } ${
                done
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-slate-800 bg-slate-900/70 shadow-lg shadow-slate-950/40'
              } ${selected === m.id ? 'ring-2 ring-amber-400 shadow-amber-950/40' : ''}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${
                    done ? 'bg-emerald-500/20' : 'bg-amber-400/15'
                  }`}
                  aria-hidden
                >
                  {done ? '✅' : MISSION_ICONS[m.icon] ?? MISSION_ICONS.other}
                  <b className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-slate-900 bg-slate-100 px-1 text-[11px] leading-none font-extrabold text-slate-900">
                    {index + 1}
                  </b>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className={`font-semibold ${done ? 'text-slate-400 line-through' : 'text-white'}`}>
                      {/* Keyboard path to the same selection the card click gives. */}
                      <button type="button" onClick={() => setSelected(m.id)} className="text-left">
                        {m.title}
                      </button>
                    </h2>
                    {m.points > 0 && (
                      <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-300">
                        +{m.points} {t('pointsLegend')}
                      </span>
                    )}
                  </div>
                  {m.note && <p className="mt-1 text-sm whitespace-pre-line text-slate-400">{m.note}</p>}
                  {hasPlace && (
                    <p className="mt-2 text-sm leading-6">
                      <span className="mr-3 text-slate-300">📍 {m.location_label || t('openInMaps')}</span>
                      {dist && <span className="mr-3 text-slate-500">{t('distance', { d: dist })}</span>}
                      <a
                        href={mapsUrl(m.location_lat!, m.location_lng!)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-indigo-300 hover:text-indigo-200"
                      >
                        {t('openInMaps')} ↗
                      </a>
                    </p>
                  )}
                  {done && (
                    <p className="mt-2 text-sm text-emerald-300">
                      ✓ {t('missionDone')} ·{' '}
                      {new Date(m.done_at!).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                      {m.done_note && <span className="block text-slate-300">“{m.done_note}”</span>}
                    </p>
                  )}

                  {finishing === m.id ? (
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-slate-400">
                        {t('doneNoteLabel')}
                        <input
                          autoFocus
                          value={note}
                          onChange={e => setNote(e.target.value)}
                          maxLength={200}
                          placeholder={t('doneNotePlaceholder')}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white sm:text-sm placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                        />
                      </label>
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setFinishing(null)}
                          className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
                        >
                          {t('cancel')}
                        </button>
                        <button
                          type="button"
                          disabled={doneMutation.isPending}
                          onClick={() => doneMutation.mutate({ id: m.id, done: true, note })}
                          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                        >
                          {t('doneConfirm')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex justify-end">
                      {done ? (
                        <button
                          type="button"
                          disabled={doneMutation.isPending}
                          onClick={() => doneMutation.mutate({ id: m.id, done: false })}
                          className="text-xs text-slate-500 hover:text-slate-300"
                        >
                          {t('undo')}
                        </button>
                      ) : (
                        !isOwner && (
                          <button
                            type="button"
                            onClick={() => {
                              setFinishing(m.id)
                              setNote('')
                            }}
                            className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 shadow-md shadow-amber-950/40 transition hover:bg-amber-300 motion-safe:hover:-translate-y-0.5"
                          >
                            ✓ {t('markDone')}
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      {doneMutation.isError && (
        <p role="alert" className="mt-4 text-sm text-rose-300">
          {t('errorGeneric')}
        </p>
      )}
      <p className="mt-4 text-center text-xs text-slate-600">{t('updatedLive')}</p>

      {celebration && (
        <CelebrationDialog t={t} celebration={celebration} onClose={() => setCelebration(null)} />
      )}
    </MissionShell>
  )
}

function DeleteButton({ t, onConfirm }: { t: MT; onConfirm: () => Promise<void> }) {
  const [asking, setAsking] = useState(false)
  const [pending, setPending] = useState(false)
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-rose-300"
      >
        {t('deleteBoard')}
      </button>
    )
  }
  return (
    <span className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
      {t('deleteConfirm')}
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true)
          try {
            await onConfirm()
          } finally {
            setPending(false)
          }
        }}
        className="rounded-md bg-rose-500 px-2.5 py-1 font-semibold text-white hover:bg-rose-400"
      >
        {t('deleteBoard')}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="px-2 py-1 text-rose-200">
        {t('cancel')}
      </button>
    </span>
  )
}

function CelebrationDialog({
  t,
  celebration,
  onClose,
}: {
  t: MT
  celebration: Celebration
  onClose: () => void
}) {
  const { mission, allDone, board } = celebration
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const tell = t('tellSenderText', { title: mission.title, url: boardUrl(board.token) })
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebrate-title"
        onClick={e => e.stopPropagation()}
        className="mission-pop w-full max-w-sm rounded-2xl border border-amber-400/50 bg-slate-900 p-6 text-center shadow-2xl shadow-amber-950/40"
      >
        <p className="text-6xl" aria-hidden>
          {allDone ? '🏆' : '✅'}
        </p>
        <p className="mt-3 text-xs font-bold tracking-[0.3em] text-amber-300 uppercase">
          {allDone ? t('allDoneTitle') : t('celebrateTitle')}
        </p>
        <h2 id="celebrate-title" className="mt-2 text-xl font-bold text-white">
          {mission.title}
        </h2>
        {mission.points > 0 && (
          <p className="mt-2 text-2xl font-extrabold text-amber-300">{t('celebratePoints', { n: mission.points })}</p>
        )}
        {allDone && board.points_earned > 0 && (
          <p className="mt-1 text-sm text-slate-400">
            {t('allDoneBody', { points: t('pointsEarned', { n: board.points_earned }) })}
          </p>
        )}
        <a
          href={whatsAppUrl(tell)}
          target="_blank"
          rel="noreferrer"
          className="mt-6 block rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
        >
          {t('tellSender', { sender: board.sender_name })}
        </a>
        <button type="button" onClick={onClose} className="mt-3 text-sm text-slate-400 hover:text-white">
          {t('close')}
        </button>
      </div>
    </div>
  )
}
