import { useState } from 'react'
import { CopyButton } from '../components/MissionCopyButton'
import { Link } from 'react-router-dom'
import { MissionShell } from '../components/MissionShell'
import { MissionBoardForm } from '../components/MissionBoardForm'
import { useMissionsLocale } from '../i18n/missions'
import { count } from '../lib/count'
import {
  boardUrl,
  listOwnedBoards,
  missionsApi,
  ownerUrl,
  saveOwnedBoard,
  shareMessage,
  whatsAppUrl,
} from '../lib/missions'
import type { Board } from '../lib/missions'

// /missao — create a board of missions and get the link to send.
export function MissionCreate() {
  const { locale, setLocale, t } = useMissionsLocale()
  const [created, setCreated] = useState<{ board: Board; ownerToken: string } | null>(null)
  const [formKey, setFormKey] = useState(0)
  const owned = listOwnedBoards()

  return (
    <MissionShell
      locale={locale}
      setLocale={setLocale}
      t={t}
      title={t('createDocTitle')}
      description={t('createMetaDescription')}
      showCreateCta={false}
    >
      {created ? (
        <section className="mission-pop rounded-2xl border border-amber-400/40 bg-slate-900/80 p-6 text-center shadow-xl shadow-amber-950/30">
          <p className="text-5xl" aria-hidden>
            🎯
          </p>
          <h1 className="mt-3 text-2xl font-bold text-white">{t('createdTitle')}</h1>
          <p className="mx-auto mt-2 max-w-md text-slate-300">
            {created.board.recipient_name
              ? t('createdBody', { name: created.board.recipient_name })
              : t('createdBodyNoName')}
          </p>
          <p className="mx-auto mt-5 max-w-md truncate rounded-lg bg-slate-950 px-3 py-2 font-mono text-sm text-slate-300">
            {boardUrl(created.board.token)}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={whatsAppUrl(shareMessage(t, created.board))}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/40 hover:bg-emerald-400"
            >
              {t('sendWhatsApp')}
            </a>
            <CopyButton text={boardUrl(created.board.token)} label={t('copyLink')} doneLabel={t('copied')} />
          </div>
          <div className="mt-8 border-t border-slate-800 pt-6">
            <Link
              to={`/m/${created.board.token}`}
              className="text-sm font-semibold text-indigo-300 hover:text-indigo-200"
            >
              {t('followProgress')} →
            </Link>
            <p className="mx-auto mt-3 max-w-md text-xs text-slate-500">{t('ownerKeepNote')}</p>
            <div className="mt-3">
              <CopyButton
                text={ownerUrl(created.board.token, created.ownerToken)}
                label={t('copyOwnerLink')}
                doneLabel={t('copied')}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setCreated(null)
                setFormKey(k => k + 1)
              }}
              className="mt-6 block w-full text-sm text-slate-400 hover:text-white"
            >
              {t('newBoard')}
            </button>
          </div>
        </section>
      ) : (
        <>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{t('createTitle')}</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-400">{t('createSubtitle')}</p>
          <div className="mt-10">
            <MissionBoardForm
              key={formKey}
              t={t}
              locale={locale}
              showIdeas
              showAiFill
              submitLabel={t('createButton')}
              pendingLabel={t('creating')}
              onSubmit={async input => {
                const res = await missionsApi.create(input)
                count('mission_created')
                saveOwnedBoard({
                  token: res.board.token,
                  ownerToken: res.owner_token,
                  recipient: res.board.recipient_name,
                  count: res.board.missions.length,
                  createdAt: res.board.created_at,
                })
                setCreated({ board: res.board, ownerToken: res.owner_token })
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        </>
      )}

      {owned.length > 0 && (
        <section className="mt-16">
          <h2 className="text-sm font-semibold tracking-wide text-slate-400 uppercase">{t('myBoardsTitle')}</h2>
          <ul className="mt-3 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
            {owned.map(b => (
              <li key={b.token} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="text-slate-300">
                  {b.count === 1 ? t('shareCountOne') : t('shareCountMany', { n: b.count })}
                  {b.recipient ? ` · ${t('myBoardsTo', { name: b.recipient })}` : ''}
                  <span className="ml-2 text-xs text-slate-500">
                    {new Date(b.createdAt).toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en')}
                  </span>
                </span>
                <Link to={`/m/${b.token}`} className="font-semibold text-indigo-300 hover:text-indigo-200">
                  {t('myBoardsOpen')} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 grid gap-10 sm:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold text-white">{t('howTitle')}</h2>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-400">
            {(['how1', 'how2', 'how3'] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-slate-950">
                  {i + 1}
                </span>
                <span>{t(k)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white">{t('faqTitle')}</h2>
          <dl className="mt-4 space-y-4 text-sm">
            {([
              ['faq1q', 'faq1a'],
              ['faq2q', 'faq2a'],
              ['faq3q', 'faq3a'],
            ] as const).map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold text-slate-200">{t(q)}</dt>
                <dd className="mt-2 leading-relaxed text-slate-400">{t(a)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </MissionShell>
  )
}
