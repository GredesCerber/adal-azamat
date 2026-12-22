import { Link } from 'react-router-dom'
import { Button } from '@shared/ui/Button.jsx'
import { useI18n, monthName } from '../i18n.jsx'
import { MONTH_VALUES } from '../data/monthValues.js'
import { getValueBySlug } from '../data/values.js'

export default function Home() {
  const { t, lang } = useI18n()
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-blue-50 ring-1 ring-emerald-100 px-5 py-10 sm:px-10">
        <h1 className="h1 mb-4 text-gradient">{t('home.title')}</h1>
        <p className="lead max-w-2xl mb-8">{t('home.subtitle')}</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button as={Link} to="/values" variant="primary" size="lg">{t('home.toValues')}</Button>
          <Button as={Link} to="/projects" variant="accent" size="lg">{t('home.toProjects')}</Button>
        </div>
      </section>

      <section className="card card-pad border-l-8 border-l-[var(--c-primary)]">
        <h2 className="h2 mb-3 text-emerald-800">{t('home.aboutTitle')}</h2>
        <p className="text-slate-700 leading-relaxed">{t('home.about1')}</p>
        <p className="text-slate-700 leading-relaxed">{t('home.about2')}</p>
      </section>

      <div className="grid md:grid-cols-2 gap-5">
        <section className="card card-pad bg-blue-50">
          <h2 className="text-lg font-semibold text-blue-800 mb-3">{t('home.triadTitle')}</h2>
          <dl className="space-y-3 text-sm text-blue-950">
            {['person', 'family', 'society'].map((key) => (
              <div key={key}>
                <dt className="font-semibold">{t(`home.${key}`)}</dt>
                <dd>{t(`home.${key}Text`)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="card card-pad bg-amber-50">
          <h2 className="text-lg font-semibold text-amber-800 mb-3">{t('home.paradigmTitle')}</h2>
          <p className="text-amber-950 leading-relaxed">{t('home.paradigmText')}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-amber-800">{t('home.principle')}</p>
          <ol className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-900">
            {['knowledge', 'valuesWord', 'actions'].map((key, i) => (
              <li key={key} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">→</span>}
                <span className="rounded-lg bg-white px-3 py-1.5 ring-1 ring-amber-200">{t(`home.${key}`)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="rounded-3xl ring-1 ring-pink-200 bg-pink-50/60 p-5 md:p-8">
        <h2 className="h2 mb-5 text-pink-800">{t('home.calendarTitle')}</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MONTH_VALUES.map(([month, slug]) => (
            <li key={month}>
              <Link to={`/values/${slug}`} className="flex h-full min-h-[44px] flex-col rounded-2xl bg-white p-4 ring-1 ring-pink-100 hover:ring-pink-400 hover:no-underline">
                <span className="text-xs font-medium text-pink-700 first-letter:uppercase">{monthName(lang, month)}</span>
                <span className="text-sm font-semibold text-slate-800">{getValueBySlug(slug).title[lang]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad">
        <h2 className="h2 mb-5 text-emerald-800">{t('home.directionsTitle')}</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {['env', 'parents', 'integration'].map((key) => (
            <div key={key} className="rounded-xl bg-emerald-50/60 p-4 border-l-4 border-emerald-500">
              <h3 className="font-semibold text-emerald-900 mb-1">{t(`home.${key}Title`)}</h3>
              <p className="text-slate-700">{t(`home.${key}Text`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card card-pad bg-emerald-50/60">
        <h2 className="h2 mb-3 text-emerald-800">{t('home.resultsTitle')}</h2>
        <ul className="list-disc ml-6 grid md:grid-cols-2 gap-x-8 text-emerald-950">
          {[1, 2, 3, 4, 5].map((n) => <li key={n}>{t(`home.result${n}`)}</li>)}
        </ul>
      </section>
    </div>
  )
}
