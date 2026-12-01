// Run from the project root:  node apply-results-update.mjs
import fs from 'node:fs'

const P = 'src/pages/Form34AUpload.jsx'
let src = fs.readFileSync(P, 'utf8')
const crlf = src.includes('\r\n')
src = src.replace(/\r\n/g, '\n')

const edits = [
  // 1. animation length constant
  ['export default function Form34AUpload() {',
   "const TRANSMIT_MS = 5000 // length of the post-submit animation (ms)\n\nexport default function Form34AUpload() {"],

  // 2. upload step: plain loading screen instead of the animation
  ["    setStep('transmitting')\n    setTransmitPhase('encrypting')\n    setTimeout(() => setTransmitPhase('sending'), 800)\n    setTimeout(() => setTransmitPhase('extracting'), 1600)",
   "    setStep('extracting')"],
  ['      await new Promise(r => setTimeout(r, 800))\n', ''],

  // 3. animation player, used after the data is saved
  ['  async function handleSubmit() {',
   "  // Plays after the form is saved. Phase keys are internal; the labels are in the JSX.\n  function playTransmit() {\n    setStep('transmitting')\n    setTransmitPhase('encrypting')\n    setTimeout(() => setTransmitPhase('sending'), TRANSMIT_MS / 3)\n    setTimeout(() => setTransmitPhase('extracting'), (TRANSMIT_MS * 2) / 3)\n    return new Promise(resolve => setTimeout(resolve, TRANSMIT_MS))\n  }\n\n  async function handleSubmit() {"],

  // 4. insert: fill `data` the way the tally functions read it, enter the approval chain
  ['const { data: inserted, error: insertErr } = await supabase', 'const { error: insertErr } = await supabase'],
  ['          votes_data: votesData,',
   "          votes_data: votesData,\n          data: {\n            candidates: extracted.candidates.map(c => ({ name: c.name, party: c.party, votes: c.votes })),\n            total_valid_votes: extracted.totals.valid_votes,\n            rejected_ballots: extracted.totals.rejected_votes,\n            total_votes_cast: extracted.totals.total_votes_cast,\n            registered_voters: extracted.totals.registered_voters,\n          },"],
  ["          status: 'draft',", "          status: 'pending_superadmin_34a',"],
  ["      const { error: advanceErr } = await supabase.rpc('advance_form', {\n        p_form_id: inserted.id,\n        p_action: 'submit',\n        p_actor_id: user.id,\n      })\n      if (advanceErr) console.warn('advance_form warning:', advanceErr.message)\n",
   '      setSaving(false)\n      await playTransmit()\n'],

  // 5. new plain loading screen for extraction
  ["  if (step === 'transmitting') {",
   "  if (step === 'extracting') {\n    return (\n      <div className=\"admin\">\n        <main className=\"admin-main extract-loading\">\n          <span className=\"extract-spinner\" aria-hidden=\"true\" />\n          <h2>Reading form...</h2>\n          <p className=\"muted\">Extracting the results from your image.</p>\n        </main>\n      </div>\n    )\n  }\n\n  if (step === 'transmitting') {"],

  // 6. honest animation copy
  ['<h2 className="transmit-title">Transmitting Securely</h2>', '<h2 className="transmit-title">Submitting Form 34A</h2>'],
  ["'Encrypting image with AES-256...'", "'Securing your submission...'"],
  ["'Sending to secure server...'", "'Transmitting over a secure connection...'"],
  ["'Extracting form data with AI...'", "'Delivered to the returning officer'"],
  ['>Extract</span>', '>Deliver</span>'],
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

fs.copyFileSync(P, P + '.bak_results')
fs.writeFileSync(P, crlf ? src.replace(/\n/g, '\r\n') : src)
console.log('Patched ' + P)

// dashboard page
const D = 'src/pages/ResultsDashboard.jsx'
if (fs.existsSync(D)) fs.copyFileSync(D, D + '.bak_results')
fs.copyFileSync('ResultsDashboard.jsx', D)
console.log('Installed ' + D)

// styles
const S = 'src/styles/main.scss'
const MARK = '// ===== IEBC: live results dashboard ====='
const css = fs.readFileSync(S, 'utf8')
if (!css.includes(MARK)) {
  fs.appendFileSync(S, `
${MARK}
.extract-loading { display: grid; place-items: center; align-content: center; text-align: center; min-height: 60vh; gap: 8px; }
.extract-spinner { width: 44px; height: 44px; border: 4px solid #e2e8f0; border-top-color: var(--iebc-red, #c8102e); border-radius: 50%; animation: spin .8s linear infinite; }

.rd-empty { text-align: center; padding: 64px 16px; display: grid; gap: 8px; justify-items: center; }
.rd-hero { position: relative; overflow: hidden; background: #0f172a; color: #fff; border-radius: 20px; padding: 36px 32px 28px; margin: 8px 0 24px; }
.rd-hero::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 6px; background: linear-gradient(90deg, #f8fafc 0 33%, #c8102e 33% 66%, #15803d 66%); }
.rd-hero-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px 16px; }
.rd-hero h1 { margin: 0; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 10px; }
.rd-live { width: 10px; height: 10px; border-radius: 50%; background: #22c55e; animation: pulse 2s infinite; }
.rd-stamp { font-size: .85rem; color: #94a3b8; }
.rd-total { font-size: clamp(2.8rem, 8vw, 5rem); font-weight: 800; letter-spacing: -.03em; line-height: 1.05; margin-top: 20px; font-variant-numeric: tabular-nums; }
.rd-total-label { color: #94a3b8; margin-bottom: 24px; }
.rd-strip { display: flex; height: 22px; border-radius: 11px; overflow: hidden; background: #1e293b; animation: rd-wipe 1.4s cubic-bezier(.2, .8, .2, 1) both; }
.rd-strip span { display: block; height: 100%; min-width: 2px; }
.rd-lead { margin: 16px 0 0; color: #cbd5e1; }
.rd-lead strong { color: #fff; }
@keyframes rd-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }

.rd-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #e2e8f0; border-radius: 16px; background: #fff; margin-bottom: 32px; }
.rd-kpis > div { padding: 18px 20px; display: grid; gap: 2px; border-right: 1px solid #e2e8f0; }
.rd-kpis > div:last-child { border-right: 0; }
.rd-kpis b { font-size: 1.5rem; color: #0f172a; font-variant-numeric: tabular-nums; }
.rd-kpis span { color: #64748b; font-size: .85rem; }
@media (max-width: 720px) {
  .rd-kpis { grid-template-columns: 1fr 1fr; }
  .rd-kpis > div:nth-child(2) { border-right: 0; }
  .rd-kpis > div:nth-child(-n+2) { border-bottom: 1px solid #e2e8f0; }
}

.rd-section { margin: 0 0 36px; }
.rd-section h2 { font-size: 1.1rem; color: #0f172a; margin: 0 0 14px; }
.rd-row { display: flex; gap: 14px; align-items: center; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
.rd-rank { width: 22px; text-align: right; color: #94a3b8; font-weight: 700; font-variant-numeric: tabular-nums; }
.rd-row-main { flex: 1; min-width: 0; }
.rd-row-top { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; color: #0f172a; }
.rd-row-top em, .rd-lead-cell em { color: #64748b; font-style: normal; font-size: .85rem; margin-left: 6px; }
.rd-dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; }
.rd-bar { height: 10px; border-radius: 5px; background: #f1f5f9; overflow: hidden; }
.rd-bar span { display: block; height: 100%; border-radius: 5px; transform-origin: left; animation: rd-grow 1.1s .2s cubic-bezier(.2, .8, .2, 1) both; }
.rd-bar.small { height: 6px; margin-top: 6px; max-width: 220px; }
.rd-bar.small span { background: #c8102e; }
@keyframes rd-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }

.rd-table-wrap { overflow-x: auto; }
.rd-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.rd-table th { text-align: left; color: #64748b; font-weight: 600; font-size: .85rem; padding: 8px 12px; border-bottom: 2px solid #e2e8f0; }
.rd-table td { padding: 12px; border-bottom: 1px solid #f1f5f9; color: #0f172a; }

.rd-pipe { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
.rd-stage { padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; display: grid; gap: 2px; }
.rd-stage b { font-size: 1.4rem; color: #94a3b8; font-variant-numeric: tabular-nums; }
.rd-stage span { color: #64748b; font-size: .85rem; }
.rd-stage.has { border-color: #f59e0b; }
.rd-stage.has b { color: #b45309; }
.rd-stage.done.has { border-color: #15803d; }
.rd-stage.done.has b { color: #15803d; }
.rd-stage.bad { border-color: #fecaca; background: #fef2f2; }
.rd-stage.bad b { color: #b91c1c; }
`)
  console.log('Styles added to ' + S)
}
console.log('Done. Run the SQL block, then restart "npm run dev".')
