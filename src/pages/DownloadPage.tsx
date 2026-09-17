import { MarkdownPage } from '@/components/content/MarkdownPage'
import { useContentEntry } from '@/content/useContentEntry'
import { NotFoundPage } from './NotFoundPage'

export function DownloadPage() {
  const found = useContentEntry('/download')

  if (!found) return <NotFoundPage />
  return <MarkdownPage entry={found.entry} isFallback={found.isFallback} />
}
