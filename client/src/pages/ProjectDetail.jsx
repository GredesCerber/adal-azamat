import { useParams, Link } from 'react-router-dom'
import { projects } from './ProjectsData'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projects.find(p => p.slug === slug)

  if (!project) {
    return (
      <WideAuraShell maxInner="max-w-xl" title="Проект не найден">
        <div className="flex flex-col items-center gap-6">
          <Link to="/projects" className="inline-flex items-center justify-center h-12 px-6 rounded-2xl bg-emerald-600 text-white text-sm font-medium shadow hover:bg-emerald-700 transition">
            Назад к проектам
          </Link>
        </div>
      </WideAuraShell>
    )
  }

  return (
    <WideAuraShell maxInner="max-w-4xl">
      <div className="relative">
        {/* Заголовок + кнопка закрытия */}
        <div className="relative mb-14 pt-2">
          <h1 className="h1 text-center text-gradient pr-16">{project.title}</h1>
          <Link
            to="/projects"
            className="group absolute top-1 right-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-600 text-white shadow hover:bg-emerald-700 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-label="Назад к проектам"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </Link>
        </div>
        <div className="space-y-10">
          <PrimaryHighlightBlock>
            <SectionTitle>Цель</SectionTitle>
            <p className="leading-relaxed text-slate-700">{project.details.goal}</p>
          </PrimaryHighlightBlock>
          <DetailList title="Задачи" items={project.details.tasks} />
          <DetailList title="Основные мероприятия" items={project.details.events} />
          {project.details.results && <DetailList title="Ожидаемые результаты" items={project.details.results} />}
          {project.details.recommendations && <DetailList title="Рекомендации по реализации" items={project.details.recommendations} />}
          {project.details.resources && (
            <DetailList
              title="Ресурсы и ссылки"
              items={project.details.resources.map(r => (<a key={r} href={r} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline break-all">{r}</a>))}
            />
          )}
          {project.details.quotes && (
            <DetailList
              title="Цитаты"
              items={project.details.quotes.map(q => (<span key={q} className="italic">{q}</span>))}
            />
          )}
          {project.details.extra && (
            <DetailBlock title="Дополнительно">
              <p>{project.details.extra}</p>
            </DetailBlock>
          )}
          <div className="pt-2">
            <Link to="/projects" className="inline-flex items-center justify-center h-12 px-6 rounded-2xl bg-emerald-600 text-white text-sm font-medium shadow hover:bg-emerald-700 transition">Назад к проектам</Link>
          </div>
        </div>
      </div>
    </WideAuraShell>
  )
}

function SectionTitle({ children }) {
  return <h3 className="text-xl font-semibold text-emerald-800 mb-5 tracking-tight">{children}</h3>
}

function DetailBlock({ title, children }) {
  return (
    <div className="relative rounded-[2.25rem] ring-1 ring-emerald-100/60 overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-white via-emerald-50/40 to-white" />
      <div className="relative p-8 md:p-10">
        <SectionTitle>{title}</SectionTitle>
        <div className="prose prose-slate max-w-none prose-p:leading-relaxed">{children}</div>
      </div>
    </div>
  )
}

function PrimaryHighlightBlock({ children }) {
  return (
    <div className="relative rounded-[2.5rem] ring-1 ring-emerald-200 shadow-[0_4px_18px_-6px_rgba(16,94,70,0.20),0_1px_4px_-2px_rgba(16,94,70,0.12)] overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-emerald-50/60 via-white to-white" />
      <div className="relative p-10 md:p-12">
        {children}
      </div>
    </div>
  )
}

function DetailList({ title, items }) {
  const content = Array.isArray(items) ? items : [items]
  return (
    <div className="relative rounded-[2rem] ring-1 ring-emerald-100/60 overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-white via-emerald-50/40 to-white" />
      <div className="relative p-8 md:p-10">
        <SectionTitle>{title}</SectionTitle>
        <ul className="space-y-3 text-slate-700 leading-relaxed list-disc pl-5 marker:text-emerald-500">
          {content.map((c, i) => (
            <li key={i} className="pl-1">{c}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
