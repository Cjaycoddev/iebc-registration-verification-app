import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const PAGE_SIZE = 50
const STATUS_LABELS = {
  pending_superadmin_34a: 'Superadmin review',
  pending_cro: 'Returning officer',
  confirmed_34a: '34A confirmed',
  pending_superadmin_34b: 'Superadmin review (34B)',
  pending_nro: 'National officer',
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
  const [status, setStatus] = useState('')
  const [formType, setFormType] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)

  useEffect(() => {
    (async () => {
      setLoading(true); setError('')
      try { setForms(await fetchAllForms()) }
      catch (e) { setError(e.message || 'Load failed') }
      setLoading(false)
    })()
  }, [])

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

  function reset() { setStatus(''); setFormType(''); setSearch(''); setPage(0) }

  const pendingCount = forms.filter(f => f.status && f.status.startsWith('pending')).length

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <button className="btn-ghost" onClick={() => navigate(-1)}>Back</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>All Forms</h1>
            <p className="muted">
              {loading ? 'Loading...' : `${filtered.length.toLocaleString()} form${filtered.length === 1 ? '' : 's'}${pendingCount > 0 ? `  ${pendingCount} awaiting review` : ''}`}
            </p>
          </div>
          <div className="admin-actions">
            <button className="btn-ghost" onClick={() => navigate('/admin/results')}>Results</button>
            <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>+ Upload Form 34A</button>
          </div>
        </div>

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
            <option value="pending_superadmin_34a">Superadmin review</option>
            <option value="pending_cro">Returning officer</option>
            <option value="confirmed_34a">34A confirmed</option>
            <option value="rejected">Rejected</option>
          </select>
          <button className="btn-ghost" onClick={reset}>Reset</button>
        </section>

        {error && <div className="form-error">{error}</div>}

        {loading ? (
          <div className="skeleton-list">{[...Array(5)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <p>No forms {forms.length > 0 ? 'matching filters' : 'yet'}.</p>
            {forms.length === 0 && (
              <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>
                Upload the first Form 34A
              </button>
            )}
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
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(f => (
                    <tr key={f.id}>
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
                        <span className={'status-pill ' + (f.status?.startsWith('confirmed') ? 'status-active' : f.status === 'rejected' ? 'status-inactive' : 'status-pending')}>
                          {STATUS_LABELS[f.status] || f.status}
                        </span>
                      </td>
                      <td>{f.submitted_at || f.created_at ? new Date(f.submitted_at || f.created_at).toLocaleDateString() : ''}</td>
                      <td><button className="btn-link" onClick={() => navigate('/admin/forms/' + f.id)}>View / Edit</button></td>
                    </tr>
                  ))}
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