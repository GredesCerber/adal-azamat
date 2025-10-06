import { describe, it, expect } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import Home from '../pages/Home.jsx'

describe('Home page', () => {
  it('renders multiple headings (structure smoke test)', () => {
    render(<MemoryRouter><Home /></MemoryRouter>)
    const headings = screen.getAllByRole('heading')
    expect(headings.length).toBeGreaterThan(2)
  })
})
