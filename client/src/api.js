// Small API client that uses VITE_API_URL or dev proxy (/api)
// In Vitest (node) environment relative fetch("/api") throws (Invalid URL) because no base.
// Provide a fallback base (http://localhost:4510) if running under test and VITE_API_URL absent.
const isTest = typeof process !== 'undefined' && process.env?.VITEST_WORKER_ID != null
const derivedBase = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || ''
const base = derivedBase || (isTest ? 'http://localhost:4510' : '')

function getSession() {
  try {
    return JSON.parse(localStorage.getItem('adalazamat.session')) || {}
  } catch {
    return {}
  }
}
const getToken = () => getSession().serverToken || null
const announceSessionEnd = () => { try { window.dispatchEvent(new CustomEvent('adalazamat:unauthorized')) } catch {} }

// `email` names the student the request is for. Tabs share one session, so it may belong to
// another student by now; then nothing is sent and the caller gets the same 401 as from the server.
async function request(path, { email, ...options } = {}) {
  const headers = new Headers(options.headers || {})
  // Only set JSON content-type when sending a body
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const session = getSession()
  if (email && session.email !== email) {
    announceSessionEnd()
    throw Object.assign(new Error('Unauthorized'), { status: 401 })
  }
  const token = session.serverToken || null
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const url = base ? base + path : path
  const res = await fetch(url, { ...options, headers })
  // Global 401 handling: clear session + broadcast event so app can redirect (listener optional).
  // A late answer to an earlier token says nothing about the student who has signed in since.
  if (res.status === 401 && getToken() === token) {
    try { localStorage.removeItem('adalazamat.session') } catch {}
    announceSessionEnd()
  }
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
  getProgress: (email) => request('/api/progress', { email }),
  saveProgress: (payload, email) => request('/api/progress', { method: 'POST', body: JSON.stringify(payload), email }),
  getCertificate: (lang, email) => request(`/api/certificate?lang=${lang}`, { email }),
  getCertificatePreview: (lang, email) => request(`/api/certificate/preview?lang=${lang}`, { email }),
  getQuestions: (valueKey) => request(`/api/tests/questions/${valueKey}`),
  saveTestAttempt: (valueKey, answers, email) => request(`/api/tests/attempts/${valueKey}`, { method: 'POST', body: JSON.stringify({ answers }), email }),
  getTestAttempts: (valueKey, email) => request(`/api/tests/attempts/${valueKey}`, { email }),
  getTestAttempt: (valueKey, id) => request(`/api/tests/attempts/${valueKey}/${id}`),
  getAllTestAttempts: () => request('/api/tests/attempts'),
  getTestsMeta: () => request('/api/tests/meta'),
  getTestsStats: () => request('/api/tests/stats'),
}
