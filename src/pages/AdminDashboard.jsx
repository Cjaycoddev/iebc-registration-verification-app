import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'
import { cachedResult, clearCache } from '../lib/cache'

const COLORS = ['#0f766e', '#dc2626', '#64748b']
const CHART_H = 240
const RANGES = [
  { key: '7d',  label: '7 days',  days: 7  },
  { key: '14d', label: '14 days', days: 14 },
  { key: '30d', label: '30 days', days: 30 },
]

const EMPTY_STATS = {
  total_voters: 0, total_officers: 0, active_officers: 0,
  registered_today: 0, verified_today: 0,
  gender_split: [], county_top: [], daily_series: [],
}

function useContainerWidth(fallback = 700) {
  const ref = useRef(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    if (!ref.current) return
    const el = ref.current
    const update = () => { const x = el.clientWidth; if (x > 0) setW(x) }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [officers, setOfficers] = useState([])
  const [stats, setStats] = useState(EMPTY_STATS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ key: 'created_at', dir: 'desc' })
  const [range, setRange] = useState('14d')
  const [updatedAt, setUpdatedAt] = useState(null)

  const [areaRef, areaW] = useContainerWidth(700)
  const [pieRef,  pieW ] = useContainerWidth(360)
  const [barRef,  barW ] = useContainerWidth(700)

  async function load(force = false) {
      setLoading(true)
      setError('')
      const { data: { user } } = await supabase.auth.getUser()
      setEmail(user?.email ?? '')

      const [statsRes, officersRes] = await Promise.all([
        cachedResult('dash:stats', () => supabase.rpc('get_dashboard_stats', { p_force: force }), { force }),
        // Officers: small table, no need to batch  but only needed columns
        cachedResult('dash:officers', () => supabase.from('officers')
          .select('id, full_name, email, phone, status, created_at')
          .order('created_at', { ascending: false }), { force }),
      ])

      if (statsRes.error) setError('Dashboard stats failed: ' + statsRes.error.message)
      else setStats(statsRes.data || EMPTY_STATS)

      setOfficers(officersRes.data ?? [])
      setUpdatedAt(statsRes.cachedAt ?? Date.now())
      setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleLogout() {
    clearCache()
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  const filteredOfficers = useMemo(() => {
    let list = [...officers]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(o =>
        o.full_name?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.phone?.includes(q)
      )
    }
    list.sort((a, b) => {
      const av = a[sort.key] ?? ''
      const bv = b[sort.key] ?? ''
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sort.dir === 'asc' ? cmp : -cmp
    })
    return list
  }, [officers, search, sort])

  const toggleSort = (key) => setSort(s =>
    s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
  )

  const dailyData = useMemo(() => {
    const days = RANGES.find(r => r.key === range)?.days ?? 14
    const all = stats.daily_series || []
    return all.slice(-days)
  }, [stats, range])

  const kpis = [
    { key: 'voters',   label: 'Total Voters',     value: (stats.total_voters ?? 0).toLocaleString(), tone: 'teal'  },
    { key: 'today',    label: 'Registered Today', value: stats.registered_today ?? 0,               tone: 'green' },
    { key: 'verified', label: 'Verified Today',   value: stats.verified_today ?? 0,                 tone: 'blue'  },
    { key: 'officers', label: 'Total Officers',   value: stats.total_officers ?? 0,                 tone: 'slate' },
    { key: 'active',   label: 'Active Officers',  value: stats.active_officers ?? 0,                tone: 'green' },
    { key: 'status',   label: 'System Status',    value: 'Online',                                  tone: 'green', isStatus: true },
  ]

  const hasVoters = (stats.total_voters ?? 0) > 0

  return (
    <div className="admin">
      <header className="admin-header">
        <Logo size={36} showText />
        <div className="admin-header-right">
          <span className="admin-user">{email}</span>
          <button className="btn-ghost" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-title-row">
          <div>
            <h1>Superadmin Dashboard</h1>
            <p className="muted">Overview of registration &amp; verification{updatedAt ? ', updated ' + new Date(updatedAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : ''}</p>
          </div>
          <div className="admin-actions">
            <button className="btn-ghost" onClick={() => load(true)} disabled={loading}>Refresh</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/voters')}>All Voters</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/upload-voters')}>Upload CSV</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/officers')}>Officers</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/forms')}>Forms</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/forms/upload')}>Upload 34A</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/results')}>Results</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/verify')}>Verify Voter</button>
            <button className="btn-ghost" onClick={() => navigate('/admin/voter-registration')}>Register Voter</button>
            <button className="btn-ghost" onClick={() => navigate('/officer?viewAs=po')}>Presiding Officer View</button>
            <button className="btn-ghost" onClick={() => navigate('/officer?viewAs=cro')}>Returning Officer View</button>
            <button className="btn-ghost" onClick={() => navigate('/officer?viewAs=nro')}>National Officer View</button>
            <button className="btn-primary" onClick={() => navigate('/admin/register-officer')}>+ Register Officer</button>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

        <section className="kpi-grid kpi-grid-6">
          {kpis.map((k, i) => (
            <div key={k.key} className={'kpi-card kpi-tone-' + k.tone}
                 style={{ animationDelay: (i * 40) + 'ms' }}>
              <div className="kpi-top">
                <span className="kpi-label">{k.label}</span>
                <span className="kpi-dot" aria-hidden="true" />
              </div>
              <span className={'kpi-value' + (k.isStatus ? ' kpi-value-status' : '')}>
                {loading ? '' : k.value}
                {k.isStatus && <span className="kpi-pulse" aria-hidden="true" />}
              </span>
            </div>
          ))}
        </section>

        {!hasVoters && !loading ? (
          <div className="chart-empty-card">
            <h3>No data to visualise yet</h3>
            <p className="muted">Charts will appear once voters are registered.</p>
            <button className="btn-primary" onClick={() => navigate('/admin/upload-voters')}>
              Upload voter CSV
            </button>
          </div>
        ) : (
          <>
            <section className="charts-grid">
              <div className="chart-card chart-wide">
                <div className="chart-head">
                  <h3>Registrations Over Time</h3>
                  <div className="chart-tabs" role="tablist">
                    {RANGES.map(r => (
                      <button key={r.key} role="tab" aria-selected={range === r.key}
                              className={'chart-tab' + (range === r.key ? ' active' : '')}
                              onClick={() => setRange(r.key)}>{r.label}</button>
                    ))}
                  </div>
                </div>
                <div ref={areaRef} className="chart-body">
                  <AreaChart width={areaW} height={CHART_H} data={dailyData}
                             margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#0f766e" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0f766e" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} />
                    <Area type="monotone" dataKey="count" stroke="#0f766e" strokeWidth={2.5}
                          fill="url(#gradCount)" isAnimationActive={false} activeDot={{ r: 5 }} />
                  </AreaChart>
                </div>
              </div>

              <div className="chart-card">
                <h3>Gender Split</h3>
                <div ref={pieRef} className="chart-body">
                  <PieChart width={pieW} height={CHART_H}>
                    <Pie data={stats.gender_split || []} dataKey="value" nameKey="name"
                         cx="50%" cy="50%" innerRadius={48} outerRadius={78}
                         paddingAngle={2} isAnimationActive={false}
                         label={({ value }) => value}>
                      {(stats.gender_split || []).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </div>
              </div>
            </section>

            <section className="charts-grid">
              <div className="chart-card chart-wide">
                <h3>Voters by County (Top 8)</h3>
                <div ref={barRef} className="chart-body">
                  <BarChart width={barW} height={CHART_H} data={stats.county_top || []}
                            layout="vertical" margin={{ left: 20, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="county" type="category" width={100} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} cursor={{ fill: 'rgba(15,118,110,0.06)' }} />
                    <Bar dataKey="count" fill="#0f766e" radius={[0, 6, 6, 0]} isAnimationActive={false} />
                  </BarChart>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="officers-section">
          <div className="officers-toolbar">
            <h2>Registration Officers</h2>
            <input type="search" className="search-input"
              placeholder="Search by name, email, or phone"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {loading ? (
            <div className="skeleton-list">
              {[...Array(3)].map((_, i) => <div key={i} className="skeleton-row" />)}
            </div>
          ) : filteredOfficers.length === 0 ? (
            <div className="empty-state">
              <p>No officers {search ? 'matching your search' : 'yet'}.</p>
              <button className="btn-primary" onClick={() => navigate('/admin/register-officer')}>
                Register {search ? 'another' : 'the first'} officer
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="officers-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('full_name')} className={sort.key === 'full_name' ? 'sorted' : ''}>Full Name</th>
                    <th onClick={() => toggleSort('email')} className={sort.key === 'email' ? 'sorted' : ''}>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th onClick={() => toggleSort('created_at')} className={sort.key === 'created_at' ? 'sorted' : ''}>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOfficers.map(o => (
                    <tr key={o.id}>
                      <td data-label="Name">{o.full_name}</td>
                      <td data-label="Email">{o.email}</td>
                      <td data-label="Phone">{o.phone || '-'}</td>
                      <td data-label="Status"><span className={'status-pill status-' + o.status}>{o.status}</span></td>
                      <td data-label="Registered">{new Date(o.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}