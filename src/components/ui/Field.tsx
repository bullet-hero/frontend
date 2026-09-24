import type { ComponentProps, ComponentPropsWithoutRef } from 'react'

import { useT } from '@/i18n/useT'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

const fieldBase =
  'h-10 w-full rounded-field border-2 border-field-bg bg-field-bg px-3 text-fg-2 ' +
  'transition-colors placeholder:text-fg-1 hover:border-field-border ' +
  'focus:border-focus focus:outline-none'

export function Field({ className, ...props }: ComponentPropsWithoutRef<'input'>) {
  return <input className={cn(fieldBase, className)} {...props} />
}

/** Text field with a leading magnifier and a clear button once it has a value. */
export function SearchField({
  className,
  onClear,
  ...props
}: ComponentProps<'input'> & { onClear?: () => void }) {
  const { t } = useT()
  const hasValue = typeof props.value === 'string' && props.value.length > 0

  return (
    <div className={cn('relative', className)}>
      <Icon
        name="find"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-1"
      />
      <input type="search" className={cn(fieldBase, 'pr-10 pl-10')} {...props} />
      {hasValue && onClear ? (
        <button
          type="button"
          aria-label={t.ui.clearSearch}
          onClick={onClear}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-small p-1 text-fg-1 transition-colors hover:text-fg-2 focus-visible:text-fg-2 focus-visible:outline-none"
        >
          <Icon name="close" className="size-4" />
        </button>
      ) : null}
    </div>
  )
}
