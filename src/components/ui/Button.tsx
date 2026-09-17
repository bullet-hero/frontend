import type { ComponentPropsWithoutRef } from 'react'

import { cn } from '@/lib/cn'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'default' | 'safe' | 'dangerous' | 'text'

// The game gives every button a 4px border whose colour equals its background,
// so focus RECOLOURS an existing border rather than adding one. That is the
// whole trick: the focus ring costs no layout, so nothing shifts when you tab
// through a row of buttons. Halved to 2px for the web, but the rule stands —
// never swap this for an outline or a ring utility.
const base =
  'inline-flex h-10 items-center justify-center gap-2 rounded-control border-2 px-4 ' +
  'transition-colors focus-visible:border-btn-bg-focused focus-visible:outline-none ' +
  'disabled:pointer-events-none disabled:opacity-40'

const variants: Record<ButtonVariant, string> = {
  default:
    'border-btn-bg bg-btn-bg text-btn-fg hover:border-btn-bg-hovered hover:bg-btn-bg-hovered hover:text-fg-2',
  safe: 'border-btn-bg-safe bg-btn-bg-safe text-btn-fg hover:border-btn-bg-safe-hovered hover:bg-btn-bg-safe-hovered hover:text-fg-2',
  dangerous:
    'border-btn-bg-dangerous bg-btn-bg-dangerous text-btn-fg hover:border-btn-bg-dangerous-hovered hover:bg-btn-bg-dangerous-hovered hover:text-fg-2',
  text: 'border-transparent text-btn-fg hover:text-fg-2',
}

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  variant?: ButtonVariant
  icon?: IconName
}

export function Button({ variant = 'default', icon, className, children, ...props }: ButtonProps) {
  return (
    <button type="button" className={cn(base, variants[variant], className)} {...props}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  )
}
