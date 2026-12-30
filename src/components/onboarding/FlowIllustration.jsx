import { Camera, Lock, MapPin } from 'lucide-react'
import { STEPS } from './steps'

const Tag = ({ label, children }) => (
  <div className="ob-float relative w-32 rounded-xl rounded-t-3xl bg-white p-3 pt-7 text-ink shadow-xl sm:w-36">
    <span className="absolute left-1/2 top-2 size-3 -translate-x-1/2 rounded-full border-2 border-ink/30" />
    <div className="grid h-14 place-items-center rounded-lg bg-brand/10 text-brand">{children}</div>
    <p className="mt-2 text-center text-sm font-semibold">{label}</p>
  </div>
)

function Scene({ step }) {
  const Icon = STEPS[step].icon
  if (step === 0) return <Tag label="Black wallet"><Camera className="size-7" /></Tag>
  if (step === 1 || step === 2) {
    return (
      <div className="flex items-center">
        <Tag label="Lost"><MapPin className="size-7" /></Tag>
        <div className="relative grid w-16 place-items-center sm:w-24">
          <span className={`absolute inset-x-0 h-0.5 ${step === 1 ? 'ob-dash' : 'bg-tag'}`} />
          <span className="relative grid size-11 place-items-center rounded-full bg-tag text-ink"><Icon className={`size-5 ${step === 1 ? 'animate-pulse' : ''}`} /></span>
        </div>
        <Tag label="Found"><MapPin className="size-7" /></Tag>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="ob-float grid size-24 place-items-center rounded-full bg-tag text-ink"><Icon className="size-11" /></span>
      <p className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink">
        {step === 3 ? <><Lock className="size-4" />Private detail checked</> : 'Back with its owner'}
      </p>
    </div>
  )
}

export default function FlowIllustration({ step }) {
  return (
    <figure aria-label={`Process: ${STEPS.map((s) => s.node).join(', ')}. Current stage: ${STEPS[step].node}.`}>
      <div aria-hidden className="grid h-52 place-items-center overflow-hidden">
        <div key={step} className="ob-scene"><Scene step={step} /></div>
      </div>
      <ol aria-hidden className="flex items-start">
        {STEPS.map(({ node, icon: Icon }, i) => (
          <li key={node} className="relative flex flex-1 flex-col items-center gap-1.5">
            {i > 0 && (
              <span className="absolute right-1/2 top-5 h-0.5 w-full bg-white/20">
                <span className={`block h-full origin-left bg-tag transition-transform duration-500 ${i <= step ? 'scale-x-100' : 'scale-x-0'}`} />
              </span>
            )}
            <span className={`relative z-10 grid size-10 place-items-center rounded-full border-2 transition duration-500 ${
              i <= step ? 'border-tag bg-tag text-ink' : 'border-white/30 bg-brand text-white/70'} ${i === step ? 'scale-110 ring-4 ring-tag/30' : ''}`}>
              <Icon className="size-5" />
            </span>
            <span className={`text-center text-xs sm:text-sm ${i === step ? 'font-semibold text-white' : 'text-white/70'}`}>{node}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}
