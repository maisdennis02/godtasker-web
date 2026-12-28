import { useState } from 'react'
import { useAppLocale } from '../i18n/app'
import { Button, Field, Textarea } from './ui'

// The requester's answer to a finished task: approve it, or send it back
// saying what to redo (the server requires that text).
export function ApprovalActions({
  pending,
  onApprove,
  onSendBack,
}: {
  pending: 'approve' | 'reopen' | null
  onApprove: () => void
  onSendBack: (feedback: string) => void
}) {
  const { t } = useAppLocale()
  const [writing, setWriting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const neutral = 'min-w-24 bg-slate-700 hover:bg-slate-600'

  if (!writing) {
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          className="min-w-24 bg-emerald-600 hover:bg-emerald-500"
          onClick={onApprove}
          disabled={!!pending}
        >
          {t(pending === 'approve' ? 'tApproving' : 'tApprove')}
        </Button>
        <Button className={neutral} onClick={() => setWriting(true)} disabled={!!pending}>
          {t('tSendBack')}
        </Button>
      </div>
    )
  }

  return (
    <form
      className="mt-2 max-w-md"
      onSubmit={e => {
        e.preventDefault()
        if (feedback.trim()) onSendBack(feedback.trim())
      }}
    >
      <Field label={t('tFeedbackLabel')}>
        <Textarea
          rows={3}
          autoFocus
          maxLength={2200}
          value={feedback}
          onChange={e => setFeedback(e.target.value)}
        />
      </Field>
      <p className="mt-1 text-[11px] text-slate-500">{t('tFeedbackHint')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="submit" className="min-w-24" disabled={!!pending || !feedback.trim()}>
          {t(pending === 'reopen' ? 'tSendingBack' : 'tSendBack')}
        </Button>
        <Button
          type="button"
          className={neutral}
          onClick={() => setWriting(false)}
          disabled={!!pending}
        >
          {t('cancel')}
        </Button>
      </div>
    </form>
  )
}
