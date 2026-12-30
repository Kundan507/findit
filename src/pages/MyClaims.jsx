import { useAuth } from '../context/AuthContext'
import { listClaims } from '../lib/api'
import { Link } from '../lib/router'
import { useAsync } from '../lib/useAsync'
import ClaimCard from '../components/ClaimCard'
import { Empty, ErrorBox, Spinner } from '../components/ui'

export default function MyClaims() {
  const { user } = useAuth()
  const page = useAsync(() => listClaims({ claimant_id: user.id }), [user.id])

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">My claims</h1>
      {page.loading && !page.data && <Spinner />}
      {page.error && <ErrorBox message={page.error} onRetry={page.reload} />}
      {page.data?.length === 0 && <Empty title="No claims yet"><Link to="/browse" className="btn btn-primary">Browse listings</Link></Empty>}
      {page.data?.map((claim) => <ClaimCard key={claim.id} claim={claim} onChange={page.reload} />)}
    </div>
  )
}
