import { useI18n } from '../i18n.jsx'

export default function Activities() {
  const { t } = useI18n()
  const fakeActivities = [
    { id: 1, title: 'Задание 1' },
    { id: 2, title: 'Задание 2' },
    { id: 3, title: 'Задание 3' },
  ]

  return (
    <section>
      <h2 className="text-2xl font-semibold">{t('activities.title')}</h2>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {fakeActivities.map((a) => (
          <div key={a.id} className="border rounded-lg p-5 shadow-sm bg-white">
            <h3 className="font-medium text-slate-900">{a.title}</h3>
            <button className="mt-4 inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700">
              {t('actions.takeActivity')}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
