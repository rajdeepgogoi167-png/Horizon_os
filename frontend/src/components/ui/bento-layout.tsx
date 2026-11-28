import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import './bento-dashboard.css'

export function BentoGrid({
  left,
  right,
  stretch = false,
  ratio = 'balanced',
  className,
}: {
  left: ReactNode
  right: ReactNode
  stretch?: boolean
  ratio?: 'balanced' | '7-5' | '5-7' | '4-8'
  className?: string
}) {
  return (
    <div className={cn('bento-grid', className)} data-stretch={stretch} data-ratio={ratio}>
      <div className="bento-columns">
        <div className="bento-stack">{left}</div>
        <div className="bento-stack">{right}</div>
      </div>
    </div>
  )
}

export function BentoHeading({
  title,
  icon,
  context,
  description,
  actions,
  className,
}: {
  title: ReactNode
  icon?: ReactNode
  context?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('bento-heading', className)}>
      <div className="bento-heading-title">
        {icon && <span className="bento-heading-icon" aria-hidden="true">{icon}</span>}
        <div>
          {context && <p className="bento-heading-context">{context}</p>}
          <h1>{title}</h1>
          {description && <p className="bento-heading-description">{description}</p>}
        </div>
      </div>
      {actions && <div className="bento-heading-actions">{actions}</div>}
    </header>
  )
}

export function BentoSpotlightCard({
  children,
  className,
  variant = 'default',
  reveal = true,
  onPointerMove,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  variant?: 'default' | 'featured' | 'elevated' | 'quiet'
  reveal?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const frame = useRef(0)
  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current)
  }, [])

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    onPointerMove?.(event)
    if (event.pointerType === 'touch') return
    const node = ref.current
    if (!node) return
    const { clientX, clientY } = event
    if (frame.current) cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const rect = node.getBoundingClientRect()
      node.style.setProperty('--mx', `${clientX - rect.left}px`)
      node.style.setProperty('--my', `${clientY - rect.top}px`)
    })
  }, [onPointerMove])

  return (
    <section
      ref={ref}
      data-bento-reveal={reveal ? '' : undefined}
      onPointerMove={handlePointerMove}
      className={cn(
        'bento-card',
        variant === 'featured' && 'bento-card--featured',
        variant === 'elevated' && 'bento-card--elevated',
        variant === 'quiet' && 'bento-card--quiet',
        className,
      )}
      {...props}
    >
      {children}
    </section>
  )
}
