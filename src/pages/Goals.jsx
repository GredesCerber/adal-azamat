import { useI18n } from '../i18n.jsx'

export default function Goals() {
  const { t } = useI18n()
  return (
    <section>
      <h2 className="text-2xl font-semibold">{t('goals.title')}</h2>
      <div className="mt-4 max-w-3xl text-slate-700">
        {/* Текстовый блок с целями программы */}
        <p>
          Здесь будет описан перечень целей программы «Адал азамат». Этот раздел можно дополнить
          подзаголовками и списками.
        </p>
      </div>
    </section>
  )
}
