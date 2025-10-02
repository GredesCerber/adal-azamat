import { useI18n } from '../i18n.jsx'
import { Link } from 'react-router-dom'
import { VALUES } from '../data/values.js'
import { useEffect } from 'react'
import { useProgress } from '../progress.jsx'

export default function Values() {
  const { t, lang } = useI18n()
  const { setLastPath } = useProgress()
  useEffect(() => { setLastPath('/values') }, [setLastPath])
  return (
    <section className="py-20 px-4">
      <div className="max-w-7xl mx-auto rounded-[3rem] md:rounded-[4rem] overflow-hidden shadow-elevate ring-1 ring-[var(--c-border)] bg-gradient-to-br from-emerald-50 via-white to-blue-50 relative">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 w-[28rem] h-[28rem] bg-blue-200/25 blur-3xl" />
        <div className="relative w-full max-w-5xl mx-auto my-12">
          {/* Светящаяся градиентная аура вокруг карточки */}
          <div aria-hidden className="absolute -inset-1 rounded-[2.75rem] md:rounded-[3.5rem] bg-gradient-to-br from-emerald-200/40 via-white/10 to-blue-200/40 blur-xl opacity-70" />
          {/* Основная карточка */}
          <div className="relative bg-white rounded-[2.25rem] md:rounded-[3rem] p-10 md:p-14 shadow-[0_10px_40px_-12px_rgba(16,94,70,0.18)] ring-1 ring-emerald-100/70">
            <h2 className="h1 mb-10 text-center text-gradient">{t('values.title')}</h2>
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {VALUES.map((v) => (
                <Link
                  key={v.slug}
                  to={`/values/${v.slug}`}
                  className="flex items-center justify-center p-6 rounded-[1.5rem] bg-gradient-to-br from-white to-white/90 hover:from-white hover:to-white shadow-sm hover:shadow-md transition duration-200 ring-1 ring-slate-200/60 hover:ring-emerald-300"
                  style={{ minHeight: '100px' }}
                >
                  <h3 className="text-lg font-semibold text-emerald-800 group-hover:text-emerald-600 transition-all text-center w-full">
                    {v.title[lang]}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
