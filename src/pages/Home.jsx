import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@shared/ui/Button.jsx'
import QRCode from 'react-qr-code'
import { MONTH_VALUES } from '../data/monthValues.js'
// Диаграмма временно удалена по запросу пользователя (TriadDiagram).

const NGROK_CACHE_KEY = 'adalazamat:ngrok-meta'
const NGROK_CACHE_TTL = 30_000

function readTunnelCache() {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(NGROK_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.url) return null
    if (Date.now() - (parsed.ts || 0) > NGROK_CACHE_TTL) return null
    return parsed
  } catch {
    return null
  }
}

function writeTunnelCache(url) {
  if (typeof window === 'undefined') return
  try {
    const payload = { url, ts: Date.now() }
    sessionStorage.setItem(NGROK_CACHE_KEY, JSON.stringify(payload))
  } catch {}
}

export default function Home() {
  // Эффект "печатающегося" подзаголовка
  const fullSubtitle = 'Программа, объединяющая ценности, проекты и педагогические практики для гармоничного развития студентов.'
  const [subtitle, setSubtitle] = useState('')
  const idx = useRef(0)
  const [tunnelUrl, setTunnelUrl] = useState(() => readTunnelCache()?.url || null)
  const lastFetchRef = useRef(0)

  useEffect(() => {
    setSubtitle('')
    idx.current = 0
    const interval = setInterval(() => {
      setSubtitle(fullSubtitle.slice(0, idx.current + 1))
      idx.current++
      if (idx.current >= fullSubtitle.length) clearInterval(interval)
    }, 18)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    let stopped = false

    const loadTunnel = async (force = false) => {
      if (stopped) return
      const now = Date.now()
      if (!force) {
        const cached = readTunnelCache()
        if (cached) {
          setTunnelUrl((prev) => prev || cached.url || null)
          if (now - (cached.ts || 0) < NGROK_CACHE_TTL) return
        }
        if (now - lastFetchRef.current < NGROK_CACHE_TTL) return
      }

      lastFetchRef.current = now
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 4000)
        const res = await fetch('/_ngrok.json', { cache: 'no-store', signal: controller.signal })
        clearTimeout(timeout)
        if (!res.ok) throw new Error('no tunnel')
        const data = await res.json()
        writeTunnelCache(data.url || null)
        if (!stopped) setTunnelUrl(data.url || null)
      } catch {
        if (!stopped) setTunnelUrl(null)
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadTunnel(true)
      }
    }

    const cached = readTunnelCache()
    if (cached) setTunnelUrl(cached.url || null)
    loadTunnel(true)
    const timer = setInterval(() => loadTunnel(false), 30_000)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return (
    <>
    <style>{`@keyframes popIn{0%{transform:translateY(8px)scale(.92);opacity:0}60%{transform:translateY(-2px)scale(1.02);opacity:1}100%{transform:translateY(0)scale(1)}}@keyframes arrowPulse{0%,100%{opacity:.55;transform:translateX(0)}50%{opacity:1;transform:translateX(4px)}}`}</style>
    {/* Уменьшили вертикальные зазоры между основными секциями: было space-y-16 */}
    <main className="space-y-6">
      {/* HERO */}
  <section className="relative section-compact pt-10 pb-12 overflow-hidden rounded-3xl">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-emerald-50 via-white to-blue-50" />
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-blue-200/30 blur-3xl" />
  <div className="max-w-5xl mx-auto relative">
          <h1 className="h1 mb-6 text-gradient">Адал азамат</h1>
          <p className="lead max-w-2xl mb-8 min-h-[3.2rem]">
            <span>{subtitle}</span>
            <span className="animate-pulse text-emerald-600 font-bold">|</span>
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button as={Link} to="/values" variant="primary" size="lg">Изучи ценности</Button>
            <Button as={Link} to="/projects" variant="accent" size="lg">Проекты и активности</Button>
          </div>
        </div>
      </section>

      {/* Краткое описание курса */}
  {/* Убрали отрицательный отступ и скорректировали внутренние паддинги для более плотного макета */}
  <section className="section-tight pt-1">
        <div className="card card-pad border-l-8 border-[var(--c-primary)]">
          <h2 className="h2 mb-4 text-emerald-700">О курсе</h2>
          <p className="text-slate-700 leading-relaxed">
          Курс «Адал азамат» основан на обновленной парадигме воспитания и идеологемах триады: личность, семья, общество.<br />
          Он направлен на формирование у обучающихся честности, ответственности, трудолюбия и гражданской активности.
          </p>
        </div>
      </section>

      {/* Основные блоки */}
  <section className="section-tight pt-0">
        <div className="content-width grid md:grid-cols-2 gap-5">
        <div className="card card-pad bg-blue-50/60 flex flex-col">
          <h3 className="font-semibold text-blue-700 mb-3">Идеологемы триады</h3>
          <ul className="text-sm text-blue-900 space-y-2 list-none pl-0">
            <li className="flex items-start gap-2">
              <span aria-hidden="true" className="text-xl leading-none select-none">🧑‍🎓</span>
              <span><span className="font-semibold">Личность</span> – развитие честности, ответственности, самоорганизации.</span>
            </li>
            <li className="flex items-start gap-2">
              <span aria-hidden="true" className="text-xl leading-none select-none">👨‍👩‍👧‍👦</span>
              <span><span className="font-semibold">Семья</span> – укрепление доверия и взаимоподдержки.</span>
            </li>
            <li className="flex items-start gap-2">
              <span aria-hidden="true" className="text-xl leading-none select-none">🌍</span>
              <span><span className="font-semibold">Общество</span> – гражданская активность и социальная справедливость.</span>
            </li>
          </ul>
        </div>
        <div className="card card-pad bg-yellow-50/60 relative overflow-hidden group">
          <div className="pointer-events-none absolute -top-16 -left-20 w-72 h-72 rounded-full bg-yellow-200/40 blur-3xl group-hover:opacity-90 opacity-70 transition" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-amber-300/30 blur-3xl group-hover:opacity-90 opacity-60 transition" />
          <h3 className="font-semibold text-yellow-700 mb-3 relative">Новая парадигма</h3>
          <p className="text-yellow-900 flex-1 text-base leading-relaxed relative z-10">
            Современный подход смещает акцент от передачи знаний к воспитанию через ценности и практические действия.
          </p>
          {/* Principle progression */}
          <div className="mt-5 relative z-10" aria-label="Главный принцип: от знаний к ценностям к действиям">
            <span className="block text-[11px] font-semibold tracking-wider uppercase text-yellow-600 mb-2">Главный принцип</span>
            <div className="relative">
              <div className="absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-200 to-orange-200 opacity-60 blur-lg" />
              <div className="relative flex flex-col sm:flex-row items-stretch gap-2 p-2.5 rounded-2xl bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50 ring-1 ring-yellow-200 shadow-sm">
                {/* Step 1 */}
                <div className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-white/90 ring-1 ring-yellow-200 shadow-sm animate-[popIn_.6s_ease_forwards] shrink">
                  <span className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-[16px] h-[16px]"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-7-6h14" /></svg>
                  </span>
                  <div className="text-[11px] font-bold tracking-wide text-yellow-800">ЗНАНИЯ</div>
                </div>
                {/* Arrow 1 */}
                <div className="hidden sm:flex items-center justify-center text-yellow-500 px-0.5">
                  <span className="inline-flex w-7 h-7 items-center justify-center animate-[arrowPulse_2s_linear_infinite]">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l5 5a1 1 0 010 1.414l-5 5a1 1 0 11-1.414-1.414L13.586 11H3a1 1 0 110-2h10.586l-3.293-3.293a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                  </span>
                </div>
                {/* Step 2 */}
                  <div className="flex items-center gap-1.5 pl-2 pr-2 py-1 rounded-xl bg-white/90 ring-1 ring-yellow-200 shadow-sm animate-[popIn_.5s_ease_forwards] shrink">
                  <span className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.6" stroke="currentColor" className="w-[16px] h-[16px]"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-4.35-9-9A9 9 0 1112 21z" /></svg>
                  </span>
                  <div className="text-[11px] font-bold tracking-wide text-amber-700">ЦЕННОСТИ</div>
                </div>
                {/* Arrow 2 */}
                <div className="hidden sm:flex items-center justify-center text-amber-500 px-0.5">
                  <span className="inline-flex w-7 h-7 items-center justify-center" style={{animation:'arrowPulse 2s linear infinite'}}>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l5 5a1 1 0 010 1.414l-5 5a1 1 0 11-1.414-1.414L13.586 11H3a1 1 0 110-2h10.586l-3.293-3.293a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                  </span>
                </div>
                {/* Step 3 */}
                  <div className="flex items-center gap-1.5 pl-2 pr-2 py-1 rounded-xl bg-white/90 ring-1 ring-yellow-200 shadow-sm shrink">
                  <span className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-[16px] h-[16px]"><path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
                  </span>
                  <div className="text-[11px] font-bold tracking-wide text-orange-700">ДЕЙСТВИЯ</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

  {/* Блок ключевых тезисов и новостей удалён для упрощения кода */}

      {/* Полноразмерный календарь ценностей */}
      <section className="section-tight pt-0">
        <div className="content-width rounded-3xl border border-pink-200/60 bg-gradient-to-br from-pink-50/70 via-white to-blue-50/50 p-6 md:p-10 shadow-sm">
          <h2 className="h2 mb-6 text-pink-700">Календарь ценностей (учебный год)</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MONTH_VALUES.map(m => (
              <div key={m.month} className="group relative bg-white rounded-2xl p-4 flex flex-col shadow-sm ring-1 ring-pink-100 hover:ring-pink-300 transition">
                <span className="text-xs font-medium text-pink-600 tracking-wide mb-1">{m.month}</span>
                <span className="text-sm font-semibold text-slate-700 group-hover:text-pink-700">{m.value}</span>
                <span className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-pink-100/0 via-pink-100/0 to-pink-200/0 opacity-0 group-hover:opacity-60 transition" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ключевые направления программы */}
  <section className="section-tight pt-0">
    <div className="content-width card card-pad bg-gradient-to-r from-blue-50 via-emerald-50 to-yellow-50 border-none shadow-md">
          <h2 className="h2 mb-6 text-emerald-700">Ключевые направления</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-4 border-l-4 border-emerald-400 shadow flex flex-col">
            <span className="font-bold text-green-700 mb-1">Образовательная среда</span>
            <span className="text-gray-700 flex-1">
              Атмосфера доверия, сотрудничества и уважения, где каждый студент чувствует себя частью коллектива.
            </span>
            </div>
            <div className="bg-white rounded-xl p-4 border-l-4 border-blue-400 shadow flex flex-col">
            <span className="font-bold text-blue-700 mb-1">Взаимодействие с родителями и обществом</span>
            <span className="text-gray-700 flex-1">
              Привлечение родителей, общественных организаций и профессионального сообщества к совместным проектам.
            </span>
            </div>
            <div className="bg-white rounded-xl p-4 border-l-4 border-yellow-400 shadow flex flex-col">
            <span className="font-bold text-yellow-700 mb-1">Интеграция ценностей</span>
            <span className="text-gray-700 flex-1">
              Ценности честности, ответственности и справедливости становятся частью учебных дисциплин и проектной работы.
            </span>
            </div>
          </div>
        </div>
      </section>

      {/* Результаты и возможности */}
  <section className="section-tight pt-0 pb-2">
    <div className="content-width card card-pad bg-emerald-50/60">
          <h2 className="h2 mb-4 text-emerald-700">Результаты и возможности</h2>
          <div className="grid md:grid-cols-2 gap-4">
          <ul className="list-disc ml-6 text-green-900 space-y-1">
            <li>развитие лидерских качеств</li>
            <li>формирование ценностей честности и справедливости</li>
            <li>навыки гражданской активности</li>
          </ul>
          <ul className="list-disc ml-6 text-green-900 space-y-1">
            <li>умение работать в команде</li>
            <li>опыт реализации социально значимых проектов</li>
          </ul>
          </div>
        </div>
      </section>

  {/* Секция новостей удалена */}
      {tunnelUrl && (
        <section className="section-tight pt-0 pb-12">
          <div className="content-width card card-pad bg-white border border-emerald-200 shadow-sm flex flex-col md:flex-row md:items-center gap-6">
            <div className="md:flex-1 space-y-2">
              <h2 className="h3 text-emerald-700 mb-2">Живой туннель (ngrok)</h2>
              <p className="text-sm text-slate-600 max-w-xl">
                Запущено через <code>npm run presentation</code>. Сканируйте QR-код, чтобы открыть текущую dev-версию сайта на мобильном устройстве.
              </p>
              <a className="text-sm font-medium text-emerald-600 underline break-all" href={tunnelUrl} target="_blank" rel="noreferrer">
                {tunnelUrl}
              </a>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl shadow-inner self-start">
              <QRCode value={tunnelUrl} size={128} bgColor="#ECFDF5" fgColor="#064E3B" title="Сканируйте для открытия туннеля" />
            </div>
          </div>
        </section>
      )}
    </main>
    </>
  )
}

// keyframes injected inline above; move to index.css if reused widely.
