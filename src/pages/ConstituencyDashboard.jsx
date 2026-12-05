import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const COLORS = ['#c8102e', '#0f172a', '#15803d', '#d97706', '#4f46e5', '#64748b', '#0891b2', '#7c3aed']
const fmt = n => Number(n || 0).toLocaleString('en-KE')

const STATUS_LABELS = {
  pending_superadmin_34a: 'Awaiting superadmin',
  pending_cro: 'Needs CRO review',
  confirmed_34a: 'Confirmed',
  pending_nro: 'Awaiting NRO',
  confirmed_34b: '34B confirmed',
  rejected: 'Rejected',
}

export default function ConstituencyDashboard({ profile, systemWide = false }) {
  const navigate = useNavigate()
  const [selectedConstituency, setSelectedConstituency] = useState('')
  const [allConstituencies, setAllConstituencies] = useState([])
  const [tally, setTally] = useState(null)
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [acting, setActing] = useState(null)
  const [generating, setGenerating] = useState(false)

  const constituency = systemWide ? selectedConstituency : profile?.constituency
  const county = profile?.county

  // Load constituency list for superadmin preview
  useEffect(() => {
    if (!systemWide) return
    ;(async () => {
      const { data } = await supabase
        .from('election_forms')
        .select('constituency')
        .not('constituency', 'is', null)
      const unique = Array.from(new Set((data || []).map(r => r.constituency).filter(Boolean))).sort()
      setAllConstituencies(unique)
      if (!selectedConstituency && unique.length > 0) setSelectedConstituency(unique[0])
    })()
  }, [systemWide])

  const load = useCallback(async () => {
    if (!constituency) { setLoading(false); return }
    setError('')
    const [tallyRes, formsRes] = await Promise.all([
      supabase.rpc('constituency_tally', { p_constituency: constituency }),
      supabase
        .from('election_forms')
        .select('id, form_type, ward, polling_station, stream, total_valid_votes, total_rejected_votes, total_registered_voters, status, submitted_at, rejection_note')
        .eq('constituency', constituency)
        .order('submitted_at', { ascending: false, nullsFirst: false }),
    ])
    if (tallyRes.error) setError('Tally: ' + tallyRes.error.message)
    else setTally(tallyRes.data)
    if (formsRes.error) setError(e => e || ('Forms: ' + formsRes.error.message))
    else setForms(formsRes.data || [])
    setLoading(false)
  }, [constituency])

  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  async function actOnForm(formId, action, note) {
    if (systemWide) return
    setActing(formId); setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data, error: err } = await supabase.rpc('advance_form', {
        p_form_id: formId,
        p_action: action,
        p_actor_id: user.id,
        p_note: note || null,
      })
      if (err) throw new Error(err.message)
      if (data?.error) throw new Error(data.error + (data.from ? ' (from ' + data.from + ')' : ''))
      await load()
    } catch (e) {
      setError(e.message || 'Action failed')
    }
    setActing(null)
  }

  async function handleGenerate34B() {
    if (systemWide) return
    setGenerating(true); setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data, error: err } = await supabase.rpc('generate_34b', { p_actor_id: user.id })
      if (err) throw new Error(err.message)
      if (data?.error) throw new Error(data.error)
      alert('Form 34B generated: ' + (data?.form_id || ''))
      await load()
    } catch (e) {
      setError(e.message || 'Could not generate 34B')
    }
    setGenerating(false)
  }

  const forms34a = useMemo(() => forms.filter(f => f.form_type === '34A'), [forms])
  const existing34B = useMemo(() => forms.find(f => f.form_type === '34B'), [forms])

  const stats = useMemo(() => {
    const pending = forms34a.filter(f => f.status === 'pending_cro').length
    const confirmed = forms34a.filter(f => f.status === 'confirmed_34a').length
    const rejected = forms34a.filter(f => f.status === 'rejected').length
    const awaitingSuper = forms34a.filter(f => f.status === 'pending_superadmin_34a').length
    return { pending, confirmed, rejected, awaitingSuper }
  }, [forms34a])

  const candidates = useMemo(() => {
    if (Array.isArray(tally?.candidates)) return tally.candidates.map((c, i) => ({ ...c, color: COLORS[i % COLORS.length] }))
    return []
  }, [tally])

  const allConfirmed = forms34a.length > 0 && forms34a.every(f => f.status === 'confirmed_34a')
  const canGenerate34B = !systemWide && allConfirmed && !existing34B

  if (!constituency && !systemWide) {
    return (
      <div className="admin">
        <header className="admin-header"><Logo size={36} showText /><button className="btn-ghost" onClick={handleLogout}>Sign out</button></header>
        <main className="admin-main"><div className="form-error">No constituency assigned. Contact superadmin.</div></main>
      </div>
    )
  }

  return (
    <div className="admin cro-dashboard">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <span className="admin-user">{profile.full_name || 'CRO'}{!systemWide && constituency && '  ' + constituency}</span>
          <button className="btn-ghost" onClick={load}>Refresh</button>
          <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <main className="admin-main">
        {systemWide && (
          <div style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '1px solid #93c5fd',
            borderRadius: 10,
            padding: '10px 16px',
            marginBottom: 16,
            fontSize: '.85rem',
            color: '#1e40af'
          }}>
            <strong>Read-only preview.</strong> You're viewing the CRO dashboard as superadmin. Approve/Reject and Generate 34B actions are restricted to actual CROs.
          </div>
        )}
        <div className="admin-title-row">
          <div>
            <h1>{systemWide ? 'All Constituencies' : 'Constituency Dashboard'}</h1>
            {systemWide ? (
              <p className="muted">
                <select
                  value={selectedConstituency}
                  onChange={e => setSelectedConstituency(e.target.value)}
                  style={{ padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: '.9rem', minWidth: 220 }}
                >
                  {allConstituencies.length === 0 && <option value="">No constituencies with forms</option>}
                  {allConstituencies.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <span style={{ marginLeft: 10 }}> Returning Officer view</span>
              </p>
            ) : (
              <p className="muted"><strong>{constituency}</strong>  {county || ''} County  Returning Officer</p>
            )}
          </div>
          {!systemWide && (
            <div className="admin-actions">
              <button className="btn-primary" disabled={!canGenerate34B || generating} onClick={handleGenerate34B}
                title={!allConfirmed ? 'All 34A must be confirmed first' : existing34B ? '34B already exists' : 'Generate 34B'}>
                {generating ? 'Generating...' : 'Generate 34B'}
              </button>
            </div>
          )}
        </div>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        <section className="kpi-grid kpi-grid-6">
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">Confirmed Stations</span><span className="kpi-dot" /></div><span className="kpi-value">{tally?.stations ?? stats.confirmed}</span></div>
          <div className="kpi-card kpi-tone-green"><div className="kpi-top"><span className="kpi-label">Valid Votes</span><span className="kpi-dot" /></div><span className="kpi-value">{fmt(tally?.valid ?? 0)}</span></div>
          <div className="kpi-card kpi-tone-slate"><div className="kpi-top"><span className="kpi-label">Rejected</span><span className="kpi-dot" /></div><span className="kpi-value">{fmt(tally?.rejected ?? 0)}</span></div>
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">Pending Review</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.pending}</span></div>
          <div className="kpi-card kpi-tone-green"><div className="kpi-top"><span className="kpi-label">Confirmed</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.confirmed}</span></div>
          <div className="kpi-card kpi-tone-blue"><div className="kpi-top"><span className="kpi-label">Awaiting Superadmin</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.awaitingSuper}</span></div>
        </section>

        {candidates.length > 0 && (
          <section className="charts-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
            <div className="chart-card chart-wide">
              <h3>Votes by Candidate  {constituency}</h3>
              <div className="chart-body">
                <BarChart width={700} height={260} data={candidates} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} angle={-25} textAnchor="end" height={70} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="votes" fill="#0f766e" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </div>
            </div>
            <div className="chart-card">
              <h3>Valid vs Rejected</h3>
              <div className="chart-body">
                <PieChart width={300} height={260}>
                  <Pie data={[{ name: 'Valid', value: tally?.valid ?? 0 }, { name: 'Rejected', value: tally?.rejected ?? 0 }]}
                       dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={82}
                       paddingAngle={2} isAnimationActive={false} label={({ value }) => value}>
                    <Cell fill="#059669" stroke="#fff" strokeWidth={2} />
                    <Cell fill="#dc2626" stroke="#fff" strokeWidth={2} />
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} />
                </PieChart>
              </div>
            </div>
          </section>
        )}

        <section className="officers-section">
          <div className="officers-toolbar">
            <h2>Form 34A Inbox</h2>
            <span className="muted">
              {forms34a.length} form{forms34a.length === 1 ? '' : 's'}
              {!systemWide && <>  <strong style={{ color: '#0f766e' }}>{stats.pending}</strong> need action</>}
            </span>
          </div>

          {loading ? (
            <div className="skeleton-list">{[...Array(3)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
          ) : forms34a.length === 0 ? (
            <div className="empty-state"><p>No 34A submissions in this constituency yet.</p></div>
          ) : (
            <div className="table-wrap">
              <table className="officers-table">
                <thead>
                  <tr>
                    <th>Ward</th><th>Polling Station</th><th>Stream</th>
                    <th>Valid</th><th>Rejected</th><th>Status</th><th>Submitted</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {forms34a.map(f => {
                    const canAct = !systemWide && f.status === 'pending_cro'
                    const isBusy = acting === f.id
                    return (
                      <tr key={f.id}>
                        <td>{f.ward || ''}</td>
                        <td>{f.polling_station || ''}</td>
                        <td>{f.stream || ''}</td>
                        <td>{fmt(f.total_valid_votes)}</td>
                        <td>{fmt(f.total_rejected_votes)}</td>
                        <td><span className={'status-pill ' + (f.status === 'confirmed_34a' ? 'status-active' : f.status === 'rejected' ? 'status-inactive' : 'status-pending')}>{STATUS_LABELS[f.status] || f.status}</span></td>
                        <td>{f.submitted_at ? new Date(f.submitted_at).toLocaleDateString() : ''}</td>
                        <td>
                          {systemWide ? (
                            <span className="muted" style={{ fontSize: '.75rem' }}>View only</span>
                          ) : canAct ? (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button className="btn-link" style={{ color: '#059669' }} disabled={isBusy} onClick={() => actOnForm(f.id, 'approve')}>{isBusy ? '...' : 'Approve'}</button>
                              <button className="btn-link" style={{ color: '#dc2626' }} disabled={isBusy} onClick={() => { const n = window.prompt('Rejection reason:'); if (n) actOnForm(f.id, 'reject', n) }}>Reject</button>
                            </div>
                          ) : (
                            <span className="muted"></span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {existing34B && (
          <div className="form34a-check is-ok" style={{ marginTop: 16 }}>
            Form 34B exists  status: {STATUS_LABELS[existing34B.status] || existing34B.status}
          </div>
        )}

        {!systemWide && !canGenerate34B && !existing34B && forms34a.length > 0 && (
          <div className="form34a-check is-bad" style={{ marginTop: 16 }}>
            Cannot generate 34B until all {forms34a.length} 34A forms are Confirmed. {stats.confirmed} confirmed, {stats.pending} need review, {stats.awaitingSuper} awaiting superadmin.
          </div>
        )}
      </main>
    </div>
  )
}