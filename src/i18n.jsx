import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

const I18nContext = createContext({
  lang: 'ru',
  setLang: () => {},
  t: (key) => key,
})

const translations = {
  ru: {
    common: {
      brand: 'AdalAzamat',
      loading: 'Загрузка…',
      skipToContent: 'Перейти к содержимому',
    },
    auth: {
      login: 'Войти',
      register: 'Зарегистрироваться',
      logout: 'Выйти',
      loginTitle: 'Вход',
      registerTitle: 'Регистрация',
      fullName: 'ФИО',
      lastName: 'Фамилия',
      firstName: 'Имя',
      patronymic: 'Отчество',
      password: 'Пароль',
      noAccount: 'Нет аккаунта?',
      haveAccount: 'Уже есть аккаунт?',
    },
    nav: {
      home: 'Главная',
      values: 'Ценности',
      projects: 'Проекты',
      goals: 'Цели',
      activities: 'Интерактивные задания',
      tests: 'Тесты',
      about: 'О проекте',
      login: 'Войти',
      register: 'Регистрация',
      certificate: 'Сертификат',
    },
    home: {
      title: 'Адал азамат — онлайн-курс',
      description:
        'Краткое описание программы «Адал азамат» и её ценностей. Минималистичный дизайн, удобная навигация и адаптивная верстка для телефона и ПК.',
      quoteLine1: 'Справедливость – как принцип,',
      quoteLine2: 'ответственность – как основа,',
      quoteLine3: 'прогресс – как цель',
      quoteAuthor: 'К. Токаев',
    },
    values: {
      title: 'Ценности',
    },
    goals: {
      title: 'Цели программы',
    },
    activities: {
      title: 'Интерактивные задания',
    },
    tests: {
      title: 'Тесты',
    },
    about: {
      title: 'О проекте',
    },
    actions: {
      start: 'Начать',
      takeActivity: 'Пройти задание',
    },
    progress: {
      continue: 'Продолжить',
      completed: 'Выполнено',
    },
    value: {
      examples: 'Примеры',
      back: 'Назад',
    },
    certificate: {
      title: 'Сертификат',
      needAuth: 'Чтобы получить сертификат, войдите в аккаунт.',
      status: ({ done, total }) => `Прогресс: ${done}/${total}`,
      notReady: 'Сначала завершите все задания курса.',
      download: 'Скачать сертификат (PDF)',
      preview: 'Предварительный сертификат',
    },
    notFound: {
      title: 'Страница не найдена',
      backHome: 'На главную',
    },
  },
  kk: {
    common: {
      brand: 'AdalAzamat',
      loading: 'Жүктелуде…',
      skipToContent: 'Мазмұнға өту',
    },
    auth: {
      login: 'Кіру',
      register: 'Тіркелу',
      logout: 'Шығу',
      loginTitle: 'Кіру',
      registerTitle: 'Тіркелу',
      fullName: 'Тегі Аты Әкесінің аты',
      lastName: 'Тегі',
      firstName: 'Аты',
      patronymic: 'Әкесінің аты',
      password: 'Құпиясөз',
      noAccount: 'Есептік жазба жоқ па?',
      haveAccount: 'Есептік жазба бар ма?',
    },
    nav: {
      home: 'Басты бет',
      values: 'Құндылықтар',
      goals: 'Мақсаттар',
      activities: 'Интерактивті тапсырмалар',
      tests: 'Тесттер',
      about: 'Жоба туралы',
      login: 'Кіру',
      register: 'Тіркелу',
      certificate: 'Сертификат',
    },
    home: {
      title: 'Adal Azamat — онлайн курс',
      description:
        '«Adal azamat» бағдарламасының қысқаша сипаттамасы және оның құндылықтары. Минималистік дизайн, ыңғайлы навигация және телефон мен ДК үшін бейімделген бет.',
      quoteLine1: 'Әділдік – қағида,',
      quoteLine2: 'жауапкершілік – негіз,',
      quoteLine3: 'прогресс – мақсат',
      quoteAuthor: 'Қ. Тоқаев',
    },
    values: {
      title: 'Құндылықтар',
    },
    goals: {
      title: 'Бағдарлама мақсаттары',
    },
    activities: {
      title: 'Интерактивті тапсырмалар',
    },
    tests: {
      title: 'Тесттер',
    },
    about: {
      title: 'Жоба туралы',
    },
    actions: {
      start: 'Бастау',
      takeActivity: 'Тапсырманы өту',
    },
    progress: {
      continue: 'Жалғастыру',
      completed: 'Орындалды',
    },
    value: {
      examples: 'Мысалдар',
      back: 'Артқа',
    },
    certificate: {
      title: 'Сертификат',
      needAuth: 'Сертификат алу үшін жүйеге кіріңіз.',
      status: ({ done, total }) => `Прогресс: ${done}/${total}`,
      notReady: 'Алдымен барлық тапсырмаларды аяқтаңыз.',
      download: 'Сертификатты жүктеу (PDF)',
      preview: 'Алдын-ала сертификат',
    },
    notFound: {
      title: 'Бет табылмады',
      backHome: 'Басты бетке',
    },
  },
}

function get(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj)
}

export function I18nProvider({ children }) {
  const preferred = useMemo(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('lang') : null
    if (saved) {
      const normalized = saved === 'kz' ? 'kk' : saved
      if (['ru', 'kk'].includes(normalized)) return normalized
    }
    const nav = (typeof navigator !== 'undefined' && navigator.language) || 'ru'
    const lower = nav.toLowerCase()
    return lower.startsWith('kk') || lower.startsWith('kz') ? 'kk' : 'ru'
  }, [])

  const [lang, setLangState] = useState(preferred)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang
      document.documentElement.dir = 'ltr'
    }
    if (typeof window !== 'undefined') {
      // store alias as 'kz' if user had set 'kz' previously; otherwise keep canonical 'kk'
      const prev = window.localStorage.getItem('lang')
      if (prev === 'kz') {
        window.localStorage.setItem('lang', 'kz')
      } else {
        window.localStorage.setItem('lang', lang)
      }
    }
  }, [lang])

  const setLang = (next) => {
    if (next === lang) return
    const normalized = next === 'kz' ? 'kk' : next
    if (!['ru', 'kk'].includes(normalized)) return
    setLangState(normalized)
  }

  const t = useMemo(() => {
    return (key, params) => {
      const value = get(translations[lang], key)
      const fallback = get(translations.ru, key)
      const out = value !== undefined ? value : (fallback !== undefined ? fallback : key)
      if (typeof out === 'function') return out(params || {})
      return out
    }
  }, [lang])

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
