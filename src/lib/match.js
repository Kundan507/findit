// Rule-based matching: no AI API. Scores a lost item against a found item out of 100.
const STOP = new Set('a an and are at by for from has have i in is it its lost found my near of on or some the this to was with'.split(' '))

export function tokens(text = '') {
  return new Set(
    text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u)
      .filter((w) => w.length > 1 && !STOP.has(w))
      .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)),
  )
}

const shared = (a, b) => [...a].filter((w) => b.has(w))
const overlap = (a, b) => (a.size && b.size ? shared(a, b).length / Math.min(a.size, b.size) : 0)

export function scoreMatch(a, b) {
  const lost = a.type === 'lost' ? a : b
  const found = a.type === 'lost' ? b : a
  const reasons = []
  let score = 0

  if (lost.category === found.category) {
    score += 40
    reasons.push('Same category')
  }
  const textA = tokens(`${lost.title} ${lost.description}`)
  const textB = tokens(`${found.title} ${found.description}`)
  const words = shared(textA, textB)
  if (words.length) {
    score += Math.round(35 * Math.min(1, overlap(textA, textB) * 2))
    reasons.push(`Shared words: ${words.slice(0, 4).join(', ')}`)
  }
  const place = overlap(tokens(lost.location), tokens(found.location))
  if (place) {
    score += Math.round(25 * place)
    reasons.push('Similar location')
  }
  // An item found more than a day before it was lost is very unlikely to be the same one.
  if (Date.parse(found.event_date) < Date.parse(lost.event_date) - 86400000) score -= 30

  const days = Math.round((Date.parse(found.event_date) - Date.parse(lost.event_date)) / 86400000)

  return {
    score: Math.max(0, score), reasons, hasEvidence: words.length > 0 || place > 0,
    locationSimilarity: Math.round(place * 100), days,
  }
}

export function findMatches(item, candidates, limit = 4) {
  return candidates
    .filter((c) => c.type !== item.type && c.owner_id !== item.owner_id)
    .map((c) => ({ item: c, ...scoreMatch(item, c) }))
    .filter((m) => m.hasEvidence && m.score >= 45)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
}
