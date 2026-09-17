import type { ComponentPropsWithoutRef } from 'react'
import { Link } from 'react-router'

import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { localePath } from '@/lib/paths'

export function MdLink({ href = '', children, className, ...props }: ComponentPropsWithoutRef<'a'>) {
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

  // Wiki-links and relative markdown links resolve to a language-less route
  // (`/notes/welcome`) so the same source text works from either translation.
  // The reader's language is applied here, at render time.
  if (href.startsWith('/')) {
    return (
      <Link to={localePath(lang, href)} className={cn('text-link hover:underline', className)} {...props}>
        {children}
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
