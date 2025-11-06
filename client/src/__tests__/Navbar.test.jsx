import { describe, it, expect } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import Navbar from '@shared/layout/Navbar.jsx'

function renderNav(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Navbar />
    </MemoryRouter>
  )
}

describe('Navbar', () => {
  it('renders brand link (i18n key)', () => {
    renderNav()
    // Brand uses translation key like common.brand
    const links = screen.getAllByRole('link')
    const brand = links.find(l => /common\.brand/i.test(l.textContent || ''))
    expect(brand).toBeTruthy()
    expect(brand?.getAttribute('href')).toBe('/')
  })

  it('renders navigation links', () => {
    renderNav()
    // Expect at least a couple of known links
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThan(1)
  })
})
