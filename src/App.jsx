import { useAuth } from './context/AuthContext'
import { Link, useLocation } from './lib/router'
import Layout from './components/Layout'
import { Empty, Spinner } from './components/ui'
import Landing from './pages/Landing'
import Browse from './pages/Browse'
import ItemDetail from './pages/ItemDetail'
import Report from './pages/Report'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Admin from './pages/Admin'
import Onboarding from './pages/Onboarding'
import Matches from './pages/Matches'
import MyClaims from './pages/MyClaims'

const PRIVATE = ['/report', '/dashboard', '/profile', '/admin', '/matches', '/claims']

export default function App() {
  const { path, search } = useLocation()
  const { user, isAdmin, loading } = useAuth()

  function page() {
    const item = path.match(/^\/items\/([0-9a-f-]{36})$/i)
    if (loading && (item || PRIVATE.includes(path))) return <Spinner />
    if (PRIVATE.includes(path) && !user) return <Auth search={`?next=${encodeURIComponent(path + search)}`} />
    if (item) return <ItemDetail key={item[1]} id={item[1]} />
    switch (path) {
      case '/': return <Landing />
      case '/browse': return <Browse key={search} search={search} />
      case '/auth': return <Auth search={search} />
      case '/report': return <Report search={search} />
      case '/dashboard': return <Dashboard />
      case '/matches': return <Matches />
      case '/claims': return <MyClaims />
      case '/profile': return <Profile />
      case '/admin': return isAdmin ? <Admin /> : <Empty title="Admins only">Your account does not have admin access.</Empty>
      default: return <Empty title="Page not found"><Link to="/" className="underline">Go to the home page</Link></Empty>
    }
  }

  // The onboarding page is full screen, so it skips the app header and footer.
  if (path === '/welcome') return <Onboarding />

  return <Layout path={path}>{page()}</Layout>
}
