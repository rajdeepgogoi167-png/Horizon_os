import { lazy, Suspense } from 'react'
import { TextRepel } from '../components/ui/text-repel'
const LensClock = lazy(() => import('../components/ui/lens-clock').then(m => ({ default: m.LensClock })))
const EyeTracking = lazy(() => import('../components/ui/eye-tracking').then(m => ({ default: m.EyeTracking })))
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check, CircleCheck, Clock3, FileText, Folder, Inbox, Link2, ListTodo, Plus, Sparkles } from 'lucide-react'
import { dayKey, safeLink, type Item, type Project } from './data'

const itemIcons = { task: ListTodo, link: Link2, note: FileText }

export function ItemRow({ item, project, open, toggle, compact }: {
  item: Item; project?: Project; open: () => void; toggle: () => void; compact?: boolean
}) {
  const Icon = itemIcons[item.kind]
  const url = item.kind === 'link' ? safeLink(item.content) : null
  const done = item.kind === 'task' && item.stage === 'Done'
  return (
    <div className="item-row">
      {item.kind === 'task' && !compact
        ? <button aria-label={done ? `Reopen ${item.title}` : `Complete ${item.title}`} aria-pressed={done} className="task-check" onClick={toggle}>{done && <Check size={13} />}</button>
        : <span className={`item-icon ${item.kind}`}><Icon size={15} /></span>}
      <button className="item-info" onClick={open}>
        <span className={done ? 'done' : ''}>{item.title}</span>
        {(project || compact || item.kind !== 'task') && <small>{project?.title ?? { task: 'Task', link: 'Saved link', note: 'Note' }[item.kind]}</small>}
      </button>
      {url ? <a className="icon-button row-action" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open link for ${item.title}`}><ArrowUpRight size={17} /></a>
        : compact ? <button className="icon-button row-action" aria-label={`Edit ${item.title}`} onClick={open}><ArrowUpRight size={15} /></button>
          : item.kind === 'task' && <span className={`pill ${done ? 'complete' : item.stage === 'In progress' ? 'progress' : ''}`}>{item.stage}</span>}
    </div>
  )
}

export function ProjectRow({ project, items }: { project: Project; items: Item[] }) {
  const tasks = items.filter(item => item.projectId === project.id && item.kind === 'task')
  const done = tasks.filter(item => item.stage === 'Done').length
  return (
    <a className="project-row" href={`#project/${project.id}`}>
      <span className={`project-icon ${project.color}`}><Folder size={16} /></span>
      <span><strong>{project.title}</strong><small>{tasks.length ? `${done} of ${tasks.length} tasks complete` : 'No tasks yet'}</small></span>
      <ArrowUpRight className="project-arrow" size={16} />
    </a>
  )
}

export function Dashboard({ items, projects, renderItem, capture, addTask }: {
  items: Item[]; projects: Project[]; renderItem: (item: Item, compact?: boolean) => React.ReactNode
  capture: () => void; addTask: () => void
}) {
  const today = dayKey()
  const inbox = items.filter(item => item.inbox)
  const tasks = items.filter(item => item.kind === 'task')
  const todayTasks = tasks.filter(task => task.due === today)
  const done = tasks.filter(task => task.stage === 'Done' && (task.completedOn ?? task.due) === today).length
  const overdue = tasks.filter(task => task.due && task.due < today && task.stage !== 'Done').length
  const pending = todayTasks.filter(task => task.stage !== 'Done').length
  const date = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  return (
    <>
      <div className="page-heading">
        <div><p className="date-label">{date}</p><h1><TextRepel text="Today" /></h1><p>See what’s due, capture what’s new, and keep your projects moving.</p></div>
        <button className="button primary" onClick={capture}><Plus size={18} /> Quick capture</button>
      </div>
      <section className="focus-panel" aria-labelledby="focus-title">
        <div className="focus-content"><div className="focus-label"><Sparkles size={15} /> Daily focus</div>
          <h2 id="focus-title">{pending ? `${pending} ${pending === 1 ? 'task' : 'tasks'} due today` : 'You’re clear for today'}</h2>
          <p>{overdue ? `${overdue} overdue ${overdue === 1 ? 'task needs' : 'tasks need'} your attention.` : 'Review your tasks and decide what to work on next.'}</p>
          <a className="focus-link" href="#tasks">Open tasks <ArrowRight size={15} /></a>
        </div>
        <div className="focus-instruments">
          <Suspense fallback={null}><div className="studio-eyes" aria-hidden="true"><EyeTracking eyeSize={48} gap={9} irisColor="#596966" irisColorSecondary="#bf9873" idleAnimation={false} /></div><LensClock theme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'} className="studio-lens" /></Suspense>
        </div>
      </section>
      <div className="stats">
        <div><span className="metric-icon violet"><ListTodo size={19} /></span><span><small>Due today</small><strong>{pending}</strong></span></div>
        <div><span className="metric-icon peach"><Clock3 size={19} /></span><span><small>Overdue</small><strong>{overdue}</strong></span></div>
        <div><span className="metric-icon teal"><CircleCheck size={19} /></span><span><small>Done today</small><strong>{done}</strong></span></div>
      </div>
      <div className="dashboard-grid">
        <section className="panel today-panel" aria-labelledby="today-title">
          <div className="panel-head"><div><h2 id="today-title">Today’s tasks</h2><p>Tasks scheduled for today</p></div><button className="button secondary small" onClick={addTask}><Plus size={15} /> Add task</button></div>
          <div className="rows">{todayTasks.length ? todayTasks.map(item => renderItem(item)) : <p className="empty">No tasks due today.</p>}</div>
          <a className="panel-footer" href="#tasks">View all tasks <ArrowRight size={15} /></a>
        </section>
        <div className="side-panels">
          <section className="panel" aria-labelledby="inbox-title">
            <div className="panel-head"><h2 id="inbox-title"><Inbox size={18} /> Inbox <span className="count">{inbox.length}</span></h2><a className="icon-button" href="#inbox" aria-label="Open inbox"><ArrowUpRight size={18} /></a></div>
            <div className="rows">{inbox.length ? inbox.slice(0, 3).map(item => renderItem(item, true)) : <p className="empty">Your inbox is clear.</p>}</div>
          </section>
          <section className="panel" aria-labelledby="projects-title">
            <div className="panel-head"><h2 id="projects-title"><Folder size={18} /> Active projects</h2><a className="icon-button" href="#projects" aria-label="Open projects"><ArrowUpRight size={18} /></a></div>
            <div className="rows">{projects.length ? projects.slice(0, 3).map(project => <ProjectRow key={project.id} project={project} items={items} />) : <p className="empty">Create a project to get started.</p>}</div>
          </section>
        </div>
      </div>
    </>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="empty-state"><ArrowDownLeft size={25} /><h2>{title}</h2><p>{description}</p></div>
}
