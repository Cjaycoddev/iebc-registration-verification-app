// POST /api/forms/extract
// Body: { image_base64: string, mime_type?: string }
// Returns a structured Form 34A payload.

// Server env vars (Vercel passes both prefixed and non-prefixed to functions)
const SUPABASE_URL   = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON  = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const GEMINI_MODEL   = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const GEMINI_MOCK_RAW = process.env.GEMINI_MOCK
const GEMINI_MOCK    = GEMINI_MOCK_RAW !== 'false' && String(GEMINI_MOCK_RAW || '').toLowerCase() === 'true'
const MAX_BASE64_MB  = 15

function mock34A() {
  return {
    form_type: '34A',
    location: {
      county: 'Nairobi', constituency: 'Westlands', ward: 'Kangemi',
      polling_station: 'Kangemi Primary School', stream: '1',
    },
    totals: { registered_voters: 850, total_votes_cast: 623, valid_votes: 610, rejected_votes: 13 },
    candidates: [
      { name: 'Candidate A', party: 'Party A', votes: 312 },
      { name: 'Candidate B', party: 'Party B', votes: 198 },
      { name: 'Candidate C', party: 'Party C', votes: 78 },
      { name: 'Candidate D', party: 'Party D', votes: 22 },
    ],
    confidence: 0.92,
    _mock: true,
  }
}

async function verifyCaller(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return null
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { 'Authorization': `Bearer ${token}`, 'apikey': SUPABASE_ANON },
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
          county: { type: 'string' },
          constituency: { type: 'string' },
          ward: { type: 'string' },
          polling_station: { type: 'string' },
          stream: { type: 'string' },
        },
        required: ['county', 'constituency', 'ward', 'polling_station'],
      },
      totals: {
        type: 'object',
        properties: {
          registered_voters: { type: 'number' },
          total_votes_cast: { type: 'number' },
          valid_votes: { type: 'number' },
          rejected_votes: { type: 'number' },
        },
        required: ['registered_voters', 'valid_votes', 'rejected_votes'],
      },
      candidates: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            party: { type: 'string' },
            votes: { type: 'number' },
          },
          required: ['name', 'votes'],
        },
      },
      confidence: { type: 'number' },
    },
    required: ['location', 'totals', 'candidates'],
  }

  const prompt =
    'This image is a scanned or photographed Kenyan Form 34A  the Presidential Election Results form ' +
    'completed at a polling station. Extract:\n' +
    '1. Location fields: county, constituency, ward, polling station name, stream number\n' +
    '2. Totals: registered voters, total votes cast, valid votes, rejected votes\n' +
    '3. Per-candidate presidential votes: name, party, vote count\n\n' +
    'Return ONLY the JSON matching the schema. If a field is illegible or missing, use empty string or 0. ' +
    'Do not invent data. Set confidence to a 0-1 number reflecting how legible the form was.'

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

    if (res.status === 400 && /API key/i.test(raw)) {
      msg += ' (Check that GEMINI_API_KEY in Vercel is correct)'
    }
    if (res.status === 429) {
      msg += ' (Quota exceeded  try again later)'
    }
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

  return { form_type: '34A', ...data, _mock: false }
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
      supabase_url_source: process.env.SUPABASE_URL ? 'SUPABASE_URL' : (process.env.VITE_SUPABASE_URL ? 'VITE_SUPABASE_URL' : 'MISSING'),
      supabase_anon_source: process.env.SUPABASE_ANON_KEY ? 'SUPABASE_ANON_KEY' : (process.env.VITE_SUPABASE_ANON_KEY ? 'VITE_SUPABASE_ANON_KEY' : 'MISSING'),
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
    return res.status(413).json({
      error: `Image too large (${approxSizeMB.toFixed(1)} MB). Compress to under ${MAX_BASE64_MB} MB.`
    })
  }

  if (GEMINI_MOCK) {
    return res.status(200).json(mock34A())
  }

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured on the server' })
  }

  try {
    const result = await callGemini(image_base64, mime_type || 'image/jpeg')
    return res.status(200).json(result)
  } catch (err) {
    console.error('[extract]', err.message)
    return res.status(500).json({ error: err.message })
  }
}