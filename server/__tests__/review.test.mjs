import { describe, it, expect } from 'vitest'
import { review } from '../routes/attempts.js'
import { QUESTION_KEYS } from '../questions.js'

const stored = (percent, perQuestion) => ({
  id: 'a1', valueKey: 'unity', ts: 1, answers: perQuestion.map((r) => r.answer),
  result: { total: 15, correctCount: Math.round(percent * 0.15), percent, perQuestion },
})
// Attempts stored before the bank moved carry the old server key, wrong for unity question 9.
const oldRows = (answer) => QUESTION_KEYS.unity.map((key, idx) => {
  const correct = idx === 9 ? 0 : key
  return { idx, correct, answer: answer ?? correct, isCorrect: (answer ?? correct) === correct }
})

describe('review of a stored attempt', () => {
  it('gives only the score until the test is passed', () => {
    const shown = review(stored(40, oldRows(0)))
    expect(shown.result).toEqual({ total: 15, correctCount: 6, percent: 40 })
    expect(shown).not.toHaveProperty('answers')
  })

  it('shows the right option from the question bank, keeping the old score', () => {
    const shown = review(stored(93, oldRows()))
    expect(shown.result.percent).toBe(93)
    expect(shown.result.perQuestion[9]).toEqual({ idx: 9, answer: 0, correct: QUESTION_KEYS.unity[9], isCorrect: false })
    expect(shown.result.perQuestion[0].isCorrect).toBe(true)
  })
})
