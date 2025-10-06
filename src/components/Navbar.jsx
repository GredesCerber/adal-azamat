import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useI18n } from '../i18n.jsx'
import { useAuth } from '../auth.jsx'

const navItems = [
  { to: '/', key: 'nav.home' },
  { to: '/values', key: 'nav.values' },
  { to: '/projects', key: 'nav.projects' },
  { to: '/activities', key: 'nav.activities' },
  { to: '/tests', key: 'nav.tests' },
  { to: '/about', key: 'nav.about' },
]

export default function Navbar() {
  const { t, lang, setLang } = useI18n()
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const isKK = lang === 'kk'

  const linkClass = ({ isActive }) =>
    `block whitespace-nowrap px-2 ${isKK ? 'md:px-2.5' : 'md:px-3'} py-1.5 md:py-2 rounded-md ${isKK ? 'text-[12.5px] md:text-sm' : 'text-sm'} font-medium tracking-tight no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-500 transition-colors duration-200 ${
      isActive
        ? 'text-white bg-emerald-600 shadow-md'
        : 'text-emerald-900 bg-emerald-100 hover:bg-emerald-500 hover:text-white hover:shadow-lg'
    }`

  // Prefetch route chunks on hover to speed up navigation
  const prefetchMap = useMemo(() => ({
    '/': () => import('../pages/Home.jsx'),
    '/values': () => import('../pages/Values.jsx'),
    '/projects': () => import('../pages/Projects.jsx'),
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

  // Idle warm-up: after mount, prefetch secondary routes with low priority
  useEffect(() => {
    const warmList = ['/login', '/register', '/certificate']
    const run = () => {
      warmList.forEach((p, i) => {
        setTimeout(() => {
          const loader = prefetchMap[p]
          if (loader) loader()
        }, 300 * i)
      })
    }
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(run, { timeout: 3000 })
    } else {
      setTimeout(run, 1500)
    }
  }, [prefetchMap])

  return (
    <header className="bg-white border-b sticky top-0 z-50">
      <nav className="container-px max-w-7xl mx-auto" role="navigation" aria-label="Main">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Left: brand */}
          <Link to="/" className="flex items-center gap-2 font-semibold text-slate-900 hover:no-underline shrink-0" onClick={() => setOpen(false)}>
            <img src="/favicon.svg" alt="" className="h-5 w-5" aria-hidden="true" />
            <span className="text-brand-green">{t('common.brand')}</span>
          </Link>

          {/* Center: nav links (desktop) */}
          <div className={`hidden md:flex items-center ${isKK ? 'gap-1.5' : 'gap-2'} md:flex-1 md:justify-center overflow-x-auto scrollbar-none min-w-0`}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={linkClass}
                onMouseEnter={() => handlePrefetch(item.to)}
                onFocus={() => handlePrefetch(item.to)}
                onClick={() => setOpen(false)}
              >
                <span title={t(item.key)}>{t(item.key)}</span>
              </NavLink>
            ))}
          </div>

          {/* Right: language + auth (desktop) */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <NavLink
              to="/certificate"
              className={({ isActive }) => `${isActive ? 'bg-emerald-600 text-white shadow-md' : 'text-emerald-900 bg-emerald-100 hover:bg-emerald-500 hover:text-white hover:shadow-lg'} whitespace-nowrap px-2 ${isKK ? 'md:px-2.5' : 'md:px-3'} py-1.5 md:py-2 rounded-md text-sm font-medium transition-colors duration-200`}
              onMouseEnter={() => handlePrefetch('/certificate')}
              onFocus={() => handlePrefetch('/certificate')}
              onClick={() => setOpen(false)}
            >
              {t('nav.certificate')}
            </NavLink>
            <div className="inline-flex rounded-md border">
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
                KZ
              </button>
            </div>
            {!user ? (
              <div className="flex items-center gap-1">
                <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.login')}
                </NavLink>
                <NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>
                  {t('nav.register')}
                </NavLink>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-1">
                <span className="text-sm text-slate-700 truncate max-w-[20ch]" title={(user.lastName || user.firstName || user.patronymic) ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}>
                  {(user.lastName || user.firstName || user.patronymic) ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}
                </span>
                <button onClick={logout} className="px-3 py-2 rounded-md text-sm font-medium text-slate-700 hover:text-white hover:bg-slate-800">
                  {t('auth.logout')}
                </button>
              </div>
            )}
          </div>

          {/* Mobile: hamburger */}
          <button
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-slate-700 hover:bg-slate-100"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
        </div>

        {/* Mobile dropdown */}
        {open && (
          <div className="md:hidden pb-3">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  onMouseEnter={() => handlePrefetch(item.to)}
                  onFocus={() => handlePrefetch(item.to)}
                  onClick={() => setOpen(false)}
                >
                  <span title={t(item.key)}>{t(item.key)}</span>
                </NavLink>
              ))}
              <NavLink to="/certificate" className={linkClass} onClick={() => setOpen(false)}>
                {t('nav.certificate')}
              </NavLink>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-md border">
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
                  KZ
                </button>
              </div>
              {!user ? (
                <div className="flex items-center gap-1">
                  <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>
                    {t('nav.login')}
                  </NavLink>
                  <NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>
                    {t('nav.register')}
                  </NavLink>
                </div>
              ) : (
                <button onClick={logout} className={linkClass}>
                  {t('auth.logout')}
                </button>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
