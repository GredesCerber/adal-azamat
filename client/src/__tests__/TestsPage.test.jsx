import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TestsPage from '../features/tests/pages/TestsPage.jsx'
import { I18nProvider } from '../i18n.jsx'
import { AuthProvider } from '../shared/context/auth/AuthProvider.jsx'
import { ProgressProvider } from '../shared/context/progress/ProgressProvider.jsx'
import { api } from '../api.js'

const questions = ['First', 'Second'].map((q) => ({ en: [q, 'A', 'B'] }))
const user = { email: 'u@example.com', firstName: 'U' }

const renderPage = () => render(
  <MemoryRouter>
    <I18nProvider><AuthProvider><ProgressProvider><TestsPage /></ProgressProvider></AuthProvider></I18nProvider>
  </MemoryRouter>,
)
const start = async () => {
  const button = await screen.findByRole('button', { name: /start the test|continue/i }, { timeout: 15000 })
  await waitFor(() => expect(button.disabled).toBe(false))
  fireEvent.click(button)
}
const option = (question, idx) => screen.getAllByRole('radio')[question * 2 + idx]
const answerAll = () => { fireEvent.click(option(0, 0)); fireEvent.click(option(1, 1)) }
const finish = () => fireEvent.click(screen.getByRole('button', { name: /finish the test/i }))

describe('TestsPage', () => {
  beforeEach(() => {
    cleanup()
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
    localStorage.setItem('lang', 'en')
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: user.email, serverToken: 't' }))
    vi.spyOn(api, 'me').mockResolvedValue({ user })
    vi.spyOn(api, 'getProgress').mockResolvedValue({ completedTaskIds: [], passedTestKeys: [], lastPath: '/' })
    vi.spyOn(api, 'saveProgress').mockResolvedValue({})
    vi.spyOn(api, 'getQuestions').mockResolvedValue({ questions })
    vi.spyOn(api, 'getTestAttempts').mockResolvedValue({ attempts: [] })
  })

  it('keeps the answers after Back', async () => {
    renderPage()
    await start()
    fireEvent.click(option(0, 1))
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    await start()
    expect(option(0, 1).checked).toBe(true)
  })

  it('keeps the answers and asks to sign in again when the session expires on submit', async () => {
    vi.spyOn(api, 'saveTestAttempt').mockImplementation(async () => {
      window.dispatchEvent(new CustomEvent('adalazamat:unauthorized'))
      throw Object.assign(new Error('Unauthorized'), { status: 401 })
    })
    const first = renderPage()
    await start()
    answerAll()
    finish()
    expect((await screen.findByRole('alert')).textContent).toMatch(/sign in again/i)
    first.unmount()
    renderPage() // back from the sign-in page
    await start()
    expect(option(0, 0).checked).toBe(true)
    expect(option(1, 1).checked).toBe(true)
  })

  it('ties the "answer this question" message to its radio group', async () => {
    renderPage()
    await start()
    finish()
    const group = screen.getAllByRole('group')[0]
    const note = document.getElementById(group.getAttribute('aria-describedby'))
    expect(note?.textContent).toMatch(/answer this question/i)
  })

  it('focuses the result and offers no review of a failed attempt', async () => {
    const attempt = { id: 'a', ts: 1, result: { percent: 50, correctCount: 1, total: 2 } }
    vi.spyOn(api, 'saveTestAttempt').mockResolvedValue({ attempt, attempts: [attempt] })
    renderPage()
    await start()
    answerAll()
    finish()
    const heading = await screen.findByRole('heading', { name: 'Not passed yet' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
    expect(screen.queryByRole('button', { name: 'Review answers' })).toBeNull()
    expect(screen.getByRole('link', { name: /read about this value/i }).getAttribute('href')).toBe('/values/diligence-professionalism')
  })
})
