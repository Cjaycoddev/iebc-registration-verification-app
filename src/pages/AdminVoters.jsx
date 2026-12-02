import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { cachedResult } from '../lib/cache'
import Logo from '../components/Logo'

const PAGE_SIZE = 50

// Face photo and descriptor are deliberately NOT listed: they load only when a voter is opened.
const LIST_COLUMNS = 'id, first_name, middle_name, last_name, id_number, id_type, gender, dob, county, constituency, ward, polling_station, polling_center, phone, created_at, verified_at'

// Keep only letters/digits/'/- and require 3+ characters so the trigram indexes can be used.
const nameWords = s => s.trim().split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}'-]/gu, '')).filter(w => w.length >= 3)

export default function AdminVoters() {
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [term, setTerm] = useState('')
  const [county, setCounty] = useState('')
  const [constituency, setConstituency] = useState('')
  const [ward, setWard] = useState('')
  const [gender, setGender] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)

  const [geo, setGeo] = useState([])
  const [rows, setRows] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [matchCount, setMatchCount] = useState(null)
  const [counting, setCounting] = useState(false)

  const [selected, setSelected] = useState(null)
  const [selectedFull, setSelectedFull] = useState(null)
  const [loadingFull, setLoadingFull] = useState(false)
  const [selectedLogs, setSelectedLogs] = useState([])

  // wait for the user to stop typing before querying
  useEffect(() => {
    const t = setTimeout(() => { setTerm(input.trim()); setPage(0) }, 400)
    return () => clearTimeout(t)
  }, [input])

  // county / constituency / ward lists come from one small cached call, not from the voters table
  useEffect(() => {
    cachedResult('geo', () => supabase.rpc('get_voter_geo'), { ttl: 60 * 60 * 1000 })
      .then(r => setGeo(r.data || []))
  }, [])
  const counties = useMemo(() => [...new Set(geo.map(g => g.c))], [geo])
  const constituencies = useMemo(() => [...new Set(geo.filter(g => g.c === county).map(g => g.k))], [geo, county])
  const wards = useMemo(() => [...new Set(geo.filter(g => g.c === county && g.k === constituency).map(g => g.w))], [geo, county, constituency])

  const applyFilters = useCallback(qb => {
    if (county) qb = qb.eq('county', county)
    if (constituency) qb = qb.eq('constituency', constituency)
    if (ward) qb = qb.eq('ward', ward)
    if (gender) qb = qb.eq('gender', gender)
    if (status === 'verified') qb = qb.not('verified_at', 'is', null)
    if (status === 'unverified') qb = qb.is('verified_at', null)
    if (/\d/.test(term) && /^[A-Za-z0-9]{3,}$/.test(term)) {
      qb = qb.eq('id_number', term) // exact ID, uses the unique index
    } else {
      const ws = nameWords(term)
      if (ws.length) qb = qb.ilike('last_name', '%' + ws[ws.length - 1] + '%') // last name, uses the trigram index
      if (ws.length > 1) qb = qb.ilike('first_name', ws[0] + '%') // narrows the few rows already found
    }
    return qb
  }, [county, constituency, ward, gender, status, term])

  // one page at a time; we ask for one extra row to know whether a next page exists
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true); setError(''); setMatchCount(null)
      const { data, error: err } = await applyFilters(supabase.from('voters').select(LIST_COLUMNS))
        .order('id_number', { ascending: true })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
      if (cancelled) return
      if (err) setError(err.message)
      else { setHasMore(data.length > PAGE_SIZE); setRows(data.slice(0, PAGE_SIZE)) }
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [applyFilters, page])

  async function countMatches() {
    setCounting(true)
    const { count, error: err } = await applyFilters(
      supabase.from('voters').select('id', { count: 'estimated', head: true })
    )
    setCounting(false)
    if (err) setError(err.message)
    else setMatchCount(count)
  }

  // full record + history load only when a row is opened
  useEffect(() => {
    if (!selected) { setSelectedFull(null); setSelectedLogs([]); return }
    setLoadingFull(true)
    ;(async () => {
      const [voterRes, logsRes] = await Promise.all([
        supabase.from('voters').select('*').eq('id', selected.id).maybeSingle(),
        supabase.from('verification_logs').select('*')
          .eq('voter_id', selected.id)
          .order('created_at', { ascending: false })
          .limit(50),
      ])
      if (voterRes.data) setSelectedFull(voterRes.data)
      setSelectedLogs(logsRes.data || [])
      setLoadingFull(false)
    })()
  }, [selected])

  function resetFilters() {
    setInput(''); setTerm(''); setCounty(''); setConstituency(''); setWard('')
    setGender(''); setStatus(''); setPage(0)
  }

  function exportPage() {
    const headers = ['first_name', 'middle_name', 'last_name', 'id_type', 'id_number', 'gender', 'dob', 'phone', 'county', 'constituency', 'ward', 'polling_station', 'polling_center', 'created_at', 'verified_at']
    const lines = [headers.join(',')].concat(rows.map(v =>
      headers.map(h => '"' + (v[h] == null ? '' : String(v[h])).replace(/"/g, '""') + '"').join(',')
    ))
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'voters-page-' + (page + 1) + '-' + new Date().toISOString().slice(0, 10) + '.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const f = selectedFull || selected

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <button className="btn-ghost" onClick={() => navigate('/admin')}>Back to Dashboard</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>All Voters</h1>
            <p className="muted">
              {loading ? 'Loading...' : 'Page ' + (page + 1) + ', ordered by ID number.'}{' '}
              {matchCount !== null
                ? 'About ' + matchCount.toLocaleString() + ' match.'
                : <button className="btn-link" onClick={countMatches} disabled={counting}>{counting ? 'Counting...' : 'Count matches'}</button>}
            </p>
            {input.trim().length > 0 && input.trim().length < 3 && (
              <p className="muted">Type at least 3 characters to search.</p>
            )}
          </div>
          <div className="admin-actions">
            <button className="btn-ghost" onClick={exportPage} disabled={loading || rows.length === 0}>Export this page</button>
            <button className="btn-primary" onClick={() => navigate('/admin/upload-voters')}>Upload CSV</button>
          </div>
        </div>

        <section className="voters-filters">
          <input type="search" className="search-input"
            placeholder="Search by last name, or full ID number"
            value={input} onChange={e => setInput(e.target.value)} />
          <select value={county} onChange={e => { setCounty(e.target.value); setConstituency(''); setWard(''); setPage(0) }}>
            <option value="">All counties</option>
            {counties.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={constituency} disabled={!county} onChange={e => { setConstituency(e.target.value); setWard(''); setPage(0) }}>
            <option value="">All constituencies</option>
            {constituencies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={ward} disabled={!constituency} onChange={e => { setWard(e.target.value); setPage(0) }}>
            <option value="">All wards</option>
            {wards.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn-ghost" onClick={resetFilters}>Reset</button>
          <select value={gender} onChange={e => { setGender(e.target.value); setPage(0) }}>
            <option value="">Any gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
            <option value="">Any status</option>
            <option value="verified">Verified</option>
            <option value="unverified">Not verified</option>
          </select>
        </section>

        {error && <div className="form-error">{error}</div>}

        {loading ? (
          <div className="skeleton-list">{[...Array(5)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
        ) : rows.length === 0 ? (
          <div className="empty-state"><p>No voters matching your filters.</p></div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="officers-table">
                <thead>
                  <tr><th>Name</th><th>ID</th><th>County / Ward</th><th>Gender</th><th>Registered</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {rows.map(v => (
                    <tr key={v.id}>
                      <td data-label="Name">
                        <div className="voter-name-cell">
                          <div className="voter-avatar voter-avatar-empty">{(v.first_name?.[0] || '') + (v.last_name?.[0] || '')}</div>
                          <span>{v.first_name} {v.last_name}</span>
                        </div>
                      </td>
                      <td data-label="ID">{v.id_number}</td>
                      <td data-label="Location">{v.county} <span className="muted">{v.ward}</span></td>
                      <td data-label="Gender" style={{ textTransform: 'capitalize' }}>{v.gender}</td>
                      <td data-label="Registered">{new Date(v.created_at).toLocaleDateString()}</td>
                      <td data-label="Status">
                        <span className={'status-pill ' + (v.verified_at ? 'status-active' : 'status-pending')}>
                          {v.verified_at ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td><button className="btn-link" onClick={() => setSelected(v)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="voters-pager">
              <button className="btn-ghost" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Previous</button>
              <span className="muted">Page {page + 1}</span>
              <button className="btn-ghost" disabled={!hasMore} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </main>

      {selected && (
        <div className="voter-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="voter-modal" onClick={e => e.stopPropagation()}>
            <header>
              <h3>{f.first_name} {f.middle_name || ''} {f.last_name}</h3>
              <button onClick={() => setSelected(null)} aria-label="Close">x</button>
            </header>
            <div className="voter-modal-body">
              {loadingFull ? (
                <div className="skeleton-list">{[...Array(3)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
              ) : (
                <>
                  {selectedFull?.face_photo_data
                    ? <img src={selectedFull.face_photo_data} alt="Face" className="voter-modal-photo" />
                    : <div className="voter-modal-photo voter-modal-photo-empty">No photo on file</div>}
                  <dl className="verify-details">
                    <div><dt>ID Type</dt><dd>{f.id_type}</dd></div>
                    <div><dt>ID Number</dt><dd>{f.id_number}</dd></div>
                    <div><dt>Gender</dt><dd style={{ textTransform: 'capitalize' }}>{f.gender}</dd></div>
                    <div><dt>DOB</dt><dd>{f.dob}</dd></div>
                    <div><dt>Phone</dt><dd>{f.phone || ''}</dd></div>
                    <div><dt>County</dt><dd>{f.county}</dd></div>
                    <div><dt>Constituency</dt><dd>{f.constituency}</dd></div>
                    <div><dt>Ward</dt><dd>{f.ward}</dd></div>
                    <div><dt>Polling Center</dt><dd>{f.polling_center || ''}</dd></div>
                    <div><dt>Polling Station</dt><dd>{f.polling_station}</dd></div>
                    <div><dt>Registered</dt><dd>{new Date(f.created_at).toLocaleString()}</dd></div>
                    <div><dt>Verified</dt><dd>{f.verified_at ? new Date(f.verified_at).toLocaleString() : 'Not yet'}</dd></div>
                  </dl>

                  <h4>Verification History</h4>
                  {selectedLogs.length === 0 ? (
                    <p className="muted">No verification attempts recorded.</p>
                  ) : (
                    <ul className="verification-history">
                      {selectedLogs.map(l => (
                        <li key={l.id}>
                          <span className={'status-pill ' + (l.success ? 'status-active' : 'status-inactive')}>
                            {l.success ? 'Passed' : 'Failed'}
                          </span>
                          <span className="muted">{l.method}</span>
                          {typeof l.confidence === 'number' && <span className="muted">{(l.confidence * 100).toFixed(0)}%</span>}
                          <span className="muted">{new Date(l.created_at).toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
