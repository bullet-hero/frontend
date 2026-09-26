import { dicts, LANGS } from '@/i18n'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'

/** Switches the site language in place: the address and the page stay the same. */
export function LangSwitch() {
  const { lang, t, setLang } = useT()

  return (
    <div className="flex items-center gap-1" role="group" aria-label={t.ui.language}>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === lang}
          onClick={() => setLang(code)}
          className={cn(
            'cursor-pointer rounded-small px-2 py-1 text-sm transition-colors focus-visible:outline-none',
            code === lang
              ? 'bg-bg-checked text-fg-3'
              : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
          )}
        >
          <abbr title={dicts[code].meta.name} className="no-underline">
            {code.toUpperCase()}
          </abbr>
        </button>
      ))}
    </div>
  )
}
