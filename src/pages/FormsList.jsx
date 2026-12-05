import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const PAGE_SIZE = 50

const STATUS_LABELS = {
  pending_superadmin_34a: 'Awaiting YOUR approval (34A)',
  pending_cro: 'Awaiting CRO',
  confirmed_34a: '34A confirmed',
  pending_superadmin_34b: 'Awaiting YOUR approval (34B)',
  pending_nro: 'Awaiting NRO',
  confirmed_34b: '34B confirmed',
  rejected: 'Rejected',
  draft: 'Draft',
  submitted: 'Submitted',
  confirmed: 'Confirmed',
}

const LIST_COLUMNS = 'id, form_type, county, constituency, ward, polling_station, stream, total_valid_votes, total_rejected_votes, status, submitted_at, created_at'

async function fetchAllForms() {
  const PAGE = 1000
  let all = []
  let from = 0
  for (let i = 0; i < 20; i++) {
    const { data, error } = await supabase
      .from('election_forms')
      .select(LIST_COLUMNS)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1)
    if (error || !data || data.length === 0) break
    all = all.concat(data)
    if (data.length < PAGE) break
    from += PAGE
  }
  return all
}

export default function FormsList() {
  const navigate = useNavigate()
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('')
  const [formType, setFormType] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [acting, setActing] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setForms(await fetchAllForms()) }
    catch (e) { setError(e.message || 'Load failed') }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    let list = [...forms]
    if (formType) list = list.filter(f => f.form_type === formType)
    if (status) list = list.filter(f => f.status === status)
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(f =>
        (f.polling_station || '').toLowerCase().includes(q) ||
        (f.ward || '').toLowerCase().includes(q) ||
        (f.constituency || '').toLowerCase().includes(q) ||
        (f.county || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [forms, formType, status, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const pendingCount = useMemo(
    () => forms.filter(f => f.status === 'pending_superadmin_34a' || f.status === 'pending_superadmin_34b').length,
    [forms]
  )

  async function actOnForm(formId, action, note) {
    setActing(formId); setError(''); setNotice('')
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
      setNotice(action === 'approve' ? 'Form approved ' : 'Form rejected')
      await load()
    } catch (e) {
      setError(e.message || 'Action failed')
    }
    setActing(null)
  }

  function reset() { setStatus(''); setFormType(''); setSearch(''); setPage(0) }

  function canApprove(f) {
    return f.status === 'pending_superadmin_34a' || f.status === 'pending_superadmin_34b'
  }

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <button className="btn-ghost" onClick={load}>Refresh</button>
          <button className="btn-ghost" onClick={() => navigate(-1)}>Back</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>All Forms</h1>
            <p className="muted">
              {loading ? 'Loading...' : `${filtered.length.toLocaleString()} form${filtered.length === 1 ? '' : 's'}`}
              {pendingCount > 0 && !loading && (
                <span style={{ color: '#d97706', fontWeight: 600 }}>  {pendingCount} awaiting your approval</span>
              )}
            </p>
          </div>
          <div className="admin-actions">
            <button className="btn-ghost" onClick={() => navigate('/admin/results')}>Results</button>
            <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>+ Upload Form 34A</button>
          </div>
        </div>

        {pendingCount > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1px solid #fcd34d',
            borderRadius: 12,
            padding: '14px 18px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}>
            <div>
              <strong style={{ color: '#92400e' }}>{pendingCount} form{pendingCount === 1 ? '' : 's'} awaiting your approval</strong>
              <p className="muted" style={{ margin: '4px 0 0', fontSize: '.85rem', color: '#78350f' }}>
                These forms need superadmin sign-off before proceeding to CRO or NRO.
              </p>
            </div>
            <button className="btn-primary" onClick={() => { setStatus('pending_superadmin_34a'); setPage(0) }}>
              Show 34As
            </button>
          </div>
        )}

        {notice && (
          <div style={{
            background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 10,
            padding: '10px 14px', marginBottom: 16, color: '#047857', fontSize: '.9rem'
          }}>
            {notice}
          </div>
        )}

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        <section className="voters-filters">
          <input type="search" className="search-input"
            placeholder="Search county, constituency, ward, or station"
            value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} />
          <select value={formType} onChange={e => { setFormType(e.target.value); setPage(0) }}>
            <option value="">All types</option>
            <option value="34A">34A</option>
            <option value="34B">34B</option>
            <option value="34C">34C</option>
          </select>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
            <option value="">All statuses</option>
            <option value="pending_superadmin_34a">Awaiting your approval (34A)</option>
            <option value="pending_cro">Awaiting CRO</option>
            <option value="confirmed_34a">34A confirmed</option>
            <option value="pending_superadmin_34b">Awaiting your approval (34B)</option>
            <option value="pending_nro">Awaiting NRO</option>
            <option value="confirmed_34b">34B confirmed</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="btn-ghost" onClick={reset}>Reset</button>
        </section>

        {loading ? (
          <div className="skeleton-list">{[...Array(5)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <p>No forms {forms.length > 0 ? 'matching filters' : 'yet'}.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="officers-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Location</th>
                    <th>Polling Station</th>
                    <th>Valid</th>
                    <th>Rejected</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(f => {
                    const isPending = canApprove(f)
                    const isBusy = acting === f.id
                    return (
                      <tr key={f.id} style={isPending ? { background: 'rgba(251,191,36,.06)' } : undefined}>
                        <td><span className="status-pill status-active">{f.form_type}</span></td>
                        <td>
                          {f.county}
                          <span className="muted">  {f.constituency}</span>
                          {f.ward && <span className="muted">  {f.ward}</span>}
                        </td>
                        <td>{f.polling_station || ''}{f.stream ? <span className="muted"> (S{f.stream})</span> : ''}</td>
                        <td>{Number(f.total_valid_votes || 0).toLocaleString()}</td>
                        <td>{Number(f.total_rejected_votes || 0).toLocaleString()}</td>
                        <td>
                          <span className={'status-pill ' + (
                            f.status?.startsWith('confirmed') ? 'status-active'
                            : f.status === 'rejected' ? 'status-inactive'
                            : f.status?.startsWith('pending_superadmin') ? 'status-pending'
                            : 'status-pending'
                          )}>
                            {STATUS_LABELS[f.status] || f.status}
                          </span>
                        </td>
                        <td>{f.submitted_at || f.created_at ? new Date(f.submitted_at || f.created_at).toLocaleDateString() : ''}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <button className="btn-link" onClick={() => navigate('/admin/forms/' + f.id)}>View</button>
                            {isPending && (
                              <>
                                <button
                                  className="btn-link"
                                  style={{ color: '#059669', fontWeight: 700 }}
                                  disabled={isBusy}
                                  onClick={() => actOnForm(f.id, 'approve')}
                                >
                                  {isBusy ? '...' : 'Approve'}
                                </button>
                                <button
                                  className="btn-link"
                                  style={{ color: '#dc2626', fontWeight: 700 }}
                                  disabled={isBusy}
                                  onClick={() => {
                                    const n = window.prompt('Reason for rejecting this form:')
                                    if (n && n.trim()) actOnForm(f.id, 'reject', n.trim())
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="voters-pager">
              <button className="btn-ghost" disabled={safePage === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Previous</button>
              <span className="muted">Page {safePage + 1} of {totalPages}</span>
              <button className="btn-ghost" disabled={safePage >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}