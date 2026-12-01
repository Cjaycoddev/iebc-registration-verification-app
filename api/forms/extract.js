// POST /api/forms/extract
// Body: { image_base64: string, mime_type?: string }
// Returns a structured Form 34A payload for the upload UI to render.

const SUPABASE_URL     = process.env.SUPABASE_URL
const SUPABASE_ANON    = process.env.SUPABASE_ANON_KEY
const GEMINI_API_KEY   = process.env.GEMINI_API_KEY
const GEMINI_MOCK      = String(process.env.GEMINI_MOCK || '').toLowerCase() === 'true'
const GEMINI_MODEL     = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

function mock34A() {
  return {
    form_type: '34A',
    location: {
      county:          'Nairobi',
      constituency:    'Westlands',
      ward:            'Kangemi',
      polling_station: 'Kangemi Primary School',
      stream:          '1',
    },
    totals: {
      registered_voters: 850,
      total_votes_cast:  623,
      valid_votes:       610,
      rejected_votes:    13,
    },
    candidates: [
      { name: 'Candidate A', party: 'Party A', votes: 312 },
      { name: 'Candidate B', party: 'Party B', votes: 198 },
      { name: 'Candidate C', party: 'Party C', votes:  78 },
      { name: 'Candidate D', party: 'Party D', votes:  22 },
    ],
    confidence: 0.92,
    raw_text:   null,
    _mock: true,
  }
}

async function verifyCaller(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return null
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'apikey': SUPABASE_ANON,
    },
  })
  if (!res.ok) return null
  return await res.json()
}

async function callGemini(imageBase64, mimeType) {
  if (!GEMINI_API_KEY) throw new Error('GEMINI_API_KEY missing in env')

  const schema = {
    type: 'object',
    properties: {
      location: {
        type: 'object',
        properties: {
          county:          { type: 'string' },
          constituency:    { type: 'string' },
          ward:            { type: 'string' },
          polling_station: { type: 'string' },
          stream:          { type: 'string' },
        },
        required: ['county', 'constituency', 'ward', 'polling_station'],
      },
      totals: {
        type: 'object',
        properties: {
          registered_voters: { type: 'number' },
          total_votes_cast:  { type: 'number' },
          valid_votes:       { type: 'number' },
          rejected_votes:    { type: 'number' },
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
      confidence: { type: 'number' },
    },
    required: ['location', 'totals', 'candidates'],
  }

  const prompt =
    'This image is a scanned/photographed Kenyan Form 34A (Presidential Election Results at a Polling Station). ' +
    'Extract the polling station location fields, the totals (registered voters, total votes cast, valid votes, rejected votes), ' +
    'and the vote count for each presidential candidate listed. Return ONLY the structured JSON matching the schema. ' +
    'If a field is illegible, use an empty string or 0. Do not invent data.'

  const body = {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } },
      ],
    }],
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
    let msg = 'Gemini error ' + res.status
    try { const j = JSON.parse(raw); msg += ': ' + (j.error?.message || raw) } catch { msg += ': ' + raw.slice(0, 300) }
    throw new Error(msg)
  }

  let parsed
  try { parsed = JSON.parse(raw) } catch { throw new Error('Gemini returned non-JSON: ' + raw.slice(0, 300)) }

  const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini response missing content.parts[0].text')

  let data
  try { data = JSON.parse(text) } catch { throw new Error('Model output was not valid JSON: ' + text.slice(0, 300)) }

  return {
    form_type: '34A',
    ...data,
    raw_text: text,
    _mock: false,
  }
}

export default async function handler(req, res) {
  // Health check (no auth)  lets you confirm routing works before uploading images
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      mock: GEMINI_MOCK,
      model: GEMINI_MODEL,
      has_key: !!GEMINI_API_KEY,
      has_supabase_url: !!SUPABASE_URL,
      has_supabase_anon: !!SUPABASE_ANON,
    })
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const user = await verifyCaller(req)
  if (!user) return res.status(401).json({ error: 'Unauthorized  provide a valid Supabase JWT in Authorization header' })

  const { image_base64, mime_type } = req.body || {}
  if (!image_base64 || typeof image_base64 !== 'string') {
    return res.status(400).json({ error: 'image_base64 (string) is required' })
  }

  if (GEMINI_MOCK) {
    return res.status(200).json(mock34A())
  }

  try {
    const result = await callGemini(image_base64, mime_type || 'image/jpeg')
    return res.status(200).json(result)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}