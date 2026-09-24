import { MarkdownPage } from '@/components/content/MarkdownPage'
import type { ContentEntry } from '@/content'
import { DocsBreadcrumbs } from './DocsBreadcrumbs'
import { DocsPager } from './DocsPager'
import { DocsTocDisclosure, DocsTocRail } from './DocsToc'
import { useDocsScroll } from './useDocsScroll'

/** A docs page inside the docs layout: crumbs, contents, the article, the pager. */
export function DocsArticle({ entry, isFallback }: { entry: ContentEntry; isFallback: boolean }) {
  useDocsScroll()

  return (
    <div className="flex min-w-0 flex-1 gap-8">
      <div className="min-w-0 flex-1">
        <DocsBreadcrumbs entry={entry} />
        <DocsTocDisclosure headings={entry.headings} />
        <MarkdownPage entry={entry} isFallback={isFallback} />
        <DocsPager entry={entry} />
      </div>
      <DocsTocRail headings={entry.headings} />
    </div>
  )
}
