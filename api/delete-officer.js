import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

    const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '')
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/^["']|["']$/g, '')
    if (!url || !key) return res.status(500).json({ error: 'Server missing env vars' })

    const admin = createClient(url, key)

    // Verify caller is superadmin
    const token = (req.headers.authorization || '').replace('Bearer ', '').trim()
    if (!token) return res.status(401).json({ error: 'Missing auth token' })
    const { data: { user }, error: uErr } = await admin.auth.getUser(token)
    if (uErr || !user) return res.status(401).json({ error: 'Invalid token' })
    const { data: actor } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (actor?.role !== 'superadmin') return res.status(403).json({ error: 'Only superadmins can delete officers' })

    const { target_id, dry_run } = req.body || {}
    if (!target_id) return res.status(400).json({ error: 'target_id required' })
    if (target_id === user.id) return res.status(400).json({ error: 'Cannot delete your own account' })

    const { data: target, error: tErr } = await admin.from('profiles').select('id, email, role, full_name').eq('id', target_id).maybeSingle()
    if (tErr || !target) return res.status(404).json({ error: 'Target user not found in profiles' })

    // Activity check  refuse delete if referenced anywhere
    const [voters, formsSub, formsConf, logs] = await Promise.all([
      admin.from('voters').select('id', { count: 'exact', head: true }).eq('registered_by', target_id),
      admin.from('election_forms').select('id', { count: 'exact', head: true }).eq('submitted_by', target_id),
      admin.from('election_forms').select('id', { count: 'exact', head: true }).eq('confirmed_by', target_id),
      admin.from('verification_logs').select('id', { count: 'exact', head: true }).eq('officer_id', target_id),
    ])

    const activity = {
      voters_registered: voters.count || 0,
      forms_submitted: formsSub.count || 0,
      forms_confirmed: formsConf.count || 0,
      verification_logs: logs.count || 0,
    }
    const totalActivity = Object.values(activity).reduce((s, n) => s + n, 0)

    if (dry_run) {
      return res.status(200).json({ ok: true, target, activity, blocked: totalActivity > 0 })
    }

    if (totalActivity > 0) {
      return res.status(409).json({
        error: 'User has activity and cannot be deleted',
        activity,
        suggestion: 'Suspend instead  this keeps audit history intact',
      })
    }

    // Safe delete: order matters (children before parent)
    await admin.from('profiles').delete().eq('id', target_id)
    await admin.from('officers').delete().eq('email', target.email)
    await admin.from('auth.identities').delete().eq('user_id', target_id)
    const { error: delErr } = await admin.auth.admin.deleteUser(target_id)
    if (delErr) return res.status(500).json({ error: 'Auth delete failed: ' + delErr.message })

    return res.status(200).json({ ok: true, deleted: { email: target.email, role: target.role } })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error' })
  }
}