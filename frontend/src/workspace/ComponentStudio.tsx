import { lazy, Suspense, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { CalendarDays, ChartNoAxesCombined, Orbit as OrbitIcon, Waves } from 'lucide-react'
import { BentoSpotlightCard } from '@/components/ui/bento-layout'
import './component-studio.css'

const Surface = lazy(() => import('@/components/ui/dotted-surface'))
const Bento = lazy(() => import('@/components/ui/bento-dashboard'))
const Orbit = lazy(() => import('./OrbitalExample'))
const Calendar = lazy(() => import('@/components/ui/cue-cell-to-card-calendar-expansion'))

const previews = {
  surface: { title: 'Dotted surface', icon: Waves, component: Surface, help: null },
  dashboard: { title: 'Bento dashboard', icon: ChartNoAxesCombined, component: Bento, help: null },
  timeline: { title: 'Orbital timeline', icon: OrbitIcon, component: Orbit, help: 'Sample project timeline. Select a milestone to see its details and connections.' },
  calendar: { title: 'Event calendar', icon: CalendarDays, component: Calendar, help: 'Sample calendar. Select a marked date to open its event card.' },
}

type Preview = keyof typeof previews
const previewNames = Object.keys(previews) as Preview[]

export default function ComponentStudio() {
  const [view, setView] = useState<Preview>('surface')
  const { title, component: PreviewComponent, help } = previews[view]

  return (
    <MotionConfig reducedMotion="user">
      <div className="component-gallery">
        <BentoSpotlightCard variant="quiet" className="component-picker" aria-label="Component previews">
          <div className="component-picker-options">
            {previewNames.map(name => {
              const { title: label, icon: Icon } = previews[name]
              return (
                <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}>
                  <Icon size={17} aria-hidden="true" />
                  {label}
                </button>
              )
            })}
          </div>
        </BentoSpotlightCard>
        <BentoSpotlightCard className="component-stage" aria-label={`${title} preview`}>
          {help && <p className="component-preview-help">{help}</p>}
          <Suspense fallback={<p className="component-preview-loading" role="status">Loading preview…</p>}>
            {view === 'surface' ? <div className="dot-preview"><PreviewComponent /></div> : <PreviewComponent />}
          </Suspense>
        </BentoSpotlightCard>
      </div>
    </MotionConfig>
  )
}
