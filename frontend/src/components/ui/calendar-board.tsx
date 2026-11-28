import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import './cue-calendar.css'

type OpenAction = (action: () => void) => void

export type CalendarDay = {
  key: string
  number?: number
  label?: string
  active?: boolean
  today?: boolean
  outsideMonth?: boolean
  icon?: ReactNode
  dot?: 'red' | 'teal'
  read?: boolean
  detail?: {
    title: string
    body: (openAction: OpenAction) => ReactNode
  }
}

type CalendarBoardProps = {
  label: string
  className?: string
  toolbar: ReactNode
  headings: ReactNode
  days: CalendarDay[]
  onDayOpened?: (key: string) => void
}

function animateCard(card: HTMLDialogElement, origin: HTMLButtonElement | null, reverse = false) {
  if (!origin || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const from = origin.getBoundingClientRect()
  const to = card.getBoundingClientRect()
  const x = from.x + from.width / 2 - to.x - to.width / 2
  const y = from.y + from.height / 2 - to.y - to.height / 2
  const small = { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: 0.2 }
  const full = { transform: 'none', opacity: 1 }
  return card.animate(reverse ? [full, small] : [small, full], {
    duration: reverse ? 200 : 370,
    easing: 'cubic-bezier(.22,1,.36,1)',
  })
}

export function CalendarBoard({ label, className = '', toolbar, headings, days, onDayOpened }: CalendarBoardProps) {
  const titleId = useId()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const selected = days.find(day => day.key === selectedKey)
  const dialog = useRef<HTMLDialogElement>(null)
  const origin = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  const nextAction = useRef<() => void>(null)

  useLayoutEffect(() => {
    const card = dialog.current
    if (!selectedKey || !card) return
    card.showModal()
    const animation = animateCard(card, origin.current)
    return () => animation?.cancel()
  }, [selectedKey])

  function close() {
    const card = dialog.current
    if (!card || closing.current) return
    closing.current = true
    const animation = animateCard(card, origin.current, true)
    if (animation) animation.onfinish = () => card.close()
    else card.close()
  }

  function runAfterClose(action: () => void) {
    if (closing.current) return
    closing.current = true
    nextAction.current = action
    dialog.current?.close()
  }

  return <section className={`cue-calendar ${className}`} aria-label={label}>
    <div className="calendar-wrapper">
      <div className="cal-navbar">{toolbar}</div>
      <div className="cal-header-row">{headings}</div>
      <div className="cal-grid">
        {days.map(day => {
          const cellClass = `cal-cell${day.active ? ' active-day' : ''}${day.outsideMonth ? ' outside-month' : ''}`
          if (!day.detail) return <span key={day.key} className={`${cellClass}${day.number ? '' : ' is-blank'}`}>
            {day.number && <span className="day-num">{day.number}</span>}
          </span>

          return <button key={day.key} type="button" className={`${cellClass} opens-day${day.dot ? ' has-event' : ''}`}
            aria-label={day.label} aria-current={day.today ? 'date' : undefined} aria-haspopup="dialog"
            onClick={event => {
              origin.current = event.currentTarget
              setSelectedKey(day.key)
              onDayOpened?.(day.key)
            }}>
            <span className="day-num">{day.number}</span>
            {day.icon && <span className="icon-slot" aria-hidden="true">{day.icon}</span>}
            {day.dot && <span className={`dot ${day.dot}${day.read ? ' read' : ''}`} aria-hidden="true" />}
          </button>
        })}
      </div>
    </div>
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close() }}
      onClose={() => {
        closing.current = false
        setSelectedKey(null)
        origin.current?.focus()
        const action = nextAction.current
        nextAction.current = null
        action?.()
      }}
      onClick={event => {
        if (event.target !== event.currentTarget) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close()
      }}>
      {selected?.detail && <>
        <div className="expand-header">
          {selected.icon && <span className="expand-icon" aria-hidden="true">{selected.icon}</span>}
          <h2 className="expand-title" id={titleId}>{selected.detail.title}</h2>
          <button type="button" autoFocus className="close-btn" aria-label="Close event" onClick={close}>×</button>
        </div>
        <div className="expand-body">{selected.detail.body(runAfterClose)}</div>
      </>}
    </dialog>
  </section>
}
