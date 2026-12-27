import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { FirstSteps, HeardFrom } from '../components/FirstSteps'
import { useAppLocale } from '../i18n/app'
import type { AppKey, AppT } from '../i18n/app'

type Tone = 'default' | 'urgent' | 'warning' | 'good'

const TONE: Record<Tone, { value: string; chip: string }> = {
  default: { value: 'text-white', chip: 'bg-slate-800 text-slate-300' },
  urgent: { value: 'text-rose-300', chip: 'bg-rose-500/15 text-rose-300' },
  warning: { value: 'text-amber-300', chip: 'bg-amber-500/15 text-amber-300' },
  good: { value: 'text-emerald-300', chip: 'bg-emerald-500/15 text-emerald-300' },
}

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function greeting(): AppKey {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

// Inline value+label chip — the breakdown reads as one scannable strip
// instead of a grid of boxes.
function StatChip({
  label,
  value,
  tone = 'default',
}: {
  label: string
  value: unknown
  tone?: Tone
}) {
  const n = num(value)
  const dimmed = n === 0 && tone !== 'default'
  const t = dimmed ? TONE.default : TONE[tone]
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-md bg-slate-800/60 px-2 py-1">
      <span className={`text-sm font-bold ${t.value}`}>{n}</span>
      <span className="text-[11px] text-slate-400">{label}</span>
    </span>
  )
}

// A highlighted card for things that need attention right now.
function AttentionCard({
  label,
  value,
  tone,
  hint,
  t: translate,
}: {
  label: string
  value: number
  tone: Tone
  hint: string
  t: AppT
}) {
  const active = value > 0
  const t = active ? TONE[tone] : TONE.default
  return (
    <Link
      to="/tasks"
      className={`flex flex-col rounded-lg border p-3 transition hover:border-slate-600 ${
        active ? 'border-slate-700 bg-slate-900' : 'border-slate-800 bg-slate-900/40'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${t.chip}`}>
          {translate(active ? 'needsAction' : 'allClear')}
        </span>
      </div>
      <p className={`mt-1 text-2xl font-bold ${t.value}`}>{value}</p>
      <p className="text-xs text-slate-500">{hint}</p>
    </Link>
  )
}

// Sent / received summary: headline total, a finished-progress bar, and the breakdown.
function RoleSection({
  title,
  cta,
  to,
  t,
  total,
  initiated,
  finished,
  canceled,
  overdue,
  todayDue,
  tomorrowDue,
  weekDue,
}: {
  title: string
  cta: string
  to: string
  t: AppT
  total: number
  initiated: number
  finished: number
  canceled: number
  overdue: number
  todayDue: number
  tomorrowDue: number
  weekDue: number
}) {
  const pct = total > 0 ? Math.round((finished / total) * 100) : 0
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
      <div className="mb-2 flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold text-slate-300">{title}</h3>
          <p className="text-2xl font-bold text-white">{total}</p>
        </div>
        <Link
          to={to}
          className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
        >
          {cta} →
        </Link>
      </div>

      <div className="mb-2">
        <div className="mb-1 flex justify-between text-xs text-slate-400">
          <span>{finished} {t('chipFinished')}</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <StatChip label={t('chipInProgress')} value={initiated} />
        <StatChip label={t('chipFinished')} value={finished} tone="good" />
        <StatChip label={t('chipCanceled')} value={canceled} />
        <StatChip label={t('chipOverdue')} value={overdue} tone="urgent" />
        <StatChip label={t('chipToday')} value={todayDue} tone="warning" />
        <StatChip label={t('chipTomorrow')} value={tomorrowDue} />
        <StatChip label={t('chipWeek')} value={weekDue} />
      </div>
    </section>
  )
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded-lg border border-slate-800 bg-slate-900/60" />
        ))}
      </div>
      <div className="h-28 rounded-xl border border-slate-800 bg-slate-900/40" />
      <div className="h-28 rounded-xl border border-slate-800 bg-slate-900/40" />
    </div>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  const { t } = useAppLocale()
  const id = user?.id

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', id],
    enabled: !!id,
    queryFn: async () => {
      // tz: the server buckets "due today/tomorrow" by the browser's calendar day.
      const res = await api.get(`/dashboard/${id}`, {
        params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
      })
      return res.data as Record<string, unknown>
    },
  })

  const name = user?.user_name || user?.email?.split('@')[0] || ''

  // Still learning the app: hasn't finished a task or hasn't sent one, and has
  // so few that the hint is news rather than nagging.
  const newcomer =
    !!data &&
    (num(data.workerCountFinished) === 0 || num(data.userCountSent) === 0) &&
    num(data.userCountSent) + num(data.workerCountReceived) < 5

  const totalOverdue =
    data ? num(data.userCountOverDue) + num(data.workerCountOverDue) : 0
  const totalDueToday =
    data ? num(data.userCountTodayDue) + num(data.workerCountTodayDue) : 0
  const totalDueTomorrow =
    data ? num(data.userCountTomorrowDue) + num(data.workerCountTomorrowDue) : 0
  const totalInProgress =
    data ? num(data.userCountInitiated) + num(data.workerCountInitiated) : 0

  return (
    <div>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">
            {t(greeting())}, {name} 👋
          </h2>
          <p className="text-xs text-slate-400">
            {t('subtitle')}
          </p>
        </div>
        {data && (
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            {t(isFetching ? 'refreshing' : 'refresh')}
          </button>
        )}
      </div>

      {isLoading && <Skeleton />}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
          <p className="text-sm font-medium text-rose-300">
            {t('loadError')}
          </p>
          <p className="mt-1 text-xs text-rose-400/80">
            <button onClick={() => refetch()} className="underline hover:text-rose-200">
              {t('tryAgain')}
            </button>
          </p>
        </div>
      )}

      {data && (
        <div className="space-y-3">
          {newcomer && (
            <FirstSteps
              received={num(data.workerCountFinished) > 0}
              sent={num(data.userCountSent) > 0}
              t={t}
            />
          )}
          <HeardFrom t={t} />

          {/* Attention row — surfaces what's urgent across both roles. */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <AttentionCard
              t={t}
              label={t('overdue')}
              value={totalOverdue}
              tone="urgent"
              hint={t('overdueHint')}
            />
            <AttentionCard
              t={t}
              label={t('dueToday')}
              value={totalDueToday}
              tone="warning"
              hint={t('dueTodayHint')}
            />
            <AttentionCard
              t={t}
              label={t('dueTomorrow')}
              value={totalDueTomorrow}
              tone="default"
              hint={t('dueTomorrowHint')}
            />
            <AttentionCard
              t={t}
              label={t('inProgress')}
              value={totalInProgress}
              tone="default"
              hint={t('inProgressHint')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-sm text-slate-400">
            <span>
              <span className="font-semibold text-white">
                {num(data.countFollowing)}
              </span>{' '}
              {t('following')}
            </span>
            <span className="text-slate-700">·</span>
            <span>
              <span className="font-semibold text-white">
                {num(data.countFollowers)}
              </span>{' '}
              {t('followers')}
            </span>
            <Link
              to="/people"
              className="ml-auto text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              {t('managePeople')} →
            </Link>
          </div>

          <RoleSection
            title={t('sentTitle')}
            cta={t('sentCta')}
            to="/tasks"
            t={t}
            total={num(data.userCountSent)}
            initiated={num(data.userCountInitiated)}
            finished={num(data.userCountFinished)}
            canceled={num(data.userCountCanceled)}
            overdue={num(data.userCountOverDue)}
            todayDue={num(data.userCountTodayDue)}
            tomorrowDue={num(data.userCountTomorrowDue)}
            weekDue={num(data.userCountThisWeekDue)}
          />

          <RoleSection
            title={t('receivedTitle')}
            cta={t('receivedCta')}
            to="/tasks?tab=received"
            t={t}
            total={num(data.workerCountReceived)}
            initiated={num(data.workerCountInitiated)}
            finished={num(data.workerCountFinished)}
            canceled={num(data.workerCountCanceled)}
            overdue={num(data.workerCountOverDue)}
            todayDue={num(data.workerCountTodayDue)}
            tomorrowDue={num(data.workerCountTomorrowDue)}
            weekDue={num(data.workerCountThisWeekDue)}
          />
        </div>
      )}
    </div>
  )
}
