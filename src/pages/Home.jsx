import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button.jsx'
import { MONTH_VALUES } from '../data/monthValues.js'

export default function Home() {
  // Эффект "печатающегося" подзаголовка
  const fullSubtitle = 'Программа, объединяющая ценности, проекты и педагогические практики для гармоничного развития студентов.'
  const [subtitle, setSubtitle] = useState('')
  const idx = useRef(0)

  useEffect(() => {
    setSubtitle('')
    idx.current = 0
    const interval = setInterval(() => {
      setSubtitle(fullSubtitle.slice(0, idx.current + 1))
      idx.current++
      if (idx.current >= fullSubtitle.length) clearInterval(interval)
    }, 18)
    return () => clearInterval(interval)
    // eslint-disable-next-line
  }, [])

  return (
    // Уменьшили вертикальные зазоры между основными секциями: было space-y-16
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
        <div className="card card-pad bg-blue-50/60">
          <h3 className="font-semibold text-blue-700 mb-2">Идеологемы триады</h3>
          <ul className="list-disc ml-5 text-blue-900 space-y-1 text-base leading-relaxed flex-1">
            <li>развитие личности</li>
            <li>укрепление семейных ценностей</li>
            <li>активное участие в жизни общества</li>
          </ul>
        </div>
        <div className="card card-pad bg-yellow-50/60">
          <h3 className="font-semibold text-yellow-700 mb-2">Новая парадигма</h3>
          <p className="text-yellow-800 flex-1 text-base leading-relaxed">
            Современный подход смещает акцент от передачи знаний к воспитанию через ценности и практические действия.<br />
            <span className="font-semibold">Главный принцип:</span> <span className="italic">от знаний → к ценностям → к действиям</span>.
          </p>
        </div>
        </div>
      </section>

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
          <p className="mt-6 text-xs text-pink-700 max-w-2xl">Данные сопоставлены с текстом PDF (стр. 9): 6 базовых ценностей распределены по месяцам (некоторые повторяются). При необходимости можно переключиться на альтернативный расширенный набор.</p>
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
    </main>
  )
}
