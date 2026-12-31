import { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { Button } from '@shared/ui/Button.jsx'
import { Field } from '@shared/ui/Field.jsx'
import { useI18n } from '../i18n.jsx'

// `from`: the page that shows this form in its place
export default function Login({ from }) {
  const { t } = useI18n()
  const { login, loggingIn } = useAuth()
  const { progress } = useProgress()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const navigate = useNavigate()
  const location = useLocation()

  const onSubmit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!email.trim()) found.email = 'errors.required'
    else if (!email.includes('@')) found.email = 'errors.EMAIL_FORMAT'
    if (!password) found.password = 'errors.required'
    setErrors(found)
    if (Object.keys(found).length) {
      e.target.querySelectorAll('input')[found.email ? 0 : 1]?.focus()
      return
    }
    const res = await login(email, password)
    if (!res.ok) setErrors({ form: res.errorKey })
    // When another student was signed in, the last path is that student's.
    else navigate(location.state?.from || from || (!res.switched && progress.lastPath) || '/')
  }

  return (
    <section className="max-w-md mx-auto card card-pad">
      <h1 className="text-2xl font-semibold mb-4">{t('auth.loginTitle')}</h1>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label={t('auth.email')} type="email" autoComplete="email" value={email} onChange={setEmail} error={errors.email && t(errors.email)} />
        <Field label={t('auth.password')} type="password" autoComplete="current-password" value={password} onChange={setPassword} error={errors.password && t(errors.password)} />
        {errors.form && <p role="alert" className="field-error">{t(errors.form)}</p>}
        <Button type="submit" disabled={loggingIn} className="w-full">{t('auth.login')}</Button>
      </form>
      <p className="mt-4 text-sm">
        {t('auth.noAccount')} <Link to="/register" className="underline">{t('auth.register')}</Link>
      </p>
    </section>
  )
}
