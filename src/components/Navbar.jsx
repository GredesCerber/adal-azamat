import { useCallback, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useI18n } from '../i18n.jsx'
import { useAuth } from '../auth.jsx'

const navItems = [
  { to: '/', key: 'nav.home' },
  { to: '/values', key: 'nav.values' },
  { to: '/goals', key: 'nav.goals' },
  { to: '/activities', key: 'nav.activities' },
  { to: '/tests', key: 'nav.tests' },
  { to: '/about', key: 'nav.about' },
]

export default function Navbar() {
  const { t, lang, setLang } = useI18n()
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const linkClass = ({ isActive }) =>
    `block px-3 py-2 rounded-md text-sm font-medium ${
      isActive ? 'text-white bg-red-600' : 'text-slate-700 hover:text-white hover:bg-red-700'
    }`

  // Prefetch route chunks on hover to speed up navigation
  const prefetchMap = useMemo(() => ({
    '/': () => import('../pages/Home.jsx'),
    '/values': () => import('../pages/Values.jsx'),
    '/goals': () => import('../pages/Goals.jsx'),
    '/activities': () => import('../pages/Activities.jsx'),
    '/tests': () => import('../pages/Tests.jsx'),
    '/about': () => import('../pages/About.jsx'),
    '/login': () => import('../pages/Login.jsx'),
    '/register': () => import('../pages/Register.jsx'),
    '/certificate': () => import('../pages/Certificate.jsx'),
  }), [])

  const handlePrefetch = useCallback((to) => {
    const loader = prefetchMap[to]
    if (loader) {
      // Fire and forget
      loader()
    }
  }, [prefetchMap])

  return (
    <header className="bg-white border-b sticky top-0 z-50">
      <nav className="container-px max-w-6xl mx-auto">
        <div className="flex flex-wrap gap-2 md:gap-4 min-h-16 items-center justify-between py-2">
          <Link to="/" className="flex items-center gap-2 font-semibold text-brand-green">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-green"></span>
            {t('common.brand')}
          </Link>
          <div className="hidden md:flex items-center gap-1 flex-wrap">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} onMouseEnter={() => handlePrefetch(item.to)} onFocus={() => handlePrefetch(item.to)} onClick={() => setOpen(false)}>
                {t(item.key)}
              </NavLink>
            ))}
            <NavLink to="/certificate" className={linkClass} onMouseEnter={() => handlePrefetch('/about')} onClick={() => setOpen(false)}>
              {t('nav.certificate')}
            </NavLink>
            {!user ? (
              <>
                <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.login')}
                </NavLink>
                <NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.register')}
                </NavLink>
              </>
            ) : (
              <div className="flex items-center gap-2 ml-2">
                <span className="text-sm text-slate-700">{(user.lastName || user.firstName || user.patronymic) ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}</span>
                <button onClick={logout} className="px-3 py-2 rounded-md text-sm font-medium text-slate-700 hover:text-white hover:bg-slate-800">{t('auth.logout')}</button>
              </div>
            )}
            <div className="ml-2 inline-flex rounded-md border shrink-0">
              <button
                type="button"
                className={`px-2 py-1 text-sm ${lang === 'ru' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
              >
                RU
              </button>
              <button
                type="button"
                className={`px-2 py-1 text-sm border-l ${lang === 'kk' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setLang('kk')}
                aria-pressed={lang === 'kk'}
              >
                KK
              </button>
            </div>
          </div>
          <button
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-slate-700 hover:bg-slate-100"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
        </div>
        {open && (
          <div className="md:hidden pb-3">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} onMouseEnter={() => handlePrefetch(item.to)} onFocus={() => handlePrefetch(item.to)} onClick={() => setOpen(false)}>
                {t(item.key)}
              </NavLink>
            ))}
            <NavLink to="/certificate" className={linkClass} onClick={() => setOpen(false)}>
              {t('nav.certificate')}
            </NavLink>
            {!user ? (
              <>
                <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.login')}
                </NavLink>
                <NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.register')}
                </NavLink>
              </>
            ) : (
              <button onClick={logout} className={linkClass}>{t('auth.logout')}</button>
            )}
            <div className="mt-2 inline-flex rounded-md border">
              <button
                type="button"
                className={`px-2 py-1 text-sm ${lang === 'ru' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
              >
                RU
              </button>
              <button
                type="button"
                className={`px-2 py-1 text-sm border-l ${lang === 'kk' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setLang('kk')}
                aria-pressed={lang === 'kk'}
              >
                KK
              </button>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
