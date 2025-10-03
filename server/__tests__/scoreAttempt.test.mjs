import { describe, it, expect } from 'vitest'
import { scoreAttempt, QUESTION_KEYS } from '../questions.js'

// Pick a stable key
const key = Object.keys(QUESTION_KEYS)[0]
const correctAnswers = QUESTION_KEYS[key]

function makeAllCorrect() {
  // Clone to avoid accidental mutation
  return [...correctAnswers]
}

function makeHalfWrong() {
  // Flip every second answer (simple mutation producing wrong values)
  return correctAnswers.map((v,i) => i % 2 === 0 ? v : v + 1)
}

describe('scoreAttempt', () => {
  it('returns 100% when all answers match', () => {
    const answers = makeAllCorrect()
    const r = scoreAttempt(key, answers)
    expect(r.total).toBe(correctAnswers.length)
    expect(r.correctCount).toBe(correctAnswers.length)
    expect(r.percent).toBe(100)
    expect(r.perQuestion.every(p => p.isCorrect)).toBe(true)
  })

  it('computes percent and perQuestion flags', () => {
    const answers = makeHalfWrong()
    const r = scoreAttempt(key, answers)
    expect(r.total).toBe(correctAnswers.length)
    // Roughly half should be correct (ceil because of odd length sometimes)
    const expectedMin = Math.floor(correctAnswers.length / 2) - 1
    expect(r.correctCount).toBeGreaterThanOrEqual(expectedMin)
    expect(r.percent).toBe(Math.round((r.correctCount / r.total) * 100))
    // Ensure structure
    expect(r.perQuestion.length).toBe(r.total)
  })

  it('handles unknown valueKey gracefully (zero total)', () => {
    const r = scoreAttempt('__missing__', [0,1,2])
    expect(r.total).toBe(0)
    expect(r.correctCount).toBe(0)
    expect(r.percent).toBe(0)
    expect(r.perQuestion).toEqual([])
  })
})
