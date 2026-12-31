import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../app/App.jsx'

describe('App', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  it('does not make the whole page a live region', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    render(<MemoryRouter initialEntries={['/about']}><App /></MemoryRouter>)
    const heading = await screen.findByRole('heading', { level: 1 }, { timeout: 15000 })
    expect(heading.closest('[aria-live]')).toBeNull()
  })
})
