import { useState } from 'react'

// Copies text; if the clipboard is blocked, shows it in a prompt to copy by hand.
export function CopyButton({
  text,
  label,
  doneLabel,
  small = false,
}: {
  text: string
  label: string
  doneLabel: string
  small?: boolean
}) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 2000)
        } catch {
          window.prompt(label, text)
        }
      }}
      className={`border border-slate-700 font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white ${
        small ? 'rounded-lg px-3 py-1.5 text-xs' : 'rounded-xl px-5 py-3 text-sm'
      }`}
    >
      {copied ? doneLabel : label}
    </button>
  )
}
