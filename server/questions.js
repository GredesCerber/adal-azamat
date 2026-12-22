// Answer keys and the question texts both come from the bank, which never leaves the server as is.
import { BANK } from './questionBank.js'

export const QUESTION_KEYS = Object.fromEntries(
  Object.entries(BANK).map(([key, list]) => [key, list.map((q) => q.correct)]),
)

// What a student may see before submitting: the texts, without the key.
export const publicQuestions = (valueKey) => BANK[valueKey].map(({ ru, en, kk }) => ({ ru, en, kk }))

export function scoreAttempt(valueKey, answers) {
  const correctArr = QUESTION_KEYS[valueKey] || []
  const total = correctArr.length
  let correctCount = 0
  const perQuestion = correctArr.map((correct, idx) => {
    const given = answers[idx]
    const isCorrect = given === correct
    if (isCorrect) correctCount++
    return { idx, correct, answer: given, isCorrect }
  })
  const percent = total ? Math.round((correctCount / total) * 100) : 0
  return { total, correctCount, percent, perQuestion }
}