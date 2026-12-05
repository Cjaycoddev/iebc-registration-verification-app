import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { LOCATIONS } from '../lib/locations'
import Logo from '../components/Logo'

const ROLE_OPTIONS = [
  { value: 'registration_officer', label: 'Voter Registration Officer', hint: 'Registers and verifies voters. No vote forms.' },
  { value: 'po',                   label: 'Presiding Officer (PO)',     hint: 'Submits Form 34A from their polling station.' },
  { value: 'cro',                  label: 'Constituency Returning Officer (CRO)', hint: 'Reviews 34As, generates 34B for their constituency.' },
  { value: 'nro',                  label: 'National Returning Officer (NRO)', hint: 'Reviews 34Bs, confirms national tally (34C).' },
]

const EMPTY_FORM = {
  full_name: '', email: '', phone: '', password: '',
  role: 'registration_officer',
  county: '', constituency: '', ward: '', polling_station: '',
}

export default function RegisterOfficer() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))

  function setRole(newRole) {
    const keepLocation = ['po', 'cro'].includes(newRole)
    const keepWardStation = newRole === 'po'
    setForm(f => ({
      ...f,
      role: newRole,
      county: keepLocation ? f.county : '',
      constituency: keepLocation ? f.constituency : '',
      ward: keepWardStation ? f.ward : '',
      polling_station: keepWardStation ? f.polling_station : '',
    }))
  }

  const setCounty = (v) => setForm(f => ({ ...f, county: v, constituency: '', ward: '', polling_station: '' }))
  const setConstituency = (v) => setForm(f => ({ ...f, constituency: v, ward: '', polling_station: '' }))
  const setWard = (v) => setForm(f => ({ ...f, ward: v, polling_station: '' }))

  const counties = useMemo(() => Object.keys(LOCATIONS).sort(), [])
  const constituencies = useMemo(
    () => form.county ? Object.keys(LOCATIONS[form.county] || {}).sort() : [],
    [form.county]
  )
  const wards = useMemo(
    () => (form.county && form.constituency
      ? Object.keys(LOCATIONS[form.county]?.[form.constituency] || {}).sort()
      : []),
    [form.county, form.constituency]
  )

  const needsLocation = ['po', 'cro'].includes(form.role)
  const needsWardStation = form.role === 'po'

  const canSubmit = (() => {
    if (!form.full_name.trim()) return false
    if (!form.email.trim()) return false
    if (form.password.length < 8) return false
    if (!form.role) return false
    if (needsLocation && (!form.county || !form.constituency)) return false
    if (needsWardStation && (!form.ward || !form.polling_station.trim())) return false
    return true
  })()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setError('Not signed in. Please log in again.')

    setSaving(true)
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        password: form.password,
        role: form.role,
        county: needsLocation ? form.county : null,
        constituency: needsLocation ? form.constituency : null,
        ward: needsWardStation ? form.ward : null,
        polling_station: needsWardStation ? form.polling_station.trim() : null,
      }

      const res = await fetch('/api/create-officer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + session.access_token,
        },
        body: JSON.stringify(payload),
      })

      let data = null
      try { data = await res.json() } catch { /* non-json */ }

      if (!res.ok) throw new Error(data?.error || `Failed to create officer (HTTP ${res.status})`)

      setCreated({
        full_name: data.full_name || form.full_name.trim(),
        email: data.email || form.email.trim().toLowerCase(),
        role: data.role || form.role,
      })
    } catch (err) {
      setError(err.message || 'Failed to create officer')
    }
    setSaving(false)
  }

  if (created) {
    const roleLabel = ROLE_OPTIONS.find(r => r.value === created.role)?.label || created.role
    return (
      <div className="register-page">
        <header className="admin-header">
          <Logo size={32} showText />
          <button className="btn-ghost" onClick={() => navigate('/admin')}>Back</button>
        </header>
        <main className="register-main">
          <div className="form-card" style={{ textAlign: 'center' }}>
            <svg viewBox="0 0 100 100" width="100" height="100" className="success-tick" style={{ margin: '0 auto 16px' }}>
              <circle cx="50" cy="50" r="42" fill="none" stroke="#059669" strokeWidth="3" className="tick-circle" />
              <path d="M30 52 L45 67 L72 38" fill="none" stroke="#059669" strokeWidth="6"
                strokeLinecap="round" strokeLinejoin="round" className="tick-check" />
            </svg>
            <h2 style={{ margin: '0 0 8px' }}>Account Created</h2>
            <p className="muted" style={{ margin: '0 0 24px' }}>
              <strong>{created.full_name}</strong><br />
              {created.email}<br />
              <span className="status-pill status-active" style={{ marginTop: 8 }}>{roleLabel}</span>
            </p>
            <p className="muted" style={{ fontSize: '.85rem', marginBottom: 24 }}>
              Share the email and password with them securely. They can log in immediately.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn-ghost" onClick={() => { setCreated(null); setForm(EMPTY_FORM); setShowPassword(false) }}>
                Register another
              </button>
              <button className="btn-primary" onClick={() => navigate('/admin')}>Back to dashboard</button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="register-page">
      <header className="admin-header">
        <Logo size={32} showText />
        <button className="btn-ghost" onClick={() => navigate('/admin')}>Back</button>
      </header>

      <main className="register-main">
        <div className="form-card">
          <h1>Register Officer</h1>
          <p className="muted">Add a new officer to the system. Choose their role and (for field roles) their station.</p>

          <form onSubmit={handleSubmit} className="register-form">
            <label>
              Full Name *
              <input required value={form.full_name}
                onChange={(e) => update('full_name', e.target.value)}
                placeholder="Jane Wanjiku Kamau" maxLength={100} />
            </label>

            <label>
              Email *
              <input required type="email" value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="jane.kamau@iebc.go.ke" />
            </label>

            <label>
              Phone
              <input type="tel" value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+254 700 000 000" maxLength={20} />
            </label>

            <label>
              Password *
              <div style={{ position: 'relative', display: 'block' }}>
                <input required
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Min 8 characters"
                  minLength={8} maxLength={72}
                  autoComplete="new-password"
                  style={{ paddingRight: 60 }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{
                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 0, color: '#0f766e', fontWeight: 600,
                    fontSize: '.78rem', cursor: 'pointer', padding: '4px 8px',
                    borderRadius: 6, fontFamily: 'inherit',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <span className="field-hint">
                {form.password.length > 0 && form.password.length < 8
                  ? `${8 - form.password.length} more characters needed`
                  : 'Minimum 8 characters'}
              </span>
            </label>

            <label style={{ gridColumn: '1 / -1' }}>
              Role *
              <select value={form.role} onChange={(e) => setRole(e.target.value)}>
                {ROLE_OPTIONS.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
              <span className="field-hint">
                {ROLE_OPTIONS.find(r => r.value === form.role)?.hint}
              </span>
            </label>

            {needsLocation && (
              <>
                <label>
                  County *
                  <select required value={form.county} onChange={(e) => setCounty(e.target.value)}>
                    <option value="">Select county</option>
                    {counties.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>

                <label>
                  Constituency *
                  <select required value={form.constituency} disabled={!form.county}
                    onChange={(e) => setConstituency(e.target.value)}>
                    <option value="">{form.county ? 'Select constituency' : 'Select county first'}</option>
                    {constituencies.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </>
            )}

            {needsWardStation && (
              <>
                <label>
                  Ward *
                  <select required value={form.ward} disabled={!form.constituency}
                    onChange={(e) => setWard(e.target.value)}>
                    <option value="">{form.constituency ? 'Select ward' : 'Select constituency first'}</option>
                    {wards.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                  {form.constituency && wards.length === 0 && (
                    <span className="field-hint">No predefined wards for this constituency yet</span>
                  )}
                </label>

                <label>
                  Polling Station *
                  <input required value={form.polling_station}
                    onChange={(e) => update('polling_station', e.target.value)}
                    disabled={!form.ward}
                    placeholder={form.ward ? 'Kangemi Primary School' : 'Select ward first'}
                    maxLength={120} />
                </label>
              </>
            )}

            {form.role === 'nro' && (
              <div className="form34a-check is-ok" style={{ gridColumn: '1 / -1' }}>
                NRO has national scope  no county or constituency needed.
              </div>
            )}

            {form.role === 'registration_officer' && (
              <div className="form34a-check is-ok" style={{ gridColumn: '1 / -1' }}>
                Registration officers work across polling stations  no location assignment needed.
              </div>
            )}

            {error && <div className="form-error" style={{ gridColumn: '1 / -1' }} role="alert">{error}</div>}

            <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
              <button type="button" className="btn-ghost" onClick={() => navigate('/admin')}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving || !canSubmit}>
                {saving ? 'Creating account...' : 'Register Officer'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}