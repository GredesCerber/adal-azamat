import React, { useMemo } from 'react'
// Moved to legacy/; keeping thin re-export notice if someone imports old path.
import { getKeyThesesCategories } from '../data/keyTheses.js'

// Динамические «тезисы» для триады с расширенным набором.
// Данные вынесены в `src/data/keyTheses.js` для единообразия (как questions).
const CATEGORY_DATA = getKeyThesesCategories()

function pickRandom(arr, count) {
  if (count >= arr.length) return [...arr]
  const clone = [...arr]
  for (let i = clone.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[clone[i], clone[j]] = [clone[j], clone[i]]
  }
  return clone.slice(0, count)
}

export function KeyTheses({ perCategory = 3, className = '' }) {
  // Генерируем выбор только один раз на монтирование
  const generated = useMemo(() => {
    return CATEGORY_DATA.map(cat => {
      const imgObj = cat.images[Math.floor(Math.random() * cat.images.length)]
      const image = imgObj.url || imgObj
      const theses = pickRandom(cat.theses, perCategory)
      return { ...cat, image, alt: imgObj.alt || `${cat.label} визуальный контекст`, theses }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section className={`section-tight pt-0 ${className}`} aria-labelledby="key-theses-heading">
      <div className="content-width">
        <h2 id="key-theses-heading" className="h2 mb-5 text-indigo-700 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">🧩</span>
          Ключевые слова
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {generated.map(cat => (
            <div key={cat.key} className="relative group rounded-2xl overflow-hidden ring-1 ring-slate-200 bg-white shadow-sm hover:shadow-md transition flex flex-col">
              <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                <img
                  src={cat.image}
                  alt={cat.alt}
                  loading="lazy"
                  width={800}
                  height={600}
                  className="h-full w-full object-cover scale-105 group-hover:scale-100 transition duration-700 ease-out"
                  onError={(e) => {
                    // graceful fallback (inline SVG placeholder)
                    const fallback = 'data:image/svg+xml;base64,' + btoa(`<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#eef2ff" offset="0"/><stop stop-color="#e0f2fe" offset="1"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><text x="50%" y="50%" font-family="sans-serif" font-size="32" fill="#475569" text-anchor="middle" dominant-baseline="middle">нет изображения</text></svg>`)
                    e.currentTarget.src = fallback
                    e.currentTarget.classList.remove('scale-105')
                  }}
                />
              </div>
              <div className="p-3 flex flex-col gap-3">
                <div className="flex items-center gap-2 font-semibold text-slate-700">
                  <span className="text-lg" aria-hidden="true">{cat.emoji}</span>
                  <span>{cat.label}</span>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {cat.theses.map(t => (
                    <li key={t} className="text-[11px] uppercase tracking-wide font-medium bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md ring-1 ring-indigo-200">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <span className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500/0 via-indigo-500/0 to-indigo-500/0 group-hover:via-indigo-500/10 group-hover:to-indigo-500/20 transition" />
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-slate-500 leading-snug">
          Тезисы формируются случайно при каждой загрузке страницы. Обновите страницу для нового набора. Изображения: curated Unsplash.
        </p>
      </div>
    </section>
  )
}

export default KeyTheses
