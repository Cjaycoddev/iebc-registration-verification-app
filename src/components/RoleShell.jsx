import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from './Logo'

export const HOME = { superadmin: '/admin', po: '/po', cro: '/cro', nro: '/nro' }
export const STATUS_LABEL = {
  draft: 'Draft',
  pending_superadmin_34a: 'With superadmin',
  pending_cro: 'With returning officer',
  confirmed_34a: 'Confirmed',
  pending_superadmin_34b: '34B with superadmin',
  pending_nro: '34B with national officer',
  confirmed_34b: '34B confirmed',
  rejected: 'Rejected',
}
export const pillClass = s => 'status-pill ' + (s === 'rejected' ? 'status-inactive' : s?.startsWith('confirmed') ? 'status-active' : 'status-pending')
export const fmt = n => Number(n || 0).toLocaleString('en-KE')

// null = loading, false = no profile, otherwise the profile
export function useMe() {
  const [me, setMe] = useState(null)
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const { data } = await supabase.from('profiles')
        .select('id, role, full_name, county, constituency, ward, polling_station')
        .eq('id', user?.id).maybeSingle()
      setMe(data ? { ...data, email: user.email } : false)
    })()
  }, [])
  return me
}

// returns an element to render instead of the page when this role may not see it
export function roleGuard(me, role) {
  if (me === false) return <Navigate to="/login" replace />
  if (me && me.role !== role && me.role !== 'superadmin') return <Navigate to={HOME[me.role] || '/officer'} replace />
  return null
}

export function ConstituencyPicker({ value, onChange }) {
  const [list, setList] = useState([])
  const [text, setText] = useState(value)
  useEffect(() => {
    supabase.rpc('get_voter_geo').then(({ data }) => setList([...new Set((data || []).map(g => g.k))]))
  }, [])
  return (
    <>
      <input className="search-input rs-picker" list="rs-cons" placeholder="Choose a constituency" value={text}
        onChange={e => {
          const v = e.target.value
          setText(v)
          if (!v || !list.length || list.includes(v)) onChange(v)
        }} />
      <datalist id="rs-cons">{list.map(c => <option key={c} value={c} />)}</datalist>
    </>
  )
}

export default function RoleShell({ me, title, subtitle, actions, children }) {
  const navigate = useNavigate()
  const admin = me?.role === 'superadmin'
  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <span className="admin-user">{me?.email}</span>
          {admin
            ? <button className="btn-ghost" onClick={() => navigate('/admin')}>Back to superadmin</button>
            : <button className="btn-ghost" onClick={async () => { await supabase.auth.signOut(); navigate('/login', { replace: true }) }}>Sign out</button>}
        </div>
      </header>
      <main className="admin-main">
        <div className="admin-title-row">
          <div><h1>{title}</h1><p className="muted">{subtitle}</p></div>
          <div className="admin-actions">{actions}</div>
        </div>
        {admin && <div className="rs-hint">Superadmin view: you are monitoring this dashboard. Approving forms and generating a 34B need the officer's own account.</div>}
        {children}
      </main>
    </div>
  )
}
