import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] text-[13px] font-semibold tracking-[-0.01em] transition-[background-color,border-color,color,transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)] disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent-fill)] text-[var(--accent-ink)] shadow-sm hover:bg-[var(--accent-hover)]',
        destructive:
          'bg-[var(--accent-soft)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:bg-[var(--accent-fill)] hover:text-[var(--accent-ink)]',
        outline:
          'border border-[var(--line-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:bg-[var(--hover)] hover:border-[color-mix(in_srgb,var(--ink)_26%,transparent)]',
        secondary:
          'bg-[var(--surface-inset)] text-[var(--ink)] hover:bg-[var(--hover)]',
        ghost:
          'text-[var(--ink-secondary)] hover:bg-[var(--hover)] hover:text-[var(--ink)]',
        link: 'text-[var(--accent)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-[var(--radius-xs)] px-3 text-xs',
        lg: 'h-11 rounded-[var(--radius-sm)] px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
