import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import AdminDashboard from './pages/AdminDashboard'
import AdminVoters from './pages/AdminVoters'
import AdminVoterUpload from './pages/AdminVoterUpload'
import RegisterOfficer from './pages/RegisterOfficer'
import VoterRegistration from './pages/VoterRegistration'
import VerifyVoter from './pages/VerifyVoter'
import FormsList from './pages/FormsList'
import AdminOfficers from './pages/AdminOfficers'
import Form34AUpload from './pages/Form34AUpload'
import FormEditor from './pages/FormEditor'
import ResultsDashboard from './pages/ResultsDashboard'
import OfficerDashboard from './pages/OfficerDashboard'

function useSession() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  return session
}

function useRole(session) {
  const [state, setState] = useState({ sessionId: null, role: undefined })
  useEffect(() => {
    if (!session) return
    let cancelled = false
    supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        setState({
          sessionId: session.user.id,
          role: error || !data ? '__invalid__' : data.role,
        })
      })
    return () => { cancelled = true }
  }, [session])
  if (session === null) return null
  if (!session) return undefined
  if (state.sessionId !== session.user.id) return undefined
  return state.role
}

function Protected({ children, adminOnly = false, roles = null }) {
  const session = useSession()
  const role = useRole(session)

  if (session === undefined) return <div className="boot-loader">Loading</div>
  if (!session) return <Navigate to="/login" replace />
  if (role === undefined) return <div className="boot-loader">Loading</div>

  if (roles && !roles.includes(role)) return <Navigate to="/officer" replace />
  if (adminOnly && role !== 'superadmin') return <Navigate to="/officer" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Superadmin-only */}
        <Route path="/admin" element={<Protected adminOnly><AdminDashboard /></Protected>} />
        <Route path="/admin/voters" element={<Protected adminOnly><AdminVoters /></Protected>} />
        <Route path="/admin/upload-voters" element={<Protected adminOnly><AdminVoterUpload /></Protected>} />
        <Route path="/admin/register-officer" element={<Protected adminOnly><RegisterOfficer /></Protected>} />
        <Route path="/admin/officers" element={<Protected adminOnly><AdminOfficers /></Protected>} />
        <Route path="/admin/forms" element={<Protected adminOnly><FormsList /></Protected>} />
        <Route path="/admin/forms/:id" element={<Protected adminOnly><FormEditor /></Protected>} />

        {/* Registration officers + superadmin */}
        <Route path="/admin/voter-registration" element={<Protected roles={['registration_officer', 'superadmin']}><VoterRegistration /></Protected>} />
        <Route path="/admin/verify" element={<Protected roles={['registration_officer', 'superadmin']}><VerifyVoter /></Protected>} />

        {/* PO + superadmin can upload 34A */}
        <Route path="/admin/forms/upload" element={<Protected roles={['po', 'superadmin']}><Form34AUpload /></Protected>} />

        {/* Superadmin + NRO see national results */}
        <Route path="/admin/results" element={<Protected roles={['superadmin', 'nro']}><ResultsDashboard /></Protected>} />

        {/* Role-aware officer home */}
        <Route path="/officer" element={<Protected><OfficerDashboard /></Protected>} />
        <Route path="/po" element={<Protected><OfficerDashboard /></Protected>} />
        <Route path="/cro" element={<Protected><OfficerDashboard /></Protected>} />
        <Route path="/nro" element={<Protected><OfficerDashboard /></Protected>} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}