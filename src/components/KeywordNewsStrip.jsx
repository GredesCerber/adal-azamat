import React from 'react'

// NOTE: Placeholder (болванка) version of the news strip.
// Dynamic fetching & classification temporarily disabled per request.
// To restore: revert to previous git revision or re-implement fetch logic here.

// Horizontally scrollable news strip linked to triad categories.
// Accessible: focusable items, pause on hover, manual arrow navigation, auto-scroll loop.

const CATEGORY_STYLES = {
  personality: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  family: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  society: 'bg-amber-50 text-amber-700 ring-amber-200'
}

export function KeywordNewsStrip() {
  const placeholder = [
    { id: 'stub1', title: 'Новостная лента временно отключена', excerpt: 'Динамическая загрузка новостей приостановлена по техническим причинам.', icon: '📰' },
    { id: 'stub2', title: 'Возврат позже', excerpt: 'Позже здесь появятся материалы, связанные с ценностями и ключевыми словами.', icon: '⏳' },
    { id: 'stub3', title: 'Статические карточки', excerpt: 'Это статическая заглушка (болванка). Функционал выборки и фильтра отключён.', icon: '📦' }
  ]
  return (
    <section className="mt-10 pb-4" aria-labelledby="news-strip-heading">
      <div className="content-width">
        <h2 id="news-strip-heading" className="text-base font-semibold text-slate-700 flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">📰</span>
          Лента новостей (временно недоступна)
          <span className="ml-2 text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full ring-1 bg-slate-100 text-slate-600 ring-slate-300">placeholder</span>
        </h2>
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 pr-1 -mr-4 scrollbar-thin">
          {placeholder.map(card => (
            <article key={card.id} className="w-[320px] shrink-0 snap-start rounded-2xl ring-1 ring-slate-200 bg-white shadow-sm p-4 flex flex-col gap-3">
              <div className="text-3xl" aria-hidden="true">{card.icon}</div>
              <h3 className="text-sm font-semibold text-slate-800">{card.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{card.excerpt}</p>
              <div className="mt-auto text-[10px] text-slate-400">static placeholder</div>
            </article>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Динамический модуль можно вернуть в любой момент — см. комментарий в компоненте.</p>
      </div>
    </section>
  )
}

export default KeywordNewsStrip
