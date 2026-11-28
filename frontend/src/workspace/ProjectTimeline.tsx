import { useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, ListTodo } from 'lucide-react'
import { BentoGrid, BentoSpotlightCard } from '@/components/ui/bento-layout'
import RadialOrbitalTimeline, { type TimelineItem } from '@/components/ui/radial-orbital-timeline'
import type { Item, Stage } from './data'
import { EmptyState } from './Views'
import './workspace-tools.css'

const pageSize = 6
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const statuses: Record<Stage, TimelineItem['status']> = { 'To do': 'pending', 'In progress': 'in-progress', Done: 'completed' }

export default function ProjectTimeline({ items, openItem }: { items: Item[]; openItem: (item: Item) => void }) {
  const [requestedPage, setPage] = useState(0)
  const datedTasks = items.flatMap<{ item: Item; node: TimelineItem & { dateTime: string } }>(item => {
    if (item.kind !== 'task') return []
    const completedOn = item.stage === 'Done' ? item.completedOn : undefined
    const dateTime = completedOn || item.due
    const date = new Date(`${dateTime}T12:00:00`)
    if (!dateTime || Number.isNaN(date.getTime())) return []
    return [{
      item,
      node: {
        id: item.id,
        title: item.title,
        content: item.content.trim(),
        icon: ListTodo,
        status: statuses[item.stage],
        date: `${completedOn ? 'Completed' : 'Due'} ${dateFormat.format(date)}`,
        dateTime,
      },
    }]
  }).sort((left, right) => left.node.dateTime.localeCompare(right.node.dateTime))

  if (!datedTasks.length) {
    return (
      <BentoSpotlightCard variant="quiet" className="panel">
        <EmptyState title="No dated tasks yet" description="Add a due date to a project task to see it on the timeline." />
      </BentoSpotlightCard>
    )
  }

  const pages = Math.ceil(datedTasks.length / pageSize)
  const page = Math.min(requestedPage, pages - 1)
  const visibleTasks = datedTasks.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <BentoGrid
      ratio="7-5"
      left={
        <BentoSpotlightCard className="panel project-timeline" aria-label="Project timeline" reveal={false}>
          <div className="panel-head">
            <h2>Timeline</h2>
            {pages > 1 && (
              <div className="inline-actions timeline-page-controls">
                <button type="button" className="icon-button" aria-label="Previous timeline page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /></button>
                <span role="status">Page {page + 1} of {pages}</span>
                <button type="button" className="icon-button" aria-label="Next timeline page" disabled={page === pages - 1} onClick={() => setPage(page + 1)}><ChevronRight size={18} /></button>
              </div>
            )}
          </div>
          <RadialOrbitalTimeline
            key={page}
            timelineData={visibleTasks.map(({ node }) => node)}
            autoRotate={false}
            onOpenItem={id => {
              const task = visibleTasks.find(({ node }) => node.id === id)
              if (task) openItem(task.item)
            }}
          />
        </BentoSpotlightCard>
      }
      right={
        <BentoSpotlightCard variant="elevated" className="panel">
          <div className="panel-head">
            <h2>Dated tasks</h2>
            <span className="count">{datedTasks.length}</span>
          </div>
          <ol className="rows timeline-records" start={page * pageSize + 1}>
            {visibleTasks.map(({ item, node }) => (
              <li key={item.id}>
                <button type="button" className="item-row tool-record" onClick={() => openItem(item)}>
                  <span className="item-info">
                    <span className={item.stage === 'Done' ? 'done' : ''}>{item.title}</span>
                    <small><time dateTime={node.dateTime}>{node.date}</time> · {item.stage}</small>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </BentoSpotlightCard>
      }
    />
  )
}
