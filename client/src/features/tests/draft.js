// Answers of an unfinished test, per tab. They survive "Back" and a trip to the sign-in page,
// and belong to the account that gave them.
const KEY = 'adalazamat.testDraft'

const load = () => {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {} } catch { return {} }
}
const store = (draft) => {
  try { sessionStorage.setItem(KEY, JSON.stringify(draft)) } catch { /* storage blocked */ }
}

export function readDraft(email, valueKey) {
  const draft = load()
  return draft.email === email ? draft.tests?.[valueKey] : undefined
}

export function writeDraft(email, valueKey, answers) {
  const draft = load()
  store({ email, last: valueKey, tests: { ...(draft.email === email ? draft.tests : {}), [valueKey]: answers } })
}

export function clearDraft(valueKey) {
  const draft = load()
  delete draft.tests?.[valueKey]
  store(draft)
}

export const hasDraft = () => Object.keys(load().tests || {}).length > 0
export const lastDraftKey = () => load().last
