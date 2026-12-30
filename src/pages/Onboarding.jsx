import Walkthrough from '../components/onboarding/Walkthrough'
import WelcomePanel from '../components/onboarding/WelcomePanel'

// Follows the device's light or dark setting. Nothing about the tour is stored.
export default function Onboarding() {
  return (
    <main className="grid min-h-dvh bg-paper text-ink dark:bg-slate-950 dark:text-slate-100 lg:grid-cols-[1.1fr_1fr]">
      {/* Welcome comes first on phones and sits on the right on wide screens. */}
      <div className="grid lg:order-2"><WelcomePanel /></div>
      <div className="grid lg:order-1"><Walkthrough /></div>
    </main>
  )
}
