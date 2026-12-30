import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { updateProfile } from '../lib/api'
import { ErrorBox, Spinner } from '../components/ui'

function ProfileForm({ profile }) {
  const { user, reloadProfile } = useAuth()
  const [name, setName] = useState(profile.full_name)
  const [phone, setPhone] = useState(profile.phone)
  const [status, setStatus] = useState({ busy: false, error: '', saved: false })

  async function submit(e) {
    e.preventDefault()
    setStatus({ busy: true, error: '', saved: false })
    try {
      await updateProfile(user.id, { full_name: name.trim(), phone: phone.trim() })
      await reloadProfile()
      setStatus({ busy: false, error: '', saved: true })
    } catch (err) {
      setStatus({ busy: false, error: err.message, saved: false })
    }
  }

  return (
    <form onSubmit={submit} className="panel space-y-4 font-medium">
      <p className="break-words text-ink/60">{user.email}</p>
      <label className="block">Full name<input className="field" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="block">Phone (optional)<input className="field" type="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <span className="text-sm font-normal text-ink/60">Shared only with the other person after a claim is approved.</span>
      </label>
      {status.error && <ErrorBox message={status.error} />}
      {status.saved && <p role="status" className="text-found">Profile saved.</p>}
      <button className="btn btn-primary" disabled={status.busy}>{status.busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  )
}

export default function Profile() {
  const { profile } = useAuth()
  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-3xl font-extrabold">Your profile</h1>
      {profile ? <ProfileForm profile={profile} /> : <Spinner />}
    </div>
  )
}
