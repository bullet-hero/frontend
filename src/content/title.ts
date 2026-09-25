import { dicts, type Lang } from '@/i18n'
import { findEntry, tagLabel } from './index'

const SITE = 'Bullet Hero'

// The prerendered head and client-side navigation both set the document title,
// and they must agree: a page reached by a link has to read exactly like the
// same page loaded directly. Both call this, so the rule lives in one place.

/**
 * Document title of a page: its heading, then the site name.
 *
 * `path` is language-less (`/docs/editor`, `''` for the home page). A path
 * nothing answers to yields the bare site name.
 */
export function pageTitle(lang: Lang, path: string): string {
  const t = dicts[lang]
  const [section] = path.split('/').filter(Boolean)
  const heading =
    findEntry(lang, path)?.entry.title ??
    (section === 'docs'
      ? t.docs.title
      : section === 'notes'
        ? t.notes.title
        : section === 'tags'
          ? tagLabel(lang, path.slice('/tags/'.length))
          : undefined)

  return heading ? `${heading} - ${SITE}` : SITE
}
