import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { claimContacts, disputeClaim, reviewClaim } from '../lib/api'
import { Link } from '../lib/router'
import { Badge, ErrorBox } from './ui'

export default function ClaimCard({ claim, onChange }) {
  const { user, isAdmin } = useAuth()
  const [note, setNote] = useState('')
  const [contacts, setContacts] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const mine = claim.claimant_id === user.id
  const poster = claim.item?.owner_id === user.id
  const canReview = (poster && claim.status === 'pending') ||
    (isAdmin && !mine && ['pending', 'disputed'].includes(claim.status))
  const canDispute = mine && claim.status === 'rejected' && !claim.disputed_at && claim.item

  async function run(action, after = onChange) {
    setBusy(true)
    setError('')
    try {
      const result = await action()
      await after?.(result)
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <article className="panel space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge value={claim.status} />
        {claim.item
          ? <Link to={`/items/${claim.item.id}`} className="font-semibold underline">{claim.item.title}</Link>
          : <span className="font-semibold">Listing no longer available</span>}
        {claim.claimant?.full_name && !mine && <span className="text-ink/60">by {claim.claimant.full_name}</span>}
      </div>
      <p className="whitespace-pre-wrap break-words">{claim.message}</p>
      {claim.decision_note && <p className="text-ink/70"><strong>Reviewer note:</strong> {claim.decision_note}</p>}
      {claim.dispute_reason && <p className="text-ink/70"><strong>Dispute:</strong> {claim.dispute_reason}</p>}

      {(canReview || canDispute) && (
        <label className="block font-medium">
          {canReview ? 'Note to claimant (optional)' : 'Why should an admin review this?'}
          <textarea className="field" rows="2" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {canReview && (
          <>
            <button className="btn btn-primary" disabled={busy}
              onClick={() => window.confirm('Approve this claim? Contact details will be shared and the listing marked resolved.') && run(() => reviewClaim(claim.id, true, note))}>
              Approve claim
            </button>
            <button className="btn btn-danger" disabled={busy} onClick={() => run(() => reviewClaim(claim.id, false, note))}>Reject claim</button>
          </>
        )}
        {canDispute && (
          <button className="btn btn-ghost" disabled={busy || note.trim().length < 10} onClick={() => run(() => disputeClaim(claim.id, note.trim()))}>
            Send to admin (min. 10 characters)
          </button>
        )}
        {claim.status === 'approved' && !contacts && (
          <button className="btn btn-tag" disabled={busy} onClick={() => run(() => claimContacts(claim.id), setContacts)}>Show contact details</button>
        )}
      </div>
      {contacts?.map((c) => (
        <p key={c.party} className="break-words rounded-lg bg-found/10 p-3">
          <strong>{c.party}:</strong> {c.full_name || 'No name'}, <a className="underline" href={`mailto:${c.email}`}>{c.email}</a>
          {c.phone && <>, <a className="underline" href={`tel:${c.phone}`}>{c.phone}</a></>}
        </p>
      ))}
      {error && <ErrorBox message={error} />}
    </article>
  )
}
