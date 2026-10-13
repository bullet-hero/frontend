import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import { Icon } from '@/components/ui/Icon'
import { dicts, LANGS, type Lang } from '@/i18n'
import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'

/** A language as the switch shows it: its own name, then its code, dimmed. */
function LangLabel({ code }: { code: Lang }) {
  return (
    <>
      <span lang={code} className="truncate-line">
        {dicts[code].meta.name}
      </span>
      <span className="opacity-60">{code}</span>
    </>
  )
}

// Outside clicks are caught on pointerdown, not by the root losing focus: Safari
// never focuses a clicked button, so a blur-based close would fire with no
// related target and unmount the menu before the click on an item lands.

/** Switches the site language in place: the address and the page stay the same. */
export function LangSwitch() {
  const { lang, t, setLang } = useT()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()

  useEffect(() => {
    if (open) items.current[LANGS.indexOf(lang)]?.focus()
  }, [open, lang])

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  function choose(code: Lang) {
    setLang(code)
    close()
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const last = LANGS.length - 1
    const at = items.current.findIndex((item) => item === document.activeElement)
    const moves: Record<string, number | undefined> = {
      ArrowDown: at < last ? at + 1 : 0,
      ArrowUp: at > 0 ? at - 1 : last,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (next !== undefined) {
      event.preventDefault()
      items.current[next]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${t.ui.language}: ${dicts[lang].meta.name}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
        className={cn(
          'inline-flex h-9 max-w-48 items-center gap-2 rounded-control border-2 pr-2 pl-3 text-sm text-fg-2 transition-colors hover:border-btn-bg-hovered hover:bg-btn-bg-hovered focus-visible:border-btn-bg-focused focus-visible:outline-none',
          open ? 'border-btn-bg-hovered bg-btn-bg-hovered' : 'border-btn-bg bg-btn-bg',
        )}
      >
        <LangLabel code={lang} />
        <Icon
          name="chevron-right"
          className={cn('text-fg-1 transition-transform', open ? '-rotate-90' : 'rotate-90')}
        />
      </button>

      {open ? (
        <ul
          id={menuId}
          role="menu"
          aria-label={t.ui.language}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 z-20 mt-2 max-h-[calc(100dvh-6rem)] w-max min-w-full overflow-y-auto rounded-panel border-2 border-bg-3 bg-bg-1 p-1.5 shadow-lg [scrollbar-width:thin]"
        >
          {LANGS.map((code, index) => (
            <li key={code} role="none">
              <button
                ref={(item) => {
                  items.current[index] = item
                }}
                type="button"
                role="menuitemradio"
                aria-checked={code === lang}
                tabIndex={-1}
                onClick={() => choose(code)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-6 rounded-small border-2 border-transparent px-2.5 py-1.5 text-left text-sm transition-colors focus-visible:border-focus focus-visible:outline-none',
                  code === lang
                    ? 'bg-bg-checked text-fg-3'
                    : 'text-fg-2 hover:bg-bg-hovered focus-visible:bg-bg-hovered',
                )}
              >
                <LangLabel code={code} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
