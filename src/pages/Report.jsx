import { useEffect, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { checkImage, createItem } from '../lib/api'
import { CATEGORIES } from '../lib/constants'
import { navigate } from '../lib/router'
import { ErrorBox } from '../components/ui'

const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export default function Report({ search }) {
  const { user, profile } = useAuth()
  const type = new URLSearchParams(search).get('type') === 'found' ? 'found' : 'lost'
  const [form, setForm] = useState({ title: '', category: '', description: '', location: '', event_date: today(), private: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) return setPreview('')
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), className: 'field', required: true })

  function pick(e) {
    const chosen = e.target.files[0]
    const problem = chosen ? checkImage(chosen) : ''
    setError(problem)
    setFile(problem ? null : chosen ?? null)
    if (problem) e.target.value = ''
  }

  async function submit(e) {
    e.preventDefault()
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
    if (clean.title.length < 3 || clean.description.length < 10 || clean.location.length < 2) {
      return setError('Add a name (3+ characters), a description (10+) and a location.')
    }
    setBusy(true)
    setError('')
    try {
      const id = await createItem({ ...clean, type }, file, user.id)
      navigate(`/items/${id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-extrabold">Report a {type} item</h1>
      <div className="grid grid-cols-2 gap-2">
        {['lost', 'found'].map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => navigate(`/report?type=${t}`, { replace: true })}
            className={`btn ${type === t ? 'bg-ink text-white' : 'btn-ghost'}`}>I {t} something</button>
        ))}
      </div>
      <form onSubmit={submit} className="panel space-y-4 font-medium">
        <label className="block">Item name<input {...bind('title')} maxLength={100} placeholder="Blue Casio calculator" /></label>
        <label className="block">Category
          <select {...bind('category')}><option value="">Choose one</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="block">Public description<textarea {...bind('description')} rows="3" maxLength={1000} placeholder="Colour, brand, size. Leave out anything only the owner would know." /></label>
        <label className="block">Private detail<textarea {...bind('private')} rows="2" maxLength={1000} placeholder="A scratch, a sticker inside, what is in the pocket" />
          <span className="text-sm font-normal text-ink/60">Never shown publicly. Use it to check claims.</span>
        </label>
        <label className="block">{type === 'lost' ? 'Where did you lose it?' : 'Where did you find it?'}<input {...bind('location')} maxLength={150} placeholder="Library, 2nd floor" /></label>
        <label className="block">Date<input type="date" max={today()} {...bind('event_date')} /></label>
        <label className="block"><span className="flex items-center gap-2"><ImagePlus className="size-4" aria-hidden />Photo (optional, up to 5 MB)</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="field" />
          <span className="text-sm font-normal text-ink/60">Photos are public. Cover ID numbers, faces and card details first.</span>
        </label>
        {preview && <img src={preview} alt="Selected upload" className="max-h-56 rounded-lg" />}
        {error && <ErrorBox message={error} />}
        <button className="btn btn-primary w-full" disabled={busy || profile?.is_blocked}>{busy ? 'Posting…' : `Post ${type} item`}</button>
      </form>
    </div>
  )
}
