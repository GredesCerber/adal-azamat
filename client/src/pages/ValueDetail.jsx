import { useParams, Link } from 'react-router-dom'
import { getValueBySlug } from '../data/values.js'
import { valuesMeta } from '../data/questions.js'
import { useI18n } from '../i18n.jsx'
import { useEffect } from 'react'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'

export default function ValueDetail() {
  const { slug } = useParams()
  const { lang, t } = useI18n()
  const { setLastPath } = useProgress()
  const value = getValueBySlug(slug)

  if (!value) {
    return (
      <section className="py-24 px-4 flex justify-center">
        <div className="relative w-full max-w-xl">
          <div className="relative rounded-3xl bg-white/70 backdrop-blur-sm ring-1 ring-rose-200/60 shadow-lg p-10">
            <h2 className="text-2xl font-semibold mb-6 text-rose-700">{t('notFound.title')}</h2>
            <Link to="/values" className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 h-12 text-white text-sm font-medium hover:bg-emerald-700 transition shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
              {t('values.back')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-2 md:py-16 flex justify-center">
      <div className="relative w-full max-w-[1600px]">
        {/* Широкие мягкие размытые пятна как на списке ценностей */}
        <div aria-hidden className="pointer-events-none absolute inset-0 sm:-inset-6 rounded-[4.5rem] overflow-hidden">
          <div className="absolute -top-48 -left-40 w-[60rem] h-[60rem] bg-emerald-200/30 blur-[220px] rounded-full" />
          <div className="absolute bottom-[-40%] right-[-25%] w-[70rem] h-[70rem] bg-blue-200/25 blur-[240px] rounded-full" />
        </div>
        {/* Основной контейнер */}
        <div className="relative w-full rounded-3xl md:rounded-[4rem] bg-white/65 backdrop-blur-sm ring-1 ring-emerald-100/60 shadow-[0_12px_50px_-20px_rgba(16,94,70,0.25),0_4px_18px_-8px_rgba(16,94,70,0.15)] px-4 md:px-12 pt-20 md:pt-16 pb-12">
          <div className="mx-auto w-full max-w-4xl">
            <Link
              to="/values"
              className="absolute top-6 right-6 inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-600 text-white shadow hover:bg-emerald-700 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label={t('values.back')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </Link>
            <h2 className="h1 mb-12 text-center text-gradient">{value.title[lang]}</h2>
            {value.description && value.description[lang] && (
              <div className="relative rounded-[2.25rem] p-0 ring-1 ring-emerald-100/60 shadow-[0_4px_18px_-6px_rgba(16,94,70,0.15),0_1px_4px_-2px_rgba(16,94,70,0.10)] overflow-hidden">
                <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 via-white to-white" />
                <div className="relative p-5 md:p-12">
                  {value.description[lang]
                    .split(/\n{2,}/)
                    .map((para, idx) => (
                      <p
                        key={idx}
                        className={
                          'mb-7 last:mb-0 leading-relaxed text-slate-700' +
                          (idx === 0 ? ' text-lg md:text-xl font-semibold text-emerald-800 bg-white/80 backdrop-blur-sm rounded-2xl px-6 py-5 shadow-sm ring-1 ring-emerald-100/50' : '')
                        }
                      >
                        {para}
                      </p>
                    ))}
                </div>
              </div>
            )}
            <h2 className="mt-10 mb-3 text-xl font-semibold text-slate-900">{t('values.examples')}</h2>
            <ul className="list-disc pl-5 space-y-2 text-slate-700">
              {value.examples[lang].map((example) => <li key={example}>{example}</li>)}
            </ul>
            <div className="mt-8">
              <Link to={`/tests?value=${valuesMeta.find((m) => m.slug === slug)?.key}`} className="btn btn-primary btn-lg hover:no-underline">
                {t('values.takeTest')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
