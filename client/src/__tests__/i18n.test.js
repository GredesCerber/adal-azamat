import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { dictionaries, detectLang } from '../i18n.jsx'

const flatten = (obj, prefix = '') => Object.entries(obj).flatMap(([k, v]) =>
  v && typeof v === 'object' && !Array.isArray(v) ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`])
// Plural forms differ between languages, so they count as one key.
const keys = (lang) => [...new Set(flatten(dictionaries[lang]).map((k) => k.replace(/_(one|few|many|other)$/, '')))].sort()

describe('dictionaries', () => {
  it('have the same keys in EN, RU and KK', () => {
    expect(keys('ru')).toEqual(keys('en'))
    expect(keys('kk')).toEqual(keys('en'))
  })

  it('follow the browser language, English for unknown ones', () => {
    expect(detectLang(null, ['ru-RU'])).toBe('ru')
    expect(detectLang(null, ['kk-KZ'])).toBe('kk')
    expect(detectLang(null, ['de-DE'])).toBe('en')
    expect(detectLang('kz', ['en-US'])).toBe('kk')
  })
})

describe('source', () => {
  const root = path.resolve(__dirname, '..')
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
  const sources = walk(root).filter((f) => /\.jsx?$/.test(f) && !/(__tests__|i18n|[\\/]data[\\/]|\.test\.)/.test(f))
  const strip = (code) => code.replace(/\{?\/\*[\s\S]*?\*\/\}?/g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
    // Regular expressions that recognise the Russian replies of the embedded exercises are not UI text.
    .replace(/\/[^/\n]*[А-Яа-яЁё][^/\n]*\/[a-z]*/g, '')

  it('has no hard-coded Cyrillic text in components', () => {
    const hits = sources.filter((f) => /[А-Яа-яЁё]{3,}/.test(strip(fs.readFileSync(f, 'utf8'))))
    expect(hits.map((f) => path.relative(root, f))).toEqual([])
  })

  it('ships no answer key to the browser', () => {
    const hits = walk(root).filter((f) => /\.jsx?$/.test(f) && !/(__tests__|\.test\.)/.test(f))
      .filter((f) => /\bcorrect:\s*\d/.test(fs.readFileSync(f, 'utf8')))
    expect(hits.map((f) => path.relative(root, f))).toEqual([])
  })
})
