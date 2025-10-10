import { Routes, Route, useLocation } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { useI18n } from '../i18n.jsx'
import Navbar from '@shared/layout/Navbar.jsx'
import { RequireAuth } from '@shared/context/auth/AuthProvider.jsx'
import { AnimatedHeight } from '@shared/ui/AnimatedHeight.jsx'

// Route-based code splitting
const Home = lazy(() => import('../pages/Home.jsx'))
const Values = lazy(() => import('../pages/Values.jsx'))
const ValueDetail = lazy(() => import('../pages/ValueDetail.jsx'))
const Projects = lazy(() => import('../pages/Projects.jsx'))
const ProjectDetail = lazy(() => import('../pages/ProjectDetail.jsx'))
const Activities = lazy(() => import('../pages/Activities.jsx'))
const Tests = lazy(() => import('@features/tests/pages/TestsPage.jsx'))
const About = lazy(() => import('../pages/About.jsx'))
const NotFound = lazy(() => import('../pages/NotFound.jsx'))
const Login = lazy(() => import('../pages/Login.jsx'))
const Register = lazy(() => import('../pages/Register.jsx'))
const Certificate = lazy(() => import('../pages/Certificate.jsx'))

function App() {
  const { t } = useI18n()
  const location = useLocation()
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main" className="flex-1 container-px max-w-6xl mx-auto py-8" role="main">
        <AnimatedHeight key={location.pathname}>
          <Suspense fallback={<div className="animate-pulse text-slate-500">{t('common.loading')}</div>}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/values" element={<Values />} />
              <Route path="/values/:slug" element={<ValueDetail />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:slug" element={<ProjectDetail />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/tests" element={<Tests />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/certificate" element={<RequireAuth fallback={<Login />}><Certificate /></RequireAuth>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AnimatedHeight>
      </main>
      <footer className="border-t bg-white">
        <div className="container-px max-w-6xl mx-auto py-6 text-sm text-slate-600">© {new Date().getFullYear()} AdalAzamat</div>
      </footer>
    </div>
  )
}

export default App
