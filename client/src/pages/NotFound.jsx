import { Link } from 'react-router-dom'
import { Button } from '@shared/ui/Button.jsx'
import { useI18n } from '../i18n.jsx'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <section className="text-center py-10">
      <p className="text-5xl font-semibold text-emerald-700">404</p>
      <h1 className="mt-2 mb-6 text-2xl font-semibold">{t('notFound.title')}</h1>
      <Button as={Link} to="/" className="hover:no-underline">{t('notFound.home')}</Button>
    </section>
  )
}
