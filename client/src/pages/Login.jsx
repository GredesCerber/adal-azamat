import { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { useI18n } from '../i18n.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'

export default function Login() {
  const { t } = useI18n()
  const { login, loggingIn } = useAuth()
  const { progress } = useProgress()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state && location.state.from) || progress.lastPath || '/'

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await login(email, password)
    if (!res.ok) {
      setError(res.error || 'Ошибка')
    } else {
      navigate(from)
    }
  }

  return (
    <section className="max-w-md mx-auto">
      <h2 className="text-2xl font-semibold mb-4">{t('auth.loginTitle')}</h2>
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">{t('auth.password')}</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button disabled={loggingIn} className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60">
          {t('auth.login')}
        </button>
      </form>
      <p className="mt-3 text-sm">
        {t('auth.noAccount')} <Link to="/register" className="text-red-700 hover:underline">{t('auth.register')}</Link>
      </p>
    </section>
  )
}
