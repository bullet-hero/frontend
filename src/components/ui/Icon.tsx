import { cn } from '@/lib/cn'

/** Every symbol in `public/icons.svg`. Keep in lockstep with that file. */
export type IconName =
  | 'home'
  | 'back'
  | 'find'
  | 'sort'
  | 'view-grid'
  | 'view-list'
  | 'chevron-left'
  | 'chevron-right'
  | 'community'
  | 'help'
  | 'info'
  | 'settings'
  | 'download'
  | 'lock'
  | 'spinner'
  | 'error'
  | 'close'
  | 'menu'
  | 'discord'
  | 'github'
  | 'youtube'

type IconProps = {
  name: IconName
  className?: string
  /** Omit for decorative icons; the label makes the icon its own accessible name. */
  label?: string
}

export function Icon({ name, className, label }: IconProps) {
  return (
    <svg
      className={cn('size-5 shrink-0 fill-current', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {label ? <title>{label}</title> : null}
      <use href={`/icons.svg#${name}`} />
    </svg>
  )
}
