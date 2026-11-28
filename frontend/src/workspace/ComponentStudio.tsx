import { lazy, Suspense, useState } from 'react'
import { MotionConfig } from 'framer-motion'
const Surface = lazy(() => import('@/components/ui/dotted-surface'))
const Bento = lazy(() => import('@/components/ui/bento-dashboard'))
const Orbit = lazy(() => import('./OrbitalExample'))
const Calendar = lazy(() => import('@/components/ui/cue-cell-to-card-calendar-expansion'))
const views = ['Dotted surface','Bento dashboard','Orbital timeline','Event calendar'] as const

export default function ComponentStudio(){
  const [view,setView]=useState<typeof views[number]>(views[0])
  return <MotionConfig reducedMotion="user"><div className="component-gallery">
    <div className="segmented view-switch" role="group" aria-label="Component previews">
      {views.map(name=><button key={name} aria-pressed={view===name} onClick={()=>setView(name)}>{name}</button>)}
    </div>
    <Suspense fallback={<p role="status">Loading preview…</p>}>
      {view===views[3] && <><p className="orbit-help">Sample calendar. Select a marked date to open its event card.</p><Calendar /></>}
      {view===views[0] && <section className="dot-preview" aria-label="Animated dotted wave"><Surface /></section>}
      {view===views[1] && <Bento />}
      {view===views[2] && <><p className="orbit-help">Sample project timeline. Select a milestone to see its details and connections.</p><Orbit /></>}
    </Suspense>
  </div></MotionConfig>
}
