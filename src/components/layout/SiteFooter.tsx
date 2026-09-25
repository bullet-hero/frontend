import { Link } from 'react-router'

import { Icon } from '@/components/ui/Icon'
import { useT } from '@/i18n/useT'
import { COMMUNITY_LINKS } from '@/lib/links'
import { localePath } from '@/lib/paths'

export function SiteFooter() {
  const { lang, t } = useT()

  return (
    <footer className="mt-auto border-t border-bg-3 bg-bg-2">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Bullet Hero</span>
          <Link
            to={localePath(lang, '/notes/privacy-policy')}
            className="text-fg-1 transition-colors hover:text-fg-2 hover:underline"
          >
            {t.footer.privacy}
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <ul className="flex items-center gap-1">
            {COMMUNITY_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={t.footer.links[link.id]}
                  className="flex size-8 items-center justify-center rounded-small text-fg-1 transition-colors hover:bg-bg-hovered hover:text-fg-2 focus-visible:bg-bg-hovered focus-visible:outline-none"
                >
                  <Icon name={link.icon} className="size-4" label={t.footer.links[link.id]} />
                </a>
              </li>
            ))}
          </ul>
          <span className="text-fg-1">{t.footer.version({ version: __APP_VERSION__ })}</span>
        </div>
      </div>
    </footer>
  )
}
