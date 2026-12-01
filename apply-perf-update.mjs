// Run from the project root:  node apply-perf-update.mjs
import fs from 'node:fs'

const P = 'src/pages/AdminDashboard.jsx'
let src = fs.readFileSync(P, 'utf8')
const crlf = src.includes('\r\n')
src = src.replace(/\r\n/g, '\n')

const edits = [
  ["import Logo from '../components/Logo'",
   "import Logo from '../components/Logo'\nimport { cachedResult, clearCache } from '../lib/cache'"],

  ["  const [range, setRange] = useState('14d')",
   "  const [range, setRange] = useState('14d')\n  const [updatedAt, setUpdatedAt] = useState(null)"],

  ["  useEffect(() => {\n    (async () => {\n      const { data: { user } } = await supabase.auth.getUser()",
   "  async function load(force = false) {\n      setLoading(true)\n      setError('')\n      const { data: { user } } = await supabase.auth.getUser()"],

  ["supabase.rpc('get_dashboard_stats'),",
   "cachedResult('dash:stats', () => supabase.rpc('get_dashboard_stats', { p_force: force }), { force }),"],

  ["supabase.from('officers')\n          .select('id, full_name, email, phone, status, created_at')\n          .order('created_at', { ascending: false }),",
   "cachedResult('dash:officers', () => supabase.from('officers')\n          .select('id, full_name, email, phone, status, created_at')\n          .order('created_at', { ascending: false }), { force }),"],

  ["      setOfficers(officersRes.data ?? [])\n      setLoading(false)\n    })()\n  }, [])",
   "      setOfficers(officersRes.data ?? [])\n      setUpdatedAt(statsRes.cachedAt ?? Date.now())\n      setLoading(false)\n  }\n\n  useEffect(() => { load() }, [])"],

  ["  async function handleLogout() {\n    await supabase.auth.signOut()",
   "  async function handleLogout() {\n    clearCache()\n    await supabase.auth.signOut()"],

  ['<button className="btn-ghost" onClick={() => navigate(\'/admin/voters\')}>All Voters</button>',
   '<button className="btn-ghost" onClick={() => load(true)} disabled={loading}>Refresh</button>\n            <button className="btn-ghost" onClick={() => navigate(\'/admin/voters\')}>All Voters</button>'],

  ['<p className="muted">Live overview of registration &amp; verification</p>',
   "<p className=\"muted\">Overview of registration &amp; verification{updatedAt ? ', updated ' + new Date(updatedAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : ''}</p>"],
]

for (const [o] of edits) {
  const n = src.split(o).length - 1
  if (n !== 1) {
    console.error('STOP - expected exactly 1 match, found ' + n + ' for:\n  ' + o.slice(0, 90))
    console.error('Nothing was changed.')
    process.exit(1)
  }
}
for (const [o, n] of edits) src = src.replace(o, () => n)

fs.copyFileSync(P, P + '.bak_perf')
fs.writeFileSync(P, crlf ? src.replace(/\n/g, '\r\n') : src)
console.log('Patched ' + P)

const V = 'src/pages/AdminVoters.jsx'
fs.copyFileSync(V, V + '.bak_perf')
fs.copyFileSync('AdminVoters.jsx', V)
console.log('Installed ' + V)

fs.copyFileSync('cache.js', 'src/lib/cache.js')
console.log('Installed src/lib/cache.js')
console.log('Done. Make sure the SQL block has been run, then restart "npm run dev".')
