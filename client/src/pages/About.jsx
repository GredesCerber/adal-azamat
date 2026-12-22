import { useI18n } from '../i18n.jsx'

export default function About() {
  const { t } = useI18n()
  return (
    <section className="max-w-3xl mx-auto card card-pad text-slate-700 space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">{t('about.title')}</h1>
      <p>{t('about.intro')}</p>
      <h2 className="text-xl font-semibold text-slate-900">{t('about.forWhom')}</h2>
      <ul className="list-disc pl-5 space-y-1">{[1, 2, 3].map((n) => <li key={n}>{t(`about.who${n}`)}</li>)}</ul>
      <h2 className="text-xl font-semibold text-slate-900">{t('about.sections')}</h2>
      <ul className="list-disc pl-5 space-y-1">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`about.s${n}`)}</li>)}</ul>
    </section>
  )
}
