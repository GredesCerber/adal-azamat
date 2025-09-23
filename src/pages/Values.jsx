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
    <section>
      <h2 className="text-2xl font-semibold">{t('values.title')}</h2>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {VALUES.map((v) => (
          <Link key={v.slug} to={`/values/${v.slug}`} className="block border rounded-lg p-4 shadow-sm bg-white hover:shadow">
            <h3 className="text-lg font-semibold text-slate-900">{v.title[lang]}</h3>
            <p className="mt-2 text-slate-700">{v.summary[lang]}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
