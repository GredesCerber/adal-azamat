import { useParams, Link } from 'react-router-dom'
import { getValueBySlug } from '../data/values.js'
import { useI18n } from '../i18n.jsx'
import { useEffect } from 'react'
import { useProgress } from '../progress.jsx'

export default function ValueDetail() {
  const { slug } = useParams()
  const { lang, t } = useI18n()
  const { setLastPath } = useProgress()
  const value = getValueBySlug(slug)

  if (!value) {
    return (
      <section>
        <h2 className="text-2xl font-semibold">{t('notFound.title')}</h2>
        <Link to="/values" className="mt-4 inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700">
          {t('value.back')}
        </Link>
      </section>
    )
  }

  const examples = value.examples[lang] || [];

  return (
    <section className="flex justify-center items-start min-h-[60vh] bg-white py-24 px-4">
      <div className="relative w-full max-w-4xl">
        {/* Мягкие размытые пятна вместо прямоугольного градиента */}
        <div aria-hidden className="pointer-events-none absolute -inset-4 rounded-[4rem] overflow-hidden">
          <div className="absolute -top-40 -left-32 w-[36rem] h-[36rem] bg-emerald-200/30 blur-[180px] rounded-full" />
          <div className="absolute bottom-[-25%] right-[-15%] w-[40rem] h-[40rem] bg-blue-200/30 blur-[190px] rounded-full" />
        </div>
        <div className="relative w-full rounded-[3rem] bg-white p-12 md:p-16 shadow-[0_10px_40px_-12px_rgba(16,94,70,0.18)] ring-1 ring-emerald-100/70">
          <Link
            to="/values"
            className="absolute top-4 right-4 inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-600 text-white shadow hover:bg-emerald-700 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label={t('value.back')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </Link>
          <h2 className="h1 mb-10 text-center text-gradient">{value.title[lang]}</h2>
          {value.description && value.description[lang] && (
            <div className="relative rounded-[2rem] p-0 ring-1 ring-emerald-100/60 shadow-[0_4px_18px_-6px_rgba(16,94,70,0.15),0_1px_4px_-2px_rgba(16,94,70,0.10)] overflow-hidden">
              <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-emerald-50/40 via-white to-white" />
              <div className="relative p-10">
                {value.description[lang]
                  .split(/\n{2,}/)
                  .map((para, idx) => (
                    <p
                      key={idx}
                      className={
                        'mb-6 last:mb-0 leading-relaxed text-slate-700' +
                        (idx === 0 ? ' text-lg font-semibold text-emerald-800 bg-white/80 backdrop-blur-sm rounded-xl px-5 py-4 shadow-sm ring-1 ring-emerald-100/50' : '')
                      }
                    >
                      {para}
                    </p>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
