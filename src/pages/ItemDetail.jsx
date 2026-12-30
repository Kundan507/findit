import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { deleteItem, getItem, getPrivateDetails, listClaims, matchCandidates, setItemStatus, submitClaim } from '../lib/api'
import { findMatches } from '../lib/match'
import { Link, navigate } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ItemCard, { formatDate, ItemGrid, ItemImage } from '../components/ItemCard'
import ClaimCard from '../components/ClaimCard'
import { Badge, Empty, ErrorBox, Spinner } from '../components/ui'

export default function ItemDetail({ id }) {
  const { user, isAdmin, profile } = useAuth()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const page = useAsync(async () => {
    const item = await getItem(id)
    if (!item) return { item: null }
    const manages = Boolean(user) && (item.owner_id === user.id || isAdmin)
    const [secret, claims, candidates] = await Promise.all([
      manages ? getPrivateDetails(id) : null,
      user ? listClaims({ item_id: id }) : [],
      item.status === 'open' ? matchCandidates(item) : [],
    ])
    return { item, secret, claims, matches: findMatches(item, candidates) }
  }, [id, user?.id, isAdmin])

  if (page.loading && page.data?.item?.id !== id) return <Spinner />
  if (page.error) return <ErrorBox message={page.error} onRetry={page.reload} />
  const { item, secret, claims, matches } = page.data
  if (!item) return <Empty title="Listing not found"><Link to="/browse" className="underline">Back to listings</Link></Empty>

  const owner = user?.id === item.owner_id
  const myClaim = claims.find((c) => c.claimant_id === user?.id)
  const found = item.type === 'found'

  async function run(action) {
    setBusy(true)
    setActionError('')
    try { await action() } catch (e) { setActionError(e.message) }
    setBusy(false)
  }

  return (
    <div className="space-y-10">
      <article className="grid gap-6 md:grid-cols-2">
        <div className="hang-tag self-start pt-7"><ItemImage item={item} className="max-h-[28rem] min-h-60 w-full" /></div>
        <div className="space-y-4">
          <div className="flex gap-2"><Badge value={item.type} /><Badge value={item.status} /></div>
          <h1 className="break-words text-3xl font-extrabold">{item.title}</h1>
          <p className="whitespace-pre-wrap break-words">{item.description}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-ink/60">Category</dt><dd>{item.category}</dd>
            <dt className="text-ink/60">{found ? 'Found at' : 'Lost at'}</dt><dd className="break-words">{item.location}</dd>
            <dt className="text-ink/60">Date</dt><dd>{formatDate(item.event_date)}</dd>
          </dl>
          {secret && (
            <div className="rounded-lg bg-tag/30 p-3">
              <p className="font-semibold">Private detail (only you and admins see this)</p>
              <p className="whitespace-pre-wrap break-words">{secret.details}</p>
            </div>
          )}
          {owner && item.status !== 'removed' && (
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ghost" disabled={busy}
                onClick={() => run(async () => { await setItemStatus(id, item.status === 'open' ? 'resolved' : 'open'); await page.reload() })}>
                {item.status === 'open' ? 'Mark resolved' : 'Reopen listing'}
              </button>
              <button className="btn btn-danger" disabled={busy}
                onClick={() => window.confirm('Delete this listing and its claims permanently?') && run(async () => { await deleteItem(item); navigate('/dashboard') })}>
                Delete listing
              </button>
            </div>
          )}
          {!user && item.status === 'open' && <Link to={`/auth?next=/items/${id}`} className="btn btn-primary">Log in to {found ? 'claim this item' : 'say you found it'}</Link>}
          {user && !owner && !myClaim && item.status === 'open' && !profile?.is_blocked && (
            <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { await submitClaim(id, message.trim()); setMessage(''); await page.reload() }) }}>
              <label className="block font-semibold">
                {found ? 'Claim this item: how can you prove it is yours?' : 'Found it? Describe what you have and where'}
                <textarea className="field" rows="4" required minLength={10} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
              </label>
              <p className="text-sm text-ink/60">Only you, the person who posted this and admins can read it. Do not include passwords or ID numbers.</p>
              <button className="btn btn-primary" disabled={busy || message.trim().length < 10}>{busy ? 'Sending…' : 'Submit claim'}</button>
            </form>
          )}
          {actionError && <ErrorBox message={actionError} />}
        </div>
      </article>

      {claims?.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold">{owner || isAdmin ? 'Claims on this listing' : 'Your claim'}</h2>
          {claims.map((c) => <ClaimCard key={c.id} claim={c} onChange={page.reload} />)}
        </section>
      )}

      {item.status === 'open' && (
        <section>
          <h2 className="mb-3 text-2xl font-extrabold">Possible matches</h2>
          {matches.length === 0
            ? <Empty title="No matches yet">Check again later. New {found ? 'lost' : 'found'} reports are compared each time you open this page.</Empty>
            : <ItemGrid>{matches.map((m) => <ItemCard key={m.item.id} item={m.item}
                footer={<p className="text-sm"><strong>{m.score}% match.</strong> {m.reasons.join('. ')}</p>} />)}</ItemGrid>}
        </section>
      )}
    </div>
  )
}
