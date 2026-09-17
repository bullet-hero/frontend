import { Link } from 'react-router'

import { useT } from '@/i18n/useT'
import { localePath } from '@/lib/paths'

export function NotFoundPage() {
  const { lang, t } = useT()

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-fg-3">{t.notFound.title}</h1>
      <p className="mt-2">{t.notFound.text}</p>
      <Link
        to={localePath(lang)}
        className="mt-6 inline-block text-link transition-colors hover:underline"
      >
        {t.notFound.back}
      </Link>
    </div>
  )
}
