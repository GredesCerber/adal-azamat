import { useCallback, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Главная' },
  { to: '/values', label: 'Ценности' },
  { to: '/goals', label: 'Цели' },
  { to: '/activities', label: 'Интерактивные задания' },
  { to: '/tests', label: 'Тесты' },
  { to: '/about', label: 'О проекте' },
]

export default function Navbar() {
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
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold text-brand-green">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-green"></span>
            AdalAzamat
          </Link>
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} onMouseEnter={() => handlePrefetch(item.to)} onFocus={() => handlePrefetch(item.to)} onClick={() => setOpen(false)}>
                {item.label}
              </NavLink>
            ))}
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
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </nav>
    </header>
  )
}
