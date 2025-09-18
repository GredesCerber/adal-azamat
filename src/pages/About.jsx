export default function About() {
  return (
    <section>
      <h2 className="text-2xl font-semibold">О проекте</h2>
      <div className="mt-4 max-w-3xl text-slate-700 space-y-4">
        <p>
          «AdalAzamat» — минималистичная платформа для онлайн-курса по ценностному воспитанию. Цель
          проекта — предоставить удобную точку входа: краткое описание программы, ценности, цели,
          интерактивные задания и тесты.
        </p>
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Для кого</h3>
          <ul className="mt-2 list-disc pl-5 marker:text-brand-blue space-y-1">
            <li>Ученики — самостоятельное изучение и закрепление материала.</li>
            <li>Педагоги — демонстрация тем и использование заданий на уроках.</li>
            <li>Организаторы — быстрый просмотр структуры курса.</li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Функциональные разделы</h3>
          <ul className="mt-2 list-disc pl-5 marker:text-brand-blue space-y-1">
            <li>Главная — краткое описание и навигация по курсу.</li>
            <li>Ценности — перечень ключевых ценностей программы.</li>
            <li>Цели — формулировки целей и ожидаемых результатов.</li>
            <li>Интерактивные задания — карточки активностей с кнопкой «Пройти задание».</li>
            <li>Тесты — список тестов с кнопкой «Начать».</li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Технологии</h3>
          <p className="mt-2">
            React + Vite + Tailwind CSS, React Router. Адаптивная верстка (мобильные и ПК),
            минималистичный стиль: белый фон, синий акцент.
          </p>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Дорожная карта</h3>
          <ul className="mt-2 list-disc pl-5 marker:text-brand-blue space-y-1">
            <li>Наполнение контентом из методических материалов.</li>
            <li>Добавление интерактивов (викторины, трекеры прогресса).</li>
            <li>Экспорт результатов и печать сертификатов.</li>
            <li>Локализация (RU/KZ) и доступность (a11y).</li>
          </ul>
        </div>
        <div className="border rounded-md p-4 bg-slate-50">
          <h3 className="text-lg font-semibold text-slate-900">Как внести вклад</h3>
          <ol className="mt-2 list-decimal pl-5 space-y-1">
            <li>Создайте ветку: feature/имя-задачи.</li>
            <li>Сделайте изменения и коммит с понятным сообщением.</li>
            <li>Откройте Pull Request в ветку main для ревью.</li>
          </ol>
        </div>
      </div>
    </section>
  )
}
