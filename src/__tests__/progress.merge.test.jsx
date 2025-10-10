import { describe, it, expect, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import React from 'react'
import { AuthProvider, useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { ProgressProvider, useProgress } from '@shared/context/progress/ProgressProvider.jsx'

// This test covers local (demo) mode merge of anonymous progress after registration fallback.
// It does NOT hit server because api.register/login will throw (no mock VITE_API_URL) and fallback logic triggers.

function TestHarness({ onReady }) {
  const { register, user } = useAuth()
  const { progress, markTaskCompleted } = useProgress()
  React.useEffect(() => { onReady({ register, user, progress, markTaskCompleted }) }, [register, user, progress, markTaskCompleted, onReady])
  return null
}

describe('Progress merge anonymous -> user on register', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('merges anonymous completedTaskIds into new user progress', async () => {
    // Seed anonymous progress
    localStorage.setItem('adalazamat.progress', JSON.stringify({ anonymous: { completedTaskIds: ['a','b'], lastPath: '/values' } }))

    let apiRef
    render(
      <AuthProvider>
        <ProgressProvider>
          <TestHarness onReady={(r) => (apiRef = r)} />
        </ProgressProvider>
      </AuthProvider>
    )

    // Register user (will fallback to demo mode)
    await apiRef.register('student@example.com', 'secret123', { firstName: 'First', lastName: 'Last' })

    await waitFor(() => {
      expect(apiRef.user).toBeTruthy()
    })

    // After registration, progress provider should merge anonymous tasks
    // Force re-read from storage and check merging took place
    const stored = JSON.parse(localStorage.getItem('adalazamat.progress'))
    expect(stored['student@example.com'].completedTaskIds).toEqual(['a','b'])
    expect(stored['student@example.com'].lastPath).toBe('/values')
  })
})
