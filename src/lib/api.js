// All database and storage calls live here. Security is enforced by RLS, not by this file.
import { supabase } from './supabase'
import { IMAGE_TYPES, MAX_IMAGE_BYTES, PAGE_SIZE } from './constants'

const BUCKET = 'item-images'

async function unwrap(query) {
  const { data, error, count } = await query
  if (error) throw new Error(error.message)
  return count ?? data
}

export const imageUrl = (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

export function listItems({ q = '', type = '', category = '', status = '', ownerId = '', page = 0 } = {}) {
  let query = supabase.from('items').select('*')
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
  if (type) query = query.eq('type', type)
  if (category) query = query.eq('category', category)
  if (status) query = query.eq('status', status)
  if (ownerId) query = query.eq('owner_id', ownerId)
  // Strip characters that have a meaning in PostgREST filter syntax.
  const term = q.replace(/[,()"\\%*_:]/g, ' ').trim()
  if (term) query = query.or(['title', 'description', 'location'].map((c) => `${c}.ilike.%${term}%`).join(','))
  return unwrap(query)
}

export const getItem = (id) => unwrap(supabase.from('items').select('*').eq('id', id).maybeSingle())

export const getPrivateDetails = (id) =>
  unwrap(supabase.from('item_private').select('details').eq('item_id', id).maybeSingle())

export const matchCandidates = (item) =>
  unwrap(supabase.from('items').select('*')
    .eq('type', item.type === 'lost' ? 'found' : 'lost')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(300))

export function checkImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP image.'
  if (file.size > MAX_IMAGE_BYTES) return 'The image must be 5 MB or smaller.'
  return ''
}

export async function createItem(fields, file, userId) {
  let path = null
  if (file) {
    path = `${userId}/${crypto.randomUUID()}.${file.type.split('/')[1]}`
    await unwrap(supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type }))
  }
  try {
    return await unwrap(supabase.rpc('create_item', {
      p_type: fields.type, p_title: fields.title, p_category: fields.category,
      p_description: fields.description, p_location: fields.location,
      p_event_date: fields.event_date, p_image_path: path, p_private: fields.private,
    }))
  } catch (e) {
    if (path) await supabase.storage.from(BUCKET).remove([path])
    throw e
  }
}

export const setItemStatus = (id, status) =>
  unwrap(supabase.from('items').update({ status }).eq('id', id).select().single())

export async function deleteItem(item) {
  const rows = await unwrap(supabase.from('items').delete().eq('id', item.id).select())
  if (!rows.length) throw new Error('This listing cannot be deleted. It may have a disputed claim or have been removed by an admin.')
  if (item.image_path) await supabase.storage.from(BUCKET).remove([item.image_path])
}

export const listClaims = (filter = {}) => {
  let query = supabase.from('claims')
    .select('*, item:items(id, title, type, owner_id, status), claimant:profiles(full_name)')
    .order('created_at', { ascending: false })
  for (const [column, value] of Object.entries(filter)) query = query.eq(column, value)
  return unwrap(query)
}

export const submitClaim = (itemId, message) =>
  unwrap(supabase.from('claims').insert({ item_id: itemId, message }))
export const reviewClaim = (id, approve, note) =>
  unwrap(supabase.rpc('review_claim', { p_claim: id, p_approve: approve, p_note: note }))
export const disputeClaim = (id, reason) =>
  unwrap(supabase.rpc('dispute_claim', { p_claim: id, p_reason: reason }))
export const claimContacts = (id) => unwrap(supabase.rpc('claim_contacts', { p_claim: id }))

export const updateProfile = (id, fields) =>
  unwrap(supabase.from('profiles').update(fields).eq('id', id).select().single())

const count = (table, column, value) =>
  unwrap(supabase.from(table).select('*', { count: 'exact', head: true }).eq(column, value))

export async function adminStats() {
  const [lost, found, pending, disputed, resolved] = await Promise.all([
    count('items', 'type', 'lost'), count('items', 'type', 'found'),
    count('claims', 'status', 'pending'), count('claims', 'status', 'disputed'),
    count('items', 'status', 'resolved'),
  ])
  return { lost, found, pending, disputed, resolved }
}
export const listProfiles = () =>
  unwrap(supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500))
export const adminSetItemStatus = (id, status) =>
  unwrap(supabase.rpc('admin_set_item_status', { p_item: id, p_status: status }))
export const adminSetBlocked = (id, blocked) =>
  unwrap(supabase.rpc('admin_set_blocked', { p_user: id, p_blocked: blocked }))
