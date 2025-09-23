import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'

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
    <main className="max-w-4xl mx-auto px-4 py-10 space-y-10">
      {/* Hero-блок */}
      <section className="mb-10 text-left">
        <h1 className="text-2xl md:text-3xl font-semibold mb-4 text-gray-900">
          Адал азамат — честность, ответственность, трудолюбие
        </h1>
        <p className="text-lg text-gray-700 font-light min-h-[3rem]">
          <span>{subtitle}</span>
          <span className="animate-pulse text-green-600 font-bold">|</span>
        </p>
      </section>

      {/* Краткое описание курса */}
      <section className="bg-white rounded-2xl shadow p-6 border-l-8 border-green-400 text-left">
        <h2 className="text-xl font-semibold mb-2 text-green-700">О курсе</h2>
        <p className="text-gray-700">
          Курс «Адал азамат» основан на обновленной парадигме воспитания и идеологемах триады: личность, семья, общество.<br />
          Он направлен на формирование у обучающихся честности, ответственности, трудолюбия и гражданской активности.
        </p>
      </section>

      {/* Основные блоки */}
      <section className="grid md:grid-cols-3 gap-6 text-left">
        <div className="bg-blue-50 rounded-xl p-5 shadow flex flex-col">
          <h3 className="font-bold text-blue-700 mb-2">Идеологемы триады воспитания</h3>
          <ul className="list-disc ml-5 text-blue-900 space-y-1 flex-1">
            <li>развитие личности</li>
            <li>укрепление семейных ценностей</li>
            <li>активное участие в жизни общества</li>
          </ul>
        </div>
        <div className="bg-yellow-50 rounded-xl p-5 shadow flex flex-col">
          <h3 className="font-bold text-yellow-700 mb-2">Обновленная парадигма воспитания</h3>
          <p className="text-yellow-900 flex-1">
            Современный подход смещает акцент от передачи знаний к воспитанию через ценности и практические действия.<br />
            <span className="font-semibold">Главный принцип:</span> <span className="italic">от знаний → к ценностям → к действиям</span>.
          </p>
        </div>
        <div className="bg-pink-50 rounded-xl p-5 shadow flex flex-col">
          <h3 className="font-bold text-pink-700 mb-2">Месяцы и ценности</h3>
          <ul className="text-pink-900 text-sm space-y-1 flex-1">
            <li><b>Сентябрь:</b> Честность и открытость</li>
            <li><b>Октябрь:</b> Трудолюбие</li>
            <li><b>Ноябрь:</b> Независимость и патриотизм</li>
            <li><b>Декабрь:</b> Единство и солидарность</li>
            <li><b>Январь:</b> Справедливость</li>
            <li><b>Февраль:</b> Ответственность</li>
            <li><b>Март:</b> Доброта и милосердие</li>
            <li><b>Апрель:</b> Законопослушность и уважение</li>
            <li><b>Май:</b> Бережливость и экология</li>
            <li><b>Июнь:</b> Семейные ценности</li>
            <li><b>Июль:</b> Дружба и сотрудничество</li>
            <li><b>Август:</b> Инициативность и лидерство</li>
          </ul>
          <p className="mt-2 text-xs text-pink-700">Каждая ценность раскрывается через мероприятия, акции и проекты.</p>
        </div>
      </section>

      {/* Ключевые направления программы */}
      <section className="bg-gradient-to-r from-blue-100 via-green-50 to-yellow-100 rounded-2xl shadow p-6 text-left">
        <h2 className="text-xl font-semibold mb-4 text-green-700">Ключевые направления программы</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl p-4 border-l-4 border-green-400 shadow flex flex-col">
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
      </section>

      {/* Результаты и возможности */}
      <section className="bg-green-50 rounded-2xl shadow p-6 text-left">
        <h2 className="text-xl font-semibold mb-2 text-green-700">Результаты и возможности</h2>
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
      </section>

      {/* Кнопки перехода */}
      <div className="flex flex-col sm:flex-row gap-4 justify-start">
        <Link to="/values" className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl text-lg font-semibold text-center shadow">
          Изучи ценности
        </Link>
        <Link to="/projects?tab=goals" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-lg font-semibold text-center shadow">
          Ознакомься с проектами
        </Link>
      </div>
    </main>
  )
}
