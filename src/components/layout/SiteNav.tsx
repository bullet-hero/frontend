import { NavLink } from 'react-router'

import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

export function SiteNav({ className }: { className?: string }) {
  const { lang, t } = useT()

  const items = [
    { to: localePath(lang), label: t.nav.home, end: true },
    { to: localePath(lang, 'docs'), label: t.nav.docs, end: false },
    { to: localePath(lang, 'notes'), label: t.nav.notes, end: false },
    { to: localePath(lang, 'download'), label: t.nav.download, end: false, accent: true },
  ]

  return (
    <nav className={cn('flex flex-wrap items-center gap-1', className)}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'rounded-control px-3 py-2 transition-colors focus-visible:outline-none',
              item.accent
                ? 'bg-btn-bg-focused text-fg-3 hover:bg-accent focus-visible:bg-accent'
                : isActive
                  ? 'bg-bg-3 text-fg-3'
                  : 'text-fg-1 hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
