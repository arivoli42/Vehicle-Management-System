import { supabase } from '../lib/supabase'

/**
 * Optional user id — never required (user_id is nullable after SQL fix).
 * Does NOT query auth_user_id (column may not exist → 400).
 */
async function resolveNotificationUserId() {
  try {
    const { data: authData } = await supabase.auth.getUser()
    const authId = authData?.user?.id
    const email = authData?.user?.email
    if (!authId) return null

    // Try users.id = auth uid
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .eq('id', authId)
        .maybeSingle()
      if (!error && data?.id) return data.id
    } catch {}

    // Try by email only
    if (email) {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('id')
          .eq('email', email)
          .maybeSingle()
        if (!error && data?.id) return data.id
      } catch {}
    }

    return null
  } catch {
    return null
  }
}

export async function createNotification({
  title,
  message,
  type = 'info',
  module = null,
  record_id = null,
  link = null,
  user_id = null,
  meta = null,
}) {
  const resolvedUserId = user_id || (await resolveNotificationUserId())

  const attempts = []

  // Prefer without user_id first (avoids FK issues); with user_id second if resolved
  const base = {
    title: String(title || 'Notification').trim(),
    message: String(message || '').trim() || null,
    type: String(type || 'info').trim(),
    notification_type: String(type || 'info').trim(),
    module: module || null,
    related_table: module || null,
    record_id: record_id || null,
    related_id: record_id || null,
    link: link || null,
    is_read: 'false',
    meta: meta || null,
  }

  attempts.push({ ...base })
  if (resolvedUserId) {
    attempts.unshift({ ...base, user_id: resolvedUserId })
  }

  attempts.push({
    title: base.title,
    message: base.message,
    notification_type: base.notification_type,
    is_read: 'false',
  })

  let lastError = null
  for (const raw of attempts) {
    const payload = { ...raw }
    Object.keys(payload).forEach((key) => {
      if (payload[key] === null || payload[key] === undefined) delete payload[key]
    })
    const { data, error } = await supabase
      .from('notifications')
      .insert([payload])
      .select('*')
      .single()
    if (!error) return data
    lastError = error
    console.warn('CREATE NOTIFICATION:', error.message)
  }
  console.warn('CREATE NOTIFICATION FAILED:', lastError)
  return null
}

export function describeChanges(before = {}, after = {}, labels = {}) {
  const keys = Object.keys(after || {})
  const parts = []
  keys.forEach((key) => {
    const prev = before?.[key]
    const next = after?.[key]
    const a = prev === null || prev === undefined ? '' : String(prev)
    const b = next === null || next === undefined ? '' : String(next)
    if (a === b) return
    const label = labels[key] || key.replace(/_/g, ' ')
    parts.push(`${label}: ${a === '' ? 'empty' : a} → ${b === '' ? 'empty' : b}`)
  })
  return parts
}

export function notifyModuleChange({
  moduleName,
  action,
  recordLabel,
  changes = [],
  type,
  module,
  link,
  record_id = null,
}) {
  const actionText =
    action === 'added' ? 'added' : action === 'deleted' ? 'deleted' : 'updated'

  const title = `${moduleName} • ${
    action === 'added' ? 'Added' : action === 'deleted' ? 'Deleted' : 'Updated'
  }`

  let message = `${moduleName}: ${recordLabel || 'record'} was ${actionText}.`
  if (action === 'updated' && changes?.length) {
    const shown = changes.slice(0, 4).join('; ')
    const more = changes.length > 4 ? ` (+${changes.length - 4} more)` : ''
    message = `${moduleName}: ${recordLabel || 'record'} updated — ${shown}${more}`
  }

  const resolvedType =
    type ||
    (action === 'added' ? 'success' : action === 'deleted' ? 'alert' : 'info')

  return createNotification({
    title,
    message,
    type: resolvedType,
    module: module || moduleName.toLowerCase().replace(/\s+/g, '_'),
    link: link || null,
    record_id,
    meta: { action, changes, recordLabel, moduleName },
  })
}

export async function markNotificationRead(id) {
  if (!id) return
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: 'true' })
    .eq('id', id)
  if (error) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  }
}

export async function markAllNotificationsRead() {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: 'true' })
    .eq('is_read', 'false')
  if (error) {
    await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
  }
}
