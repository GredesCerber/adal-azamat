import { useNavigate } from 'react-router-dom'
import { projects } from './ProjectsData'
import './Projects.css'

// Новый стиль страницы проектов унифицирован с Values / ValueDetail
// Убраны старые контейнерные классы в пользу Tailwind утилит и общей геометрии.
import WideAuraShell from '../components/WideAuraShell.jsx'

// Фильтры удалены — просто список проектов.

export default function Projects() {
  const navigate = useNavigate()
  const visible = projects

  return (
    <WideAuraShell title="Проекты" maxInner="max-w-6xl">
      {/* Сетка без фильтров */}
      {/* Сетка карточек */}
  <div className="grid gap-10 md:gap-12 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p, idx) => (
          <div
            key={p.slug}
            onClick={() => navigate(`/projects/${p.slug}`)}
            style={{
              animationDelay: (idx * 70)+'ms'
            }}
            className="animate-fadeInUp opacity-0 will-change-transform group relative cursor-pointer rounded-[1.9rem] bg-white/90 ring-1 ring-slate-200/60 shadow-sm hover:ring-emerald-300 hover:shadow-md transition duration-300 p-7 flex flex-col"
          >
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[1.9rem] bg-gradient-to-br from-emerald-50/40 to-blue-50/30 opacity-0 group-hover:opacity-100 transition duration-300" />
            <div className="mb-4 flex items-start justify-between gap-3 relative z-10">
              <h3 className="text-lg md:text-xl font-semibold text-emerald-800 group-hover:text-emerald-700 transition-colors leading-snug">
                {p.title}
              </h3>
            </div>
            <p className="relative z-10 text-slate-600 text-sm md:text-base leading-relaxed flex-1">
              {p.short}
            </p>
            {/* Теги удалены */}
            <div className="relative z-10 mt-6 flex items-center text-emerald-700 font-medium text-sm tracking-wide">
              <span className="mr-1">Подробнее</span>
              <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </div>
            {/* overlay теперь под контентом, текст всегда читабелен */}
          </div>
        ))}
        {/* Состояние пустоты не требуется */}
      </div>
      <style>{`
        @keyframes fadeInUp {from{opacity:0;transform:translateY(18px) scale(.98)} to {opacity:1;transform:translateY(0) scale(1)}}
        .animate-fadeInUp {animation: fadeInUp .5s cubic-bezier(.22,.8,.32,1) forwards}
      `}</style>
    </WideAuraShell>
  )
}
