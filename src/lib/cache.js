// Two-level cache (memory + sessionStorage) for aggregate data such as dashboard stats.
// Never cache voter rows here. Cleared on sign-out and when the tab closes.
const mem = new Map()
const PREFIX = 'iebc:'

// run() returns a Supabase-style { data, error }. Returns the same shape plus cachedAt (ms).
export async function cachedResult(key, run, { ttl = 5 * 60 * 1000, force = false } = {}) {
  const now = Date.now()
  if (!force) {
    let hit = mem.get(key)
    if (!hit) {
      try {
        const raw = sessionStorage.getItem(PREFIX + key)
        if (raw) hit = JSON.parse(raw)
      } catch { /* storage blocked or corrupt: ignore */ }
    }
    if (hit && now - hit.t < ttl) {
      mem.set(key, hit)
      return { data: hit.data, error: null, cachedAt: hit.t }
    }
  }

  const res = await run()
  if (res.error) {
    const stale = mem.get(key) // keep showing the last good numbers if the refresh fails
    return stale
      ? { data: stale.data, error: null, cachedAt: stale.t }
      : { data: null, error: res.error }
  }

  const entry = { data: res.data, t: now }
  mem.set(key, entry)
  try { sessionStorage.setItem(PREFIX + key, JSON.stringify(entry)) } catch { /* storage full */ }
  return { data: res.data, error: null, cachedAt: now }
}

export function clearCache() {
  mem.clear()
  try {
    Object.keys(sessionStorage)
      .filter(k => k.startsWith(PREFIX))
      .forEach(k => sessionStorage.removeItem(k))
  } catch { /* ignore */ }
}
