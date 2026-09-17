import { useT } from '@/i18n/useT'

export function SiteFooter() {
  const { t } = useT()

  return (
    <footer className="mt-auto border-t border-bg-3 bg-bg-2">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm sm:px-6 lg:px-8">
        <span>Bullet Hero</span>
        <span className="text-fg-1">{t.footer.version(__APP_VERSION__)}</span>
      </div>
    </footer>
  )
}
