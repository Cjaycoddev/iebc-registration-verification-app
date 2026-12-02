import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import RoleShell, { ConstituencyPicker, useMe, roleGuard, STATUS_LABEL, pillClass, fmt } from '../components/RoleShell'

const ERRORS = {
  already_generated: 'A 34B for this constituency already exists.',
  no_confirmed_forms: 'No confirmed 34A forms yet.',
  not_a_cro: 'Only an active returning officer can generate a 34B.',
  actor_mismatch: 'Session mismatch. Sign in again.',
}

export default function CRODashboard() {
  const navigate = useNavigate()
  const me = useMe()
  const admin = me?.role === 'superadmin'
  const [pick, setPick] = useState('')
  const cons = admin ? pick : me?.constituency
  const [tally, setTally] = useState(null)
  const [forms, setForms] = useState([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!cons) { setTally(null); setForms([]); return }
    const [t, f] = await Promise.all([
      supabase.rpc('constituency_tally', { p_constituency: cons }),
      supabase.from('election_forms')
        .select('id, form_type, status, polling_station, ward, created_at')
        .eq('constituency', cons).order('created_at', { ascending: false }).limit(200),
    ])
    setTally(t.data); setForms(f.data || [])
  }, [cons])
  useEffect(() => { load() }, [load])

  async function generate() {
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('generate_34b', { p_actor_id: me.id })
    setBusy(false)
    setMsg(error?.message || (data?.error ? (ERRORS[data.error] || data.error) : 'Form 34B generated and sent to the superadmin for review.'))
    load()
  }

  const guard = roleGuard(me, 'cro')
  if (me === null) return <div className="boot-loader">Loading</div>
  if (guard) return guard

  const stations = forms.filter(f => f.form_type === '34A')
  const awaiting = stations.filter(f => f.status === 'pending_cro').length
  const f34b = forms.find(f => f.form_type === '34B' && f.status !== 'rejected')
  const cands = tally?.candidates || []
  const valid = tally?.valid || 0
  const top = cands[0]?.votes || 0

  return (
    <RoleShell me={me} title="Returning officer" subtitle={cons ? cons + ' constituency' : 'Choose a constituency'}
      actions={<>
        <button className="btn-primary" disabled={admin} onClick={() => navigate('/admin/approvals')}>
          Review forms{awaiting ? ' (' + awaiting + ')' : ''}
        </button>
        <button className="btn-ghost" disabled={admin || busy || !tally?.stations || !!f34b} onClick={generate}>
          {busy ? 'Generating...' : 'Generate 34B'}
        </button>
      </>}>
      {admin && <div className="rs-actions"><ConstituencyPicker value={pick} onChange={setPick} /></div>}
      {msg && <div className="rs-notice">{msg}</div>}
      {!cons && <p className="muted">Pick a constituency to see its results.</p>}

      {cons && (
        <>
          <section className="rd-kpis">
            <div><b>{fmt(tally?.stations)}</b><span>stations confirmed</span></div>
            <div><b>{awaiting}</b><span>awaiting your confirmation</span></div>
            <div><b>{fmt(valid)}</b><span>valid votes</span></div>
            <div><b>{f34b ? (STATUS_LABEL[f34b.status] || f34b.status) : 'Not generated'}</b><span>Form 34B</span></div>
          </section>

          <section className="rd-section">
            <h2>Constituency results</h2>
            {cands.length === 0 ? <p className="muted">No confirmed polling stations yet.</p> : cands.map((c, i) => (
              <div className="rd-row" key={c.name}>
                <span className="rd-rank">{i + 1}</span>
                <div className="rd-row-main">
                  <div className="rd-row-top">
                    <span>{c.name}</span>
                    <span><b>{fmt(c.votes)}</b> <em>{valid ? ((c.votes / valid) * 100).toFixed(1) : 0}%</em></span>
                  </div>
                  <div className="rd-bar"><span style={{ width: (top ? (c.votes / top) * 100 : 0) + '%', background: '#c8102e' }} /></div>
                </div>
              </div>
            ))}
          </section>

          <section className="rd-section">
            <h2>Polling stations</h2>
            {stations.length === 0 ? <p className="muted">No forms submitted yet.</p> : (
              <div className="rd-table-wrap">
                <table className="rd-table">
                  <thead><tr><th>Polling station</th><th>Ward</th><th>Status</th><th>Submitted</th></tr></thead>
                  <tbody>
                    {stations.map(f => (
                      <tr key={f.id}>
                        <td>{f.polling_station}</td>
                        <td>{f.ward}</td>
                        <td><span className={pillClass(f.status)}>{STATUS_LABEL[f.status] || f.status}</span></td>
                        <td>{new Date(f.created_at).toLocaleString('en-KE')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </RoleShell>
  )
}
