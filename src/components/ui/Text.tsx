import type { ComponentPropsWithoutRef } from 'react'

import { cn } from '@/lib/cn'

/** Port of the game's `.text1.header`: the section rule inside a panel. */
export function SectionHeading({ className, ...props }: ComponentPropsWithoutRef<'h2'>) {
  return (
    <h2
      className={cn('border-b-2 border-bg-3 pb-2 text-2xl font-bold text-fg-3', className)}
      {...props}
    />
  )
}

export function Chip({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span
      className={cn('rounded-small bg-bg-3 px-2 py-0.5 text-sm text-fg-2', className)}
      {...props}
    />
  )
}
