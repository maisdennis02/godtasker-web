import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LangToggle, Wordmark } from './landing-shared'
import { APP_LINKS } from '../lib/appLinks'
import type { Locale } from '../i18n/landing'
import type { MT } from '../i18n/missions'

// iPhone/iPad (iPadOS reports itself as a Mac with touch).
function isIOS() {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}
const isAndroid = () => /Android/.test(navigator.userAgent)

// Frame for the public mission pages: header, content, and the "the app does
// more" call to action. Sets <title>, lang, meta description and robots while
// mounted, and restores them after.
export function MissionShell({
  locale,
  setLocale,
  t,
  title,
  description,
  noindex = false,
  showCreateCta = true,
  children,
}: {
  locale: Locale
  setLocale: (l: Locale) => void
  t: MT
  title: string
  description?: string
  noindex?: boolean
  showCreateCta?: boolean
  children: ReactNode
}) {
  const [ios] = useState(isIOS)
  const [android] = useState(isAndroid)

  useEffect(() => {
    const prev = {
      lang: document.documentElement.lang,
      title: document.title,
    }
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
    document.title = `${title} — LalaTask`

    const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const prevDesc = desc?.content
    if (desc && description) desc.content = description

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const prevCanonical = canonical?.href
    if (canonical) canonical.href = `https://lalatask.com${window.location.pathname}`

    let robots: HTMLMetaElement | null = null
    if (noindex) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      robots.content = 'noindex, nofollow'
      document.head.appendChild(robots)
    }
    return () => {
      document.documentElement.lang = prev.lang
      document.title = prev.title
      if (desc && prevDesc !== undefined) desc.content = prevDesc
      if (canonical && prevCanonical) canonical.href = prevCanonical
      robots?.remove()
    }
  }, [locale, title, description, noindex])

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-200">
      <header className="border-b border-slate-800/60">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/">
            <Wordmark />
          </Link>
          <LangToggle locale={locale} setLocale={setLocale} />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-10 pb-16 sm:px-6">{children}</main>

      <footer className="border-t border-slate-800/60">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-6">
            <h2 className="text-lg font-semibold text-white">{t('ctaTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{t('ctaBody')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {/* Android is live on Google Play; iOS is not on the App Store
                  yet, so iPhone users get the web app. */}
              {!ios && (
                <a
                  href={APP_LINKS.install}
                  data-count="click_app"
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-950/50 hover:bg-indigo-500"
                >
                  {t('ctaApp')}
                </a>
              )}
              {!android && (
                <Link
                  to="/login?mode=register"
                  data-count="click_signup"
                  className={
                    ios
                      ? 'rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-950/50 hover:bg-indigo-500'
                      : 'rounded-lg border border-indigo-500/40 px-4 py-2 text-sm font-semibold text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/10'
                  }
                >
                  {t('ctaWeb')}
                </Link>
              )}
              {showCreateCta && (
                <Link
                  to="/missao"
                  data-count="click_mission"
                  className="rounded-lg border border-indigo-500/40 px-4 py-2 text-sm font-semibold text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/10"
                >
                  {t('ctaCreate')}
                </Link>
              )}
            </div>
            {ios && <p className="mt-4 text-xs text-slate-400">{t('ctaIosSoon')}</p>}
          </div>
          <p className="mt-8 text-center text-xs text-slate-500">
            {t('madeWith')} ·{' '}
            <Link to="/privacy" className="hover:text-slate-300">
              {locale === 'pt' ? 'Privacidade' : 'Privacy'}
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
