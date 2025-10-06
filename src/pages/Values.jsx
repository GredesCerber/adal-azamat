import { useI18n } from '../i18n.jsx'
import { Link } from 'react-router-dom'
import { VALUES } from '../data/values.js'
import { useEffect } from 'react'
// Using relative import for WideAuraShell because alias resolution for layout stub was failing in Vitest environment
import WideAuraShell from '../components/WideAuraShell.jsx'
import { FadeIn } from '../components/ui/FadeIn.jsx'
import { Sparkline } from '../components/ui/Sparkline.jsx'

export default function Values() {
  const { t, lang } = useI18n()
  // We deliberately keep Values page free of test logic; only navigation & descriptions.
  useEffect(() => { try { /* legacy: progress lastPath tracking may remain optional */ window.dispatchEvent(new CustomEvent('values:visit')) } catch {} }, [])
  // Helper to gracefully fallback if i18n key not defined
  const tr = (key, fallback) => {
    const val = t(key)
    return val === key ? fallback : val
  }
  // Static informational page – no test/attempt stats here.
  return (
  <WideAuraShell title={tr('values.title', 'Ценности')} maxInner="max-w-5xl" topGap="tight">
      <p className="text-sm md:text-base text-slate-600 mb-10 leading-relaxed max-w-3xl mx-auto">
        {tr('values.intro', 'На этой странице представлены ключевые ценности с кратким описанием. Выберите любую, чтобы открыть подробности, примеры и расширенное объяснение.')}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
        {VALUES.map((v, idx) => (
          <FadeIn
            as={Link}
            index={idx}
            key={v.slug}
            to={`/values/${v.slug}`}
            className="group relative flex flex-col p-6 rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/60 hover:ring-emerald-300 hover:shadow-md transition duration-300"
            style={{ minHeight: '150px' }}
          >
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-50/40 to-blue-50/30 opacity-0 group-hover:opacity-100 transition duration-300" />
            <div className="relative z-10 flex-1 flex flex-col w-full">
              <h3 className="text-base md:text-lg font-semibold text-emerald-800 group-hover:text-emerald-700 transition-colors leading-snug mb-3 text-center">
                {v.title[lang]}
              </h3>
              <p className="text-xs text-slate-600 leading-snug line-clamp-5 md:line-clamp-4 text-center">
                {v.summary[lang]}
              </p>
              <div className="mt-auto pt-4 flex justify-center">
                <span className="text-[11px] font-medium text-emerald-700 group-hover:underline">
                  {tr('values.readMore', 'Подробнее →')}
                </span>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>
    </WideAuraShell>
  )
}
