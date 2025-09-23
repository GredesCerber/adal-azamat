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
  const [emailSuggestion, setEmailSuggestion] = useState('')
  const navigate = useNavigate()

  const allowedDomains = useMemo(() => ['gmail.com', 'mail.ru'], [])

  function normalizeEmail(e) {
    return e.trim().toLowerCase()
  }

  function getSuggestionForDomain(domain) {
    const candidates = ['gmail.com', 'mail.ru']
    const typos = ['gmal.com', 'gmai.com', 'gmial.com', 'gmail.con', 'gmail.co', 'gmail.ru', 'gimail.com', 'gnail.com', 'mailru', 'mail.com']
    // Common corrections
    if (domain === 'gmail' || domain === 'gmail.ru') return 'gmail.com'
    if (domain === 'mail' || domain === 'mailru' || domain === 'mail.com') return 'mail.ru'
    if (typos.includes(domain)) {
      if (domain.includes('g')) return 'gmail.com'
      return 'mail.ru'
    }
    // Levenshtein distance 1-2 quick check
    const dist = (a, b) => {
      const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
      for (let i = 0; i <= a.length; i++) dp[i][0] = i
      for (let j = 0; j <= b.length; j++) dp[0][j] = j
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          const cost = a[i - 1] === b[j - 1] ? 0 : 1
          dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
        }
      }
      return dp[a.length][b.length]
    }
    let best = null
    let bestScore = 3
    for (const c of candidates) {
      const d = dist(domain, c)
      if (d < bestScore) { bestScore = d; best = c }
    }
    if (best && bestScore <= 2) return best
    return ''
  }

  function validateEmail(current) {
    const e = normalizeEmail(current)
    const basic = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
    if (!basic) {
      setEmailError('Введите корректный email')
      setEmailSuggestion('')
      return false
    }
    const [, domain] = e.split('@')
    if (allowedDomains.includes(domain)) {
      setEmailError('')
      setEmailSuggestion('')
      return true
    }
    const suggestion = getSuggestionForDomain(domain)
    if (suggestion) {
      setEmailError('Проверьте домен email')
      const [local] = e.split('@')
      setEmailSuggestion(`${local}@${suggestion}`)
    } else {
      setEmailError('Разрешены домены: gmail.com или mail.ru')
      setEmailSuggestion('')
    }
    return false
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const ok = validateEmail(email)
    if (!ok) {
      // Автоисправление, если есть явная подсказка
      if (emailSuggestion) {
        const resAuto = await register('', emailSuggestion, password, { firstName, lastName, patronymic })
        if (!resAuto.ok) setError(resAuto.error || 'Error')
        else navigate('/');
        return
      }
      return
    }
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
            onChange={(e) => { setEmail(e.target.value); if (emailError || emailSuggestion) { setEmailError(''); setEmailSuggestion('') } }}
            onBlur={() => validateEmail(email)}
            className={`mt-1 w-full border rounded-md p-2 ${emailError ? 'border-red-500' : ''}`}
          />
          {emailError && <div className="mt-1 text-red-600 text-sm">{emailError}</div>}
          {emailSuggestion && (
            <div className="mt-1 text-sm">
              Возможно вы имели в виду: <button type="button" className="underline text-blue-700" onClick={() => { setEmail(emailSuggestion); setEmailError(''); setEmailSuggestion('') }}>{emailSuggestion}</button>
            </div>
          )}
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
