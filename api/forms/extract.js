const SUPABASE_URL    = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON   = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY  = process.env.GEMINI_API_KEY || ''
const GEMINI_MODEL    = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const GEMINI_MOCK_RAW = process.env.GEMINI_MOCK
const GEMINI_MOCK     = GEMINI_MOCK_RAW !== 'false' && String(GEMINI_MOCK_RAW || '').toLowerCase() === 'true'
const MAX_BASE64_MB   = 15

function mock34A() {
  return {
    form_type: '34A',
    location: {
      county: 'Kisumu', county_code: '042',
      constituency: 'Muhoroni', constituency_code: '243',
      ward: 'Muhoroni/Koru', ward_code: '1215',
      polling_station: 'Cheptuyet Primary School', polling_station_code: '084',
      stream: '1',
    },
    totals: {
      registered_voters: 482,
      total_votes_cast: 204,
      valid_votes: 201,
      rejected_votes: 3,
      objected_votes: 0,
      disputed_votes: 0,
    },
    candidates: [
      { name: 'AUKOT JOHN EKURU LONGGOGY', party: '', votes: 0 },
      { name: 'DIDA MOHAMED ABDUBA', party: '', votes: 1 },
      { name: 'JIRONGO SHAKHALAGA KHWA', party: '', votes: 0 },
      { name: 'KALUYU JAPHETH KAVINGA', party: '', votes: 0 },
      { name: 'KENYATTA UHURU', party: '', votes: 198 },
      { name: 'MWAURA MICHAEL WAINAINA', party: '', votes: 0 },
      { name: 'NYAGAH JOSEPH WILLIAM NTHIGA', party: '', votes: 2 },
      { name: 'ODINGA RAILA', party: '', votes: 0 },
    ],
    officials: {
      presiding_officer: { name: 'VICTOR OTIENO JUMA', signed_date: '2017-10-26' },
      deputy_presiding_officer: { name: 'GLADYS CHEBET', signed_date: '2017-10-26' },
    },
    agents: [
      { name: 'MOSES KIPRONO LALIM', id_passport: '10989526', party: 'JUBILEE', tel: '072808841', signed: true, signed_date: '2017-10-26' },
      { name: 'Selly CHEMATIA KENDI', id_passport: '6609611', party: 'JUBILEE', tel: '', signed: true, signed_date: '2017-10-26' },
    ],
    disputes: [],
    confidence: 0.9,
    _mock: true,
  }
}

async function verifyCaller(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return null
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON },
    })
    if (!res.ok) return null
    return await res.json()
  } catch { return null }
}

async function callGemini(imageBase64, mimeType) {
  if (!GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set on the server')

  const schema = {
    type: 'object',
    properties: {
      location: {
        type: 'object',
        properties: {
          county:               { type: 'string' },
          county_code:          { type: 'string' },
          constituency:         { type: 'string' },
          constituency_code:    { type: 'string' },
          ward:                 { type: 'string' },
          ward_code:            { type: 'string' },
          polling_station:      { type: 'string' },
          polling_station_code: { type: 'string' },
          stream:               { type: 'string' },
        },
        required: ['county', 'constituency', 'polling_station'],
      },
      totals: {
        type: 'object',
        properties: {
          registered_voters: { type: 'number' },
          total_votes_cast:  { type: 'number' },
          valid_votes:       { type: 'number' },
          rejected_votes:    { type: 'number' },
          objected_votes:    { type: 'number' },
          disputed_votes:    { type: 'number' },
        },
        required: ['registered_voters', 'valid_votes', 'rejected_votes'],
      },
      candidates: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name:  { type: 'string' },
            party: { type: 'string' },
            votes: { type: 'number' },
          },
          required: ['name', 'votes'],
        },
      },
      officials: {
        type: 'object',
        properties: {
          presiding_officer: {
            type: 'object',
            properties: {
              name:        { type: 'string' },
              signed_date: { type: 'string', description: 'YYYY-MM-DD' },
            },
          },
          deputy_presiding_officer: {
            type: 'object',
            properties: {
              name:        { type: 'string' },
              signed_date: { type: 'string', description: 'YYYY-MM-DD' },
            },
          },
        },
      },
      agents: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name:        { type: 'string' },
            id_passport: { type: 'string' },
            party:       { type: 'string' },
            tel:         { type: 'string' },
            signed:      { type: 'boolean' },
            signed_date: { type: 'string', description: 'YYYY-MM-DD' },
          },
          required: ['name'],
        },
      },
      disputes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            ballot_paper_serial: { type: 'string' },
            candidate:           { type: 'string' },
          },
        },
      },
      confidence: { type: 'number' },
    },
    required: ['location', 'totals', 'candidates'],
  }

  const prompt =
    'This image is a scanned or photographed Kenyan Form 34A  the Presidential Election Results form completed at a polling station. Extract ALL of the following. Return only JSON matching the schema.\n\n' +
    'LOCATION (top of the form):\n' +
    '- county + county_code (numeric code next to "County", e.g. "042")\n' +
    '- constituency + constituency_code (e.g. "243")\n' +
    '- ward + ward_code (e.g. "1215")\n' +
    '- polling_station (the school/venue name WITHOUT "Polling Station" suffix, e.g. "CHEPTUYET PRIMARY SCHOOL")\n' +
    '- polling_station_code (e.g. "084")\n' +
    '- stream (the "1 of N" number, e.g. "1")\n\n' +
    'PRESIDENTIAL CANDIDATES (from "Number of votes cast in favour of each candidate" table):\n' +
    '- For each numbered row 1-8: full name as printed, party (empty if not shown), and votes (the number in "No. of Valid Votes Obtained" column, strip leading zeros so "001" becomes 1)\n' +
    '- IMPORTANT: parties are often NOT printed on this section for presidential races  leave party empty in that case. Do NOT confuse agent rows at the bottom with candidate rows.\n' +
    '- Preserve candidate order 1-8\n\n' +
    'TOTALS (from "Polling Station Counts" section):\n' +
    '- registered_voters (line 1)\n' +
    '- rejected_votes (line 2, "Total Number of Rejected Ballot Papers")\n' +
    '- objected_votes (line 3, "Total Number of Rejection Objected To Ballot Papers")\n' +
    '- disputed_votes (line 4, "Total Number of Disputed Votes")\n' +
    '- valid_votes (line 5, "Total Number of Valid Votes Cast")\n' +
    '- total_votes_cast = valid_votes + rejected_votes (compute if not explicitly shown)\n\n' +
    'OFFICIALS (from "Declaration" section):\n' +
    '- presiding_officer.name and .signed_date (converting DD/MM/YY to YYYY-MM-DD, assume 2000s for YY < 30)\n' +
    '- deputy_presiding_officer.name and .signed_date\n\n' +
    'AGENTS (from "Agents or Candidates (if present)" table  these are WITNESSES, not candidates to tally):\n' +
    '- Array of { name, id_passport, party, tel, signed (true if signature present), signed_date }\n' +
    '- Skip empty rows\n\n' +
    'DISPUTES (from "Decision(s) on disputed votes if any" table):\n' +
    '- Array of { ballot_paper_serial, candidate }\n' +
    '- If the table is empty or crossed out, return []\n\n' +
    'If a field is illegible or missing, use empty string or 0. Do not invent data. Set confidence to 0-1 for overall legibility.'

  const body = {
    contents: [{ parts: [
      { text: prompt },
      { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } },
    ]}],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: schema,
    },
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const raw = await res.text()

  if (!res.ok) {
    let msg = `Gemini ${res.status}`
    try {
      const j = JSON.parse(raw)
      msg += ': ' + (j.error?.message || raw.slice(0, 300))
    } catch { msg += ': ' + raw.slice(0, 300) }

    if (res.status === 400 && /API key/i.test(raw)) msg += ' (Check GEMINI_API_KEY)'
    if (res.status === 429) msg += ' (Quota exceeded  try later)'
    throw new Error(msg)
  }

  let parsed
  try { parsed = JSON.parse(raw) } catch { throw new Error('Gemini returned non-JSON: ' + raw.slice(0, 200)) }

  const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini returned no content')

  let data
  try { data = JSON.parse(text) } catch {
    throw new Error('Model output was not valid JSON: ' + text.slice(0, 200))
  }

  // Normalise  guarantee shape even if model omits optional fields
  return {
    form_type: '34A',
    location: { ...data.location, stream: data.location?.stream || '1' },
    totals: {
      ...data.totals,
      total_votes_cast: data.totals?.total_votes_cast
        || ((data.totals?.valid_votes || 0) + (data.totals?.rejected_votes || 0)),
      objected_votes: data.totals?.objected_votes || 0,
      disputed_votes: data.totals?.disputed_votes || 0,
    },
    candidates: (data.candidates || []).map(c => ({
      name: String(c.name || '').trim(),
      party: String(c.party || '').trim(),
      votes: Number(c.votes) || 0,
    })),
    officials: data.officials || {},
    agents: Array.isArray(data.agents) ? data.agents : [],
    disputes: Array.isArray(data.disputes) ? data.disputes : [],
    confidence: Number(data.confidence) || 0,
    _mock: false,
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      mock: GEMINI_MOCK,
      mock_raw_value: GEMINI_MOCK_RAW ?? '(unset)',
      model: GEMINI_MODEL,
      has_key: !!GEMINI_API_KEY,
      has_supabase_url: !!SUPABASE_URL,
      has_supabase_anon: !!SUPABASE_ANON,
    })
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  if (!SUPABASE_URL || !SUPABASE_ANON) {
    return res.status(500).json({ error: 'Server missing SUPABASE_URL or SUPABASE_ANON_KEY' })
  }

  const user = await verifyCaller(req)
  if (!user) return res.status(401).json({ error: 'Unauthorized  provide a valid Supabase JWT' })

  const { image_base64, mime_type } = req.body || {}
  if (!image_base64 || typeof image_base64 !== 'string') {
    return res.status(400).json({ error: 'image_base64 is required' })
  }

  const approxSizeMB = (image_base64.length * 0.75) / (1024 * 1024)
  if (approxSizeMB > MAX_BASE64_MB) {
    return res.status(413).json({ error: `Image too large (${approxSizeMB.toFixed(1)} MB). Compress to under ${MAX_BASE64_MB} MB.` })
  }

  if (GEMINI_MOCK) return res.status(200).json(mock34A())
  if (!GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY not configured on the server' })

  try {
    const result = await callGemini(image_base64, mime_type || 'image/jpeg')
    return res.status(200).json(result)
  } catch (err) {
    console.error('[extract]', err.message)
    return res.status(500).json({ error: err.message })
  }
}