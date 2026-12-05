import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const ROLE_LABELS = {
  superadmin: 'Superadmin',
  registration_officer: 'Registration Officer',
  po: 'Presiding Officer',
  cro: 'Constituency Returning Officer',
  nro: 'National Returning Officer',
}
const ROLE_TONE = {
  superadmin: 'status-inactive',
  registration_officer: 'status-active',
  po: 'status-pending',
  cro: 'status-active',
  nro: 'status-active',
}

export default function AdminOfficers() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [countyFilter, setCountyFilter] = useState('')
  const [acting, setActing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleteInfo, setDeleteInfo] = useState(null)

  async function load() {
    setLoading(true); setError('')
    const { data, error: err } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, status, county, constituency, ward, polling_station, created_at')
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setUsers(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const counties = useMemo(
    () => Array.from(new Set(users.map(u => u.county).filter(Boolean))).sort(),
    [users]
  )

  const filtered = useMemo(() => {
    let list = [...users]
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(u =>
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
      )
    }
    if (roleFilter) list = list.filter(u => u.role === roleFilter)
    if (statusFilter) list = list.filter(u => (u.status || 'active') === statusFilter)
    if (countyFilter) list = list.filter(u => u.county === countyFilter)
    return list
  }, [users, search, roleFilter, statusFilter, countyFilter])

  const stats = useMemo(() => {
    const byRole = {}
    users.forEach(u => { byRole[u.role] = (byRole[u.role] || 0) + 1 })
    const active = users.filter(u => (u.status || 'active') === 'active').length
    const suspended = users.filter(u => u.status === 'suspended').length
    return { total: users.length, byRole, active, suspended }
  }, [users])

  async function handleSuspend(u, suspend) {
    setActing(u.id); setError('')
    try {
      const newStatus = suspend ? 'suspended' : 'active'
      const { error: err } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('id', u.id)
      if (err) throw err
      await load()
    } catch (e) {
      setError(e.message || 'Update failed')
    }
    setActing(null)
  }

  async function initiateDelete(u) {
    setConfirmDelete(u)
    setDeleteInfo(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/delete-officer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
        body: JSON.stringify({ target_id: u.id, dry_run: true }),
      })
      const json = await res.json()
      setDeleteInfo(json)
    } catch (e) {
      setDeleteInfo({ error: e.message })
    }
  }

  async function confirmDeleteAction() {
    if (!confirmDelete) return
    setActing(confirmDelete.id); setError('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/delete-officer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
        body: JSON.stringify({ target_id: confirmDelete.id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setConfirmDelete(null); setDeleteInfo(null)
      await load()
    } catch (e) {
      setError(e.message)
    }
    setActing(null)
  }

  function resetFilters() {
    setSearch(''); setRoleFilter(''); setStatusFilter(''); setCountyFilter('')
  }

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <button className="btn-ghost" onClick={() => navigate('/admin')}>Back</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Officers</h1>
            <p className="muted">
              {loading ? 'Loading...' : `${filtered.length} of ${stats.total} users  ${stats.active} active  ${stats.suspended} suspended`}
            </p>
          </div>
          <div className="admin-actions">
            <button className="btn-primary" onClick={() => navigate('/admin/register-officer')}>
              + Register Officer
            </button>
          </div>
        </div>

        <section className="kpi-grid kpi-grid-6" style={{ marginBottom: 16 }}>
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">Total Users</span></div><span className="kpi-value">{stats.total}</span></div>
          <div className="kpi-card kpi-tone-green"><div className="kpi-top"><span className="kpi-label">Active</span></div><span className="kpi-value">{stats.active}</span></div>
          <div className="kpi-card kpi-tone-slate"><div className="kpi-top"><span className="kpi-label">Suspended</span></div><span className="kpi-value">{stats.suspended}</span></div>
          <div className="kpi-card kpi-tone-blue"><div className="kpi-top"><span className="kpi-label">Registration</span></div><span className="kpi-value">{stats.byRole.registration_officer || 0}</span></div>
          <div className="kpi-card kpi-tone-blue"><div className="kpi-top"><span className="kpi-label">PO</span></div><span className="kpi-value">{stats.byRole.po || 0}</span></div>
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">CRO</span></div><span className="kpi-value">{stats.byRole.cro || 0}</span></div>
        </section>

        <section className="voters-filters">
          <input type="search" className="search-input"
            placeholder="Search name or email"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select value={countyFilter} onChange={e => setCountyFilter(e.target.value)}>
            <option value="">All counties</option>
            {counties.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn-ghost" onClick={resetFilters}>Reset</button>
        </section>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <div className="skeleton-list">{[...Array(4)].map((_, i) => <div key={i} className="skeleton-row" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><p>No users match filters.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="officers-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const isActive = (u.status || 'active') === 'active'
                  const isBusy = acting === u.id
                  return (
                    <tr key={u.id}>
                      <td>{u.full_name || ''}</td>
                      <td>{u.email}</td>
                      <td><span className={'status-pill ' + (ROLE_TONE[u.role] || 'status-pending')}>{ROLE_LABELS[u.role] || u.role}</span></td>
                      <td>
                        {u.role === 'po' && u.polling_station
                          ? <span>{u.polling_station}{u.ward && <span className="muted">  {u.ward}</span>}</span>
                          : u.role === 'cro' && u.constituency
                          ? <span>{u.constituency}{u.county && <span className="muted">  {u.county}</span>}</span>
                          : <span className="muted"></span>}
                      </td>
                      <td><span className={'status-pill ' + (isActive ? 'status-active' : 'status-inactive')}>{isActive ? 'Active' : 'Suspended'}</span></td>
                      <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : ''}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {u.role !== 'superadmin' && (
                            <>
                              <button className="btn-link" style={{ color: isActive ? '#d97706' : '#059669' }}
                                disabled={isBusy}
                                onClick={() => handleSuspend(u, isActive)}>
                                {isBusy ? '...' : isActive ? 'Suspend' : 'Reactivate'}
                              </button>
                              <button className="btn-link" style={{ color: '#dc2626' }}
                                disabled={isBusy}
                                onClick={() => initiateDelete(u)}>
                                Delete
                              </button>
                            </>
                          )}
                          {u.role === 'superadmin' && <span className="muted">Protected</span>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {confirmDelete && (
        <div className="voter-modal-backdrop" onClick={() => { setConfirmDelete(null); setDeleteInfo(null) }}>
          <div className="voter-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <header>
              <h3>Delete {confirmDelete.full_name || confirmDelete.email}?</h3>
              <button onClick={() => { setConfirmDelete(null); setDeleteInfo(null) }} aria-label="Close">x</button>
            </header>
            <div className="voter-modal-body">
              <dl className="verify-details">
                <div><dt>Email</dt><dd>{confirmDelete.email}</dd></div>
                <div><dt>Role</dt><dd>{ROLE_LABELS[confirmDelete.role] || confirmDelete.role}</dd></div>
              </dl>

              {!deleteInfo ? (
                <p className="muted">Checking activity...</p>
              ) : deleteInfo.blocked ? (
                <>
                  <div className="form34a-check is-bad" style={{ marginBottom: 12 }}>
                    <strong>Cannot delete  user has activity</strong>
                  </div>
                  <ul style={{ paddingLeft: 20, color: '#64748b', fontSize: '.88rem' }}>
                    {deleteInfo.activity.voters_registered > 0 && <li>{deleteInfo.activity.voters_registered.toLocaleString()} voters registered</li>}
                    {deleteInfo.activity.forms_submitted > 0 && <li>{deleteInfo.activity.forms_submitted} forms submitted</li>}
                    {deleteInfo.activity.forms_confirmed > 0 && <li>{deleteInfo.activity.forms_confirmed} forms confirmed</li>}
                    {deleteInfo.activity.verification_logs > 0 && <li>{deleteInfo.activity.verification_logs} verification logs</li>}
                  </ul>
                  <p className="muted" style={{ marginTop: 12 }}>
                    Deleting would erase audit history. <strong>Suspend instead</strong>  the account becomes inactive but data stays intact.
                  </p>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                    <button className="btn-ghost" onClick={() => { setConfirmDelete(null); setDeleteInfo(null) }}>Cancel</button>
                    <button className="btn-primary" onClick={() => { handleSuspend(confirmDelete, true); setConfirmDelete(null); setDeleteInfo(null) }}>Suspend instead</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="form34a-check is-bad" style={{ marginBottom: 12 }}>
                    <strong>Permanent delete  cannot be undone</strong>
                  </div>
                  <p className="muted">
                    This will remove the user from <code>auth.users</code>, <code>profiles</code>, and <code>officers</code> tables.
                    The login and profile are permanently destroyed.
                  </p>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                    <button className="btn-ghost" onClick={() => { setConfirmDelete(null); setDeleteInfo(null) }}>Cancel</button>
                    <button className="btn-primary btn-danger" onClick={confirmDeleteAction} disabled={acting === confirmDelete.id}>
                      {acting === confirmDelete.id ? 'Deleting...' : 'Delete permanently'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}