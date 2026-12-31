import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react'
import { MemoryRouter, Link, useLocation } from 'react-router-dom'
import App from '../app/App.jsx'
import { I18nProvider } from '../i18n.jsx'
import { AuthProvider } from '../shared/context/auth/AuthProvider.jsx'
import { ProgressProvider } from '../shared/context/progress/ProgressProvider.jsx'
import { api } from '../api.js'

const Path = () => { const { pathname, search } = useLocation(); return <p data-testid="path">{pathname + search}</p> }
const settle = () => act(async () => { await new Promise((resolve) => { setTimeout(resolve, 0) }) })

// The page of each route is loaded on demand, so the first one can take a while.
const loaded = { timeout: 15000 }
const open = async (path) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider><AuthProvider><ProgressProvider>
        <Path />
        <Link to="/login">to sign-in</Link>
        <App />
      </ProgressProvider></AuthProvider></I18nProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1 }, loaded)
  await settle()
}
const signIn = async (email) => {
  fireEvent.change(await screen.findByLabelText('Email', {}, loaded), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo-pass-123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await settle()
}
const path = () => screen.getByTestId('path').textContent

describe('where a student lands after signing in', () => {
  const session = () => localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: 't' }))

  beforeEach(() => {
    cleanup()
    vi.restoreAllMocks()
    localStorage.clear()
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    localStorage.setItem('lang', 'en')
    vi.spyOn(api, 'me').mockResolvedValue({ user: { email: 'a@example.com' } })
    vi.spyOn(api, 'getProgress').mockResolvedValue({ completedTaskIds: [], passedTestKeys: [], lastPath: '/' })
    vi.spyOn(api, 'saveProgress').mockResolvedValue({ ok: true })
    vi.spyOn(api, 'getQuestions').mockResolvedValue({ questions: [] })
    vi.spyOn(api, 'getTestAttempts').mockResolvedValue({ attempts: [] })
    vi.spyOn(api, 'login').mockImplementation(async ({ email }) => ({ token: 't2', user: { email } }))
  })
  afterEach(() => { cleanup(); vi.unstubAllGlobals() })

  it.each([['is still signed in', () => {}], ['is not confirmed yet after a reload', () => api.me.mockImplementation(() => new Promise(() => {}))]])(
    'not on the last page of another student who %s', async (_name, prepare) => {
      session()
      prepare()
      await open('/activities')
      fireEvent.click(screen.getByText('to sign-in'))
      await signIn('b@example.com')
      expect(path()).toBe('/')
    })

  it.each([['a student who browsed signed out', () => {}, 'b@example.com'], ['the same student', session, ' A@example.com ']])(
    'on the last page for %s', async (_name, prepare, email) => {
      prepare()
      await open('/activities')
      fireEvent.click(screen.getByText('to sign-in'))
      await signIn(email)
      expect(path()).toBe('/activities')
    })

  it('on the page whose link asked to sign in', async () => {
    await open('/tests?value=labor')
    fireEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Sign in' }))
    await signIn('b@example.com')
    expect(path()).toBe('/tests?value=labor')
  })

  it('on the certificate page when that page asked to sign in', async () => {
    await open('/certificate')
    await signIn('b@example.com')
    expect(path()).toBe('/certificate')
  })
})
