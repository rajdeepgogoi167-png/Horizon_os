import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[var(--radius-xs)] border px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium tracking-[-0.01em] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:ring-offset-1',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--accent-soft)] text-[var(--accent)]',
        secondary:
          'border-[var(--line)] bg-[var(--surface-inset)] text-[var(--ink-secondary)]',
        destructive:
          'border-transparent bg-[var(--accent-fill)] text-[var(--accent-ink)]',
        outline: 'border-[var(--line-strong)] bg-transparent text-[var(--ink)]',
        brass: 'border-transparent bg-[var(--wood-soft)] text-[var(--wood-ink)]',
        sage: 'border-transparent bg-[var(--sage-soft)] text-[var(--sage)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
