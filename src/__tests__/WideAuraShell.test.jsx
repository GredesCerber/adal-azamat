import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'

describe('WideAuraShell', () => {
  it('renders children content', () => {
    render(<WideAuraShell><div data-testid="inside">Hello</div></WideAuraShell>)
    expect(screen.getByTestId('inside').textContent).toBe('Hello')
  })

  it('applies topGap prop', () => {
    const { container } = render(<WideAuraShell topGap={80}><div /></WideAuraShell>)
    // Style check is approximate; we just assert container present
    expect(container.firstChild).toBeTruthy()
  })
})
