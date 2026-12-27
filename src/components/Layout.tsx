import { Suspense } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppLocale, useDocumentLang } from '../i18n/app'
import type { AppKey } from '../i18n/app'
import { LangToggle } from './landing-shared'

const NAV: { to: string; label: AppKey | null; end?: boolean }[] = [
  { to: '/', label: 'navDashboard', end: true },
  { to: '/tasks', label: 'navTasks' },
  { to: '/people', label: 'navPeople' },
  { to: '/offerings', label: 'navOfferings' },
  { to: '/chat', label: 'navChat' },
  { to: '/profile', label: 'navProfile' },
  { to: '/console', label: null },
]

export function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { locale, setLocale, t } = useAppLocale()
  useDocumentLang(locale)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-slate-800 bg-slate-900/80 p-3 md:w-48 md:border-r md:border-b-0">
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
          <h1 className="text-lg font-bold text-white">LalaTask</h1>
          <LangToggle locale={locale} setLocale={setLocale} />
        </div>
        {/* Phones get one row that scrolls sideways instead of a side column. */}
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `shrink-0 rounded-md px-2.5 py-1.5 text-sm transition ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`
              }
            >
              {item.label ? t(item.label) : 'API Console'}
            </NavLink>
          ))}
        </nav>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-800 pt-3 text-xs text-slate-400 md:mt-auto md:block md:pt-4">
          <NavLink
            to="/profile"
            className="flex min-w-0 items-center md:mb-2 gap-2 rounded-md p-1 transition hover:bg-slate-800"
          >
            {user?.avatar?.url ? (
              <img
                src={user.avatar.url}
                alt=""
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[11px] font-semibold text-indigo-300">
                {(user?.user_name ?? user?.email ?? '?').slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-200">
                {user?.user_name ?? user?.email}
              </span>
              <span className="block truncate text-slate-500">{user?.email}</span>
            </span>
          </NavLink>
          <button
            onClick={handleLogout}
            className="shrink-0 text-rose-400 hover:text-rose-300"
          >
            {t('logOut')}
          </button>
        </div>
      </aside>
      <main className="min-h-0 flex-1 overflow-auto p-4">
        {/* Boundary here so lazy pages load without blanking the sidebar. */}
        <Suspense
          fallback={<div className="p-12 text-sm text-slate-400">Loading…</div>}
        >
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
