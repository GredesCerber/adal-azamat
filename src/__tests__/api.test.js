import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '../api.js'

function mockSession(token) {
  const session = { serverToken: token }
  localStorage.setItem('adalazamat.session', JSON.stringify(session))
}

describe('api wrapper', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('attaches Authorization header when token exists', async () => {
    mockSession('ABC123')
    const json = { ok: true }
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(json), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    const res = await api.getProgress()
    expect(res).toEqual(json)
    const call = fetchSpy.mock.calls[0]
    expect(call[1].headers.get('Authorization')).toBe('Bearer ABC123')
  })

  it('throws enriched error on non-OK json', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify({ error: 'Bad' }), { status: 400, headers: { 'Content-Type': 'application/json' } }))
    await expect(api.getProgress()).rejects.toMatchObject({ status: 400 })
    expect(fetchSpy).toHaveBeenCalled()
  })

  it('returns text for non-json', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(new Response('plain text', { status: 200, headers: { 'Content-Type': 'text/plain' } }))
    const txt = await api.health()
    expect(txt).toBe('plain text')
  })
})
