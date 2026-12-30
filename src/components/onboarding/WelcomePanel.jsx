import { ArrowRight, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Link } from '../../lib/router'

export default function WelcomePanel() {
  const { user } = useAuth()
  return (
    <section className="relative flex flex-col overflow-hidden px-6 py-8 sm:px-12">
      <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-tag/25 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-20 size-80 rounded-full bg-brand/15 blur-3xl" />
      <div className="relative flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-display text-2xl font-extrabold">
          <span className="grid size-10 -rotate-6 place-items-center rounded-lg bg-tag text-ink"><Search className="size-5" aria-hidden /></span>
          FindIt
        </Link>
        <Link to="/" className="rounded-lg px-3 py-2 font-semibold underline-offset-4 hover:underline">Skip intro</Link>
      </div>
      <div className="relative m-auto w-full max-w-md py-12">
        <h1 className="text-balance text-4xl font-extrabold leading-[1.1] sm:text-5xl">Lost Something? Let's Find It.</h1>
        <p className="mt-5 text-lg opacity-75">Report lost and found items, see likely matches, and prove ownership privately before anything is handed over.</p>
        <Link to={user ? '/dashboard' : '/auth?mode=signup'} className="btn btn-tag group mt-8 w-full sm:w-auto sm:px-8">
          {user ? 'Go to dashboard' : 'Get Started'}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
        {!user && (
          <p className="mt-4">Already have an account? <Link to="/auth" className="font-semibold underline underline-offset-4">Login</Link></p>
        )}
      </div>
    </section>
  )
}
