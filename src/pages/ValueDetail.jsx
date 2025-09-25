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
    <section className="flex justify-center items-start min-h-[60vh] bg-gradient-to-br from-green-50 to-white py-10 px-2">
      <div className="w-full max-w-2xl border-2 border-green-200 rounded-2xl bg-white shadow-lg p-8 relative">
        <Link
          to="/values"
          className="absolute -top-5 left-4 inline-flex items-center rounded-full bg-red-600 px-5 py-2 text-white text-base font-semibold shadow hover:bg-red-700 transition"
          style={{ transform: 'translateY(-50%)' }}
        >
          {'< Назад'}
        </Link>
        <h2 className="text-3xl font-bold text-green-800 mb-6 text-center drop-shadow-sm">{value.title[lang]}</h2>
        {value.description && value.description[lang] && (
          <div className="bg-green-50 rounded-xl p-6 shadow-inner">
            {value.description[lang]
              .split(/\n{2,}/)
              .map((para, idx) => (
                <p
                  key={idx}
                  className={
                    'mb-5 last:mb-0' +
                    (idx === 0 ? ' text-xl font-semibold text-green-900' : '')
                  }
                >
                  {para}
                </p>
              ))}
          </div>
        )}
      </div>
    </section>
  )
}
