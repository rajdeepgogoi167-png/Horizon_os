import { animate } from 'animejs'
import { useEffect, useRef } from 'react'

export function TextRepel({ text, className }: { text: string; className?: string }) {
  const container = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const root = container.current
    if (!root) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const glyphs = Array.from(root.querySelectorAll('i'))
    const running = new Map<HTMLElement, ReturnType<typeof animate>>()
    function update(event?: PointerEvent) {
      if (event && (media.matches || event.pointerType === 'touch')) return
      for (const glyph of glyphs) {
        const bounds = glyph.parentElement!.getBoundingClientRect()
        const dx = event ? bounds.left + bounds.width / 2 - event.clientX : 0
        const dy = event ? bounds.top + bounds.height / 2 - event.clientY : 0
        const distance = Math.hypot(dx, dy)
        const force = Math.max(0, 1 - distance / 64) * 13 / Math.max(distance, 1)
        running.get(glyph)?.cancel()
        running.set(glyph, animate(glyph, { x: dx * force, y: dy * force, duration: event ? 120 : 350, ease: 'outCubic' }))
      }
    }
    const reset = () => update()
    root.addEventListener('pointermove',update)
    root.addEventListener('pointerleave',reset)
    return () => {
      root.removeEventListener('pointermove',update)
      root.removeEventListener('pointerleave',reset)
      running.forEach(animation => animation.revert())
    }
  }, [text])
  return <span ref={container} className={className}><span className="sr-only">{text}</span><span aria-hidden="true">{Array.from(text,(letter,i) => <span key={i} style={{display:'inline-block'}}><i style={{display:'inline-block',fontStyle:'normal'}}>{letter === ' ' ? '\u00a0' : letter}</i></span>)}</span></span>
}
