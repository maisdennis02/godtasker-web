import { dictationSupported, isIOS, useDictation } from '../lib/dictation'
import type { MT } from '../i18n/missions'

// A small mic toggle beside a text field. Hidden where the browser has no
// speech recognition, and on iPhone/iPad. The phrase heard in each tap goes to `onText`. The status line
// takes a whole row (basis-full) under the field, so the parent must be a
// flex-wrap row; beside the field it would squeeze it on a phone.
export function MicButton({
  t,
  locale,
  onText,
}: {
  t: MT
  locale: string
  onText: (text: string) => void
}) {
  const { listening, heard, error, errorCode, start, stop } = useDictation(locale, onText)
  // Not on iPhone/iPad: there the keyboard's own dictation is the way to talk.
  if (isIOS() || !dictationSupported()) return null

  return (
    <>
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        aria-label={listening ? t('micStop') : t('micStart')}
        title={listening ? t('micStop') : t('micStart')}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-base transition ${
          listening
            ? 'animate-pulse border-rose-400 bg-rose-500/20 text-rose-200'
            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-indigo-500 hover:text-white'
        }`}
      >
        {listening ? (
          <span aria-hidden className="text-sm">■</span>
        ) : (
          <MicIcon />
        )}
      </button>
      {listening && (
        <span className="basis-full text-xs text-rose-200">
          {heard ? `${t('micHeard')} “${heard}”` : t('micListening')}
        </span>
      )}
      {error && !listening && (
        <span role="alert" className="basis-full text-xs text-amber-300">
          {error === 'denied' ? t('micDenied') : error === 'empty' ? t('micEmpty') : `${t('micFailed')}${errorCode ? ` (${errorCode})` : ''}`}
        </span>
      )}
    </>
  )
}

const MicIcon = () => (
  <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
    <path d="M12 18v4" />
  </svg>
)
