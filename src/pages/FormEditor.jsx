import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

function votesToCandidates(votesData) {
  return Object.entries(votesData || {}).map(([key, votes]) => {
    const [name, party] = key.split('|')
    return { name: name || 'Unknown', party: party || '', votes: Number(votes) || 0 }
  })
}

function candidatesToVotes(candidates) {
  const out = {}
  candidates.forEach(c => {
    const key = (c.name || 'Unknown') + '|' + (c.party || '')
    out[key] = Number(c.votes) || 0
  })
  return out
}

export default function FormEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [originalData, setOriginalData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [edits, setEdits] = useState([])

  useEffect(() => {
    (async () => {
      setLoading(true); setError('')
      const [formRes, editsRes] = await Promise.all([
        supabase.from('election_forms').select('*').eq('id', id).maybeSingle(),
        supabase.from('election_form_edits')
          .select('*')
          .eq('form_id', id)
          .order('created_at', { ascending: false }),
      ])
      if (formRes.error) setError(formRes.error.message)
      else if (!formRes.data) setError('Form not found')
      else {
        const row = formRes.data
        const hydrated = {
          ...row,
          candidates: votesToCandidates(row.votes_data),
        }
        setForm(hydrated)
        setOriginalData(JSON.parse(JSON.stringify(hydrated)))
      }
      setEdits(editsRes.data || [])
      setLoading(false)
    })()
  }, [id])

  function updateTotal(field, value) {
    setForm(f => ({ ...f, [field]: parseInt(value) || 0 }))
  }

  function updateCandidate(idx, field, value) {
    setForm(f => ({
      ...f,
      candidates: f.candidates.map((c, i) =>
        i === idx ? { ...c, [field]: field === 'votes' ? (parseInt(value) || 0) : value } : c
      )
    }))
  }

  function updateLocation(field, value) {
    setForm(f => ({ ...f, [field]: value }))
  }

  const candidateSum = (form?.candidates || []).reduce((s, c) => s + (c.votes || 0), 0)
  const validMatches = form && candidateSum === form.total_valid_votes
  const totalsMatch = form && ((form.total_valid_votes + form.total_rejected_votes) === (form.total_votes_cast || 0) || !form.total_votes_cast)

  function hasChanged() {
    if (!form || !originalData) return false
    return JSON.stringify(form) !== JSON.stringify(originalData)
  }

  async function handleSave() {
    if (!form) return
    if (!hasChanged()) return setError('No changes to save')
    if (!validMatches) return setError(`Sum of candidate votes (${candidateSum}) must equal Valid Votes (${form.total_valid_votes})`)
    if (!reason.trim()) return setError('Please enter a reason for this edit (audit trail)')

    setSaving(true); setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const votesData = candidatesToVotes(form.candidates)

      const updates = {
        county: form.county,
        county_code: form.county_code,
        constituency: form.constituency,
        constituency_code: form.constituency_code,
        ward: form.ward,
        ward_code: form.ward_code,
        polling_station: form.polling_station,
        polling_station_code: form.polling_station_code,
        stream: form.stream,
        votes_data: votesData,
        total_registered_voters: form.total_registered_voters,
        total_valid_votes: form.total_valid_votes,
        total_rejected_votes: form.total_rejected_votes,
        total_votes_cast: form.total_votes_cast,
        total_objected_votes: form.total_objected_votes,
        total_disputed_votes: form.total_disputed_votes,
        updated_at: new Date().toISOString(),
      }

      const { error: upErr } = await supabase
        .from('election_forms')
        .update(updates)
        .eq('id', id)
      if (upErr) throw upErr

      await supabase.from('election_form_edits').insert({
        form_id: id,
        editor_id: user?.id,
        before_data: {
          county: originalData.county,
          constituency: originalData.constituency,
          ward: originalData.ward,
          polling_station: originalData.polling_station,
          stream: originalData.stream,
          total_valid_votes: originalData.total_valid_votes,
          total_rejected_votes: originalData.total_rejected_votes,
          total_registered_voters: originalData.total_registered_voters,
          votes_data: originalData.votes_data,
        },
        after_data: updates,
        reason: reason.trim(),
      })

      setOriginalData(JSON.parse(JSON.stringify({ ...form, votes_data: votesData })))
      setReason('')
      setError('')
      alert('Form updated and logged')
    } catch (err) {
      setError(err.message || 'Save failed')
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="admin">
        <header className="admin-header"><Logo size={36} showText /><button className="btn-ghost" onClick={() => navigate(-1)}>Back</button></header>
        <main className="admin-main"><div className="skeleton-list">{[...Array(3)].map((_, i) => <div key={i} className="skeleton-row" />)}</div></main>
      </div>
    )
  }

  if (!form) {
    return (
      <div className="admin">
        <header className="admin-header"><Logo size={36} showText /><button className="btn-ghost" onClick={() => navigate(-1)}>Back</button></header>
        <main className="admin-main"><div className="form-error">{error || 'Form not found'}</div></main>
      </div>
    )
  }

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
            <h1>Form {form.form_type}  Edit</h1>
            <p className="muted">
              {form.county}  {form.constituency}  {form.ward}  {form.polling_station || 'No station'}
              {form.status === 'confirmed' && <span style={{ marginLeft: 8 }} className="status-pill status-active">Confirmed</span>}
            </p>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        <section className="form34a-section">
          <h3>Polling Station</h3>
          <div className="form34a-grid">
            {[
              ['county', 'county_code', 'County'],
              ['constituency', 'constituency_code', 'Constituency'],
              ['ward', 'ward_code', 'Ward'],
              ['polling_station', 'polling_station_code', 'Polling Station'],
            ].map(([f, codeF, label]) => (
              <div key={f} className="form34a-pair">
                <label style={{ flex: 2 }}>
                  {label}
                  <input value={form[f] || ''} onChange={e => updateLocation(f, e.target.value)} />
                </label>
                <label style={{ flex: 1 }}>
                  Code
                  <input value={form[codeF] || ''} onChange={e => updateLocation(codeF, e.target.value)} />
                </label>
              </div>
            ))}
            <label>
              Stream
              <input value={form.stream || ''} onChange={e => updateLocation('stream', e.target.value)} />
            </label>
          </div>
        </section>

        <section className="form34a-section">
          <h3>Vote Totals</h3>
          <div className="form34a-grid">
            {[
              ['total_registered_voters', 'Registered Voters'],
              ['total_votes_cast', 'Total Votes Cast'],
              ['total_valid_votes', 'Valid Votes'],
              ['total_rejected_votes', 'Rejected Ballots'],
              ['total_objected_votes', 'Rejection Objected To'],
              ['total_disputed_votes', 'Disputed Votes'],
            ].map(([f, label]) => (
              <label key={f}>
                {label}
                <input type="number" value={form[f] ?? 0} onChange={e => updateTotal(f, e.target.value)} />
              </label>
            ))}
          </div>
          {form.total_votes_cast > 0 && (
            <div className={'form34a-check ' + (totalsMatch ? 'is-ok' : 'is-bad')}>
              {totalsMatch ? 'OK' : 'Mismatch'}: Valid ({form.total_valid_votes}) + Rejected ({form.total_rejected_votes}) = Total Cast ({form.total_votes_cast})
            </div>
          )}
        </section>

        <section className="form34a-section">
          <h3>Presidential Candidates</h3>
          <table className="form34a-candidates">
            <thead><tr><th>Candidate</th><th>Party</th><th>Votes</th></tr></thead>
            <tbody>
              {form.candidates.map((c, i) => (
                <tr key={i}>
                  <td><input value={c.name} onChange={e => updateCandidate(i, 'name', e.target.value)} /></td>
                  <td><input value={c.party} onChange={e => updateCandidate(i, 'party', e.target.value)} /></td>
                  <td><input type="number" value={c.votes} onChange={e => updateCandidate(i, 'votes', e.target.value)} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="2" style={{ textAlign: 'right', fontWeight: 600 }}>Sum</td>
                <td className={validMatches ? 'is-ok' : 'is-bad'} style={{ fontWeight: 700 }}>{candidateSum}</td>
              </tr>
            </tfoot>
          </table>
          {!validMatches && <div className="form34a-check is-bad">Sum of candidate votes must equal Valid Votes ({form.total_valid_votes})</div>}
        </section>

        <section className="form34a-section">
          <h3>Reason for edit (required  audit trail)</h3>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g. Hardcopy recheck: candidate B vote count was misread (was 198, actual 189)"
            rows={3}
            style={{ width: '100%', padding: 10, border: '1.5px solid #e2e8f0', borderRadius: 8, fontFamily: 'inherit', fontSize: '.9rem' }}
          />
          <div className="upload-actions" style={{ marginTop: 16 }}>
            <button className="btn-ghost" onClick={() => navigate(-1)} disabled={saving}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving || !hasChanged() || !validMatches || !reason.trim()}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </section>

        {edits.length > 0 && (
          <section className="form34a-section">
            <h3>Edit history ({edits.length})</h3>
            <ul className="verification-history">
              {edits.map(e => (
                <li key={e.id}>
                  <span className="muted">{new Date(e.created_at).toLocaleString()}</span>
                  <span style={{ flex: 1 }}>{e.reason || '(no reason given)'}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  )
}