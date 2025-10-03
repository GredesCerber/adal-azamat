import React, { useEffect, useRef, useState, useCallback } from 'react'
import { api } from '../api.js'

// Horizontally scrollable news strip linked to triad categories.
// Accessible: focusable items, pause on hover, manual arrow navigation, auto-scroll loop.

const CATEGORY_STYLES = {
  personality: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  family: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  society: 'bg-amber-50 text-amber-700 ring-amber-200'
}

export function KeywordNewsStrip({ autoscroll = true, interval = 4500 }) {
  const [items, setItems] = useState([])
  const [sourceMode, setSourceMode] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const viewportRef = useRef(null)
  const [isPaused, setPaused] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
  const res = await api.getNews({ debug: true })
  setItems(res.items || [])
  setSourceMode(res._meta?.sourceMode || null)
    } catch (e) {
      setError(e.message || 'Ошибка загрузки новостей')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => { if (!cancelled) await load() })()
    const id = setInterval(() => { if (!cancelled) load() }, 5 * 60 * 1000)
    return () => { cancelled = true; clearInterval(id) }
  }, [load])

  // Auto advance by one card width
  useEffect(() => {
    if (!autoscroll) return
    if (isPaused) return
    const el = viewportRef.current
    if (!el) return
    const id = setInterval(() => {
      if (!el) return
      const cardWidth = el.firstElementChild?.clientWidth || 320
      const next = el.scrollLeft + cardWidth + 16 // gap
      const max = el.scrollWidth - el.clientWidth - 4
      el.scrollTo({ left: next > max ? 0 : next, behavior: 'smooth' })
    }, interval)
    return () => clearInterval(id)
  }, [autoscroll, interval, isPaused])

  const scrollBy = useCallback((dir) => {
    const el = viewportRef.current
    if (!el) return
    const cardWidth = el.firstElementChild?.clientWidth || 320
    el.scrollBy({ left: dir * (cardWidth + 16), behavior: 'smooth' })
  }, [])

  if (loading) {
    return (
      <section className="mt-10 pb-4" aria-labelledby="news-strip-heading">
        <div className="content-width">
          <h2 id="news-strip-heading" className="text-base font-semibold text-slate-700 flex items-center gap-2">
            <span className="text-lg" aria-hidden="true">📰</span>
            Лента новостей (загрузка...)
          </h2>
          <div className="flex gap-3">
            {Array.from({ length: 4 }).map((_,i) => (
              <div key={i} className="w-[280px] h-48 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="mt-10 pb-4" aria-labelledby="news-strip-heading">
        <div className="content-width">
          <h2 id="news-strip-heading" className="text-base font-semibold text-slate-700 flex items-center gap-2">
            <span className="text-lg" aria-hidden="true">📰</span>
            Лента новостей
          </h2>
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </section>
    )
  }

  if (!items.length && !loading && !error) {
    return null
  }

  return (
    <section className="mt-10 pb-4" aria-labelledby="news-strip-heading">
      <div className="content-width">
        <div className="flex items-center justify-between mb-3">
          <h2 id="news-strip-heading" className="text-base font-semibold text-slate-700 flex items-center gap-2">
            <span className="text-lg" aria-hidden="true">📰</span>
            Лента новостей (ценности)
            {sourceMode && (
              <span className={`ml-2 text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full ring-1 ${sourceMode === 'live' ? 'bg-emerald-50 text-emerald-600 ring-emerald-200' : sourceMode === 'static' ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-rose-50 text-rose-600 ring-rose-200'}`}>{sourceMode}</span>
            )}
          </h2>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Назад" onClick={() => scrollBy(-1)} className="rounded-md p-1.5 bg-white shadow ring-1 ring-slate-200 hover:bg-slate-50 text-slate-600">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="Вперёд" onClick={() => scrollBy(1)} className="rounded-md p-1.5 bg-white shadow ring-1 ring-slate-200 hover:bg-slate-50 text-slate-600">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>
        <div
          ref={viewportRef}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 pr-1 -mr-4 scrollbar-thin hover:scrollbar-thumb-slate-300 scrollbar-thumb-slate-200 scrollbar-track-transparent"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {items.map(it => (
            <article
              key={it.id}
              tabIndex={0}
              className="relative w-[320px] shrink-0 snap-start rounded-2xl ring-1 ring-slate-200 bg-white shadow-sm overflow-hidden flex flex-col hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
              aria-label={it.title}
            >
              {it.image && (
                <div className="h-40 w-full overflow-hidden bg-slate-100">
                  <img src={it.image} alt="" className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <div className="p-3 flex flex-col gap-2 flex-1">
                <h3 className="text-sm font-semibold text-slate-800 line-clamp-2">{it.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{it.excerpt}</p>
                <div className="flex flex-wrap gap-1 mt-auto">
                  {(it.categoryKeys || []).map(c => (
                    <span key={c} className={`text-[10px] px-1.5 py-0.5 rounded-md ring-1 font-medium ${CATEGORY_STYLES[c] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{c}</span>
                  ))}
                </div>
                {it.keywords?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {it.keywords.slice(0,3).map(k => (
                      <span key={k} className="text-[10px] uppercase tracking-wide bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded ring-1 ring-indigo-200">{k}</span>
                    ))}
                  </div>
                )}
              </div>
              <time className="absolute top-1.5 right-2 text-[10px] font-mono text-slate-500" dateTime={new Date(it.ts).toISOString()}>{new Date(it.ts).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</time>
            </article>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-4">
          <p className="text-[11px] text-slate-500">Наведи для паузы • Колесо/свайп • Обновление каждые 5 мин.</p>
          <button onClick={load} type="button" className="text-[11px] px-2 py-1 rounded-md bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 hover:bg-indigo-100">Обновить</button>
          {items.length === 1 && items[0].id === 'fallback' && (
            <span className="text-[11px] text-amber-600">Проблема с внешними RSS — повторите позже.</span>
          )}
        </div>
      </div>
    </section>
  )
}

export default KeywordNewsStrip
