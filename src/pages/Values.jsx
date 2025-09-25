import { useI18n } from '../i18n.jsx'
import { Link } from 'react-router-dom'
import { VALUES } from '../data/values.js'
import { useEffect } from 'react'
import { useProgress } from '../progress.jsx'

export default function Values() {
  const { t, lang } = useI18n()
  const { setLastPath } = useProgress()
  useEffect(() => { setLastPath('/values') }, [setLastPath])
  return (
    <section className="min-h-[60vh] flex flex-col items-center justify-center bg-gradient-to-br from-green-50 to-white py-10 px-2">
      <h2 className="text-3xl font-bold text-green-800 mb-8 drop-shadow-sm text-center">{t('values.title')}</h2>
      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-6">
        {VALUES.map((v) => (
          <Link
            key={v.slug}
            to={`/values/${v.slug}`}
            className="flex items-center justify-center border-2 border-green-200 rounded-2xl p-6 bg-white shadow-lg hover:shadow-xl hover:border-green-400 transition-all duration-200 group"
            style={{ minHeight: '90px' }}
          >
            <h3 className="text-xl font-semibold text-green-900 group-hover:text-green-700 transition-all text-center w-full">
              {v.title[lang]}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  )
}
