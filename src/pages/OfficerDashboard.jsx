import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'
import PODashboard from './PODashboard'
import ConstituencyDashboard from './ConstituencyDashboard'
import ResultsDashboard from './ResultsDashboard'

function RegistrationOfficerHome({ profile }) {
  const navigate = useNavigate()
  const [counts, setCounts] = useState({ mine: 0, verified: 0 })

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('voters')
        .select('id, verified_at')
        .eq('registered_by', user.id)
      const list = data || []
      setCounts({ mine: list.length, verified: list.filter(x => x.verified_at).length })
    })()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin officer-dashboard">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <span className="admin-user">{profile?.email || ''}</span>
          <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </header>
      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Officer Dashboard</h1>
            <p className="muted">
              {profile?.full_name || 'Officer'}
              {profile?.role && <span>  {profile.role.replace(/_/g, ' ')}</span>}
            </p>
          </div>
        </div>
        <section className="kpi-grid officer-kpi-grid">
          <div className="kpi-card kpi-tone-teal"><div className="kpi-top"><span className="kpi-label">Voters You Registered</span><span className="kpi-dot" /></div><span className="kpi-value">{counts.mine}</span></div>
          <div className="kpi-card kpi-tone-green"><div className="kpi-top"><span className="kpi-label">Verified Voters</span><span className="kpi-dot" /></div><span className="kpi-value">{counts.verified}</span></div>
        </section>
        <section className="action-tiles">
          <button className="action-tile tile-teal" onClick={() => navigate('/admin/voter-registration')}>
            <div className="tile-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></div>
            <div className="tile-body"><h3>Register Voter</h3><p>Enroll a new voter with face capture</p></div>
            <span className="tile-arrow">&rarr;</span>
          </button>
          <button className="action-tile tile-green" onClick={() => navigate('/admin/verify')}>
            <div className="tile-icon"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7z" /><path d="M9 12l2 2 4-4" /></svg></div>
            <div className="tile-body"><h3>Verify Voter</h3><p>Match a voter against their stored photo</p></div>
            <span className="tile-arrow">&rarr;</span>
          </button>
        </section>
      </main>
    </div>
  )
}

export default function OfficerDashboard() {
  const [searchParams] = useSearchParams()
  const viewAs = searchParams.get('viewAs')
  const [profile, setProfile] = useState(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { setProfile(null); return }
        const { data: p, error: pErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
        if (pErr) throw new Error('Profile lookup: ' + pErr.message)
        setProfile(p || { role: 'registration_officer', email: user.email, full_name: '' })
      } catch (e) {
        setError(e.message)
        setProfile(null)
      }
    })()
  }, [])

  if (profile === undefined) return <div className="admin"><main className="admin-main"><p className="muted">Loading dashboard...</p></main></div>
  if (error) return <div className="admin"><main className="admin-main"><div className="form-error">{error}</div></main></div>
  if (!profile) return <div className="admin"><main className="admin-main"><p>Not signed in.</p></main></div>

  if (profile.role === 'superadmin' && viewAs) {
    if (viewAs === 'po') return <PODashboard systemWide profile={profile} />
    if (viewAs === 'cro') return <ConstituencyDashboard systemWide profile={profile} />
    if (viewAs === 'nro') return <ResultsDashboard canReview={true} asHome={true} />
  }

  if (profile.role === 'nro') return <ResultsDashboard canReview={true} asHome={true} />
  if (profile.role === 'cro') return <ConstituencyDashboard profile={profile} />
  if (profile.role === 'po') return <PODashboard profile={profile} />
  return <RegistrationOfficerHome profile={profile} />
}