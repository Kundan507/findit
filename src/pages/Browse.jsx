import { useEffect, useState } from 'react'
import { listItems } from '../lib/api'
import { CATEGORIES, PAGE_SIZE } from '../lib/constants'
import ItemCard, { ItemGrid } from '../components/ItemCard'
import { Empty, ErrorBox, Spinner } from '../components/ui'

export default function Browse({ search }) {
  const initial = new URLSearchParams(search).get('q') ?? ''
  const [filters, setFilters] = useState({ q: initial, type: '', category: '', status: 'open' })
  const [state, setState] = useState({ items: [], loading: true, error: '', more: false })
  const [request, setRequest] = useState({ page: 0, attempt: 0 })

  const change = (key) => (e) => {
    setFilters({ ...filters, [key]: e.target.value })
    setRequest({ page: 0, attempt: 0 })
  }

  useEffect(() => {
    let stale = false
    const { page } = request
    setState((s) => ({ ...s, items: page ? s.items : [], loading: true, error: '' }))
    const timer = setTimeout(async () => {
      try {
        const rows = await listItems({ ...filters, page })
        if (!stale) setState((s) => ({ items: page ? [...s.items, ...rows] : rows, loading: false, error: '', more: rows.length === PAGE_SIZE }))
      } catch (e) {
        if (!stale) setState((s) => ({ ...s, loading: false, error: e.message }))
      }
    }, 250)
    return () => { stale = true; clearTimeout(timer) }
  }, [filters, request])

  const select = (label, key, options) => (
    <label className="font-medium">
      {label}
      <select className="field" value={filters[key]} onChange={change(key)}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  )

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Browse listings</h1>
      <div className="panel grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="font-medium">Search
          <input type="search" className="field" placeholder="Name, description or place" value={filters.q} onChange={change('q')} />
        </label>
        {select('Type', 'type', [['', 'Lost and found'], ['lost', 'Lost'], ['found', 'Found']])}
        {select('Category', 'category', [['', 'All categories'], ...CATEGORIES.map((c) => [c, c])])}
        {select('Status', 'status', [['open', 'Open'], ['resolved', 'Resolved']])}
      </div>
      {state.items.length > 0 && <ItemGrid>{state.items.map((i) => <ItemCard key={i.id} item={i} />)}</ItemGrid>}
      {state.loading && <Spinner />}
      {state.error && <ErrorBox message={state.error} onRetry={() => setRequest({ ...request, attempt: request.attempt + 1 })} />}
      {!state.loading && !state.error && state.items.length === 0 && <Empty title="Nothing matches">Try fewer words or clear a filter.</Empty>}
      {!state.loading && !state.error && state.more && (
        <div className="text-center"><button className="btn btn-ghost" onClick={() => setRequest({ page: request.page + 1, attempt: 0 })}>Load more</button></div>
      )}
    </div>
  )
}
