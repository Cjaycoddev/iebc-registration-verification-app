import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const STATUS_LABELS = {
  pending_superadmin_34a: 'Awaiting superadmin',
  pending_cro: 'Awaiting CRO review',
  confirmed_34a: 'Confirmed',
  pending_superadmin_34b: '34B in review',
  pending_nro: 'Awaiting NRO',
  confirmed_34b: '34B confirmed',
  rejected: 'Rejected',
}
const fmt = n => Number(n || 0).toLocaleString('en-KE')

export default function PODashboard({ profile }) {
  const navigate = useNavigate()
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  const station = profile?.polling_station
  const ward = profile?.ward
  const constituency = profile?.constituency
  const county = profile?.county

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setError('')
    const { data, error: err } = await supabase
      .from('election_forms')
      .select('id, form_type, county, constituency, ward, polling_station, stream, total_valid_votes, total_rejected_votes, total_registered_voters, status, submitted_at, rejection_note')
      .eq('form_type', '34A')
      .eq('submitted_by', user.id)
      .order('submitted_at', { ascending: false, nullsFirst: false })
    if (err) setError(err.message)
    else setForms(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  const stats = useMemo(() => {
    const confirmed = forms.filter(f => f.status === 'confirmed_34a').length
    const pending = forms.filter(f => ['pending_superadmin_34a', 'pending_cro'].includes(f.status)).length
    const rejected = forms.filter(f => f.status === 'rejected').length
    return { total: forms.length, confirmed, pending, rejected }
  }, [forms])

  return (
    <div className="admin po-dashboard">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <span className="admin-user">{profile.full_name || 'Presiding Officer'}{station && '  ' + station}</span>
          <button className="btn-ghost" onClick={load}>Refresh</button>
          <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Presiding Officer Dashboard</h1>
            <p className="muted">
              {station || 'No station assigned'}
              {ward && '  ' + ward + ' Ward'}
              {constituency && '  ' + constituency + ' Constituency'}
              {county && '  ' + county + ' County'}
            </p>
          </div>
          <div className="admin-actions">
            <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>
              + Submit Form 34A
            </button>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        <section className="kpi-grid kpi-grid-6">
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">Forms Submitted</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.total}</span></div>
          <div className="kpi-card kpi-tone-green"><div className="kpi-top"><span className="kpi-label">Confirmed</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.confirmed}</span></div>
          <div className="kpi-card kpi-tone-blue"><div className="kpi-top"><span className="kpi-label">In Pipeline</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.pending}</span></div>
          <div className="kpi-card kpi-tone-slate"><div className="kpi-top"><span className="kpi-label">Rejected</span><span className="kpi-dot" /></div><span className="kpi-value">{stats.rejected}</span></div>
        </section>

        <section className="officers-section">
          <div className="officers-toolbar">
            <h2>Your Form 34A Submissions</h2>
            <span className="muted">{forms.length} form{forms.length === 1 ? '' : 's'}</span>
          </div>

          {loading ? (
            <div className="skeleton-list">{[...Array(3)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
          ) : forms.length === 0 ? (
            <div className="empty-state">
              <p>You haven't submitted any Form 34A yet.</p>
              <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>
                Submit your first Form 34A
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="officers-table">
                <thead>
                  <tr>
                    <th>Station</th><th>Stream</th><th>Valid</th><th>Rejected</th>
                    <th>Status</th><th>Submitted</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {forms.map(f => (
                    <tr key={f.id}>
                      <td>{f.polling_station || ''}</td>
                      <td>{f.stream || ''}</td>
                      <td>{fmt(f.total_valid_votes)}</td>
                      <td>{fmt(f.total_rejected_votes)}</td>
                      <td>
                        <span className={'status-pill ' + (
                          f.status === 'confirmed_34a' ? 'status-active'
                          : f.status === 'rejected' ? 'status-inactive'
                          : 'status-pending'
                        )}>
                          {STATUS_LABELS[f.status] || f.status}
                        </span>
                      </td>
                      <td>{f.submitted_at ? new Date(f.submitted_at).toLocaleDateString() : ''}</td>
                      <td><button className="btn-link" onClick={() => setSelected(f)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {selected && (
        <div className="voter-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="voter-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <header>
              <h3>{selected.polling_station || 'Form 34A'}</h3>
              <button onClick={() => setSelected(null)} aria-label="Close">x</button>
            </header>
            <div className="voter-modal-body">
              <dl className="verify-details">
                <div><dt>County</dt><dd>{selected.county}</dd></div>
                <div><dt>Constituency</dt><dd>{selected.constituency}</dd></div>
                <div><dt>Ward</dt><dd>{selected.ward || ''}</dd></div>
                <div><dt>Polling Station</dt><dd>{selected.polling_station || ''}</dd></div>
                <div><dt>Stream</dt><dd>{selected.stream || ''}</dd></div>
                <div><dt>Registered</dt><dd>{fmt(selected.total_registered_voters)}</dd></div>
                <div><dt>Valid Votes</dt><dd>{fmt(selected.total_valid_votes)}</dd></div>
                <div><dt>Rejected</dt><dd>{fmt(selected.total_rejected_votes)}</dd></div>
                <div><dt>Status</dt><dd>{STATUS_LABELS[selected.status] || selected.status}</dd></div>
                <div><dt>Submitted</dt><dd>{selected.submitted_at ? new Date(selected.submitted_at).toLocaleString() : ''}</dd></div>
              </dl>
              {selected.rejection_note && (
                <div className="form-error" style={{ marginTop: 12 }}>
                  <strong>Rejection note:</strong> {selected.rejection_note}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}