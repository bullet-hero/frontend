import { useParams } from 'react-router'

import { DocsTree } from '@/components/content/DocsTree'
import { DocsArticle } from '@/components/docs/DocsArticle'
import { DocsNotFound } from '@/components/docs/DocsNotFound'
import { useContentEntry } from '@/content/useContentEntry'

export function DocsPage() {
  const params = useParams()
  const slug = params['*'] ?? ''
  const found = useContentEntry(`/docs/${slug}`)

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <DocsTree />
      {found ? (
        <DocsArticle entry={found.entry} isFallback={found.isFallback} />
      ) : (
        <div className="min-w-0 flex-1">
          <DocsNotFound slug={slug} />
        </div>
      )}
    </div>
  )
}
