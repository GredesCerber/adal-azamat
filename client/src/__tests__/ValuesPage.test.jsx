import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
// Import via relative path; Vite alias sometimes not resolved in isolated test transform
import Values from '../pages/Values.jsx'
import { I18nProvider } from '../i18n.jsx'
import { ProgressProvider } from '@shared/context/progress/ProgressProvider.jsx'
import { AuthProvider } from '@shared/context/auth/AuthProvider.jsx'

function Wrapper({ children }) {
  return (
    <MemoryRouter>
      <I18nProvider>
        <AuthProvider>
          <ProgressProvider>
            {children}
          </ProgressProvider>
        </AuthProvider>
      </I18nProvider>
    </MemoryRouter>
  )
}

test('renders informational intro and at least one value title', () => {
  localStorage.setItem('lang', 'ru')
  render(<Values />, { wrapper: Wrapper })
  expect(screen.getByText(/ключевые ценности/i)).toBeTruthy()
  const headings = screen.getAllByRole('heading')
  expect(headings.length).toBeGreaterThan(0)
})
