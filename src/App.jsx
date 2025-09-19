import { Routes, Route } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { useI18n } from './i18n.jsx'
import Navbar from './components/Navbar.jsx'

// Route-based code splitting
const Home = lazy(() => import('./pages/Home.jsx'))
const Values = lazy(() => import('./pages/Values.jsx'))
const ValueDetail = lazy(() => import('./pages/ValueDetail.jsx'))
const Goals = lazy(() => import('./pages/Goals.jsx'))
const Activities = lazy(() => import('./pages/Activities.jsx'))
const Tests = lazy(() => import('./pages/Tests.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

function App() {
  const { t } = useI18n()
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main" className="flex-1 container-px max-w-6xl mx-auto py-8" role="main">
        <Suspense
          fallback={
            <div className="animate-pulse text-slate-500">{t('common.loading')}</div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/values" element={<Values />} />
            <Route path="/values/:slug" element={<ValueDetail />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="border-t bg-white">
        <div className="container-px max-w-6xl mx-auto py-6 text-sm text-slate-600">
          © {new Date().getFullYear()} AdalAzamat
        </div>
      </footer>
    </div>
  )
}

export default App
