import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useI18n } from '../i18n.jsx'

export default function Register() {
  const { t } = useI18n()
  const { register, registering } = useAuth()
  const [lastName, setLastName] = useState('')
  const [firstName, setFirstName] = useState('')
  const [patronymic, setPatronymic] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [emailError, setEmailError] = useState('')
  const navigate = useNavigate()

  function normalizeEmail(e) {
    return e.trim().toLowerCase()
  }
  function validateEmail(current) {
    const e = normalizeEmail(current)
    // Relaxed syntax check: non-space local@domain.tld (tld length >=2)
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(e)
    if (!ok) {
      setEmailError('Введите корректный email')
      return false
    }
    setEmailError('')
    return true
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const ok = validateEmail(email)
    if (!ok) return
    const res = await register('', normalizeEmail(email), password, { firstName, lastName, patronymic })
    if (!res.ok) setError(res.error || 'Error')
    else navigate('/')
  }

  return (
    <section className="max-w-md mx-auto">
      <h2 className="text-2xl font-semibold mb-4">{t('auth.registerTitle')}</h2>
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium">{t('auth.lastName')}</label>
            <input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('auth.firstName')}</label>
            <input type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium">{t('auth.patronymic')}</label>
            <input type="text" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError('') }}
            onBlur={() => validateEmail(email)}
            className={`mt-1 w-full border rounded-md p-2 ${emailError ? 'border-red-500' : ''}`}
            placeholder="user+tag@sub.domain.example"
          />
          {emailError && <div className="mt-1 text-red-600 text-sm">{emailError}</div>}
        </div>
        <div>
          <label className="block text-sm font-medium">{t('auth.password')}</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full border rounded-md p-2" />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button disabled={registering} className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60">
          {t('auth.register')}
        </button>
      </form>
      <p className="mt-3 text-sm">
        {t('auth.haveAccount')} <Link to="/login" className="text-red-700 hover:underline">{t('auth.login')}</Link>
      </p>
    </section>
  )
}
