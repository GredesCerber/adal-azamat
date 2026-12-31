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

  it.each([
    ['ends the session it was sent with', 'OLD', null, 1],
    ['leaves alone a session that began after the request', 'NEW', 'NEW', 0],
  ])('a 401 %s', async (_name, stored, left, events) => {
    mockSession('OLD')
    let answer
    vi.spyOn(global, 'fetch').mockReturnValue(new Promise((resolve) => { answer = resolve }))
    const onUnauthorized = vi.fn()
    window.addEventListener('adalazamat:unauthorized', onUnauthorized)
    try {
      const request = api.getProgress()
      mockSession(stored)
      answer(new Response('{}', { status: 401 }))
      await expect(request).rejects.toMatchObject({ status: 401 })
    } finally {
      window.removeEventListener('adalazamat:unauthorized', onUnauthorized)
    }
    expect(JSON.parse(localStorage.getItem('adalazamat.session'))?.serverToken ?? null).toBe(left)
    expect(onUnauthorized).toHaveBeenCalledTimes(events)
  })

  it.each([
    ['getProgress', []], ['saveProgress', [{}]], ['getTestAttempts', ['labor']], ['saveTestAttempt', ['labor', [0]]],
    ['getCertificate', ['en']], ['getCertificatePreview', ['en']],
  ])('%s goes out only with the session of its student', async (name, args) => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async () => new Response('ok'))
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'b@example.com', serverToken: 'b' }))
    await expect(api[name](...args, 'a@example.com')).rejects.toMatchObject({ status: 401 })
    expect(fetchSpy).not.toHaveBeenCalled()
    await api[name](...args, 'b@example.com')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('returns text for non-json', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue(new Response('plain text', { status: 200, headers: { 'Content-Type': 'text/plain' } }))
    const txt = await api.health()
    expect(txt).toBe('plain text')
  })
})
