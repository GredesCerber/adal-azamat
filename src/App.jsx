import { Routes, Route } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import Navbar from './components/Navbar.jsx'

// Route-based code splitting
const Home = lazy(() => import('./pages/Home.jsx'))
const Values = lazy(() => import('./pages/Values.jsx'))
const Goals = lazy(() => import('./pages/Goals.jsx'))
const Activities = lazy(() => import('./pages/Activities.jsx'))
const Tests = lazy(() => import('./pages/Tests.jsx'))
const About = lazy(() => import('./pages/About.jsx'))

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container-px max-w-6xl mx-auto py-8">
        <Suspense
          fallback={
            <div className="animate-pulse text-slate-500">Загрузка…</div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/values" element={<Values />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/about" element={<About />} />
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
