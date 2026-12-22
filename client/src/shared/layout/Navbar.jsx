import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useI18n } from '../../i18n.jsx'
import LanguageSwitch from '@shared/ui/LanguageSwitch.jsx'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'

const navItems = [
	{ to: '/', key: 'nav.home' },
	{ to: '/values', key: 'nav.values' },
	{ to: '/projects', key: 'nav.projects' },
	{ to: '/activities', key: 'nav.activities' },
	{ to: '/tests', key: 'nav.tests' },
	{ to: '/about', key: 'nav.about' },
]

export default function Navbar() {
	const { t } = useI18n()
	const { user, logout } = useAuth()
	const [open, setOpen] = useState(false)

	const linkClass = ({ isActive }) =>
		`flex items-center min-h-[44px] whitespace-nowrap px-3 rounded-md text-sm font-medium hover:no-underline ${
			isActive ? 'text-white bg-emerald-700' : 'text-emerald-900 bg-emerald-50 hover:bg-emerald-100'
		}`

	const fullName = user
		? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') || user.fullName || user.email
		: ''

	// Escape closes the mobile menu
	useEffect(() => {
		if (!open) return undefined
		const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [open])

	// Prefetch route chunks on hover to speed up navigation
	const prefetchMap = useMemo(() => ({
		'/': () => import('../../pages/Home.jsx'),
		'/values': () => import('../../pages/Values.jsx'),
		'/projects': () => import('../../pages/Projects.jsx'),
		'/activities': () => import('../../pages/Activities.jsx'),
		'/tests': () => import('../../features/tests/pages/TestsPage.jsx'),
		'/about': () => import('../../pages/About.jsx'),
		'/login': () => import('../../pages/Login.jsx'),
		'/register': () => import('../../pages/Register.jsx'),
		'/certificate': () => import('../../pages/Certificate.jsx'),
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

	const links = [...navItems, { to: '/certificate', key: 'nav.certificate' }].map((item) => (
		<NavLink
			key={item.to}
			to={item.to}
			end={item.to === '/'}
			className={linkClass}
			onMouseEnter={() => handlePrefetch(item.to)}
			onFocus={() => handlePrefetch(item.to)}
			onClick={() => setOpen(false)}
		>
			{t(item.key)}
		</NavLink>
	))

	const account = !user ? (
		<>
			<NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>{t('nav.login')}</NavLink>
			<NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>{t('nav.register')}</NavLink>
		</>
	) : (
		<>
			<span className="text-sm text-slate-700 truncate max-w-[24ch]" title={fullName}>{fullName}</span>
			<button type="button" onClick={logout} className="min-h-[44px] px-3 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-100">
				{t('auth.logout')}
			</button>
		</>
	)

	// Two rows on wide screens: all seven links never fit next to the language and account controls.
	return (
		<header className="bg-white border-b lg:sticky lg:top-0 z-50">
			<nav className="container-px max-w-6xl mx-auto" aria-label={t('common.mainNav')}>
				<div className="flex min-h-[64px] items-center gap-3">
					<Link to="/" className="flex min-h-[44px] items-center gap-2 font-semibold hover:no-underline mr-auto" onClick={() => setOpen(false)}>
						<img src="/favicon.svg" alt="" className="h-5 w-5" />
						<span className="text-brand-green">{t('common.brand')}</span>
					</Link>
					<div className="hidden lg:flex items-center gap-2 min-w-0">{account}</div>
					<LanguageSwitch />
					<button
						type="button"
						className="lg:hidden inline-flex items-center justify-center h-11 w-11 rounded-md text-slate-700 hover:bg-slate-100"
						onClick={() => setOpen((v) => !v)}
						aria-label={open ? t('common.closeMenu') : t('common.openMenu')}
						aria-expanded={open}
					>
						<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
							<path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
						</svg>
					</button>
				</div>
				<div className="hidden lg:flex flex-wrap gap-2 pb-2">{links}</div>
				{open && (
					<div className="lg:hidden flex flex-col gap-1 pb-3">
						{links}
						<div className="mt-2 flex flex-wrap items-center gap-2 border-t pt-2">{account}</div>
					</div>
				)}
			</nav>
		</header>
	)
}
