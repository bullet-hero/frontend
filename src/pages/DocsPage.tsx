import { useParams } from 'react-router'

import { DocsTree } from '@/components/content/DocsTree'
import { MarkdownPage } from '@/components/content/MarkdownPage'
import { useContentEntry } from '@/content/useContentEntry'
import { NotFoundPage } from './NotFoundPage'

export function DocsPage() {
  const params = useParams()
  const slug = params['*'] ?? ''
  const found = useContentEntry(`/docs/${slug}`)

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <DocsTree />
      <div className="min-w-0 flex-1">
        {found ? (
          <MarkdownPage entry={found.entry} isFallback={found.isFallback} />
        ) : (
          <NotFoundPage />
        )}
      </div>
    </div>
  )
}
