import type { ComponentPropsWithoutRef } from 'react'
import { Link } from 'react-router'

import { findEntry } from '@/content'
import { useT } from '@/i18n/useT'
import type { Lang } from '@/i18n'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

type MdLinkProps = ComponentPropsWithoutRef<'a'> & {
  /** Set by `remarkWikiTitles` on an alias-less wiki-link: label it with the target's title. */
  'data-wiki-title'?: string
  /** The `#Heading` part of that wiki-link, verbatim. */
  'data-wiki-heading'?: string
}

/** Title of a wiki-link target in the reader's language, with its heading if it has one. */
function wikiTitle(lang: Lang, href: string, heading: string | undefined): string | undefined {
  const path = href.replace(/#.*$/, '')
  const title = path ? findEntry(lang, path)?.entry.title : undefined
  if (!title) return undefined
  return heading ? `${title} › ${heading}` : title
}

export function MdLink({
  href = '',
  children,
  className,
  'data-wiki-title': autoTitle,
  'data-wiki-heading': heading,
  ...props
}: MdLinkProps) {
  const { lang } = useT()

  // rehype-autolink-headings wraps heading text in an anchor. It must keep the
  // heading's own colour, so it opts out of link styling entirely — a Tailwind
  // utility would otherwise beat the stylesheet's `color: inherit`.
  if (className?.includes('heading-anchor')) {
    return (
      <a href={href} className={className} {...props}>
        {children}
      </a>
    )
  }

  // `/files/` is the downloads volume nginx serves beside the app (game builds),
  // not a route: it must stay a plain download link, without a language prefix
  // and without the router trying to render it.
  if (href.startsWith('/files/')) {
    return (
      <a href={href} download className={cn('text-link hover:underline', className)} {...props}>
        {children}
      </a>
    )
  }

  // Wiki-links and relative markdown links resolve to a language-less route
  // (`/notes/cookie-policy`) so the same source text works from either translation.
  // The reader's language is applied here, at render time.
  if (href.startsWith('/')) {
    const label = autoTitle === undefined ? undefined : wikiTitle(lang, href, heading)
    return (
      <Link to={localePath(lang, href)} className={cn('text-link hover:underline', className)} {...props}>
        {label ?? children}
      </Link>
    )
  }

  if (href.startsWith('#')) {
    return (
      <a href={href} className={cn('text-link hover:underline', className)} {...props}>
        {children}
      </a>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn('text-link hover:underline', className)}
      {...props}
    >
      {children}
    </a>
  )
}

// A wide table must scroll inside its own box; letting it widen the page is the
// single most common way a long-form layout breaks on a phone.
export function MdTable(props: ComponentPropsWithoutRef<'table'>) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table {...props} />
    </div>
  )
}

export function MdImage({ alt = '', ...props }: ComponentPropsWithoutRef<'img'>) {
  return <img alt={alt} loading="lazy" decoding="async" {...props} />
}
