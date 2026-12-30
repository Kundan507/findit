import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { navigate } from '../lib/router'
import { ErrorBox } from '../components/ui'

export default function Auth({ search }) {
  const { user } = useAuth()
  const [signup, setSignup] = useState(() => new URLSearchParams(search).get('mode') === 'signup')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const next = new URLSearchParams(search).get('next')
  // Only follow in-app paths, never another website.
  const target = next?.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/dashboard'

  useEffect(() => { if (user) navigate(target, { replace: true }) }, [user, target])

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), className: 'field', required: true })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    const { email, password, name } = form
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/dashboard` } })
      : await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    else if (signup && !data.session) setNotice('Check your email and open the confirmation link, then log in.')
    setBusy(false)
  }

  return (
    <div className="panel enter mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">{signup ? 'Create your account' : 'Log in'}</h1>
      <form onSubmit={submit} className="mt-4 space-y-4 font-medium">
        {signup && <label className="block">Full name<input {...bind('name')} maxLength={80} autoComplete="name" /></label>}
        <label className="block">Email<input type="email" {...bind('email')} autoComplete="email" /></label>
        <label className="block">Password<input type="password" {...bind('password')} minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} /></label>
        {error && <ErrorBox message={error} />}
        {notice && <p role="status" className="rounded-lg bg-found/10 p-3 text-found">{notice}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="mt-4 cursor-pointer font-semibold text-brand underline" onClick={() => { setSignup(!signup); setError(''); setNotice('') }}>
        {signup ? 'I already have an account' : 'I need an account'}
      </button>
    </div>
  )
}
