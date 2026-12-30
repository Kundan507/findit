import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listClaims, listItems } from '../lib/api'
import { PAGE_SIZE } from '../lib/constants'
import { Link } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ItemCard, { ItemGrid } from '../components/ItemCard'
import ClaimCard from '../components/ClaimCard'
import { Empty, ErrorBox, Spinner, Stat } from '../components/ui'

async function allMine(ownerId) {
  const rows = []
  for (let page = 0; ; page++) {
    const batch = await listItems({ ownerId, page })
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) return rows
  }
}

export default function Dashboard() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('items')
  const page = useAsync(async () => {
    const [items, claims] = await Promise.all([allMine(user.id), listClaims()])
    return {
      items,
      received: claims.filter((c) => c.item?.owner_id === user.id),
      sent: claims.filter((c) => c.claimant_id === user.id),
    }
  }, [user.id])

  if (page.loading && !page.data) return <Spinner />
  if (page.error) return <ErrorBox message={page.error} onRetry={page.reload} />
  const { items, received, sent } = page.data
  const tabs = { items: 'My listings', received: 'Claims to review', sent: 'My claims' }
  const claims = tab === 'received' ? received : sent

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Hello, {profile?.full_name || 'there'}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open listings" value={items.filter((i) => i.status === 'open').length} />
        <Stat label="Claims to review" value={received.filter((c) => c.status === 'pending').length} />
        <Stat label="My claims" value={sent.length} />
        <Stat label="Resolved" value={items.filter((i) => i.status === 'resolved').length} />
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)} className={`btn ${tab === key ? 'bg-ink text-white' : 'btn-ghost'}`}>{label}</button>
        ))}
      </div>
      {tab === 'items' ? (
        items.length ? <ItemGrid>{items.map((i) => <ItemCard key={i.id} item={i} />)}</ItemGrid>
          : <Empty title="You have no listings"><Link to="/report" className="btn btn-primary">Report an item</Link></Empty>
      ) : claims.length ? (
        <div className="space-y-3">{claims.map((c) => <ClaimCard key={c.id} claim={c} onChange={page.reload} />)}</div>
      ) : (
        <Empty title="No claims here">{tab === 'received' ? 'Claims on your listings will appear here.' : 'Claims you submit will appear here.'}</Empty>
      )}
    </div>
  )
}
