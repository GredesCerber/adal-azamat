import { Link } from 'react-router-dom'
import { projects } from '../data/projects.js'
import './Projects.css'
import { FadeIn } from '@shared/ui/FadeIn.jsx'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { useI18n } from '../i18n.jsx'

export default function Projects() {
  const { t, lang } = useI18n()

  return (
    <WideAuraShell title={t('projects.title')} maxInner="max-w-5xl" topGap="tight">
      <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, idx) => (
          <FadeIn
            as={Link}
            key={p.slug}
            index={idx}
            to={`/projects/${p.slug}`}
            className="flex flex-col rounded-3xl bg-white ring-1 ring-slate-200 shadow-sm hover:ring-emerald-500 hover:no-underline p-5"
          >
            <h2 className="mb-3 text-lg font-semibold text-emerald-800 leading-snug">{p[lang].title}</h2>
            <p className="flex-1 text-sm text-slate-600 leading-relaxed">{p[lang].short}</p>
            <span className="mt-4 text-sm font-medium text-emerald-800 underline">{t('projects.more')}</span>
          </FadeIn>
        ))}
      </div>
    </WideAuraShell>
  )
}
