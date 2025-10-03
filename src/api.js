// Small API client that uses VITE_API_URL or dev proxy (/api)
const base = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || ''

function getToken() {
  try {
    const raw = localStorage.getItem('adalazamat.session')
    if (!raw) return null
    const s = JSON.parse(raw)
    return s.serverToken || null
  } catch {
    return null
  }
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  // Only set JSON content-type when sending a body
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(base + path, { ...options, headers })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let data
    try { data = JSON.parse(text) } catch { data = { error: text || res.statusText } }
    const err = new Error(data.error || 'Request failed')
    err.status = res.status
    err.data = data
    throw err
  }
  const ct = res.headers.get('Content-Type') || ''
  if (ct.includes('application/pdf')) return res
  if (ct.includes('application/json')) return res.json()
  return res.text()
}

export const api = {
  health: () => request('/api/health'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/me'),
  getProgress: () => request('/api/progress'),
  saveProgress: (payload) => request('/api/progress', { method: 'POST', body: JSON.stringify(payload) }),
  getCertificate: () => request('/api/certificate'),
  getCertificatePreview: () => request('/api/certificate/preview'),
  saveTestAttempt: (valueKey, answers) => request(`/api/tests/attempts/${valueKey}`, { method: 'POST', body: JSON.stringify({ answers }) }),
  getTestAttempts: (valueKey) => request(`/api/tests/attempts/${valueKey}`),
  getTestAttempt: (valueKey, id) => request(`/api/tests/attempts/${valueKey}/${id}`),
  getAllTestAttempts: () => request('/api/tests/attempts'),
  getTestsMeta: () => request('/api/tests/meta'),
  getTestsStats: () => request('/api/tests/stats'),
  getNews: ({ debug = false, limit } = {}) => {
    const params = new URLSearchParams()
    if (debug) params.set('debug', '1')
    if (limit) params.set('limit', String(limit))
    const q = params.toString()
    return request('/api/news' + (q ? ('?' + q) : ''))
  },
}
