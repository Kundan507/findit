import { useState } from 'react'
import { adminSetBlocked, adminSetItemStatus, adminStats, deleteItem, listClaims, listItems, listProfiles } from '../lib/api'
import { PAGE_SIZE } from '../lib/constants'
import { Link } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ClaimCard from '../components/ClaimCard'
import { Badge, Empty, ErrorBox, Spinner, Stat } from '../components/ui'

export default function Admin() {
  const [tab, setTab] = useState('claims')
  const [pageNo, setPageNo] = useState(0)
  const [q, setQ] = useState('')
  const [actionError, setActionError] = useState('')
  const stats = useAsync(adminStats, [])
  const list = useAsync(async () => {
    const rows = tab === 'claims' ? await listClaims({ status: 'disputed' })
      : tab === 'listings' ? await listItems({ q, page: pageNo })
      : await listProfiles()
    return { tab, rows }
  }, [tab, pageNo, q])

  const refresh = () => Promise.all([stats.reload(), list.reload()])
  async function run(action) {
    setActionError('')
    try { await action(); await refresh() } catch (e) { setActionError(e.message) }
  }
  const rows = list.data?.tab === tab ? list.data.rows : null

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Admin dashboard</h1>
      {stats.error && <ErrorBox message={stats.error} onRetry={stats.reload} />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Lost items" value={stats.data?.lost} />
        <Stat label="Found items" value={stats.data?.found} />
        <Stat label="Pending claims" value={stats.data?.pending} />
        <Stat label="Disputed claims" value={stats.data?.disputed} />
        <Stat label="Resolved cases" value={stats.data?.resolved} />
      </div>
      <div className="flex flex-wrap gap-2">
        {[['claims', 'Disputed claims'], ['listings', 'Listings'], ['users', 'Users']].map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)} className={`btn ${tab === key ? 'bg-ink text-white' : 'btn-ghost'}`}>{label}</button>
        ))}
      </div>
      {tab === 'listings' && (
        <label className="block font-medium">Search listings
          <input type="search" className="field" value={q} onChange={(e) => { setQ(e.target.value); setPageNo(0) }} />
        </label>
      )}
      {actionError && <ErrorBox message={actionError} />}
      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {!rows && !list.error && <Spinner />}
      {rows?.length === 0 && <Empty title={tab === 'claims' ? 'No disputed claims' : 'Nothing here'} />}
      <div className="space-y-3">
        {tab === 'claims' && rows?.map((c) => <ClaimCard key={c.id} claim={c} onChange={refresh} />)}
        {tab === 'listings' && rows?.map((item) => (
          <div key={item.id} className="panel flex flex-wrap items-center gap-2">
            <Badge value={item.type} /><Badge value={item.status} />
            <Link to={`/items/${item.id}`} className="mr-auto min-w-0 break-words font-semibold underline">{item.title}</Link>
            <button className="btn btn-ghost" onClick={() => run(() => adminSetItemStatus(item.id, item.status === 'removed' ? 'open' : 'removed'))}>
              {item.status === 'removed' ? 'Restore' : 'Hide'}
            </button>
            <button className="btn btn-danger" onClick={() => window.confirm(`Delete "${item.title}" and its claims permanently?`) && run(() => deleteItem(item))}>Delete</button>
          </div>
        ))}
        {tab === 'users' && rows?.map((u) => (
          <div key={u.id} className="panel flex flex-wrap items-center gap-3">
            <div className="mr-auto min-w-0">
              <p className="break-words font-semibold">{u.full_name || 'Unnamed user'}</p>
              <p className="text-ink/60">{u.role}{u.phone && `, ${u.phone}`}{u.is_blocked && ', blocked'}</p>
            </div>
            {u.role !== 'admin' && (
              <button className={`btn ${u.is_blocked ? 'btn-ghost' : 'btn-danger'}`} onClick={() => run(() => adminSetBlocked(u.id, !u.is_blocked))}>
                {u.is_blocked ? 'Unblock' : 'Block'}
              </button>
            )}
          </div>
        ))}
      </div>
      {tab === 'listings' && (
        <div className="flex justify-between">
          <button className="btn btn-ghost" disabled={pageNo === 0} onClick={() => setPageNo(pageNo - 1)}>Previous</button>
          <button className="btn btn-ghost" disabled={!rows || rows.length < PAGE_SIZE} onClick={() => setPageNo(pageNo + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}
