import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { uploadProofPhoto } from '../lib/proofPhoto'
import { useAuth } from '../auth/AuthContext'
import { useAppLocale } from '../i18n/app'
import type { AppKey } from '../i18n/app'
import { Button, DetailRow, Field, Input, Textarea } from '../components/ui'
import { ApprovalActions } from '../components/ApprovalActions'
import { Modal } from '../components/Modal'
import { DateTimePicker } from '../components/DateTimePicker'
import { formatDate, formatPrice, localToISO, nowLocalInputValue, toLocalInput } from '../lib/format'
import type { SubTask, Task, User } from '../types'

type Tab = 'sent' | 'received'
type Action = 'start' | 'done' | 'approve' | 'reopen'

// Progress over a task's subtask checklist. No subtasks => allDone (nothing gates
// completion), mirroring the backend gate in TaskConfirmController.
function subtaskStats(list?: SubTask[] | null) {
  const items = list ?? []
  const total = items.length
  const done = items.filter(s => s.complete).length
  const pct = total === 0 ? 0 : (done / total) * 100
  return { total, done, pct, allDone: total === 0 || done === total }
}

// Checklist shown in the expanded card. Editable only for the assignee on an open
// task; otherwise rendered read-only for the requester to watch progress.
function SubtaskList({
  list,
  editable,
  onToggle,
  busy,
}: {
  list: SubTask[]
  editable: boolean
  onToggle?: (index: number) => void
  busy?: boolean
}) {
  const { t } = useAppLocale()
  return (
    <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
      <p className="text-xs font-medium text-slate-400">{t('tSubtasks')}</p>
      {list.map((s, i) => (
        <label
          key={s.id ?? i}
          className={`flex items-center gap-2 text-xs ${
            editable ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <input
            type="checkbox"
            checked={!!s.complete}
            disabled={!editable || busy}
            onChange={() => onToggle?.(i)}
            className="h-3.5 w-3.5 shrink-0 rounded border-slate-600 accent-emerald-500 disabled:opacity-60"
          />
          <span className={s.complete ? 'text-slate-500 line-through' : 'text-slate-300'}>
            {s.description || `${t('tItem')} ${i + 1}`}
          </span>
        </label>
      ))}
    </div>
  )
}

// A yes/no option of the task form, with a line saying what it does.
function Option({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-200">
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-500"
      />
      <span>
        {label}
        <span className="block text-[11px] text-slate-500">{hint}</span>
      </span>
    </label>
  )
}

function peerLabel(u?: User, email?: string): string {
  if (u) {
    const full = [u.first_name, u.last_name].filter(Boolean).join(' ').trim()
    return u.user_name || full || u.email || email || 'someone'
  }
  return email || 'someone'
}

// Urgency chip derived from the due date — only for still-open tasks.
function dueState(task: Task): { label: AppKey; cls: string } | null {
  if (task.end_date || task.canceled_at || !task.due_date) return null
  const due = new Date(task.due_date)
  if (Number.isNaN(due.getTime())) return null
  const ms = due.getTime() - Date.now()
  const day = 86_400_000
  if (ms < 0) return { label: 'tOverdue', cls: 'bg-rose-500/15 text-rose-300' }
  if (ms < day) return { label: 'tDueToday', cls: 'bg-amber-500/15 text-amber-300' }
  if (ms < 2 * day)
    return { label: 'tDueTomorrow', cls: 'bg-slate-700 text-slate-300' }
  return null
}

// The full set of task fields, shown when a row is expanded.
function TaskDetails({ task }: { task: Task }) {
  const { t } = useAppLocale()
  const requester = peerLabel(task.requester, task.requester_email)
  const assignee = peerLabel(task.assignee, task.assignee_email)
  const status: AppKey = task.canceled_at
    ? 'tCanceled'
    : task.end_date
    ? 'tCompleted'
    : task.approval_requested_at
    ? 'tAwaiting'
    : task.initiated_at
    ? 'inProgress'
    : 'tPending'

  return (
    <div className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 border-t border-slate-800 pt-2 sm:grid-cols-2">
      <DetailRow label={t('tStatus')} value={t(status)} />
      <DetailRow
        label={t('tRequester')}
        value={`${requester}${task.requester_email ? ` · ${task.requester_email}` : ''}`}
      />
      <DetailRow
        label={t('tAssignee')}
        value={`${assignee}${task.assignee_email ? ` · ${task.assignee_email}` : ''}`}
      />
      <DetailRow
        label={t('tStart')}
        value={task.start_date ? formatDate(task.start_date) : null}
      />
      <DetailRow
        label={t('tDue')}
        value={task.due_date ? formatDate(task.due_date) : null}
      />
      <DetailRow
        label={t('tStarted')}
        value={task.initiated_at ? formatDate(task.initiated_at) : null}
      />
      <DetailRow
        label={t('tCompleted')}
        value={task.end_date ? formatDate(task.end_date) : null}
      />
      <DetailRow
        label={t('tCanceled')}
        value={task.canceled_at ? formatDate(task.canceled_at) : null}
      />
      <DetailRow
        label={t('tPoints')}
        value={task.points != null ? String(task.points) : null}
      />
      <DetailRow
        label={t('tPrice')}
        value={task.price != null ? formatPrice(task.price) : null}
      />
    </div>
  )
}

function TaskCard({
  task,
  tab,
  onStart,
  onDone,
  onEdit,
  onDelete,
  onToggleSubtask,
  onApprove,
  onSendBack,
  pending,
  subtaskBusy,
  deleting,
  actionError,
  defaultOpen = false,
}: {
  task: Task
  tab: Tab
  onStart?: () => void
  onDone?: (photo?: File) => void
  onEdit?: () => void
  onDelete?: () => void
  onToggleSubtask?: (index: number) => void
  onApprove: () => void
  onSendBack: (feedback: string) => void
  pending?: Action | null
  subtaskBusy?: boolean
  deleting?: boolean
  actionError?: string | null
  defaultOpen?: boolean
}) {
  // On the "sent" tab the relevant peer is the assignee; on "received", the requester.
  const peer =
    tab === 'sent'
      ? peerLabel(task.assignee, task.assignee_email)
      : peerLabel(task.requester, task.requester_email)
  const due = dueState(task)
  const inProgress = !!task.initiated_at && !task.end_date && !task.canceled_at
  const showActions = tab === 'received'
  // Finished by the assignee, waiting for the requester's OK.
  const awaiting = !!task.approval_requested_at && !task.end_date && !task.canceled_at
  // A task can be finished without "Start"; once awaiting it can't be edited or deleted.
  const notStarted =
    !task.initiated_at && !task.end_date && !task.canceled_at && !awaiting
  const stats = subtaskStats(task.sub_task_list)
  // The assignee ticks off subtasks on an open received task; the requester only watches.
  const editable = tab === 'received' && !awaiting && !task.end_date && !task.canceled_at
  const { t } = useAppLocale()
  const [expanded, setExpanded] = useState(defaultOpen)
  const photoInput = useRef<HTMLInputElement>(null)

  return (
    <div>
      {/* Collapsed row: everything needed for triage on one slim line. */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
        className="flex w-full flex-wrap items-center gap-x-2 gap-y-0.5 px-3 py-1.5 text-left transition hover:bg-slate-800/40"
      >
        <span
          className={`text-xs text-slate-500 transition-transform ${expanded ? 'rotate-90' : ''}`}
          aria-hidden
        >
          ▸
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-100">
          {task.name || `Task #${task.id}`}
        </span>
        {(inProgress || awaiting) && (
          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[11px] font-medium text-indigo-300">
            {t(awaiting ? 'tAwaiting' : 'inProgress')}
          </span>
        )}
        {due && (
          <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${due.cls}`}>
            {t(due.label)}
          </span>
        )}
        <span className="text-xs text-slate-500">
          {tab === 'sent' ? '→ ' : '← '}
          <span className="text-slate-300">{peer}</span>
        </span>
        {task.due_date && (
          <span className="hidden text-xs text-slate-500 md:inline">
            {formatDate(task.due_date)}
          </span>
        )}
        {stats.total > 0 && (
          <span className="hidden items-center gap-1.5 sm:flex">
            <span className="text-[11px] tabular-nums text-slate-500">
              {stats.done}/{stats.total}
            </span>
            <span className="h-1 w-10 overflow-hidden rounded-full bg-slate-800">
              <span
                className="block h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${stats.pct}%` }}
              />
            </span>
          </span>
        )}
      </button>

      {expanded && (
        <div className="px-3 pb-2.5 pl-7">
          {task.description && (
            <p className="mb-2 whitespace-pre-wrap text-xs text-slate-400">
              {task.description}
            </p>
          )}
          <TaskDetails task={task} />
          {stats.total > 0 && (
            <SubtaskList
              list={task.sub_task_list ?? []}
              editable={editable}
              onToggle={onToggleSubtask}
              busy={subtaskBusy}
            />
          )}

          {task.signature?.url && (
            <a href={task.signature.url} target="_blank" rel="noreferrer" className="mt-2 block">
              <img
                src={task.signature.url}
                alt={t('tProof')}
                className="max-h-56 rounded-md border border-slate-700"
              />
            </a>
          )}

          {awaiting && (
            <p className="mt-2 text-xs text-amber-200">
              {t(tab === 'received' ? 'tAwaitingBody' : 'tDecide', { name: peer })}
            </p>
          )}

          {awaiting && tab === 'sent' && (
            <ApprovalActions
              pending={pending === 'approve' || pending === 'reopen' ? pending : null}
              onApprove={onApprove}
              onSendBack={onSendBack}
            />
          )}

          {editable && task.reopen_feedback && (
            <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200">
              <p className="font-medium">{t('tSentBack', { name: peer })}</p>
              <p className="mt-0.5 whitespace-pre-wrap break-words">{task.reopen_feedback}</p>
            </div>
          )}

          {actionError && (
            <p role="alert" className="mt-1.5 text-xs text-rose-400">
              {actionError}
            </p>
          )}

          {showActions && !awaiting && (
            <>
              <div className="mt-2 flex flex-wrap gap-2">
                {!task.initiated_at && (
                  <Button
                    className="min-w-24 bg-slate-700 hover:bg-slate-600"
                    onClick={onStart}
                    disabled={!!pending}
                  >
                    {t(pending === 'start' ? 'tStarting' : 'tStartBtn')}
                  </Button>
                )}
                <input
                  ref={photoInput}
                  type="file"
                  // Naming the types makes an iPhone hand over JPEG instead of HEIC.
                  accept="image/jpeg,image/png"
                  onChange={e => {
                    const file = e.target.files?.[0]
                    // Reset so picking the same file again still fires onChange.
                    e.target.value = ''
                    if (file) onDone?.(file)
                  }}
                  className="hidden"
                />
                <Button
                  className="min-w-24 bg-emerald-600 hover:bg-emerald-500"
                  onClick={() => (task.confirm_photo ? photoInput.current?.click() : onDone?.())}
                  disabled={!!pending || !stats.allDone || !!task.location_required}
                  title={stats.allDone ? undefined : t('tGate')}
                >
                  {t(
                    pending === 'done'
                      ? 'tFinishing'
                      : task.confirm_photo
                        ? 'tDonePhoto'
                        : 'tDone'
                  )}
                </Button>
              </div>
              {task.location_required && (
                <p className="mt-2 text-xs text-amber-200">{t('tNeedsPlace')}</p>
              )}
              {!stats.allDone && (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {stats.done}/{stats.total} · {t('tGate')}
                </p>
              )}
            </>
          )}

          {/* The requester can edit or delete a task they sent until the assignee starts it. */}
          {(onEdit || onDelete) && notStarted && (
            <div className="mt-2 flex gap-2">
              {onEdit && (
                <button
                  className="inline-flex min-w-24 items-center justify-center rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
                  onClick={onEdit}
                >
                  {t('tEdit')}
                </button>
              )}
              {onDelete && (
                <button
                  className="inline-flex min-w-24 items-center justify-center rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={onDelete}
                  disabled={deleting}
                >
                  {t(deleting ? 'tDeleting' : 'tDelete')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="animate-pulse divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-900/40">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="h-9" />
      ))}
    </div>
  )
}

// Looks like an email address — used to accept a free-typed email that isn't in
// the user list as a valid assignee.
const EMAIL_RE = /^\S+@\S+\.\S+$/

// Type a name or email; pick from matching users, or just type any email.
// `query` is what's shown; `email` is the resolved address submitted with the task.
function AssigneePicker({
  users,
  query,
  email,
  onChange,
}: {
  users: User[]
  query: string
  email: string
  onChange: (next: { query: string; email: string }) => void
}) {
  const { t } = useAppLocale()
  const [open, setOpen] = useState(false)

  const q = query.trim().toLowerCase()
  const matches = (
    q
      ? users.filter(u =>
          [u.user_name, u.first_name, u.last_name, u.email]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : users
  ).slice(0, 8)

  const handleType = (text: string) =>
    onChange({ query: text, email: EMAIL_RE.test(text.trim()) ? text.trim() : '' })

  const pick = (u: User) => {
    onChange({ query: peerLabel(u), email: u.email })
    setOpen(false)
  }

  return (
    <div className="relative">
      <Input
        value={query}
        onChange={e => {
          handleType(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder={t('tNameOrEmail')}
        // Browsers ignore autoComplete="off" for contact-like fields and show their
        // saved name/email overlay; "new-password" reliably suppresses that overlay
        // on a plain text input. The data-* attrs opt out of password-manager
        // overlays (Bitwarden, 1Password, LastPass, Dashlane), which also ignore "off".
        autoComplete="new-password"
        data-bwignore="true"
        data-1p-ignore="true"
        data-lpignore="true"
        data-form-type="other"
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-700 bg-slate-900 py-1 shadow-lg">
          {matches.map(u => {
            const selected = !!email && u.email === email
            return (
              <li key={u.id}>
                <button
                  type="button"
                  // Fire before the input's blur so the click registers.
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => pick(u)}
                  className={`flex w-full flex-col items-start px-2.5 py-1.5 text-left text-sm transition hover:bg-slate-800 ${
                    selected ? 'bg-slate-800' : ''
                  }`}
                >
                  <span className="text-slate-100">{peerLabel(u)}</span>
                  <span className="text-xs text-slate-500">{u.email}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function Tasks() {
  const { user } = useAuth()
  const { t } = useAppLocale()
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'received' ? 'received' : 'sent'
  const setTab = (next: Tab) => setParams({ tab: next }, { replace: true })

  const tasksQuery = useQuery({
    queryKey: ['tasks', tab, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      if (tab === 'sent') {
        const res = await api.get('/tasks/user/unfinished', {
          params: { requesterID: user?.id, nameFilter: '', assigneeNameFilter: '' },
        })
        return res.data as Task[]
      }
      const res = await api.get('/tasks/unfinished', {
        params: { assigneeID: user?.id, nameFilter: '' },
      })
      return res.data as Task[]
    },
  })

  // Only people the current user follows are suggested as assignees.
  const people = useQuery({
    queryKey: ['following', user?.user_name],
    enabled: !!user?.user_name,
    queryFn: async () =>
      (
        await api.get('/users/following', {
          params: { contactName: user?.user_name, nameFilter: '' },
        })
      ).data as User[],
  })

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [assigneeQuery, setAssigneeQuery] = useState('')
  const [assigneeEmail, setAssigneeEmail] = useState('')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [subtasks, setSubtasks] = useState<string[]>([])
  const [needPhoto, setNeedPhoto] = useState(false)
  const [needApproval, setNeedApproval] = useState(false)
  // When set, the form edits this already-sent (not yet accepted) task instead of
  // creating a new one. The "Send a task" modal doubles as the edit form.
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  // Per-task action state so only the clicked card shows a spinner.
  const [pending, setPending] = useState<{ id: number; action: Action } | null>(
    null
  )
  // Why the last action failed, per task.
  const [actionError, setActionError] = useState<{ id: number; message: string } | null>(
    null
  )
  // Which task currently has a subtask toggle in flight.
  const [togglingId, setTogglingId] = useState<number | null>(null)
  // Which task currently has a delete in flight.
  const [deletingId, setDeletingId] = useState<number | null>(null)

  // Start = accept the task: stamp initiated_at and notify the requester.
  const startTask = useMutation({
    mutationFn: async (task: Task) => {
      setPending({ id: task.id, action: 'start' })
      await api.put(`/tasks/${task.id}/notification/worker`, {
        status: { status: 2, comment: `Started "${task.name ?? `task #${task.id}`}"` },
        initiated_at: new Date().toISOString(),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
    onSettled: () => setPending(null),
  })

  // Done = confirm the task; the server stamps end_date and it leaves the open list.
  // The server rejects this with 400 until every subtask is complete.
  const doneTask = useMutation({
    mutationFn: async ({ task, photo }: { task: Task; photo?: File }) => {
      setPending({ id: task.id, action: 'done' })
      setActionError(null)
      const signature_id = photo ? await uploadProofPhoto(photo) : undefined
      await api.put(`/tasks/confirm/${task.id}`, {
        signature_id,
        messageTitle: 'Task completed',
        messageMessage: `"${task.name ?? `task #${task.id}`}" was marked done`,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (_err, { task, photo }) =>
      setActionError({ id: task.id, message: t(photo ? 'tPhotoError' : 'tDoneError') }),
    onSettled: () => setPending(null),
  })

  // Approve a finished task, or send it back with feedback. The list reloads on
  // failure too: the task may already have been answered in the app.
  const decideTask = useMutation({
    mutationFn: async ({ task, feedback }: { task: Task; feedback?: string }) => {
      setPending({ id: task.id, action: feedback ? 'reopen' : 'approve' })
      setActionError(null)
      if (feedback) await api.put(`/tasks/${task.id}/reopen`, { feedback })
      else await api.put(`/tasks/${task.id}/approve`)
    },
    onError: (_err, { task }) => setActionError({ id: task.id, message: t('actionError') }),
    onSettled: () => {
      setPending(null)
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  // Toggle one subtask's complete flag. Optimistically flips the cached task, then
  // posts the full updated list to the existing subtask-notification endpoint.
  const toggleSubtask = useMutation({
    mutationFn: async ({ task, index }: { task: Task; index: number }) => {
      const list = (task.sub_task_list ?? []).map((s, i) =>
        i === index ? { ...s, complete: !s.complete } : s
      )
      await api.put(`/tasks/${task.id}/notification/worker/subtask`, {
        position: index,
        text: ['Subtask', 'completed', '·', 'reopened'],
        sub_task_list: list,
      })
    },
    onMutate: async ({ task, index }) => {
      setTogglingId(task.id)
      const key = ['tasks', tab, user?.id]
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<Task[]>(key)
      qc.setQueryData<Task[]>(key, old =>
        (old ?? []).map(t =>
          t.id === task.id
            ? {
                ...t,
                sub_task_list: (t.sub_task_list ?? []).map((s, i) =>
                  i === index ? { ...s, complete: !s.complete } : s
                ),
              }
            : t
        )
      )
      return { prev, key }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(ctx.key, ctx.prev)
    },
    onSettled: () => {
      setTogglingId(null)
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  // Delete = drop a task the requester sent before it's been started. The server
  // hard-deletes; we only surface this for not-started tasks on the sent tab.
  const deleteTask = useMutation({
    mutationFn: async (task: Task) => {
      setDeletingId(task.id)
      await api.delete(`/tasks/${task.id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
    onSettled: () => setDeletingId(null),
  })

  const createTask = useMutation({
    mutationFn: async () => {
      const cleaned = subtasks.map(s => s.trim()).filter(Boolean)
      const res = await api.post('/tasks', {
        assignee_email: assigneeEmail,
        name,
        description,
        sub_task_list: cleaned.length
          ? cleaned.map((d, i) => ({
              id: i + 1,
              description: d,
              complete: false,
              order: i,
            }))
          : undefined,
        confirm_photo: needPhoto,
        approval_required: needApproval,
        start_date: localToISO(startDate),
        due_date: localToISO(dueDate),
      })
      return res.data
    },
    onSuccess: () => {
      closeForm()
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  // Clear the form and leave edit mode.
  function resetForm() {
    setEditingId(null)
    setName('')
    setDescription('')
    setSubtasks([])
    setAssigneeQuery('')
    setAssigneeEmail('')
    setStartDate('')
    setDueDate('')
    setNeedPhoto(false)
    setNeedApproval(false)
  }

  function closeForm() {
    setFormOpen(false)
    resetForm()
  }

  // Edit = save changes to an already-sent task. The update endpoint only touches
  // the task's own fields (not the assignee), so the assignee stays locked.
  const updateTask = useMutation({
    mutationFn: async () => {
      if (editingId == null) return
      const cleaned = subtasks.map(s => s.trim()).filter(Boolean)
      const res = await api.put(`/tasks/${editingId}`, {
        name,
        description,
        sub_task_list: cleaned.map((d, i) => ({
          id: i + 1,
          description: d,
          complete: false,
          order: i,
        })),
        confirm_photo: needPhoto,
        approval_required: needApproval,
        start_date: localToISO(startDate),
        due_date: localToISO(dueDate),
      })
      return res.data
    },
    onSuccess: () => {
      resetForm()
      setFormOpen(false)
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  // Load a sent task into the form and open the modal in edit mode.
  function startEdit(task: Task) {
    setEditingId(task.id)
    setName(task.name ?? '')
    setDescription(task.description ?? '')
    setSubtasks((task.sub_task_list ?? []).map(s => s.description ?? ''))
    setAssigneeQuery(peerLabel(task.assignee, task.assignee_email))
    setAssigneeEmail(task.assignee_email ?? '')
    setStartDate(task.start_date ? toLocalInput(new Date(task.start_date)) : '')
    setDueDate(task.due_date ? toLocalInput(new Date(task.due_date)) : '')
    setNeedPhoto(!!task.confirm_photo)
    setNeedApproval(!!task.approval_required)
    createTask.reset()
    updateTask.reset()
    setFormOpen(true)
  }

  const tasks = tasksQuery.data ?? []

  return (
    <div className="max-w-4xl">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-lg font-bold text-white">{t('navTasks')}</h2>
        <div className="flex gap-1.5">
          {(['sent', 'received'] as const).map(value => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`rounded-full px-3 py-0.5 text-xs transition ${
                value === tab
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t(value === 'sent' ? 'tSent' : 'tReceived')}
            </button>
          ))}
        </div>
        {tasksQuery.data && (
          <span className="text-xs text-slate-500">{tasks.length} {t('tOpen')}</span>
        )}
        <Button
          className="ml-auto"
          onClick={() => {
            createTask.reset()
            updateTask.reset()
            setFormOpen(true)
          }}
        >
          + {t('tNew')}
        </Button>
      </div>

      {tasksQuery.isLoading && <Skeleton />}
      {tasksQuery.error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {t('tLoadError')}
        </div>
      )}

      {tasksQuery.data && tasks.length > 0 && (
        <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-900/40">
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              tab={tab}
              // A single received task (the welcome one) shows its Start button right away.
              defaultOpen={tab === 'received' && tasks.length === 1}
              onStart={() => startTask.mutate(task)}
              onDone={photo => doneTask.mutate({ task, photo })}
              onEdit={tab === 'sent' ? () => startEdit(task) : undefined}
              onDelete={tab === 'sent' ? () => deleteTask.mutate(task) : undefined}
              onApprove={() => decideTask.mutate({ task })}
              onSendBack={feedback => decideTask.mutate({ task, feedback })}
              onToggleSubtask={index => toggleSubtask.mutate({ task, index })}
              pending={pending?.id === task.id ? pending.action : null}
              subtaskBusy={togglingId === task.id}
              deleting={deletingId === task.id}
              actionError={actionError?.id === task.id ? actionError.message : null}
            />
          ))}
        </div>
      )}

      {tasksQuery.data && tasks.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
          {tab === 'sent'
            ? t('tEmptySent')
            : t('tEmptyReceived')}
          {tab === 'sent' && (
            <button
              type="button"
              onClick={() => setTab('received')}
              className="mt-3 block w-full font-medium text-indigo-400 hover:text-indigo-300"
            >
              {t('tSeeReceived')} →
            </button>
          )}
        </div>
      )}

      <Modal
        open={formOpen}
        title={t(editingId ? 'tEditTitle' : 'tSendTitle')}
        onClose={closeForm}
      >
        <div className="flex flex-col gap-3">
          <Field label={t('tAssigneeLabel')}>
            {editingId ? (
              <>
                <Input value={assigneeQuery} disabled />
                <p className="mt-1 text-[11px] text-slate-500">
                  {t('tAssigneeLocked')}
                </p>
              </>
            ) : (
              <AssigneePicker
                users={people.data ?? []}
                query={assigneeQuery}
                email={assigneeEmail}
                onChange={next => {
                  setAssigneeQuery(next.query)
                  setAssigneeEmail(next.email)
                }}
              />
            )}
          </Field>
          <Field label={t('tTitle')}>
            <Input value={name} onChange={e => setName(e.target.value)} />
          </Field>
          <Field label={t('tDescription')}>
            <Textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </Field>
          <Field label={t('tSubtasks')}>
            <div className="flex flex-col gap-2">
              {subtasks.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={s}
                    placeholder={`${t('tStep')} ${i + 1}`}
                    onChange={e =>
                      setSubtasks(prev =>
                        prev.map((v, j) => (j === i ? e.target.value : v))
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks(prev => prev.filter((_, j) => j !== i))
                    }
                    aria-label={`${t('tRemoveStep')} ${i + 1}`}
                    className="shrink-0 rounded-md border border-slate-700 px-2 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSubtasks(prev => [...prev, ''])}
                className="self-start text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                + {t('tAddStep')}
              </button>
            </div>
          </Field>
          <Field label={t('tStartDate')}>
            <DateTimePicker
              value={startDate}
              min={nowLocalInputValue()}
              onChange={setStartDate}
              placeholder={t('tPickStart')}
            />
          </Field>
          <Field label={t('tDueDate')}>
            <DateTimePicker
              value={dueDate}
              min={startDate || nowLocalInputValue()}
              onChange={setDueDate}
              placeholder={t('tPickDue')}
            />
          </Field>
          <Option
            label={t('tNeedPhoto')}
            hint={t('tNeedPhotoHint')}
            checked={needPhoto}
            onChange={setNeedPhoto}
          />
          <Option
            label={t('tNeedApproval')}
            hint={t('tNeedApprovalHint')}
            checked={needApproval}
            onChange={setNeedApproval}
          />
          {editingId ? (
            <Button
              onClick={() => updateTask.mutate()}
              disabled={updateTask.isPending || !name}
            >
              {t(updateTask.isPending ? 'tSaving' : 'tSave')}
            </Button>
          ) : (
            <Button
              onClick={() => createTask.mutate()}
              disabled={createTask.isPending || !assigneeEmail || !name}
            >
              {t(createTask.isPending ? 'tSending' : 'tSend')}
            </Button>
          )}
          {!editingId && createTask.error && (
            <p className="text-xs text-rose-400">
              {t('tFormError')}
            </p>
          )}
          {editingId && updateTask.error && (
            <p className="text-xs text-rose-400">
              {t('tFormError')}
            </p>
          )}
        </div>
      </Modal>
    </div>
  )
}
