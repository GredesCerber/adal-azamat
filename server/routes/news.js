import { Router } from 'express'
import Parser from 'rss-parser'
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'

// NOTE: Некоторые предыдущие URL выдавали 404. Список ниже обновлён на более стабильные RSS-ленты.
// Если какая-то лента снова начнёт отдавать 404 или HTML-защиту (Cloudflare), её можно временно отключить
// через переменную окружения NEWS_FEEDS_EXCLUDE=key1,key2.

// Simple in-memory cache (not for multi-instance prod): { key: { ts, data } }
const cache = {}
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

// Актуальные кандидаты (RU/KZ) — проверенные общедоступные RSS или классические .xml.
// Если нужный источник отсутствует, его можно добавить по тому же шаблону.
const FEEDS = [
  // Агрегаторы (обычно стабильнее):
  { key: 'google_ru_kz', url: 'https://news.google.com/rss/search?q=%D0%9A%D0%B0%D0%B7%D0%B0%D1%85%D1%81%D1%82%D0%B0%D0%BD&hl=ru&gl=RU&ceid=RU:ru' },
  { key: 'google_en_kz', url: 'https://news.google.com/rss/search?q=Kazakhstan&hl=en-US&gl=US&ceid=US:en' },
  // Прямые источники (могут отдавать 404 / блокировать ботов — отключены по умолчанию, раскомментируйте если начнут работать):
  // { key: 'tengrinews_ru', url: 'https://tengrinews.kz/rss' },
  // { key: 'tengrinews_kz', url: 'https://kaz.tengrinews.kz/rss' },
  // { key: 'zakon',         url: 'https://www.zakon.kz/rss.xml' },
  // { key: 'inform',        url: 'https://www.inform.kz/rss' },
  // { key: 'kursiv',        url: 'https://kursiv.kz/rss.xml' },
]

const parser = new Parser({ headers: { 'User-Agent': 'AdalAzamatEduBot/1.0 (+https://adal-azamat.local)' } })

// Хранение статуса последней попытки по каждому фиду
const lastFeedStatus = {} // key -> { ts, ok, httpStatus, items, error }

function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    const to = setTimeout(() => resolve({ timeout: true }), ms)
    promise.then(v => { clearTimeout(to); resolve(v) }).catch(err => { clearTimeout(to); resolve({ error: err }) })
  })
}

async function fetchFeed(feed) {
  const started = Date.now()
  const statusRec = { ts: started, ok: false, httpStatus: null, items: 0, error: null }
  try {
    const agent = new https.Agent({ keepAlive: true, timeout: 7000 })
    // 1) Сначала ручной fetch чтобы поймать точный HTTP статус (rss-parser его скрывает)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(feed.url, {
      headers: { 'User-Agent': 'AdalAzamatEduBot/1.0 (+https://adal-azamat.local)', 'Accept': 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5' },
      signal: controller.signal,
      agent,
    })
    clearTimeout(timeout)
    statusRec.httpStatus = res.status
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const text = await res.text()
    // 2) Парсим из строки (избегая повторного сетевого запроса внутри parseURL)
    const parsed = await parser.parseString(text)
    if (!parsed || !parsed.items) throw new Error('no items')
    const items = (parsed.items || []).slice(0, 15).map(item => ({
      id: item.guid || item.id || item.link,
      title: (item.title || '').trim(),
      link: item.link,
      source: feed.key,
      ts: item.isoDate ? Date.parse(item.isoDate) : Date.now(),
      excerpt: (item.contentSnippet || item.content || '').replace(/\s+/g, ' ').trim().slice(0, 220),
    }))
    statusRec.ok = true
    statusRec.items = items.length
    lastFeedStatus[feed.key] = statusRec
    return items
  } catch (e) {
    statusRec.error = e.message
    lastFeedStatus[feed.key] = statusRec
    console.warn('[news] feed failed', feed.key, e.message)
    return []
  }
}

let staticCache = null
function loadStaticFallback() {
  if (staticCache) return staticCache
  try {
    const file = path.join(process.cwd(), 'server', 'data', 'staticNews.json')
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf-8'))
      if (Array.isArray(raw)) {
        staticCache = raw.map(x => ({
          id: 'static_' + (x.id || x.link || Math.random().toString(36).slice(2)),
          title: x.title || 'Без названия',
          link: x.link || null,
          source: x.source || 'static',
          ts: x.ts || Date.now(),
          excerpt: x.excerpt || ''
        }))
      }
    }
  } catch (e) {
    console.warn('[news] static fallback load failed', e.message)
  }
  staticCache ||= []
  return staticCache
}

async function getAggregated() {
  const now = Date.now()
  const cacheKey = 'agg'
  // Always return a uniform object shape { ts, data, sourceMode }
  if (cache[cacheKey] && (now - cache[cacheKey].ts) < CACHE_TTL_MS) {
    return cache[cacheKey]
  }
  // Исключаем фиды из переменной окружения
  const excludeRaw = process.env.NEWS_FEEDS_EXCLUDE?.split(',').map(s => s.trim()).filter(Boolean) || []
  const activeFeeds = FEEDS.filter(f => !excludeRaw.includes(f.key))

  // Parallel fetch (faster + partial success)
  const results = await Promise.allSettled(activeFeeds.map(f => fetchFeed(f)))
  const all = []
  results.forEach((r, idx) => {
    if (r.status === 'fulfilled') all.push(...r.value)
    else console.warn('[news] rejected feed', activeFeeds[idx].key, r.reason)
  })
  const dedup = []
  const seen = new Set()
  for (const item of all) {
    if (!item.link || seen.has(item.link)) continue
    seen.add(item.link)
    dedup.push(item)
  }
  dedup.sort((a,b) => b.ts - a.ts)
  let data = dedup.slice(0, 40)
  let sourceMode = 'live'
  if (!data.length) {
    // Try static fallback file (if allowed)
    if (process.env.NEWS_STATIC_FALLBACK !== '0') {
      const statics = loadStaticFallback()
      if (statics.length) {
        data = statics.slice(0, 40)
        sourceMode = 'static'
      }
    }
  }
  if (!data.length) {
    sourceMode = 'empty'
    data = [{
      id: 'fallback',
      title: 'Новости временно недоступны',
      link: null,
      source: 'system',
      ts: now,
      excerpt: 'Не удалось загрузить ленты (нет сети или источники недоступны).' + (process.env.NEWS_STATIC_FALLBACK === '0' ? ' Статический режим отключен.' : ' Добавьте/обновите server/data/staticNews.json для офлайн-режима.')
    }]
  }
  cache[cacheKey] = { ts: now, data, sourceMode }
  return cache[cacheKey]
}

export function registerNewsRoutes(app, { authOptional = true } = {}) {
  const router = Router()

  // Public GET /api/news
  router.get('/', async (req, res) => {
    try {
      if (process.env.NEWS_DISABLED === '1') return res.json({ items: [], _meta: { disabled: true } })

      const limit = Math.min(Number(req.query.limit) || 40, 80)
      const mode = req.query.mode // optional override

      let aggregated
      if (mode === 'static') {
        const statics = loadStaticFallback()
        aggregated = { ts: Date.now(), data: statics, sourceMode: statics.length ? 'static' : 'empty' }
      } else {
        aggregated = await getAggregated()
      }

      // Guard against any unexpected shape
      const arr = Array.isArray(aggregated?.data) ? aggregated.data : []
      const data = arr.slice(0, limit)
      const debug = req.query.debug === '1'
      const excludeRaw = process.env.NEWS_FEEDS_EXCLUDE?.split(',').map(s => s.trim()).filter(Boolean) || []
      res.json({
        items: data,
        _meta: debug ? {
          feedsConfigured: FEEDS.map(f => f.key),
          feedsExcluded: excludeRaw,
          lastFeedStatus,
          count: data.length,
          cacheTtlMs: CACHE_TTL_MS,
          sourceMode: aggregated.sourceMode,
          forcedMode: mode || null,
        } : undefined
      })
    } catch (e) {
      console.error('[news] unexpected error', e)
      // As a last-resort respond with static fallback so client UI isn’t empty
      const statics = loadStaticFallback()
      return res.status(200).json({
        items: statics,
        _meta: { error: e.message, degraded: true, sourceMode: statics.length ? 'static' : 'empty' }
      })
    }
  })

  app.use('/api/news', router)
}

export default registerNewsRoutes
