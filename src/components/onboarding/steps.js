import { BrainCircuit, CircleCheck, Link2, PackageSearch, ShieldCheck } from 'lucide-react'

export const STEPS = [
  { title: 'Report an Item', node: 'Lost item', icon: PackageSearch,
    text: 'Post what you lost or found with a photo, category, place and date.' },
  { title: 'AI SmartMatch', node: 'Analysis', icon: BrainCircuit,
    text: 'SmartMatch compares descriptions, categories, places and dates. Semantic and image AI are coming next.' },
  { title: 'Get Matched', node: 'Match', icon: Link2,
    text: 'Open SmartMatch to see likely pairs and why each one was suggested.' },
  { title: 'Verify Ownership', node: 'Verify', icon: ShieldCheck,
    text: 'Describe a detail only the owner would know. The person who posted reviews it privately.' },
  { title: 'Recover Your Item', node: 'Recovered', icon: CircleCheck,
    text: 'Once a claim is approved, contacts are shared and the listing is marked resolved.' },
]
