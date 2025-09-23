import { useState } from 'react'

const values = [
  { key: 'labor', label: 'Трудолюбие и профессионализм' },
  { key: 'independence', label: 'Независимость и патриотизм' },
  { key: 'unity', label: 'Единство и солидарность' },
  { key: 'justice', label: 'Справедливость и ответственность' },
  { key: 'law', label: 'Закон и порядок' },
  { key: 'creation', label: 'Созидание и новаторство' },
]

const laborQuestions = [
  {
    q: 'Что означает ценность «трудолюбие» в программе «Адал азамат»?',
    options: [
      'Умение хорошо отдыхать',
      'Уважение к труду и готовность прилагать усилия',
      'Желание командовать другими',
      'Умение избегать трудностей',
    ],
    correct: 1,
  },
  {
    q: 'Как проявляется профессионализм?',
    options: [
      'Только в высоком заработке',
      'В знании дела, честности и ответственности',
      'В умении критиковать коллег',
      'В стремлении избегать сложных задач',
    ],
    correct: 1,
  },
  {
    q: 'Какой проект продвигает ценность трудолюбия и интерес к профессиям?',
    options: [
      '«Қамқор»',
      '«Шабыт»',
      '«Еңбегі адал – жас өрен»',
      '«Smart Bala»',
    ],
    correct: 2,
  },
  {
    q: 'На ярмарке «Күзгі асар» ученики…',
    options: [
      'Поют гимн страны',
      'Презентуют поделки из природных материалов',
      'Участвуют в спортивных соревнованиях',
      'Играют в интеллектуальные игры',
    ],
    correct: 1,
  },
  {
    q: 'Какой навык относится к профессионализму?',
    options: [
      'Умение лениться',
      'Умение постоянно учиться и совершенствоваться',
      'Умение спорить без аргументов',
      'Умение избегать ответственности',
    ],
    correct: 1,
  },
  {
    q: 'Что формирует уважение к труду у школьников?',
    options: [
      'Участие в трудовой деятельности и помощь семье',
      'Игры без правил',
      'Бездействие и ожидание помощи',
      'Критика без дела',
    ],
    correct: 0,
  },
  {
    q: 'Что показывает готовность к профессионализму?',
    options: [
      'Отказ от новых знаний',
      'Умение брать ответственность за результаты',
      'Желание переложить работу на других',
      'Стремление работать только ради оценки',
    ],
    correct: 1,
  },
  {
    q: 'Какое из высказываний соответствует ценности трудолюбия?',
    options: [
      '«Работа мешает отдыху»',
      '«Честный труд — залог успеха»',
      '«Лучше ничего не делать, чем ошибиться»',
      '«Пусть за меня сделают другие»',
    ],
    correct: 1,
  },
  {
    q: 'Почему важно бережно относиться к результатам чужого труда?',
    options: [
      'Это экономит деньги',
      'Это проявление уважения и справедливости',
      'Это избавляет от собственной работы',
      'Это делает труд легким',
    ],
    correct: 1,
  },
  {
    q: 'В конкурсе «Марафон профессий» школьники…',
    options: [
      'Соревнуются в знании сказок',
      'Демонстрируют навыки в разных профессиях',
      'Поют военные песни',
      'Смотрят фильмы',
    ],
    correct: 1,
  },
  {
    q: 'Что является основой профессионального роста?',
    options: [
      'Постоянное обучение и саморазвитие',
      'Отказ от новых знаний',
      'Умение отдыхать дольше других',
      'Игнорирование трудностей',
    ],
    correct: 0,
  },
  {
    q: 'Как трудолюбие влияет на личность?',
    options: [
      'Делает человека зависимым от других',
      'Формирует настойчивость и ответственность',
      'Лишает свободного времени',
      'Приводит только к усталости',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта НЕ относится к профессионализму?',
    options: [
      'Этическое поведение',
      'Честность и прозрачность',
      'Безответственность',
      'Умение работать в команде',
    ],
    correct: 2,
  },
  {
    q: 'В чем проявляется ценность трудолюбия в семье?',
    options: [
      'В умении помогать родным по дому',
      'В умении руководить взрослыми',
      'В отказе от домашних обязанностей',
      'В критике родителей',
    ],
    correct: 0,
  },
  {
    q: 'Почему трудолюбие и профессионализм важны для общества?',
    options: [
      'Они помогают развивать экономику и культуру',
      'Они позволяют избегать труда',
      'Они нужны только для личной выгоды',
      'Они мешают новаторству',
    ],
    correct: 0,
  },
]

export default function Tests() {
  const [activeTab, setActiveTab] = useState(values[0].key)
  const [testStarted, setTestStarted] = useState(false)
  const [answers, setAnswers] = useState(Array(laborQuestions.length).fill(null))
  const [showResult, setShowResult] = useState(false)

  const handleOption = (qIdx, oIdx) => {
    const updated = [...answers]
    updated[qIdx] = oIdx
    setAnswers(updated)
  }

  const handleFinish = () => {
    setShowResult(true)
  }

  const handleRestart = () => {
    setTestStarted(false)
    setAnswers(Array(laborQuestions.length).fill(null))
    setShowResult(false)
  }

  // Подсчёт результата
  const correctCount = answers.filter(
    (ans, idx) => ans === laborQuestions[idx].correct
  ).length
  const percent = Math.round((correctCount / laborQuestions.length) * 100)

  return (
    <section>
      <h2 className="text-2xl font-semibold mb-6">Тесты по ценностям</h2>
      <div className="flex border-b mb-4">
        {values.map((v) => (
          <button
            key={v.key}
            className={`px-4 py-2 -mb-px border-b-2 ${
              activeTab === v.key
                ? 'border-green-500 text-green-600 font-semibold'
                : 'border-transparent text-gray-600'
            }`}
            onClick={() => {
              setActiveTab(v.key)
              setTestStarted(false)
              setAnswers(Array(laborQuestions.length).fill(null))
              setShowResult(false)
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div className="p-4 bg-white rounded shadow">
        {activeTab === 'labor' && !testStarted && (
          <button
            className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
            onClick={() => setTestStarted(true)}
          >
            Пройти тест
          </button>
        )}
        {activeTab === 'labor' && testStarted && !showResult && (
          <form
            onSubmit={e => {
              e.preventDefault()
              handleFinish()
            }}
          >
            {laborQuestions.map((q, idx) => (
              <div key={idx} className="mb-6">
                <div className="font-medium mb-2">{idx + 1}. {q.q}</div>
                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => (
                    <label key={oIdx} className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name={`q${idx}`}
                        checked={answers[idx] === oIdx}
                        onChange={() => handleOption(idx, oIdx)}
                        className="mr-2"
                        required
                      />
                      {String.fromCharCode(97 + oIdx)}) {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
            >
              Завершить тест
            </button>
          </form>
        )}
        {activeTab === 'labor' && showResult && (
          <div>
            <div className="text-xl font-semibold mb-4">
              Ваш результат: {percent}%
            </div>
            <div className="mb-4">
              Правильных ответов: {correctCount} из {laborQuestions.length}
            </div>
            <button
              className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400"
              onClick={handleRestart}
            >
              Пройти ещё раз
            </button>
          </div>
        )}
        {activeTab !== 'labor' && (
          <div>
            <p>Тест для этой ценности пока не добавлен.</p>
          </div>
        )}
      </div>
    </section>
  )
}
