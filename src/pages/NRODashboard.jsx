import { useMe, roleGuard } from '../components/RoleShell'
import ResultsDashboard from './ResultsDashboard'

// The national officer's home is the national results dashboard plus a Review forms button.
export default function NRODashboard() {
  const me = useMe()
  const guard = roleGuard(me, 'nro')
  if (me === null) return <div className="boot-loader">Loading</div>
  if (guard) return guard
  const isNro = me.role === 'nro'
  return <ResultsDashboard canReview={isNro} asHome={isNro} />
}
