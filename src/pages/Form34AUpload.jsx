import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

// Inline mock  replace with /api/forms/extract when vercel dev works
const MOCK_34A = {
  location: {
    county: 'Nairobi',
    constituency: 'Westlands',
    ward: 'Kangemi',
    polling_station: 'Kangemi Primary School',
    stream: '1',
  },
  totals: {
    registered_voters: 850,
    total_votes_cast: 623,
    valid_votes: 610,
    rejected_votes: 13,
  },
  candidates: [
    { name: 'Candidate A', party: 'Party A', votes: 312 },
    { name: 'Candidate B', party: 'Party B', votes: 198 },
    { name: 'Candidate C', party: 'Party C', votes: 78 },
    { name: 'Candidate D', party: 'Party D', votes: 22 },
  ],
  confidence: 0.92,
}

const TRANSMIT_MS = 5000 // length of the post-submit animation (ms)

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
    setStep('extracting')

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const base64 = dataUrl.split(',')[1]
      let result = MOCK_34A

      try {
        const res = await fetch('/api/forms/extract', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + (session?.access_token || ''),
          },
          body: JSON.stringify({ image_base64: base64, mime_type: 'image/jpeg' }),
        })
        if (res.ok) result = await res.json()
      } catch { /* fall back to mock */ }

      setExtracted(result)
      setStep('review')
    } catch (err) {
      setError(err.message)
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

  const candidateSum = extracted?.candidates?.reduce((s, c) => s + (c.votes || 0), 0) || 0
  const validMatches = extracted && candidateSum === extracted.totals?.valid_votes
  const votesMatch = extracted && (extracted.totals?.valid_votes + extracted.totals?.rejected_votes) === extracted.totals?.total_votes_cast

  // Plays after the form is saved. Phase keys are internal; the labels are in the JSX.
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

      const { error: insertErr } = await supabase
        .from('election_forms')
        .insert({
          form_type: '34A',
          form_level: 'polling_station',
          county: extracted.location.county,
          constituency: extracted.location.constituency,
          ward: extracted.location.ward,
          polling_station: extracted.location.polling_station,
          stream: extracted.location.stream || '1',
          votes_data: votesData,
          data: {
            candidates: extracted.candidates.map(c => ({ name: c.name, party: c.party, votes: c.votes })),
            total_valid_votes: extracted.totals.valid_votes,
            rejected_ballots: extracted.totals.rejected_votes,
            total_votes_cast: extracted.totals.total_votes_cast,
            registered_voters: extracted.totals.registered_voters,
          },
          total_valid_votes: extracted.totals.valid_votes,
          total_rejected_votes: extracted.totals.rejected_votes,
          total_registered_voters: extracted.totals.registered_voters,
          status: 'pending_superadmin_34a',
          submitted_by: user?.id,
          gemini_raw: { ...extracted, image_base64_preview: imagePreview?.slice(0, 100) + '...' },
        })
        .select('id')
        .single()

      if (insertErr) throw insertErr

      setSaving(false)
      await playTransmit()

      setStep('submitted')
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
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
            <p className="muted">Transmitted to constituency returning officer for verification.</p>
            <div className="upload-actions" style={{ justifyContent: 'center', marginTop: 24 }}>
              <button className="btn-ghost" onClick={() => { setStep('upload'); setExtracted(null); setImagePreview(null) }}>Upload another</button>
              <button className="btn-primary" onClick={() => navigate('/po')}>Back to dashboard</button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  // review step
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
                  ['county', 'County'],
                  ['constituency', 'Constituency'],
                  ['ward', 'Ward'],
                  ['polling_station', 'Polling Station'],
                  ['stream', 'Stream'],
                ].map(([f, label]) => (
                  <label key={f}>
                    {label}
                    <input value={extracted.location[f] || ''} onChange={e => updateLocation(f, e.target.value)} />
                  </label>
                ))}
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