import { useParams } from 'react-router'

import { Backlinks } from '@/components/content/Backlinks'
import { MarkdownPage } from '@/components/content/MarkdownPage'
import { useContentEntry } from '@/content/useContentEntry'
import { NotFoundPage } from './NotFoundPage'

export function NotePage() {
  const { slug } = useParams()
  const found = useContentEntry(`/notes/${slug ?? ''}`)

  if (!found) return <NotFoundPage />

  return (
    <>
      <MarkdownPage entry={found.entry} isFallback={found.isFallback} />
      <Backlinks route={found.entry.route} />
    </>
  )
}
