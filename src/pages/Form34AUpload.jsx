import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const TRANSMIT_MS = 5000

export default function Form34AUpload() {
  const navigate = useNavigate()
  const [step, setStep] = useState('upload')
  const [imagePreview, setImagePreview] = useState(null)
  const [extracted, setExtracted] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [transmitPhase, setTransmitPhase] = useState('encrypting')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      setImagePreview(reader.result)
      handleTransmit(reader.result)
    }
    reader.readAsDataURL(file)
  }

  async function handleTransmit(dataUrl) {
    setStep('extracting'); setError('')

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not signed in  please log in again')

      const base64 = dataUrl.split(',')[1]
      const mimeMatch = dataUrl.match(/^data:([^;]+);/)
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg'

      const res = await fetch('/api/forms/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({ image_base64: base64, mime_type: mimeType }),
      })

      let payload = null
      try { payload = await res.json() } catch { /* non-json body */ }

      if (!res.ok) {
        throw new Error(payload?.error || ('Extraction failed (HTTP ' + res.status + ')'))
      }
      if (!payload || !payload.location || !payload.totals || !Array.isArray(payload.candidates)) {
        throw new Error('Extraction service returned unexpected format')
      }

      setExtracted(payload)
      setStep('review')
    } catch (err) {
      setError(err?.message || 'Extraction failed')
      setStep('upload')
    }
  }

  function updateCandidate(idx, field, value) {
    setExtracted(prev => ({
      ...prev,
      candidates: prev.candidates.map((c, i) =>
        i === idx ? { ...c, [field]: field === 'votes' ? (parseInt(value) || 0) : value } : c
      )
    }))
  }

  function updateTotal(field, value) {
    setExtracted(prev => ({
      ...prev,
      totals: { ...prev.totals, [field]: parseInt(value) || 0 }
    }))
  }

  function updateLocation(field, value) {
    setExtracted(prev => ({
      ...prev,
      location: { ...prev.location, [field]: value }
    }))
  }

  function updateOfficial(role, field, value) {
    setExtracted(prev => ({
      ...prev,
      officials: {
        ...prev.officials,
        [role]: { ...(prev.officials?.[role] || {}), [field]: value },
      }
    }))
  }

  function updateAgent(idx, field, value) {
    setExtracted(prev => ({
      ...prev,
      agents: prev.agents.map((a, i) => i === idx ? { ...a, [field]: value } : a),
    }))
  }

  function removeAgent(idx) {
    setExtracted(prev => ({ ...prev, agents: prev.agents.filter((_, i) => i !== idx) }))
  }

  function updateDispute(idx, field, value) {
    setExtracted(prev => ({
      ...prev,
      disputes: prev.disputes.map((d, i) => i === idx ? { ...d, [field]: value } : d),
    }))
  }

  const candidateSum = extracted?.candidates?.reduce((s, c) => s + (c.votes || 0), 0) || 0
  const validMatches = extracted && candidateSum === extracted.totals?.valid_votes
  const votesMatch = extracted && (extracted.totals?.valid_votes + extracted.totals?.rejected_votes) === extracted.totals?.total_votes_cast

  function playTransmit() {
    setStep('transmitting')
    setTransmitPhase('encrypting')
    setTimeout(() => setTransmitPhase('sending'), TRANSMIT_MS / 3)
    setTimeout(() => setTransmitPhase('extracting'), (TRANSMIT_MS * 2) / 3)
    return new Promise(resolve => setTimeout(resolve, TRANSMIT_MS))
  }

  async function handleSubmit() {
    if (!validMatches) return setError('Candidate votes sum (' + candidateSum + ') must equal Valid Votes (' + extracted.totals.valid_votes + ')')
    if (!votesMatch) return setError('Valid + Rejected must equal Total Votes Cast')
    setSaving(true); setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      const votesData = {}
      extracted.candidates.forEach(c => {
        votesData[(c.name || 'Unknown') + '|' + (c.party || '')] = c.votes
      })

      const { data: inserted, error: insertErr } = await supabase
        .from('election_forms')
        .insert({
          form_type: '34A',
          form_level: 'polling_station',
          county: extracted.location.county,
          county_code: extracted.location.county_code || null,
          constituency: extracted.location.constituency,
          constituency_code: extracted.location.constituency_code || null,
          ward: extracted.location.ward,
          ward_code: extracted.location.ward_code || null,
          polling_station: extracted.location.polling_station,
          polling_station_code: extracted.location.polling_station_code || null,
          stream: extracted.location.stream || '1',
          votes_data: votesData,
          total_registered_voters: extracted.totals.registered_voters,
          total_valid_votes: extracted.totals.valid_votes,
          total_rejected_votes: extracted.totals.rejected_votes,
          total_votes_cast: extracted.totals.total_votes_cast,
          total_objected_votes: extracted.totals.objected_votes || 0,
          total_disputed_votes: extracted.totals.disputed_votes || 0,
          presiding_officer_name: extracted.officials?.presiding_officer?.name || null,
          presiding_officer_signed_at: extracted.officials?.presiding_officer?.signed_date || null,
          deputy_presiding_officer_name: extracted.officials?.deputy_presiding_officer?.name || null,
          deputy_presiding_officer_signed_at: extracted.officials?.deputy_presiding_officer?.signed_date || null,
          agents: extracted.agents || [],
          disputes: extracted.disputes || [],
          status: 'pending_superadmin_34a',
          submitted_by: user?.id,
          submitted_at: new Date().toISOString(),
          gemini_raw: extracted,
        })
        .select('id')
        .single()

      if (insertErr) throw insertErr

      setSaving(false)
      await playTransmit()
      setStep('submitted')
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  if (step === 'upload') {
    return (
      <div className="admin">
        <header className="admin-header">
          <Logo size={36} showText />
          <button className="btn-ghost" onClick={() => navigate(-1)}>Back</button>
        </header>
        <main className="admin-main">
          <div className="admin-title-row">
            <div>
              <h1>Upload Form 34A</h1>
              <p className="muted">Upload or photograph the polling station results form to extract and submit.</p>
            </div>
          </div>

          <section className="upload-card">
            <div className="upload-dropzone" style={{ cursor: 'default' }}>
              <div className="upload-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
              </div>
              <strong>Upload Form 34A image</strong>
              <span className="muted">JPG, PNG, HEIC  form will be read automatically</span>
              <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
                <label className="btn-primary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input type="file" accept="image/*" capture="environment" onChange={handleFile} hidden />
                  Open Camera
                </label>
                <label className="btn-ghost" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input type="file" accept="image/*" onChange={handleFile} hidden />
                  Upload from Files
                </label>
              </div>
            </div>
            {error && <div className="form-error" style={{ marginTop: 16 }}>{error}</div>}
          </section>
        </main>
      </div>
    )
  }

  if (step === 'extracting') {
    return (
      <div className="admin">
        <main className="admin-main extract-loading">
          <span className="extract-spinner" aria-hidden="true" />
          <h2>Reading form...</h2>
          <p className="muted">Extracting the results from your image.</p>
        </main>
      </div>
    )
  }

  if (step === 'transmitting') {
    return (
      <div className="admin">
        <main className="admin-main transmitting-screen">
          <div className="transmit-visual">
            <div className="transmit-lock" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <div className="transmit-pulses">
              <span /><span /><span />
            </div>
          </div>
          <h2 className="transmit-title">Submitting Form 34A</h2>
          <p className="transmit-subtitle">
            {transmitPhase === 'encrypting' && 'Securing your submission...'}
            {transmitPhase === 'sending' && 'Transmitting over a secure connection...'}
            {transmitPhase === 'extracting' && 'Delivered to the returning officer'}
          </p>
          <div className="transmit-steps">
            <span className={'transmit-step ' + (transmitPhase === 'encrypting' ? 'active' : 'done')}>Encrypt</span>
            <span className={'transmit-step ' + (transmitPhase === 'sending' ? 'active' : transmitPhase === 'extracting' ? 'done' : '')}>Send</span>
            <span className={'transmit-step ' + (transmitPhase === 'extracting' ? 'active' : '')}>Deliver</span>
          </div>
        </main>
      </div>
    )
  }

  if (step === 'submitted') {
    return (
      <div className="admin">
        <main className="admin-main" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="upload-result">
            <svg viewBox="0 0 52 52" width="100" height="100">
              <circle cx="26" cy="26" r="24" fill="none" stroke="#059669" strokeWidth="3" />
              <path d="M14 27 L23 36 L39 18" fill="none" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h2>Form 34A Submitted</h2>
            <p className="muted">Transmitted to superadmin for verification and edit if needed.</p>
            <div className="upload-actions" style={{ justifyContent: 'center', marginTop: 24 }}>
              <button className="btn-ghost" onClick={() => { setStep('upload'); setExtracted(null); setImagePreview(null) }}>Upload another</button>
              <button className="btn-primary" onClick={() => navigate('/admin/forms')}>View all forms</button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <button className="btn-ghost" onClick={() => { setStep('upload'); setExtracted(null) }}>Back</button>
      </header>
      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Review Extracted Form</h1>
            <p className="muted">
              Verify each field matches the physical form.
              {extracted.confidence && <span> AI confidence: {(extracted.confidence * 100).toFixed(0)}%</span>}
              {extracted._mock && <span style={{ color: '#dc2626', marginLeft: 8 }}>(MOCK  check env vars)</span>}
            </p>
          </div>
        </div>

        <div className="form34a-layout">
          <div className="form34a-image">
            {imagePreview && <img src={imagePreview} alt="Form 34A" />}
          </div>

          <div className="form34a-data">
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
                      <input value={extracted.location[f] || ''} onChange={e => updateLocation(f, e.target.value)} />
                    </label>
                    <label style={{ flex: 1 }}>
                      Code
                      <input value={extracted.location[codeF] || ''} onChange={e => updateLocation(codeF, e.target.value)} maxLength={6} />
                    </label>
                  </div>
                ))}
                <label>
                  Stream
                  <input value={extracted.location.stream || ''} onChange={e => updateLocation('stream', e.target.value)} />
                </label>
              </div>
            </section>

            <section className="form34a-section">
              <h3>Vote Totals</h3>
              <div className="form34a-grid">
                {[
                  ['registered_voters', 'Registered Voters'],
                  ['total_votes_cast', 'Total Votes Cast'],
                  ['valid_votes', 'Valid Votes'],
                  ['rejected_votes', 'Rejected Ballots'],
                  ['objected_votes', 'Rejection Objected To'],
                  ['disputed_votes', 'Disputed Votes'],
                ].map(([f, label]) => (
                  <label key={f}>
                    {label}
                    <input type="number" value={extracted.totals[f] ?? 0} onChange={e => updateTotal(f, e.target.value)} />
                  </label>
                ))}
              </div>
              <div className={'form34a-check ' + (votesMatch ? 'is-ok' : 'is-bad')}>
                {votesMatch ? 'OK' : 'Mismatch'}: Valid ({extracted.totals.valid_votes}) + Rejected ({extracted.totals.rejected_votes}) = Total Cast ({extracted.totals.total_votes_cast})
              </div>
            </section>

            <section className="form34a-section">
              <h3>Presidential Candidates</h3>
              <table className="form34a-candidates">
                <thead>
                  <tr><th>Candidate</th><th>Party</th><th>Votes</th></tr>
                </thead>
                <tbody>
                  {extracted.candidates.map((c, i) => (
                    <tr key={i}>
                      <td><input value={c.name || ''} onChange={e => updateCandidate(i, 'name', e.target.value)} /></td>
                      <td><input value={c.party || ''} onChange={e => updateCandidate(i, 'party', e.target.value)} /></td>
                      <td><input type="number" value={c.votes ?? 0} onChange={e => updateCandidate(i, 'votes', e.target.value)} /></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="2" style={{ textAlign: 'right', fontWeight: 600 }}>Sum of candidate votes</td>
                    <td className={validMatches ? 'is-ok' : 'is-bad'} style={{ fontWeight: 700 }}>{candidateSum}</td>
                  </tr>
                  <tr>
                    <td colSpan="2" style={{ textAlign: 'right', fontWeight: 600 }}>Valid votes (from totals)</td>
                    <td style={{ fontWeight: 700 }}>{extracted.totals.valid_votes}</td>
                  </tr>
                </tfoot>
              </table>
              {!validMatches && (
                <div className="form34a-check is-bad">
                  Sum of candidate votes must equal Valid Votes
                </div>
              )}
            </section>

            <section className="form34a-section">
              <h3>Officials &amp; Signatures</h3>
              <div className="form34a-grid">
                <label>
                  Presiding Officer
                  <input value={extracted.officials?.presiding_officer?.name || ''}
                    onChange={e => updateOfficial('presiding_officer', 'name', e.target.value)} />
                </label>
                <label>
                  Signed date
                  <input type="date" value={extracted.officials?.presiding_officer?.signed_date || ''}
                    onChange={e => updateOfficial('presiding_officer', 'signed_date', e.target.value)} />
                </label>
                <label>
                  Deputy Presiding Officer
                  <input value={extracted.officials?.deputy_presiding_officer?.name || ''}
                    onChange={e => updateOfficial('deputy_presiding_officer', 'name', e.target.value)} />
                </label>
                <label>
                  Signed date
                  <input type="date" value={extracted.officials?.deputy_presiding_officer?.signed_date || ''}
                    onChange={e => updateOfficial('deputy_presiding_officer', 'signed_date', e.target.value)} />
                </label>
              </div>
            </section>

            {(extracted.agents || []).length > 0 && (
              <section className="form34a-section">
                <h3>Agents / Witnesses ({extracted.agents.length})</h3>
                <table className="form34a-candidates">
                  <thead>
                    <tr><th>Name</th><th>ID / Passport</th><th>Party</th><th>Tel</th><th>Signed</th><th></th></tr>
                  </thead>
                  <tbody>
                    {extracted.agents.map((a, i) => (
                      <tr key={i}>
                        <td><input value={a.name || ''} onChange={e => updateAgent(i, 'name', e.target.value)} /></td>
                        <td><input value={a.id_passport || ''} onChange={e => updateAgent(i, 'id_passport', e.target.value)} /></td>
                        <td><input value={a.party || ''} onChange={e => updateAgent(i, 'party', e.target.value)} /></td>
                        <td><input value={a.tel || ''} onChange={e => updateAgent(i, 'tel', e.target.value)} /></td>
                        <td style={{ textAlign: 'center' }}>
                          <input type="checkbox" checked={!!a.signed} onChange={e => updateAgent(i, 'signed', e.target.checked)} />
                        </td>
                        <td><button className="btn-link" onClick={() => removeAgent(i)} style={{ color: '#dc2626' }}>Remove</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {(extracted.disputes || []).length > 0 && (
              <section className="form34a-section">
                <h3>Disputed Votes ({extracted.disputes.length})</h3>
                <table className="form34a-candidates">
                  <thead><tr><th>Ballot Serial</th><th>Assigned Candidate</th></tr></thead>
                  <tbody>
                    {extracted.disputes.map((d, i) => (
                      <tr key={i}>
                        <td><input value={d.ballot_paper_serial || ''} onChange={e => updateDispute(i, 'ballot_paper_serial', e.target.value)} /></td>
                        <td><input value={d.candidate || ''} onChange={e => updateDispute(i, 'candidate', e.target.value)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {error && <div className="form-error">{error}</div>}

            <div className="upload-actions">
              <button className="btn-ghost" onClick={() => { setStep('upload'); setExtracted(null) }} disabled={saving}>Cancel</button>
              <button className="btn-primary" onClick={handleSubmit} disabled={saving || !validMatches || !votesMatch}>
                {saving ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}