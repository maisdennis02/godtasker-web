import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MicButton } from './MicButton'
import { appendText, isIOS } from '../lib/dictation'
import { MissionApiError, missionsApi } from '../lib/missions'
import type { MissionDraftResponse } from '../lib/missions'
import type { MT } from '../i18n/missions'

const MAX_TEXT = 1000

// "Describe the missions" box at the top of the create form: the user types or
// dictates every errand at once and the draft fills the form below for review.
export function MissionAiFill({
  t,
  locale,
  onDraft,
}: {
  t: MT
  locale: string
  onDraft: (draft: MissionDraftResponse) => void
}) {
  const [text, setText] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState<string[] | null>(null)

  async function fill() {
    const message = text.trim()
    if (!message || pending) return
    setPending(true)
    setError(null)
    setNotes(null)
    try {
      const draft = await missionsApi.draft(message)
      if (draft.missions.length === 0) {
        setNotes(draft.notes.length ? draft.notes : [t('aiNothing')])
        return
      }
      onDraft(draft)
      setNotes(draft.notes)
    } catch (err) {
      const status = err instanceof MissionApiError ? err.status : 0
      setError(
        status === 429 ? t('aiTooMany') : status === 503 ? t('aiUnavailable') : t('aiFailed')
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rounded-2xl border border-indigo-500/30 bg-indigo-950/30 p-4">
      <p className="text-sm font-semibold text-white">✨ {t('aiTitle')}</p>
      <p className="mt-0.5 text-xs text-slate-400">{t('aiHint')}</p>
      {isIOS() && <p className="mt-0.5 text-xs text-slate-400">{t('micKeyboard')}</p>}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        maxLength={MAX_TEXT}
        rows={3}
        placeholder={t('aiPlaceholder')}
        className="mt-3 w-full resize-y rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white sm:text-sm placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={fill}
          disabled={!text.trim() || pending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? t('aiFilling') : t('aiFill')}
        </button>
        <MicButton t={t} locale={locale} onText={s => setText(v => appendText(v, s, MAX_TEXT))} />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-200">
          {error}
        </p>
      )}
      {notes &&
        (notes.length > 0 ? (
          <ul className="mt-2 space-y-0.5 text-xs text-amber-200">
            {notes.map((n, i) => (
              <li key={i}>• {n}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-emerald-300">{t('aiDone')}</p>
        ))}
      <p className="mt-3 text-[11px] leading-snug text-slate-500">
        {t('aiPrivacy')}{' '}
        <Link to="/privacy" className="underline hover:text-slate-300">
          {t('aiPrivacyLink')}
        </Link>
      </p>
    </section>
  )
}
