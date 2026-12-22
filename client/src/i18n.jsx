import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import en from './i18n/en.js'
import ru from './i18n/ru.js'
import kk from './i18n/kk.js'

export const dictionaries = { en, ru, kk }
export const LANGS = ['en', 'ru', 'kk']
const LOCALES = { en: 'en-GB', ru: 'ru-RU', kk: 'kk-KZ' }

const normalize = (code) => {
  const short = String(code || '').toLowerCase().slice(0, 2)
  const lang = short === 'kz' ? 'kk' : short
  return LANGS.includes(lang) ? lang : null
}

// The saved choice, else the first browser language we have, else English.
export function detectLang(saved, browser = []) {
  return normalize(saved) || browser.map(normalize).find(Boolean) || 'en'
}

const lookup = (dict, key) => key.split('.').reduce((node, part) => node?.[part], dict)

export function translate(lang, key, params) {
  let value = lookup(dictionaries[lang], key)
  if (value === undefined && params?.count !== undefined) {
    const form = new Intl.PluralRules(LOCALES[lang]).select(params.count)
    value = lookup(dictionaries[lang], `${key}_${form}`) ?? lookup(dictionaries[lang], `${key}_other`)
  }
  if (typeof value !== 'string') return key
  return value.replace(/\{(\w+)\}/g, (all, name) => (params?.[name] ?? all))
}

export const formatDateTime = (lang, ts) =>
  new Intl.DateTimeFormat(LOCALES[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(ts)

export const monthName = (lang, month) =>
  new Intl.DateTimeFormat(LOCALES[lang], { month: 'long' }).format(new Date(2026, month - 1, 1))

// The message for a failed request, by the server's error code.
export function errorKey(error) {
  if (error?.status === 429) return 'errors.RATE_LIMIT'
  const code = error?.data?.code
  if (code && lookup(en, `errors.${code}`)) return `errors.${code}`
  if (error?.status === 401) return 'errors.SESSION'
  return error?.status && error.status < 500 ? 'errors.UNKNOWN' : 'errors.OFFLINE'
}

const I18nContext = createContext({ lang: 'ru', setLang: () => {}, t: (key) => key })

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => {
    let saved = null
    try { saved = window.localStorage.getItem('lang') } catch { /* storage blocked */ }
    return detectLang(saved, [...(navigator.languages || []), navigator.language])
  })

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => ({
    lang,
    // Only an explicit choice is stored; until then the browser language decides.
    setLang: (next) => {
      const chosen = normalize(next)
      if (!chosen) return
      try { window.localStorage.setItem('lang', chosen) } catch { /* storage blocked */ }
      setLang(chosen)
    },
    t: (key, params) => translate(lang, key, params),
  }), [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
