// Minimal question answer keys for scoring test attempts
// Only correct answer indices are stored server-side to validate attempts.
export const QUESTION_KEYS = {
  labor: [1,1,2,1,1,0,1,1,1,1,0,1,2,0,0],
  independence: [1,1,2,1,2,1,2,1,3,1,1,0,0,1,2],
  unity: [1,1,1,1,0,1,1,1,1,0,0,1,0,1,1],
  justice: [0,1,1,0,0,1,1,0,1,0,0,1,0,0,2],
  law: [1,1,1,1,1,1,0,1,1,0,0,1,0,0,0],
  creation: [1,1,0,0,1,0,0,0,0,1,0,0,0,0,0],
}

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