import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Home from './pages/Home.jsx'
import Values from './pages/Values.jsx'
import Goals from './pages/Goals.jsx'
import Activities from './pages/Activities.jsx'
import Tests from './pages/Tests.jsx'
import About from './pages/About.jsx'

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container-px max-w-6xl mx-auto py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/values" element={<Values />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/about" element={<About />} />
        </Routes>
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
