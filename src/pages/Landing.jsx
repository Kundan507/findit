import { useState } from 'react'
import { Search } from 'lucide-react'
import { listItems } from '../lib/api'
import { Link, navigate } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ItemCard, { ItemGrid } from '../components/ItemCard'
import { Empty, ErrorBox, Spinner } from '../components/ui'

const STEPS = [
  ['Report it', 'Post what you lost or found, with a photo, place and date. Keep one identifying detail private.'],
  ['Check matches', 'FindIt compares category, description and location and shows likely pairs.'],
  ['Claim and confirm', 'Describe proof of ownership. Contact details are shared only after approval.'],
]

export default function Landing() {
  const [q, setQ] = useState('')
  const recent = useAsync(() => listItems({ status: 'open' }), [])

  return (
    <div className="space-y-16">
      <section className="enter -mx-4 -mt-8 bg-brand px-4 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-extrabold sm:text-6xl">Lost something on campus?</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">Search what people have handed in, or post a report so whoever picks it up can reach you.</p>
          <form className="mt-8 flex flex-col gap-2 rounded-xl bg-white p-2 sm:flex-row"
            onSubmit={(e) => { e.preventDefault(); navigate(`/browse?q=${encodeURIComponent(q)}`) }}>
            <label className="sr-only" htmlFor="hero-search">Search listings</label>
            <input id="hero-search" className="min-h-11 flex-1 px-3 text-ink" placeholder="Wallet, ID card, calculator…" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn btn-primary"><Search className="size-4" aria-hidden />Search</button>
          </form>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/report?type=lost" className="btn btn-tag">I lost something</Link>
            <Link to="/report?type=found" className="btn border border-white/50 hover:bg-white/10">I found something</Link>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold">Recently reported</h2>
          <Link to="/browse" className="font-semibold text-brand underline">See all listings</Link>
        </div>
        {recent.loading ? <Spinner /> : recent.error ? <ErrorBox message={recent.error} onRetry={recent.reload} />
          : recent.data.length === 0 ? <Empty title="No listings yet">The first report will appear here.</Empty>
          : <ItemGrid>{recent.data.slice(0, 4).map((i) => <ItemCard key={i.id} item={i} />)}</ItemGrid>}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold">How it works</h2>
          <Link to="/welcome" className="font-semibold text-brand underline">Take the tour</Link>
        </div>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, text], n) => (
            <li key={title} className="border-t-4 border-tag pt-4">
              <h3 className="text-lg font-semibold">{n + 1}. {title}</h3>
              <p className="mt-1 text-ink/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
