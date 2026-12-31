import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Button, Card, Field, Input, PasswordInput } from '../components/ui'
import { GoogleSignInButton, googleSignInEnabled } from '../components/GoogleSignInButton'
import { LangToggle } from '../components/landing-shared'
import { useAppLocale, useDocumentLang } from '../i18n/app'
import type { AppKey } from '../i18n/app'
import { api } from '../lib/api'

// 'forgot' asks for the email, 'reset' trades the emailed code for a new password.
type Mode = 'login' | 'register' | 'forgot' | 'reset'

const TITLE: Record<Mode, AppKey> = {
  login: 'loginTitle',
  register: 'registerTitle',
  forgot: 'forgotTitle',
  reset: 'forgotTitle',
}

const SUBMIT: Record<Mode, AppKey> = {
  login: 'logIn',
  register: 'createAccount',
  forgot: 'sendCode',
  reset: 'savePassword',
}

// The API answers in English for every client; say it in the reader's language.
function errorKey(err: unknown): AppKey {
  const response = (err as { response?: { status?: number; data?: { error?: string } } }).response
  if (!response) return 'errNetwork'
  const message = response.data?.error ?? ''
  if (response.status === 429) return 'errTooMany'
  if (response.status === 503) return 'errEmailDown'
  if (message.includes('already exists')) return 'errExists'
  if (message.includes('expired code')) return 'errCode'
  if (message === 'Invalid credentials') return 'errCredentials'
  return 'errGeneric'
}

export function Login() {
  const { login, loginWithGoogle, register } = useAuth()
  const { locale, setLocale, t } = useAppLocale()
  useDocumentLang(locale)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // The landing page's "Sign up" CTAs deep-link to /login?mode=register.
  const [mode, setMode] = useState<Mode>(
    params.get('mode') === 'register' ? 'register' : 'login'
  )
  const [error, setError] = useState<AppKey | null>(null)
  const [loading, setLoading] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userName, setUserName] = useState('')
  const [code, setCode] = useState('')

  function go(next: Mode) {
    setMode(next)
    setPassword('')
    setCode('')
    setError(null)
  }

  async function run(action: () => Promise<void>, onError = errorKey) {
    setError(null)
    setLoading(true)
    try {
      await action()
    } catch (err) {
      setError(onError(err))
    } finally {
      setLoading(false)
    }
  }

  async function sendCode() {
    await api.post('/password/forgot', { email })
    go('reset')
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    run(async () => {
      if (mode === 'forgot') return sendCode()
      if (mode === 'register') await register({ user_name: userName, email, password })
      else {
        if (mode === 'reset') await api.post('/password/reset', { email, code, password })
        await login(email, password)
      }
      navigate('/')
    })
  }

  const signingIn = mode === 'login' || mode === 'register'
  const newPassword = mode === 'register' || mode === 'reset'
  const link = 'text-xs text-indigo-400 hover:text-indigo-300'

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6">
      <LangToggle locale={locale} setLocale={setLocale} />
      <Card className="w-full max-w-sm" title={t(TITLE[mode])}>
        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === 'forgot' && <p className="text-xs text-slate-400">{t('forgotIntro')}</p>}
          {mode === 'reset' && (
            <p className="text-xs text-slate-400">{t('codeSent', { email })}</p>
          )}
          {mode === 'register' && (
            <Field label={t('userName')}>
              <Input
                value={userName}
                onChange={e => setUserName(e.target.value)}
                placeholder={t('userNamePlaceholder')}
                autoComplete="username"
                required
              />
            </Field>
          )}
          {mode !== 'reset' && (
            <Field label={t('email')}>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                autoComplete="email"
                required
              />
            </Field>
          )}
          {mode === 'reset' && (
            <Field label={t('code')}>
              <Input
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
              />
            </Field>
          )}
          {mode !== 'forgot' && (
            <Field label={t(mode === 'reset' ? 'newPassword' : 'password')}>
              <PasswordInput
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={newPassword ? t('passwordHint') : '••••••••'}
                autoComplete={newPassword ? 'new-password' : 'current-password'}
                minLength={newPassword ? 8 : undefined}
                required
              />
            </Field>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md border border-rose-900 bg-rose-950/50 p-2 text-xs text-rose-300"
            >
              {t(error)}
            </p>
          )}

          <Button type="submit" disabled={loading}>
            {t(loading ? 'wait' : SUBMIT[mode])}
          </Button>
        </form>

        {signingIn && googleSignInEnabled && (
          <>
            <div className="my-3 flex items-center gap-2 text-[11px] uppercase tracking-wide text-slate-500">
              <span className="h-px flex-1 bg-slate-800" />
              {t('or')}
              <span className="h-px flex-1 bg-slate-800" />
            </div>
            <GoogleSignInButton
              text={mode === 'login' ? 'signin_with' : 'signup_with'}
              onCredential={idToken =>
                run(
                  async () => {
                    await loginWithGoogle(idToken)
                    navigate('/')
                  },
                  err => {
                    const key = errorKey(err)
                    return key === 'errNetwork' || key === 'errTooMany' ? key : 'errGoogle'
                  }
                )
              }
              onError={() => setError('errGoogle')}
            />
          </>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {signingIn ? (
            <button
              type="button"
              className={link}
              data-count={mode === 'login' ? 'click_signup' : undefined}
              onClick={() => go(mode === 'login' ? 'register' : 'login')}
            >
              {t(mode === 'login' ? 'toRegister' : 'toLogin')}
            </button>
          ) : (
            <button type="button" className={link} onClick={() => go('login')}>
              {t('backToLogin')}
            </button>
          )}
          {mode === 'login' && (
            <button type="button" className={link} onClick={() => go('forgot')}>
              {t('forgotLink')}
            </button>
          )}
          {mode === 'reset' && (
            <button type="button" className={link} disabled={loading} onClick={() => run(sendCode)}>
              {t('resend')}
            </button>
          )}
        </div>
      </Card>
      <Link to="/" className="text-xs text-slate-500 hover:text-slate-300">
        {t('backHome')}
      </Link>
    </div>
  )
}
