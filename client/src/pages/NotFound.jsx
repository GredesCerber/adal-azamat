import { Link } from 'react-router-dom'
import { useI18n } from '../i18n.jsx'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <section>
      <h2 className="text-2xl font-semibold">{t('notFound.title')}</h2>
      <p className="mt-2 text-slate-700">404</p>
      <Link to="/" className="mt-4 inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700">
        {t('notFound.backHome')}
      </Link>
    </section>
  )
}
