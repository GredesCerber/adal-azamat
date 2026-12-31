import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Certificate from '../pages/Certificate.jsx'
import { I18nProvider } from '../i18n.jsx'
import { AuthProvider } from '../shared/context/auth/AuthProvider.jsx'
import { ProgressProvider } from '../shared/context/progress/ProgressProvider.jsx'
import { valuesMeta } from '../data/questions.js'
import { api } from '../api.js'

describe('Certificate', () => {
  beforeEach(() => {
    cleanup()
    vi.restoreAllMocks()
    localStorage.clear()
    localStorage.setItem('lang', 'en')
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: 't' }))
    vi.spyOn(api, 'me').mockResolvedValue({ user: { email: 'a@example.com' } })
    vi.spyOn(api, 'getProgress').mockResolvedValue({ completedTaskIds: [1, 2, 3, 4, 5], passedTestKeys: valuesMeta.map(({ key }) => key), lastPath: '/' })
  })

  it.each([['Download certificate (PDF)', 'getCertificate'], ['Download a sample', 'getCertificatePreview']])(
    '%s asks for the certificate of the student on the page', async (name, method) => {
      const get = vi.spyOn(api, method).mockRejectedValue(new Error('not needed here'))
      render(<MemoryRouter><I18nProvider><AuthProvider><ProgressProvider><Certificate /></ProgressProvider></AuthProvider></I18nProvider></MemoryRouter>)
      await screen.findByText('All done: your certificate is ready.')
      fireEvent.click(screen.getByRole('button', { name }))
      await screen.findByRole('alert')
      expect(get).toHaveBeenCalledWith('en', 'a@example.com')
    })
})
