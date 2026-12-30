import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import FlowIllustration from './FlowIllustration'
import { STEPS } from './steps'

export default function Walkthrough() {
  const [step, setStep] = useState(0)
  const go = (n) => setStep(Math.min(STEPS.length - 1, Math.max(0, n)))
  const percent = ((step + 1) / STEPS.length) * 100

  function onKeyDown(e) {
    const next = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: STEPS.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    go(next)
  }

  const nav = 'btn border border-white/30 hover:bg-white/10'

  return (
    <section aria-label="Product walkthrough. Use arrow keys to change step." tabIndex={0} onKeyDown={onKeyDown}
      className="flex flex-col justify-center gap-6 focus-visible:-outline-offset-4 focus-visible:outline-tag bg-brand bg-linear-to-br from-brand to-ink px-5 py-10 text-white sm:px-10 lg:px-14">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span>Step {step + 1} of {STEPS.length}</span><span>{percent}%</span>
          </div>
          <div role="progressbar" aria-label="Walkthrough progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-tag transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <FlowIllustration step={step} />

        <div aria-live="polite" className="min-h-36">
          <div key={step} className="ob-scene">
            <h2 className="text-3xl font-extrabold">{STEPS[step].title}</h2>
            <p className="mt-2 max-w-md text-lg text-white/85">{STEPS[step].text}</p>
          </div>
        </div>

        <div className="flex justify-center gap-2">
          {STEPS.map((s, i) => (
            <button key={s.title} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${s.title}`} aria-current={i === step ? 'step' : undefined}
              className={`h-10 min-w-10 cursor-pointer rounded-full text-sm font-semibold transition-all ${i === step ? 'w-16 bg-white text-ink' : 'bg-white/10 hover:bg-white/25'}`}>
              {String(i + 1).padStart(2, '0')}
            </button>
          ))}
        </div>

        <div className="flex justify-between gap-3">
          <button className={nav} onClick={() => go(step - 1)} disabled={step === 0}><ArrowLeft className="size-4" aria-hidden />Previous</button>
          <button className={nav} onClick={() => go(step + 1)} disabled={step === STEPS.length - 1}>Next<ArrowRight className="size-4" aria-hidden /></button>
        </div>
      </div>
    </section>
  )
}
