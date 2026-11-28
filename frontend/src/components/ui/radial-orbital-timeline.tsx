import { useEffect, useId, useRef, useState, type ElementType } from 'react'
import { ArrowRight, Link2, Pause, Play, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import './radial-orbital-timeline.css'

type NodeId = string | number

export type TimelineItem = {
  id: NodeId
  title: string
  date: string
  icon: ElementType
  status: 'completed' | 'in-progress' | 'pending'
  content?: string
  dateTime?: string
  relatedIds?: NodeId[]
  energy?: number
}

const statuses = { completed: 'Complete', 'in-progress': 'In progress', pending: 'To do' }
const motionPreference = '(prefers-reduced-motion: reduce)'

export default function RadialOrbitalTimeline({
  timelineData,
  onOpenItem,
  autoRotate = true,
}: {
  timelineData: TimelineItem[]
  onOpenItem?: (id: NodeId) => void
  autoRotate?: boolean
}) {
  const id = useId()
  const [activeId, setActiveId] = useState<NodeId | null>(null)
  const [rotating, setRotating] = useState(autoRotate)
  const [focused, setFocused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia(motionPreference).matches)
  const nodes = useRef(new Map<NodeId, HTMLButtonElement>())
  const angleRef = useRef(0)
  const activeIndex = timelineData.findIndex(item => item.id === activeId)
  const active = timelineData[activeIndex]
  const orbiting = rotating && !focused && !reducedMotion && !active
  const connected = active ? timelineData.filter(item => active.relatedIds?.includes(item.id)) : []

  useEffect(() => {
    const preference = matchMedia(motionPreference)
    function update() { setReducedMotion(preference.matches) }
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  // Smooth RAF-driven orbital motion with zero React state re-renders per frame
  useEffect(() => {
    if (!orbiting || !timelineData.length) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      angleRef.current = (angleRef.current + dt * 9) % 360
      timelineData.forEach((item, index) => {
        const el = nodes.current.get(item.id)
        if (!el) return
        const rad = ((index * 360) / timelineData.length + angleRef.current) * (Math.PI / 180)
        el.style.left = `${50 + 37 * Math.cos(rad)}%`
        el.style.top = `${50 + 37 * Math.sin(rad)}%`
      })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [orbiting, timelineData])

  return (
    <div
      className="orbit-timeline"
      data-orbiting={orbiting}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && active) {
          nodes.current.get(active.id)?.focus()
          setActiveId(null)
        }
      }}
    >
      {autoRotate && !reducedMotion && (
        <Button type="button" variant="outline" size="sm" className="orbit-playback" onClick={() => setRotating(previous => !previous)}>
          {rotating ? <Pause size={14} /> : <Play size={14} />}
          {rotating ? 'Pause rotation' : 'Resume rotation'}
        </Button>
      )}
      <div className="orbit-plot">
        <div className="orbit-ring" aria-hidden="true" />
        <div className="orbit-core" aria-hidden="true"><span /></div>
        {timelineData.map((item, index) => {
          const expanded = item.id === active?.id
          const offset = active ? 90 - (activeIndex * 360) / timelineData.length : angleRef.current
          const angle = (((index * 360) / timelineData.length + offset) * Math.PI) / 180
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              ref={node => {
                if (node) nodes.current.set(item.id, node)
                else nodes.current.delete(item.id)
              }}
              className="orbit-node"
              aria-label={item.title}
              aria-expanded={expanded}
              aria-controls={expanded ? id : undefined}
              data-related={connected.includes(item)}
              style={{ left: `${50 + 37 * Math.cos(angle)}%`, top: `${50 + 37 * Math.sin(angle)}%` }}
              onClick={() => setActiveId(expanded ? null : item.id)}
            >
              <Icon size={17} aria-hidden="true" />
              <span aria-hidden="true">{item.title}</span>
            </button>
          )
        })}
      </div>
      {active && (
        <Card id={id} className="orbit-detail">
          <CardHeader className="orbit-detail-header">
            <div className="orbit-detail-meta">
              <Badge variant="outline" data-status={active.status}>{statuses[active.status]}</Badge>
              <time dateTime={active.dateTime}>{active.date}</time>
            </div>
            <CardTitle className="orbit-detail-title">{active.title}</CardTitle>
          </CardHeader>
          <CardContent className="orbit-detail-body">
            {active.content && <p>{active.content}</p>}
            {active.energy !== undefined && (
              <div className="orbit-energy">
                <span><Zap size={12} /> Energy level</span>
                <span>{active.energy}%</span>
                <progress aria-label="Energy level" max={100} value={active.energy} />
              </div>
            )}
            {connected.length > 0 && (
              <div className="orbit-connections">
                <span><Link2 size={12} /> Connected nodes</span>
                {connected.map(item => (
                  <Button
                    key={item.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveId(item.id)
                      nodes.current.get(item.id)?.focus()
                    }}
                  >
                    {item.title}
                    <ArrowRight size={13} />
                  </Button>
                ))}
              </div>
            )}
            {onOpenItem && (
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenItem(active.id)}>
                Edit task <ArrowRight size={14} />
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
