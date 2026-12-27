import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import type { AppKey, AppT } from '../i18n/app'
import { api } from '../lib/api'
import { APP_LINKS } from '../lib/appLinks'

function Step({
  n,
  done,
  title,
  body,
  cta,
  to,
  t,
}: {
  n: number
  done: boolean
  title: AppKey
  body: AppKey
  cta: AppKey
  to: string
  t: AppT
}) {
  return (
    <li className="flex gap-3">
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-600 text-white'
        }`}
      >
        {done ? '✓' : n}
      </span>
      <div>
        <p className="text-sm font-semibold text-white">{t(title)}</p>
        {done ? (
          <p className="text-xs text-emerald-300">{t('startDone')}</p>
        ) : (
          <>
            <p className="mt-0.5 text-xs text-slate-300">{t(body)}</p>
            <Link
              to={to}
              className="mt-2 inline-block rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              {t(cta)}
            </Link>
          </>
        )}
      </div>
    </li>
  )
}

// What to do right after signing up. Gone once both steps are done.
export function FirstSteps({ received, sent, t }: { received: boolean; sent: boolean; t: AppT }) {
  const link = 'font-medium text-indigo-300 hover:text-indigo-200'
  return (
    <section className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-4">
      <h3 className="text-base font-bold text-white">{t('startTitle')}</h3>
      <ol className="mt-3 grid gap-4 sm:grid-cols-2">
        <Step
          n={1}
          done={received}
          title="startReceived"
          body="startReceivedBody"
          cta="startReceivedCta"
          to="/tasks?tab=received"
          t={t}
        />
        <Step
          n={2}
          done={sent}
          title="startSend"
          body="startSendBody"
          cta="startSendCta"
          to="/people"
          t={t}
        />
      </ol>
      <div className="mt-4 flex flex-col gap-2 border-t border-indigo-500/20 pt-3 text-xs">
        <Link to="/missao" className={link}>
          {t('startLink')} →
        </Link>
        {!/iPhone|iPad/.test(navigator.userAgent) && (
          <a href={APP_LINKS.install} target="_blank" rel="noreferrer" className={link}>
            {t('startApp')} ↗
          </a>
        )}
      </div>
    </section>
  )
}

const HEARD: { value: string; label: AppKey }[] = [
  { value: 'google', label: 'heardGoogle' },
  { value: 'play_store', label: 'heardPlayStore' },
  { value: 'friend', label: 'heardFriend' },
  { value: 'social', label: 'heardSocial' },
  { value: 'ai', label: 'heardAi' },
  { value: 'other', label: 'heardOther' },
]

// One optional tap; the server decides who is asked (see ask_heard_from).
export function HeardFrom({ t }: { t: AppT }) {
  const { user, updateUser } = useAuth()
  const [state, setState] = useState<'idle' | 'saving' | 'thanks' | 'error'>('idle')

  async function answer(value: string) {
    setState('saving')
    try {
      await api.put('/users', { heard_from: value })
      setState('thanks')
      updateUser({ ask_heard_from: false })
    } catch {
      setState('error')
    }
  }

  if (state === 'thanks') return <p className="text-sm text-emerald-300">{t('heardThanks')}</p>
  if (!user?.ask_heard_from) return null
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="text-sm font-semibold text-slate-200">{t('heardTitle')}</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {HEARD.map(option => (
          <button
            key={option.value}
            type="button"
            disabled={state === 'saving'}
            onClick={() => answer(option.value)}
            className="rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-indigo-400 hover:bg-indigo-500/10 disabled:opacity-50"
          >
            {t(option.label)}
          </button>
        ))}
      </div>
      {state === 'error' && (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          {t('heardError')}
        </p>
      )}
    </section>
  )
}
