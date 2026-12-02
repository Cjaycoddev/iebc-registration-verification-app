import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

// which statuses each role is allowed to act on (the database enforces this too)
const STAGES = {
  superadmin: ['pending_superadmin_34a', 'pending_superadmin_34b'],
  cro: ['pending_cro'],
  nro: ['pending_nro'],
}
const STAGE_LABEL = {
  pending_superadmin_34a: 'Awaiting superadmin',
  pending_cro: 'Awaiting returning officer',
  pending_superadmin_34b: 'Awaiting superadmin',
  pending_nro: 'Awaiting national officer',
}
const APPROVE_LABEL = {
  pending_superadmin_34a: 'Approve and send to returning officer',
  pending_cro: 'Confirm results',
  pending_superadmin_34b: 'Approve and send to national officer',
  pending_nro: 'Confirm constituency results',
}
const ERRORS = {
  actor_mismatch: 'Your session does not match this action. Sign in again.',
  invalid_transition: 'This form is no longer waiting for you. Refresh the list.',
  note_required: 'Enter a reason for rejecting this form.',
  not_a_cro: 'Only an active returning officer can generate a 34B.',
  already_generated: 'A 34B for your constituency already exists.',
  no_confirmed_forms: 'No confirmed 34A forms in your constituency yet.',
}
const fmt = n => Number(n || 0).toLocaleString('en-KE')

function summarize(f) {
  const d = f.data || {}
  const isB = f.form_type === '34B'
  const valid = Number(isB ? d.valid : d.total_valid_votes) || 0
  const rejected = Number(isB ? d.rejected : d.rejected_ballots) || 0
  const cast = isB ? valid + rejected : Number(d.total_votes_cast) || 0
  const candidates = d.candidates || []
  const sum = candidates.reduce((s, c) => s + (Number(c.votes) || 0), 0)
  return { isB, valid, rejected, cast, candidates, sumOk: sum === valid, castOk: valid + rejected === cast, sum }
}

export default function ApprovalQueue() {
  const navigate = useNavigate()
  const [me, setMe] = useState(null)
  const [forms, setForms] = useState([])
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [rejecting, setRejecting] = useState(null)
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const { data: { user } } = await supabase.auth.getUser()
    const { data: prof } = await supabase.from('profiles')
      .select('id, role, constituency').eq('id', user?.id).maybeSingle()
    if (!prof) { setError('Could not load your profile.'); setLoading(false); return }
    setMe(prof)

    const stages = STAGES[prof.role]
    if (stages) {
      const { data, error: err } = await supabase.from('election_forms')
        .select('id, form_type, status, county, constituency, ward, polling_station, stream, data, created_at')
        .in('status', stages)
        .order('created_at', { ascending: true })
        .limit(50)
      if (err) setError(err.message)
      else setForms(data || [])
    }
    if (prof.role === 'cro' && prof.constituency) {
      const { data } = await supabase.rpc('constituency_tally', { p_constituency: prof.constituency })
      setPreview(data)
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function act(f, action) {
    if (action === 'reject' && !note.trim()) return setError(ERRORS.note_required)
    setBusy(f.id); setError(''); setNotice('')
    const { data, error: err } = await supabase.rpc('advance_form', {
      p_form_id: f.id,
      p_action: action,
      p_actor_id: me.id,
      p_note: action === 'reject' ? note.trim() : null,
    })
    setBusy('')
    if (err || data?.error) return setError(err?.message || ERRORS[data.error] || data.error)
    setRejecting(null); setNote('')
    setNotice(action === 'approve' ? 'Form approved.' : 'Form rejected.')
    load()
  }

  async function generate34b() {
    setBusy('34b'); setError(''); setNotice('')
    const { data, error: err } = await supabase.rpc('generate_34b', { p_actor_id: me.id })
    setBusy('')
    if (err || data?.error) return setError(err?.message || ERRORS[data.error] || data.error)
    setNotice('Form 34B generated and sent to the superadmin for review.')
    load()
  }

  const canAct = me && STAGES[me.role]
  const back = { superadmin: '/admin', cro: '/cro', nro: '/nro', po: '/po' }[me?.role] || '/officer'

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-ghost" onClick={load} disabled={loading}>Refresh</button>
          <button className="btn-ghost" onClick={() => navigate(back)}>Back</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Form approvals</h1>
            <p className="muted">
              {me?.role === 'superadmin' && 'Review polling-station forms (34A) and constituency summaries (34B).'}
              {me?.role === 'cro' && 'Confirm the forms from your constituency, then generate the 34B summary.'}
              {me?.role === 'nro' && 'Confirm constituency summaries (34B) to include them in the national results.'}
            </p>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}
        {notice && <div className="aq-notice">{notice}</div>}

        {me && !canAct && <p className="muted">Your role has no forms to approve.</p>}

        {me?.role === 'cro' && preview && (
          <section className="aq-panel">
            <div>
              <strong>Form 34B for {me.constituency}</strong>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                {fmt(preview.stations)} confirmed polling station{preview.stations === 1 ? '' : 's'}, {fmt(preview.valid)} valid votes so far.
              </p>
            </div>
            <button className="btn-primary" onClick={generate34b} disabled={busy === '34b' || !preview.stations}>
              {busy === '34b' ? 'Generating...' : 'Generate 34B'}
            </button>
          </section>
        )}

        {loading && <p className="muted">Loading...</p>}
        {!loading && canAct && forms.length === 0 && (
          <div className="empty-state"><p>Nothing is waiting for you.</p></div>
        )}

        <div className="aq-list">
          {forms.map(f => {
            const s = summarize(f)
            const ok = s.sumOk && s.castOk
            return (
              <article key={f.id} className="aq-card">
                <div className="aq-head">
                  <div>
                    <h3>{s.isB ? 'Form 34B, ' + f.constituency : 'Form 34A, ' + f.polling_station}</h3>
                    <p className="muted" style={{ margin: '2px 0 0' }}>
                      {s.isB ? f.county : [f.ward, f.constituency, f.county].filter(Boolean).join(', ')}
                      {!s.isB && f.stream ? ', stream ' + f.stream : ''}
                      {', submitted ' + new Date(f.created_at).toLocaleString('en-KE')}
                    </p>
                  </div>
                  <span className="status-pill status-pending">{STAGE_LABEL[f.status]}</span>
                </div>

                <table className="aq-table">
                  <tbody>
                    {s.candidates.map((c, i) => (
                      <tr key={i}><td>{c.name}{c.party ? ' (' + c.party + ')' : ''}</td><td>{fmt(c.votes)}</td></tr>
                    ))}
                    <tr><td><strong>Valid votes</strong></td><td>{fmt(s.valid)}</td></tr>
                    <tr><td>Rejected ballots</td><td>{fmt(s.rejected)}</td></tr>
                    {!s.isB && <tr><td>Total votes cast</td><td>{fmt(s.cast)}</td></tr>}
                    {s.isB && <tr><td>Polling stations included</td><td>{fmt(f.data?.stations)}</td></tr>}
                  </tbody>
                </table>

                <div className={'form34a-check ' + (ok ? 'is-ok' : 'is-bad')}>
                  {ok
                    ? 'Candidate votes add up to the valid total.'
                    : 'Totals do not add up (candidates ' + fmt(s.sum) + ', valid ' + fmt(s.valid) + '). Reject this form.'}
                </div>

                {rejecting === f.id ? (
                  <div className="aq-reject">
                    <textarea placeholder="Reason for rejecting (shown to the submitter)" value={note}
                      onChange={e => setNote(e.target.value)} />
                    <div className="aq-actions">
                      <button className="btn-primary" disabled={busy === f.id} onClick={() => act(f, 'reject')}>Reject form</button>
                      <button className="btn-ghost" onClick={() => { setRejecting(null); setNote('') }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="aq-actions">
                    <button className="btn-primary" disabled={busy === f.id || !ok} onClick={() => act(f, 'approve')}>
                      {busy === f.id ? 'Working...' : APPROVE_LABEL[f.status]}
                    </button>
                    <button className="btn-ghost" disabled={busy === f.id} onClick={() => { setRejecting(f.id); setNote('') }}>Reject</button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </main>
    </div>
  )
}
