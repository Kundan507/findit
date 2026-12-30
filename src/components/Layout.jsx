import { useState } from 'react'
import { LogOut, Menu, Search, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { Link, navigate } from '../lib/router'

export default function Layout({ path, children }) {
  const { user, isAdmin, profile, profileError } = useAuth()
  const [open, setOpen] = useState(false)
  const links = [
    ['/browse', 'Browse'],
    ...(user ? [['/dashboard', 'Dashboard'], ['/matches', 'SmartMatch'], ['/claims', 'My claims'], ['/profile', 'Profile']] : []),
    ...(isAdmin ? [['/admin', 'Admin']] : []),
  ]
  const close = () => setOpen(false)

  async function signOut() {
    close()
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1 px-4 py-3">
          <Link to="/" onClick={close} className="mr-auto flex items-center gap-2 font-display text-2xl font-extrabold">
            <span className="grid size-9 place-items-center rounded-lg bg-tag"><Search className="size-5" aria-hidden /></span>
            FindIt
          </Link>
          <button className="btn btn-ghost lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <div className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 pt-3 lg:flex lg:w-auto lg:flex-row lg:items-center lg:pt-0`}>
            {links.map(([to, label]) => (
              <Link key={to} to={to} onClick={close} aria-current={path === to ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 font-medium ${path === to ? 'bg-ink/5' : 'hover:bg-ink/5'}`}>{label}</Link>
            ))}
            {user ? (
              <>
                <Link to="/report" onClick={close} className="btn btn-primary">Report item</Link>
                <button className="btn btn-ghost" onClick={signOut}><LogOut className="size-4" aria-hidden />Log out</button>
              </>
            ) : (
              <Link to="/auth" onClick={close} className="btn btn-primary">Log in or sign up</Link>
            )}
          </div>
        </nav>
      </header>
      {profile?.is_blocked && <p role="alert" className="bg-lost px-4 py-2 text-center text-white">Your account is blocked. You can browse, but you cannot post or claim.</p>}
      {profileError && <p role="alert" className="bg-lost px-4 py-2 text-center text-white">Could not load your profile: {profileError}</p>}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-ink/10 px-4 py-6 text-center text-ink/60">FindIt. Meet in a public place when handing over an item.</footer>
    </div>
  )
}
