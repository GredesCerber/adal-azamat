import { useI18n } from '../i18n.jsx'
import { Link } from 'react-router-dom'
import { VALUES } from '../data/values.js'
import { useEffect } from 'react'
import { useProgress } from '../progress.jsx'
import WideAuraShell from '../components/WideAuraShell.jsx'
import { FadeIn } from '../components/ui/FadeIn.jsx'

export default function Values() {
  const { t, lang } = useI18n()
  const { setLastPath } = useProgress()
  useEffect(() => { setLastPath('/values') }, [setLastPath])
  return (
  <WideAuraShell title={t('values.title')} maxInner="max-w-5xl" topGap="tight">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-12">
        {VALUES.map((v, idx) => (
          <FadeIn
            as={Link}
            index={idx}
            key={v.slug}
            to={`/values/${v.slug}`}
            className="group relative flex items-center justify-center p-8 rounded-[2rem] bg-white shadow-sm ring-1 ring-slate-200/60 hover:ring-emerald-300 hover:shadow-md transition duration-300"
            style={{ minHeight: '120px' }}
          >
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-br from-emerald-50/40 to-blue-50/30 opacity-0 group-hover:opacity-100 transition duration-300" />
            <h3 className="relative z-10 text-lg md:text-xl font-semibold text-emerald-800 group-hover:text-emerald-700 transition-colors text-center w-full leading-snug">
              {v.title[lang]}
            </h3>
          </FadeIn>
        ))}
      </div>
    </WideAuraShell>
  )
}
