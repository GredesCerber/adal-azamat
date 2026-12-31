import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { QuestionBlock, optionOrder } from './QuestionBlock.jsx'
import { I18nProvider } from '../../../i18n.jsx'
import { BANK } from '../../../../../server/questionBank.js'

const PASS_THRESHOLD = 0.8

describe('QuestionBlock', () => {
  it('sends the index the option has in the question bank', () => {
    localStorage.setItem('lang', 'en')
    const onSelect = vi.fn()
    render(<I18nProvider><QuestionBlock idx={1} question={{ en: ['Q', 'A', 'B', 'C', 'D'] }} onSelect={onSelect} /></I18nProvider>)
    expect(screen.getAllByRole('radio').map((radio) => radio.closest('label').textContent)).toEqual(['B', 'C', 'D', 'A'])
    fireEvent.click(screen.getByLabelText('A'))
    expect(onSelect).toHaveBeenCalledWith(1, 0)
  })

  it.each(Object.entries(BANK))('no test is passed by always choosing the same position (%s)', (_key, questions) => {
    for (let position = 0; position < 4; position++) {
      const right = questions.filter((q, idx) => optionOrder(idx, q.ru.length - 1)[position] === q.correct)
      expect(right.length / questions.length).toBeLessThan(PASS_THRESHOLD)
    }
  })
})
