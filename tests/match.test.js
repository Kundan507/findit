import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findMatches, scoreMatch, tokens } from '../src/lib/match.js'

const lost = { id: 1, owner_id: 'a', type: 'lost', title: 'Black Dell laptop bag', description: 'Black bag with a red keychain', category: 'Bags', location: 'Central Library', event_date: '2026-12-10' }
const found = { id: 2, owner_id: 'b', type: 'found', title: 'Laptop bag', description: 'Black Dell bag', category: 'Bags', location: 'Library, 2nd floor', event_date: '2026-12-11' }

test('similar items match, in either direction', () => {
  assert.ok(scoreMatch(lost, found).score >= 70)
  assert.equal(scoreMatch(lost, found).score, scoreMatch(found, lost).score)
  assert.equal(findMatches(lost, [found]).length, 1)
})
test('reports location similarity and date gap', () => {
  const result = scoreMatch(lost, found)
  assert.equal(result.days, 1)
  assert.ok(result.locationSimilarity > 0 && result.locationSimilarity <= 100)
})
test('category alone is not a match', () => {
  const other = { ...found, title: 'Green sack', description: 'Cloth', location: 'Canteen' }
  assert.equal(findMatches(lost, [other]).length, 0)
})
test('same type and own listings are excluded', () => {
  assert.equal(findMatches(lost, [{ ...found, type: 'lost' }, { ...found, owner_id: 'a' }]).length, 0)
})
test('found long before it was lost scores lower', () => {
  assert.ok(scoreMatch(lost, { ...found, event_date: '2026-11-01' }).score < scoreMatch(lost, found).score)
})
test('keeps Marathi and Hindi words whole', () => {
  assert.ok(tokens('काळी पिशवी').has('पिशवी'))
})
