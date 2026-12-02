import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

const COLORS = ['#c8102e', '#0f172a', '#15803d', '#d97706', '#4f46e5', '#64748b']
const STAGES = [
  ['pending_superadmin_34a', 'Superadmin review'],
  ['pending_cro', 'Returning officer'],
  ['confirmed_34a', '34A confirmed'],
  ['pending_superadmin_34b', '34B review'],
  ['pending_nro', 'National officer'],
  ['confirmed_34b', '34B confirmed'],
]
const fmt = n => Number(n || 0).toLocaleString('en-KE')
const pct = (n, d) => (d ? (n / d) * 100 : 0)

function useCountUp(target, ms = 1400) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf, start
    const tick = t => {
      start ??= t
      const p = Math.min((t - start) / ms, 1)
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

function Num({ value }) {
  return <>{fmt(useCountUp(value))}</>
}

export default function ResultsDashboard({ canReview = false, asHome = false }) {
  const navigate = useNavigate()
  const [tally, setTally] = useState(null)
  const [areas, setAreas] = useState([])
  const [pipe, setPipe] = useState({})
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState(null)

  const load = useCallback(async () => {
    const [t, a, p] = await Promise.all([
      supabase.rpc('national_tally'),
      supabase.rpc('constituency_breakdown'),
      supabase.rpc('form_pipeline'),
    ])
    const err = t.error || a.error || p.error
    if (err) return setError(err.message)
    setError('')
    setTally(t.data)
    setAreas(a.data || [])
    setPipe(p.data || {})
    setUpdated(new Date())
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [load])

  const cands = (tally?.candidates || []).map((c, i) => ({ ...c, color: COLORS[i % COLORS.length] }))
  const valid = tally?.valid || 0
  const rejected = tally?.rejected || 0
  const stations = tally?.stations || 0
  const registered = areas.reduce((s, a) => s + (a.registered || 0), 0)
  const turnout = registered ? pct(valid + rejected, registered) : null
  const top = cands[0]
  const second = cands[1]
  const pending = Object.entries(pipe).filter(([k]) => k.startsWith('pending')).reduce((s, [, n]) => s + n, 0)

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div style={{ display: 'flex', gap: 8 }}>
          {canReview && <button className="btn-primary" onClick={() => navigate('/admin/approvals')}>Review forms</button>}
          <button className="btn-ghost" onClick={load}>Refresh</button>
          {asHome
            ? <button className="btn-ghost" onClick={async () => { await supabase.auth.signOut(); navigate('/login', { replace: true }) }}>Sign out</button>
            : <button className="btn-ghost" onClick={() => navigate(-1)}>Back</button>}
        </div>
      </header>

      <main className="admin-main">
        {error && <div className="form-error">{error}</div>}

        {!tally && !error && <p className="muted">Loading results...</p>}

        {tally && stations === 0 && (
          <section className="rd-empty">
            <h2>No confirmed results yet</h2>
            <p className="muted">Results appear here once a returning officer confirms a Form 34A.</p>
            <p className="muted">{pending} form(s) are waiting for review.</p>
            <button className="btn-primary" onClick={() => navigate('/admin/forms/upload')}>Upload Form 34A</button>
          </section>
        )}

        {tally && stations > 0 && (
          <>
            <section className="rd-hero">
              <div className="rd-hero-head">
                <h1><span className="rd-live" aria-hidden="true" />Live presidential results</h1>
                <span className="rd-stamp">
                  {fmt(stations)} polling station{stations === 1 ? '' : 's'} confirmed
                  {updated && ', updated ' + updated.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="rd-total"><Num value={valid} /></div>
              <div className="rd-total-label">valid votes counted</div>

              <div className="rd-strip" role="img" aria-label="Share of valid votes by candidate">
                {cands.map(c => (
                  <span key={c.name} title={c.name + ': ' + pct(c.votes, valid).toFixed(1) + '%'}
                    style={{ width: pct(c.votes, valid) + '%', background: c.color }} />
                ))}
              </div>
              {top && (
                <p className="rd-lead">
                  <strong>{top.name}</strong> leads with {pct(top.votes, valid).toFixed(1)}% of valid votes
                  {second ? ', ' + fmt(top.votes - second.votes) + ' ahead of ' + second.name : ''}.
                </p>
              )}
            </section>

            <section className="rd-kpis">
              <div><b>{registered ? <Num value={registered} /> : 'Not reported'}</b><span>registered voters</span></div>
              <div><b>{turnout === null ? 'Not reported' : turnout.toFixed(1) + '%'}</b><span>turnout</span></div>
              <div><b><Num value={rejected} /></b><span>rejected ballots</span></div>
              <div><b>{fmt(pending)}</b><span>forms awaiting review</span></div>
            </section>

            <section className="rd-section">
              <h2>Candidates</h2>
              {cands.map((c, i) => (
                <div className="rd-row" key={c.name}>
                  <span className="rd-rank">{i + 1}</span>
                  <div className="rd-row-main">
                    <div className="rd-row-top">
                      <span><i className="rd-dot" style={{ background: c.color }} />{c.name}</span>
                      <span><b>{fmt(c.votes)}</b> <em>{pct(c.votes, valid).toFixed(1)}%</em></span>
                    </div>
                    <div className="rd-bar"><span style={{ width: pct(c.votes, top.votes) + '%', background: c.color }} /></div>
                  </div>
                </div>
              ))}
            </section>

            <section className="rd-section">
              <h2>By constituency</h2>
              <div className="rd-table-wrap">
                <table className="rd-table">
                  <thead>
                    <tr><th>Constituency</th><th>Stations</th><th>Valid votes</th><th>Leading candidate</th></tr>
                  </thead>
                  <tbody>
                    {areas.map(a => (
                      <tr key={a.constituency}>
                        <td>{a.constituency}</td>
                        <td>{fmt(a.stations)}</td>
                        <td>{fmt(a.valid)}</td>
                        <td>
                          <div className="rd-lead-cell">
                            <span>{a.leader} <em>{pct(a.leader_votes, a.valid).toFixed(0)}%</em></span>
                            <div className="rd-bar small"><span style={{ width: pct(a.leader_votes, a.valid) + '%' }} /></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {tally && (
          <section className="rd-section">
            <h2>Where forms are in the approval chain</h2>
            <div className="rd-pipe">
              {STAGES.map(([key, label]) => (
                <div key={key} className={'rd-stage' + (pipe[key] ? ' has' : '') + (key.startsWith('confirmed') ? ' done' : '')}>
                  <b>{fmt(pipe[key])}</b><span>{label}</span>
                </div>
              ))}
              {pipe.rejected > 0 && <div className="rd-stage bad"><b>{fmt(pipe.rejected)}</b><span>Rejected</span></div>}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
