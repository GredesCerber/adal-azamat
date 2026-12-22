import { useI18n, LANGS } from '../../i18n.jsx'

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('common.language')} className="inline-flex shrink-0 rounded-lg border border-slate-300 overflow-hidden">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`min-h-[44px] min-w-[44px] px-2 text-sm font-semibold ${lang === code ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'}`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
