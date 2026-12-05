import { createClient } from '@supabase/supabase-js'

const ALLOWED_ROLES = ['registration_officer', 'po', 'cro', 'nro']

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/^["']|["']$/g, '')
    const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/^["']|["']$/g, '')

    if (!supabaseUrl || !serviceRoleKey) {
      return res.status(500).json({ error: `Server missing env vars: URL=${!!supabaseUrl}, KEY=${!!serviceRoleKey}` })
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    // --- Verify caller is a superadmin ---
    const token = (req.headers.authorization || '').replace('Bearer ', '').trim()
    if (!token) return res.status(401).json({ error: 'Missing auth token' })

    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token)
    if (userErr || !user) return res.status(401).json({ error: 'Invalid token: ' + (userErr?.message || 'no user') })

    const { data: actorProfile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    if (actorProfile?.role !== 'superadmin') {
      return res.status(403).json({ error: 'Only superadmins can register officers' })
    }

    // --- Parse + validate body ---
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    const {
      full_name, email, phone, password, role,
      county, constituency, ward, polling_station,
    } = body

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email and password are required' })
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' })
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: `Invalid role. Allowed: ${ALLOWED_ROLES.join(', ')}` })
    }

    // Role-specific location requirements
    if (role === 'po') {
      if (!county || !constituency || !ward || !polling_station) {
        return res.status(400).json({ error: 'PO requires county, constituency, ward and polling_station' })
      }
    }
    if (role === 'cro') {
      if (!county || !constituency) {
        return res.status(400).json({ error: 'CRO requires county and constituency' })
      }
    }

    // --- Create auth user ---
    const { data: authUser, error: authErr } = await supabaseAdmin.auth.admin.createUser({
      email: email.toLowerCase(),
      password,
      email_confirm: true,
    })
    if (authErr) return res.status(400).json({ error: authErr.message })

    const newId = authUser.user.id

    // --- Insert profile (source of truth for role + auth) ---
    const profilePayload = {
      id: newId,
      full_name: String(full_name).trim(),
      email: email.toLowerCase(),
      role,
      status: 'active',
      county: county || null,
      constituency: constituency || null,
      ward: ward || null,
      polling_station: polling_station || null,
    }

    const { error: profErr } = await supabaseAdmin.from('profiles').insert(profilePayload)

    if (profErr) {
      // Roll back auth user so we don't leave orphaned accounts
      await supabaseAdmin.auth.admin.deleteUser(newId).catch(() => {})
      return res.status(400).json({ error: 'Profile insert failed: ' + profErr.message })
    }

    // --- Insert officer metadata (role + location summary; no ward column there) ---
    const { error: offErr } = await supabaseAdmin.from('officers').insert({
      full_name: String(full_name).trim(),
      email: email.toLowerCase(),
      phone: phone || null,
      status: 'active',
      role,
      county: county || null,
      constituency: constituency || null,
      polling_station: polling_station || null,
      created_by: user.id,
    })

    if (offErr) {
      // Non-fatal  profile already works. Log for ops.
      console.warn('[create-officer] officers insert failed:', offErr.message)
    }

    return res.status(200).json({
      ok: true,
      user_id: newId,
      role,
      full_name: String(full_name).trim(),
      email: email.toLowerCase(),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error' })
  }
}