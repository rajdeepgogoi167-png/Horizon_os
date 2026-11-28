import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { Observer } from 'gsap/Observer'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

let registered = false

export function ensureGsap() {
  if (registered) return gsap
  gsap.registerPlugin(ScrollTrigger, Flip, Observer)
  registered = true
  return gsap
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function createSmoothScroll(wrapper?: HTMLElement | Window | null) {
  if (typeof window === 'undefined' || prefersReducedMotion()) return null
  ensureGsap()
  const lenis = new Lenis({
    wrapper: wrapper instanceof HTMLElement ? wrapper : undefined,
    duration: 1.05,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.2,
  })
  lenis.on('scroll', ScrollTrigger.update)
  const update = (time: number) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(update)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(update)
    lenis.destroy()
  }
}

export function animateBentoEntrance(container: HTMLElement | null) {
  if (!container || prefersReducedMotion()) return () => {}
  ensureGsap()
  const ctx = gsap.context(() => {
    const items = container.querySelectorAll<HTMLElement>('[data-bento-reveal]')
    if (!items.length) return
    gsap.fromTo(
      items,
      { autoAlpha: 0, y: 14, scale: 0.99 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: { amount: 0.18, from: 'start' },
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
      },
    )
  }, container)
  return () => ctx.revert()
}

export { gsap, Flip, Observer, ScrollTrigger }
