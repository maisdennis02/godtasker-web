import { useCallback, useEffect, useRef, useState } from 'react'

// Voice dictation with the browser's own speech recognition (Web Speech API).
// Chrome sends the audio to Google's speech service, Safari to Apple's; we
// never receive the audio, only the text the browser returns. Firefox has no
// support, so the mic button simply does not show there.

type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const dictationSupported = () => recognitionCtor() !== null

// iPhone and iPad (every browser there is WebKit). Their speech recognition
// works once per page, then keeps the microphone and freezes later taps (and
// the keyboard's own dictation key). So there we offer no mic of our own.
export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

export type DictationError = 'denied' | 'failed' | 'empty'

// One recognizer for the whole page, reused by every mic. Safari on iPhone
// hears only through the first recognizer a page creates: a second one stays
// "listening" forever and never returns text. Only one field listens at a time.
let shared: Recognition | null = null
// The listening session that owns the shared recognizer, if any.
let current: { finish: () => void } | null = null

// No text after this long: stop, so the button never stays stuck listening.
const SILENCE_MS = 10_000
// After asking the recognizer to stop, wait this long for it to end on its own.
const STOP_GRACE_MS = 1_500

// `onText` gets the phrase heard in one tap; the caller appends it to its field.
// The text is handed over when the session ends, not on `isFinal`: Safari on
// iPhone often ends without ever marking a result final.
export function useDictation(locale: string, onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [error, setError] = useState<DictationError | null>(null)
  // The browser's own error code, shown with 'failed' so a report from a
  // phone tells us what went wrong.
  const [errorCode, setErrorCode] = useState('')
  const mounted = useRef(true)
  const session = useRef<{ finish: () => void; stop: () => void } | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  }, [onText])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      session.current?.finish()
    }
  }, [])

  const stop = useCallback(() => session.current?.stop(), [])

  const start = useCallback(() => {
    const Ctor = recognitionCtor()
    if (!Ctor) return
    // Close the on-screen keyboard: on iPhone an open keyboard competes for
    // the audio and can cut dictation short.
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused.matches('input, textarea')) focused.blur()

    // Another field (or this one) is listening: end it, keeping its text.
    const busy = current !== null
    current?.finish()
    if (busy) shared?.abort()
    if (!shared) shared = new Ctor()
    const r = shared

    let text = ''
    let failed = false
    let done = false
    let silence: ReturnType<typeof setTimeout> | undefined
    let grace: ReturnType<typeof setTimeout> | undefined

    const finish = () => {
      if (done) return
      done = true
      clearTimeout(silence)
      clearTimeout(grace)
      if (current === me) current = null
      if (session.current === me) session.current = null
      if (!mounted.current) return
      setListening(false)
      setHeard('')
      if (text) onTextRef.current(text)
      else if (!failed) setError('empty')
    }
    const stopSession = () => {
      if (done) return
      try {
        r.stop()
      } catch {
        /* already stopped */
      }
      // Safari does not always fire onend after stop(): finish anyway.
      clearTimeout(grace)
      grace = setTimeout(() => {
        finish()
        r.abort()
      }, STOP_GRACE_MS)
    }
    const me = { finish, stop: stopSession }

    r.lang = locale === 'pt' ? 'pt-BR' : 'en-US'
    // One phrase per tap: continuous mode repeats or drops results on phones.
    r.continuous = false
    r.interimResults = true
    r.onresult = e => {
      if (current !== me) return
      // The whole phrase so far, interim parts included.
      text = Array.from(e.results, result => result[0]?.transcript ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      setHeard(text)
      clearTimeout(silence)
      silence = setTimeout(stopSession, SILENCE_MS)
    }
    r.onerror = e => {
      if (current !== me) return
      if (e.error === 'no-speech') return
      // 'aborted' after text, or when we stopped it, is not a failure.
      if (e.error === 'aborted' && text) return
      failed = true
      setErrorCode(e.error)
      setError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : 'failed')
    }
    r.onend = () => {
      if (current === me) finish()
    }

    current = me
    session.current = me
    setError(null)
    setErrorCode('')
    setHeard('')
    setListening(true)
    silence = setTimeout(stopSession, SILENCE_MS)

    const begin = () => {
      if (done) return
      try {
        r.start()
      } catch {
        failed = true
        setErrorCode('start')
        setError('failed')
        finish()
      }
    }
    // The aborted session needs a moment to release the recognizer.
    if (busy) setTimeout(begin, 300)
    else begin()
  }, [locale])

  return { listening, heard, error, errorCode, start, stop }
}

// Appends a dictated phrase to what is already in a field.
export const appendText = (current: string, text: string, max: number) =>
  (current.trim() ? `${current.trimEnd()} ${text}` : text).slice(0, max)
