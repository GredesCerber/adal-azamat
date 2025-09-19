import { useI18n } from '../i18n.jsx'

export default function Home() {
  const { t } = useI18n()
  return (
    <section>
      <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">{t('home.title')}</h1>
      <p className="mt-4 text-slate-700 max-w-3xl">{t('home.description')}</p>
      <div className="mt-8 max-w-3xl">
        <div className="aspect-w-16 aspect-h-9 w-full">
          <iframe
            loading="lazy"
            src="https://www.youtube-nocookie.com/embed/OMP75TDvYmM"
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-72 rounded-lg shadow"
          ></iframe>
        </div>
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
