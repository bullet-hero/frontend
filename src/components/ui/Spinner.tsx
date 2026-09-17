import { cn } from '@/lib/cn'
import { Icon } from './Icon'

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <Icon
      name="spinner"
      label={label}
      className={cn('size-6 animate-spin text-fg-2 motion-reduce:animate-none', className)}
    />
  )
}
