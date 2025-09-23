import { useI18n } from '../i18n.jsx'

export default function About() {
  const { t } = useI18n()
  return (
    <section>
      <h2 className="text-2xl font-semibold">{t('about.title')}</h2>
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
          {/* Разделы «Технологии» и «Дорожная карта» удалены по требованию */}
        </div>
        {/* Раздел о вкладе скрыт по требованию: не отображаем на сайте. */}
      </div>
    </section>
  )
}
