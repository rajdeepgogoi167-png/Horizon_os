import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { ensureGsap, prefersReducedMotion } from '../lib/motion'
import './workspace-dialogs.css'

export function Modal({ title, icon: Icon, close, children }: {
  title: string
  icon?: LucideIcon
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    element.querySelector<HTMLElement>('input:not([type="checkbox"])')?.focus()

    const animation = prefersReducedMotion() ? undefined : ensureGsap().fromTo(
      element,
      { opacity: 0, y: 12, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power3.out', clearProps: 'transform,opacity' },
    )

    return () => {
      animation?.revert()
      element.close()
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      className="modal bento-modal"
      aria-labelledby={titleId}
      data-lenis-prevent
      onCancel={event => {
        event.preventDefault()
        close()
      }}
      onClick={event => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="bento-modal-layout">
        <header className="modal-head bento-card">
          {Icon && <span className="modal-icon" aria-hidden="true"><Icon size={20} /></span>}
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
