import { useI18n } from '../i18n.jsx'

export default function Tests() {
  const { t } = useI18n()
  const tests = [
    { id: 't1', title: 'Тест 1' },
    { id: 't2', title: 'Тест 2' },
    { id: 't3', title: 'Тест 3' },
  ]

  return (
    <section>
      <h2 className="text-2xl font-semibold">{t('tests.title')}</h2>
      <ul className="mt-4 grid gap-3">
        {tests.map((t) => (
          <li key={t.id} className="flex items-center justify-between border rounded-md p-4">
            <span className="text-slate-800">{t.title}</span>
            <button className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700">
              {t('actions.start')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
