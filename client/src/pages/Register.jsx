import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { Button } from '@shared/ui/Button.jsx'
import { Field } from '@shared/ui/Field.jsx'
import { useI18n } from '../i18n.jsx'

export default function Register() {
  const { t } = useI18n()
  const { register, registering } = useAuth()
  const [form, setForm] = useState({ lastName: '', firstName: '', patronymic: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const navigate = useNavigate()
  const set = (name) => (value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined, form: undefined }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const found = {}
    for (const name of ['lastName', 'firstName', 'email', 'password']) if (!form[name].trim()) found[name] = 'errors.required'
    if (!found.email && !form.email.includes('@')) found.email = 'errors.EMAIL_FORMAT'
    if (!found.password && (form.password.length < 6 || form.password.length > 128)) found.password = 'errors.PASSWORD_LENGTH'
    setErrors(found)
    if (Object.keys(found).length) {
      const order = ['lastName', 'firstName', 'patronymic', 'email', 'password']
      e.target.querySelectorAll('input')[order.findIndex((name) => found[name])]?.focus()
      return
    }
    const { email, password, ...name } = form
    const res = await register(email.trim().toLowerCase(), password, name)
    if (!res.ok) setErrors({ form: res.errorKey })
    else navigate('/')
  }

  const field = (name, props) => (
    <Field label={t(`auth.${name}`)} value={form[name]} onChange={set(name)} error={errors[name] && t(errors[name])} {...props} />
  )

  return (
    <section className="max-w-md mx-auto card card-pad">
      <h1 className="text-2xl font-semibold mb-4">{t('auth.registerTitle')}</h1>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {field('lastName', { autoComplete: 'family-name' })}
        {field('firstName', { autoComplete: 'given-name' })}
        {field('patronymic', { autoComplete: 'additional-name' })}
        {field('email', { type: 'email', autoComplete: 'email' })}
        {field('password', { type: 'password', autoComplete: 'new-password', hint: t('auth.passwordHint') })}
        {errors.form && <p role="alert" className="field-error">{t(errors.form)}</p>}
        <Button type="submit" disabled={registering} className="w-full">{t('auth.register')}</Button>
      </form>
      <p className="mt-4 text-sm">
        {t('auth.haveAccount')} <Link to="/login" className="underline">{t('auth.login')}</Link>
      </p>
    </section>
  )
}
