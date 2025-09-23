import { useI18n } from '../i18n.jsx'
import { useEffect } from 'react'
import { useProgress } from '../progress.jsx'
import { Link } from 'react-router-dom'
import LiteYouTube from '../components/LiteYouTube.jsx'

export default function Home() {
  const { t } = useI18n()
  const { progress, setLastPath } = useProgress()
  useEffect(() => { setLastPath('/') }, [setLastPath])
  return (
    <section>
      <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">{t('home.title')}</h1>
      <p className="mt-4 text-slate-700 max-w-3xl">{t('home.description')}</p>
      {progress.lastPath && progress.lastPath !== '/' && (
        <div className="mt-4">
          <Link to={progress.lastPath} className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-white text-sm font-medium hover:bg-blue-700">
            {t('progress.continue')}
          </Link>
        </div>
      )}
      <div className="mt-8 max-w-3xl">
        <LiteYouTube id="OMP75TDvYmM" title="YouTube video" />
        <blockquote className="mt-6 p-4 border-l-4 border-brand-green bg-green-50 text-green-900 italic rounded-r">
          <span className="block">{t('home.quoteLine1')}</span>
          <span className="block">{t('home.quoteLine2')}</span>
          <span className="block">{t('home.quoteLine3')}</span>
          <span className="block mt-2 text-right not-italic font-semibold">{t('home.quoteAuthor')}</span>
        </blockquote>
      </div>
    </section>
  )
}
