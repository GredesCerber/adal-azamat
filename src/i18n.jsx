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
    nav: {
      home: 'Главная',
      values: 'Ценности',
      goals: 'Цели',
      activities: 'Интерактивные задания',
      tests: 'Тесты',
      about: 'О проекте',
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
    value: {
      examples: 'Примеры',
      back: 'Назад',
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
    nav: {
      home: 'Басты бет',
      values: 'Құндылықтар',
      goals: 'Мақсаттар',
      activities: 'Интерактивті тапсырмалар',
      tests: 'Тесттер',
      about: 'Жоба туралы',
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
    value: {
      examples: 'Мысалдар',
      back: 'Артқа',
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
    if (saved && ['ru', 'kk'].includes(saved)) return saved
    const nav = (typeof navigator !== 'undefined' && navigator.language) || 'ru'
    return nav.toLowerCase().startsWith('kk') ? 'kk' : 'ru'
  }, [])

  const [lang, setLangState] = useState(preferred)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang
      document.documentElement.dir = 'ltr'
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lang', lang)
    }
  }, [lang])

  const setLang = (next) => {
    if (next === lang) return
    if (!['ru', 'kk'].includes(next)) return
    setLangState(next)
  }

  const t = useMemo(() => {
    return (key) => {
      const value = get(translations[lang], key)
      if (value !== undefined) return value
      // Fallback to RU, then key
      return get(translations.ru, key) ?? key
    }
  }, [lang])

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
