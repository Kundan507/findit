import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react'

export const Spinner = ({ label = 'Loading' }) => (
  <div role="status" className="flex items-center justify-center gap-2 py-16 text-ink/60">
    <LoaderCircle className="size-5 animate-spin" aria-hidden /> {label}
  </div>
)

export const ErrorBox = ({ message, onRetry }) => (
  <div role="alert" className="my-3 flex flex-wrap items-center gap-3 rounded-lg border border-lost/30 bg-lost/5 p-4 text-lost">
    <CircleAlert className="size-5 shrink-0" aria-hidden />
    <p className="min-w-0 flex-1">{message}</p>
    {onRetry && <button className="btn btn-danger" onClick={onRetry}>Try again</button>}
  </div>
)

export const Empty = ({ title, children }) => (
  <div className="rounded-xl border-2 border-dashed border-ink/15 px-6 py-12 text-center">
    <Inbox className="mx-auto mb-3 size-8 text-ink/40" aria-hidden />
    <h3 className="text-lg font-semibold">{title}</h3>
    <div className="mt-2 text-ink/70">{children}</div>
  </div>
)

const TONES = {
  lost: 'bg-lost/10 text-lost', found: 'bg-found/10 text-found', approved: 'bg-found/10 text-found',
  resolved: 'bg-brand/10 text-brand', pending: 'bg-tag/40 text-ink', disputed: 'bg-tag text-ink',
  rejected: 'bg-lost/10 text-lost', removed: 'bg-ink/10 text-ink', open: 'bg-ink/5 text-ink',
}
export const Badge = ({ value }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold capitalize ${TONES[value] ?? ''}`}>{value}</span>
)

export const Stat = ({ label, value }) => (
  <div className="panel">
    <p className="font-display text-3xl font-extrabold">{value ?? '–'}</p>
    <p className="text-ink/60">{label}</p>
  </div>
)
