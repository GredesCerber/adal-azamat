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

  useEffect(() => {
    setLastPath(`/values/${slug}`)
  }, [setLastPath, slug])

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

  const examples = value.examples[lang] || []

  return (
    <section>
      <h2 className="text-2xl font-semibold">{value.title[lang]}</h2>
      <p className="mt-3 text-slate-700 max-w-3xl">{value.summary[lang]}</p>

      {value.description && value.description[lang] && (
        <details className="mt-6 max-w-3xl" open>
          <summary className="cursor-pointer text-base font-semibold text-red-700 select-none mb-2">Подробнее</summary>
          <div className="mt-2 whitespace-pre-line text-slate-800 bg-slate-50 rounded p-4">
            {value.description[lang]}
          </div>
        </details>
      )}

      <h3 className="mt-6 text-xl font-semibold">{t('value.examples')}</h3>
      <ul className="mt-2 list-disc pl-5 space-y-1 marker:text-brand-blue">
        {examples.map((ex, idx) => (
          <li key={idx}>{ex}</li>
        ))}
      </ul>

      <div className="mt-6">
        <Link to="/values" className="inline-flex items-center justify-center rounded-md bg-slate-100 px-4 py-2 text-slate-800 text-sm font-medium hover:bg-slate-200">
          {t('value.back')}
        </Link>
      </div>
    </section>
  )
}
