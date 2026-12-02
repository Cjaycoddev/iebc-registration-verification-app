import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import RoleShell, { ConstituencyPicker, useMe, roleGuard, STATUS_LABEL, pillClass } from '../components/RoleShell'

export default function PODashboard() {
  const navigate = useNavigate()
  const me = useMe()
  const admin = me?.role === 'superadmin'
  const [cons, setCons] = useState('')
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!me) return
    let off = false
    ;(async () => {
      setLoading(true)
      let q = supabase.from('election_forms')
        .select('id, status, polling_station, ward, constituency, rejection_note, created_at')
        .eq('form_type', '34A').order('created_at', { ascending: false }).limit(100)
      q = admin ? (cons ? q.eq('constituency', cons) : q) : q.eq('submitted_by', me.id)
      const { data } = await q
      if (!off) { setForms(data || []); setLoading(false) }
    })()
    return () => { off = true }
  }, [me, admin, cons])

  const guard = roleGuard(me, 'po')
  if (me === null) return <div className="boot-loader">Loading</div>
  if (guard) return guard

  const pending = forms.filter(f => f.status.startsWith('pending')).length
  const confirmed = forms.filter(f => f.status === 'confirmed_34a').length
  const rejected = forms.filter(f => f.status === 'rejected').length

  return (
    <RoleShell me={me} title="Presiding officer"
      subtitle={admin ? 'Polling-station forms across constituencies' : (me.polling_station || 'Your polling station')}
      actions={<button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>Upload Form 34A</button>}>
      {admin && <div className="rs-actions"><ConstituencyPicker value={cons} onChange={setCons} /></div>}

      <section className="rd-kpis">
        <div><b>{forms.length}</b><span>forms submitted</span></div>
        <div><b>{pending}</b><span>awaiting review</span></div>
        <div><b>{confirmed}</b><span>confirmed</span></div>
        <div><b>{rejected}</b><span>rejected, upload again</span></div>
      </section>

      <section className="rd-section">
        <h2>{admin ? 'Recent forms' : 'Your forms'}</h2>
        {loading ? <p className="muted">Loading...</p> : forms.length === 0 ? (
          <div className="empty-state"><p>No forms yet. Use Upload Form 34A to submit your station results.</p></div>
        ) : (
          <div className="rd-table-wrap">
            <table className="rd-table">
              <thead><tr><th>Polling station</th>{admin && <th>Constituency</th>}<th>Status</th><th>Submitted</th></tr></thead>
              <tbody>
                {forms.map(f => (
                  <tr key={f.id}>
                    <td>{f.polling_station}<span className="muted"> {f.ward}</span></td>
                    {admin && <td>{f.constituency}</td>}
                    <td>
                      <span className={pillClass(f.status)}>{STATUS_LABEL[f.status] || f.status}</span>
                      {f.status === 'rejected' && f.rejection_note && <div className="muted">Reason: {f.rejection_note}</div>}
                    </td>
                    <td>{new Date(f.created_at).toLocaleString('en-KE')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </RoleShell>
  )
}
