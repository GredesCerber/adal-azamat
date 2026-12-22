import { useParams, Link } from 'react-router-dom'
import { projects } from '../data/projects.js'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { useI18n } from '../i18n.jsx'

export default function ProjectDetail() {
  const { t, lang } = useI18n()
  const { slug } = useParams()
  const project = projects.find((p) => p.slug === slug)
  const back = <Link to="/projects" className="btn btn-primary btn-lg hover:no-underline">{t('projects.back')}</Link>

  if (!project) {
    return (
      <WideAuraShell maxInner="max-w-xl" title={t('projects.notFound')} topGap="tight">
        <div className="flex justify-center">{back}</div>
      </WideAuraShell>
    )
  }
  const text = project[lang]

  return (
    <WideAuraShell maxInner="max-w-4xl" topGap="tight">
      <h1 className="h1 mb-8 text-center text-gradient">{text.title}</h1>
      <div className="space-y-6">
        <PrimaryHighlightBlock>
          <SectionTitle>{t('projects.goal')}</SectionTitle>
          <p className="leading-relaxed text-slate-700">{text.goal}</p>
        </PrimaryHighlightBlock>
        {['tasks', 'events', 'results', 'recommendations'].map((part) => (
          <DetailList key={part} title={t(`projects.${part}`)} items={text[part]} />
        ))}
        <DetailList
          title={t('projects.resources')}
          items={project.resources.map((r) => (<a key={r} href={r} target="_blank" rel="noopener noreferrer" className="underline break-all">{r}</a>))}
        />
        <DetailList title={t('projects.quotes')} items={text.quotes} />
        <DetailBlock title={t('projects.extra')}>
          <p>{text.extra}</p>
        </DetailBlock>
        <div>{back}</div>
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
      <div className="relative p-4 md:p-8">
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
      <div className="relative p-4 md:p-8 md:p-12">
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
      <div className="relative p-4 md:p-8">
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
