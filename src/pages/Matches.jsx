import { useAuth } from '../context/AuthContext'
import { listItems, matchCandidates } from '../lib/api'
import { PAGE_SIZE } from '../lib/constants'
import { findMatches } from '../lib/match'
import { Link } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ItemCard, { ItemGrid } from '../components/ItemCard'
import { Empty, ErrorBox, Spinner } from '../components/ui'

async function myOpenItems(ownerId) {
  const rows = []
  for (let page = 0; ; page++) {
    const batch = await listItems({ ownerId, status: 'open', page })
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) return rows
  }
}

const dateGap = (days) =>
  days === 0 ? 'Same day' : `Found ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ${days > 0 ? 'after' : 'before'} the loss`

export default function Matches() {
  const { user } = useAuth()
  const page = useAsync(async () => {
    const mine = await myOpenItems(user.id)
    // Fetch each opposite-type candidate list only once.
    const pools = {}
    for (const item of mine) pools[item.type] ??= await matchCandidates(item)
    return mine.map((item) => ({ item, matches: findMatches(item, pools[item.type]) }))
  }, [user.id])

  if (page.loading && !page.data) return <Spinner label="Comparing reports" />
  if (page.error) return <ErrorBox message={page.error} onRetry={page.reload} />

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">SmartMatch results</h1>
        <p className="mt-1 text-ink/70">A score shows how similar two reports are. It does not prove ownership.</p>
      </div>
      {page.data.length === 0 && (
        <Empty title="No open reports to match"><Link to="/report" className="btn btn-primary">Report an item</Link></Empty>
      )}
      {page.data.map(({ item, matches }) => (
        <section key={item.id}>
          <h2 className="mb-3 break-words text-xl font-extrabold">
            For your {item.type} item: <Link to={`/items/${item.id}`} className="underline">{item.title}</Link>
          </h2>
          {matches.length === 0 ? <Empty title="No likely matches yet">New reports are compared each time you open this page.</Empty> : (
            <ItemGrid>
              {matches.map((m) => (
                <ItemCard key={m.item.id} item={m.item} footer={(
                  <div className="space-y-1 text-sm">
                    <p className="font-display text-xl font-extrabold">{m.score}% match</p>
                    <p>{m.reasons.join('. ')}</p>
                    <p>Location words in common: {m.locationSimilarity}%</p>
                    <p>{dateGap(m.days)}</p>
                  </div>
                )} />
              ))}
            </ItemGrid>
          )}
        </section>
      ))}
    </div>
  )
}
