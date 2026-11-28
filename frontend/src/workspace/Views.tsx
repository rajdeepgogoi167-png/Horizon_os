import { lazy, Suspense, useId, useState, type ReactNode } from 'react'
import { BentoGrid, BentoHeading, BentoSpotlightCard } from '../components/ui/bento-layout'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check, CircleCheck, Clock3, FileText, Folder, House, Inbox, Link2, ListTodo, Plus, Sparkles, type LucideIcon } from 'lucide-react'
import { dayKey, kinds, safeLink, stages, type Item, type Kind, type Project, type Stage } from './data'
import './workspace-views.css'

const BentoCharts = lazy(() => import('../components/ui/bento-dashboard').then(module => ({ default: module.BentoCharts })))
const LensClock = lazy(() => import('../components/ui/lens-clock').then(m => ({ default: m.LensClock })))
const EyeTracking = lazy(() => import('../components/ui/eye-tracking').then(m => ({ default: m.EyeTracking })))

const itemIcons = { task: ListTodo, link: Link2, note: FileText }
const itemLabels = { task: 'Task', link: 'Link', note: 'Note' }

type RenderItem = (item: Item, compact?: boolean) => ReactNode

export function ItemRow({
  item,
  project,
  open,
  toggle,
  compact,
}: {
  item: Item
  project?: Project
  open: () => void
  toggle: () => void
  compact?: boolean
}) {
  const Icon = itemIcons[item.kind]
  const url = item.kind === 'link' ? safeLink(item.content) : null
  const done = item.kind === 'task' && item.stage === 'Done'
  return (
    <div className="item-row">
      {item.kind === 'task' && !compact ? (
        <button
          aria-label={done ? `Reopen ${item.title}` : `Complete ${item.title}`}
          aria-pressed={done}
          className="task-check"
          onClick={toggle}
        >
          {done && <Check size={12} />}
        </button>
      ) : (
        <span className={`item-icon ${item.kind}`}><Icon size={15} /></span>
      )}
      <button className="item-info" onClick={open}>
        <span className={done ? 'done' : ''}>{item.title}</span>
        {(project || compact || item.kind !== 'task') && (
          <small>{project?.title ?? { task: 'Task', link: 'Saved link', note: 'Note' }[item.kind]}</small>
        )}
      </button>
      {url ? (
        <a
          className="icon-button row-action"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open link for ${item.title}`}
        >
          <ArrowUpRight size={16} />
        </a>
      ) : compact ? (
        <button className="icon-button row-action" aria-label={`Edit ${item.title}`} onClick={open}>
          <ArrowUpRight size={15} />
        </button>
      ) : (
        item.kind === 'task' && (
          <span className={`pill ${done ? 'complete' : item.stage === 'In progress' ? 'progress' : ''}`}>
            {item.stage}
          </span>
        )
      )}
    </div>
  )
}

export function ProjectRow({ project, items }: { project: Project; items: Item[] }) {
  const tasks = items.filter(item => item.projectId === project.id && item.kind === 'task')
  const done = tasks.filter(item => item.stage === 'Done').length
  return (
    <a className="project-row" href={`#project/${project.id}`}>
      <span className={`project-icon ${project.color}`}><Folder size={16} /></span>
      <span>
        <strong>{project.title}</strong>
        <small>{tasks.length ? `${done} of ${tasks.length} tasks complete` : 'No tasks yet'}</small>
      </span>
      <ArrowUpRight className="project-arrow" size={16} />
    </a>
  )
}

function CollectionTile({ title, icon: Icon, count, children }: {
  title: string
  icon: LucideIcon
  count?: number
  children: ReactNode
}) {
  const id = useId()

  return (
    <BentoSpotlightCard className="panel record-collection" aria-labelledby={id}>
      <div className="panel-head">
        <h2 id={id}><Icon size={17} aria-hidden="true" /> {title}</h2>
        {count !== undefined && <span className="count">{count}<span className="sr-only"> items</span></span>}
      </div>
      {children}
    </BentoSpotlightCard>
  )
}

function ItemCollection({ title, icon, items, renderItem, empty }: {
  title: string
  icon: LucideIcon
  items: Item[]
  renderItem: RenderItem
  empty: string
}) {
  return (
    <CollectionTile title={title} icon={icon} count={items.length}>
      <div className="rows">
        {items.length ? items.map(item => renderItem(item)) : <p className="empty">{empty}</p>}
      </div>
    </CollectionTile>
  )
}

function ProjectTile({ project, progress }: { project: Project; progress?: { total: number; done: number } }) {
  const id = useId()

  return (
    <BentoSpotlightCard className="record-preview">
      <a className="record-preview-main" href={`#project/${project.id}`} aria-labelledby={id}>
        <span className="record-preview-icons">
          <span className={`project-icon ${project.color}`}><Folder size={17} aria-hidden="true" /></span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </span>
        <span className="record-preview-title" id={id}>{project.title}</span>
        {project.description && <span className="record-preview-description">{project.description}</span>}
      </a>
      <div className="record-preview-meta">
        {progress ? (
          <>
            <span>{progress.done} of {progress.total} tasks complete</span>
            <progress value={progress.done} max={progress.total} aria-label={`Tasks complete for ${project.title}`} />
          </>
        ) : 'No tasks yet'}
      </div>
    </BentoSpotlightCard>
  )
}

function ItemPreview({ item, project, open }: { item: Item; project?: Project; open: () => void }) {
  const id = useId()
  const Icon = itemIcons[item.kind]
  const url = item.kind === 'link' ? safeLink(item.content) : null

  return (
    <BentoSpotlightCard className="record-preview">
      <button className="record-preview-main" type="button" onClick={open} aria-labelledby={id}>
        <span className="record-preview-icons">
          <span className={`item-icon ${item.kind}`}><Icon size={17} aria-hidden="true" /></span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </span>
        <span className="record-preview-title" id={id}>{item.title}</span>
        {item.kind === 'note' && item.content && <span className="record-preview-description">{item.content}</span>}
        {url && <span className="record-preview-description">{new URL(url).hostname}</span>}
      </button>
      {(project || url) && (
        <div className="record-preview-meta record-preview-source">
          {project && <span>{project.title}</span>}
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Visit site for ${item.title}`}>
              Visit site <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </BentoSpotlightCard>
  )
}

export function RecordWorkspace({ view, items, projects, shelf, renderItem, openItem, capture, taskStage }: {
  view: 'inbox' | 'tasks' | 'projects' | 'project' | 'notes' | 'links'
  items: Item[]
  projects: Project[]
  shelf: ReactNode
  renderItem: RenderItem
  openItem: (item: Item) => void
  capture: (kind: Kind) => void
  taskStage?: Stage
}) {
  let content: ReactNode
  let secondary: ReactNode

  if (view === 'inbox') {
    content = <ItemCollection title="To sort" icon={Inbox} items={items} renderItem={renderItem} empty="Your inbox is clear." />
    secondary = (
      <CollectionTile title="Capture to inbox" icon={Plus}>
        <div className="record-capture">
          {kinds.map(kind => {
            const Icon = itemIcons[kind]
            return <button key={kind} type="button" className="button secondary small" onClick={() => capture(kind)}><Icon size={15} aria-hidden="true" /> {itemLabels[kind]}</button>
          })}
        </div>
      </CollectionTile>
    )
  } else if (view === 'tasks') {
    if (taskStage) {
      content = <ItemCollection title={taskStage} icon={ListTodo} items={items} renderItem={renderItem} empty="No tasks in this stage." />
    } else {
      const open = items.filter(item => item.stage !== 'Done')
      const completed = items.filter(item => item.stage === 'Done')
      content = <ItemCollection title="Open tasks" icon={ListTodo} items={open} renderItem={renderItem} empty="No open tasks." />
      secondary = <ItemCollection title="Completed" icon={CircleCheck} items={completed} renderItem={renderItem} empty="No completed tasks yet." />
    }
  } else if (view === 'project') {
    content = <ItemCollection title="Tasks" icon={ListTodo} items={items.filter(item => item.kind === 'task')} renderItem={renderItem} empty="No tasks in this project." />
    secondary = (
      <>
        <ItemCollection title="Links" icon={Link2} items={items.filter(item => item.kind === 'link')} renderItem={renderItem} empty="No links in this project." />
        <ItemCollection title="Notes" icon={FileText} items={items.filter(item => item.kind === 'note')} renderItem={renderItem} empty="No notes in this project." />
      </>
    )
  } else if (view === 'projects') {
    const progress = new Map<string, { total: number; done: number }>()
    for (const item of items) {
      if (item.kind !== 'task' || !item.projectId) continue
      const count = progress.get(item.projectId) ?? { total: 0, done: 0 }
      count.total += 1
      if (item.stage === 'Done') count.done += 1
      progress.set(item.projectId, count)
    }
    content = projects.length ? (
      <div className="record-tiles">
        {projects.map(project => <ProjectTile key={project.id} project={project} progress={progress.get(project.id)} />)}
      </div>
    ) : (
      <BentoSpotlightCard><EmptyState title="No projects yet" description="Create your first project to organize related work." /></BentoSpotlightCard>
    )
  } else {
    const projectById = new Map(projects.map(project => [project.id, project]))
    content = items.length ? (
      <div className="record-tiles">
        {items.map(item => <ItemPreview key={item.id} item={item} project={projectById.get(item.projectId)} open={() => openItem(item)} />)}
      </div>
    ) : (
      <BentoSpotlightCard>
        <EmptyState title={view === 'notes' ? 'No notes yet' : 'No links to show'} description={view === 'notes' ? 'Add a note to start writing.' : 'Save a link or check another filter.'} />
      </BentoSpotlightCard>
    )
  }

  return secondary || shelf ? (
    <BentoGrid className="record-workspace" ratio="7-5" left={content} right={<>{secondary}{shelf}</>} />
  ) : content
}

export function TaskBoard({ items, shelf, renderItem, moveItem }: {
  items: Item[]
  shelf: ReactNode
  renderItem: RenderItem
  moveItem: (item: Item, stage: Stage) => void
}) {
  const [draggedItem, setDraggedItem] = useState<string>()
  const [dropStage, setDropStage] = useState<Stage>()

  function clearDrag() {
    setDraggedItem(undefined)
    setDropStage(undefined)
  }

  return (
    <div className="record-board-layout">
      <div className="board record-board">
        {stages.map(stage => {
          const stageItems = items.filter(item => item.stage === stage)
          return (
            <BentoSpotlightCard
              key={stage}
              className="panel"
              variant={stage === 'In progress' ? 'elevated' : stage === 'Done' ? 'quiet' : 'default'}
              aria-label={stage}
              data-stage={stage}
              data-drop={Boolean(draggedItem && dropStage === stage)}
              onDragOver={event => {
                if (draggedItem) {
                  event.preventDefault()
                  setDropStage(stage)
                }
              }}
              onDrop={event => {
                event.preventDefault()
                const task = items.find(item => item.id === draggedItem && item.kind === 'task')
                if (task && task.stage !== stage) moveItem(task, stage)
                clearDrag()
              }}
            >
              <div className="panel-head">
                <h2><span className="record-stage-mark" aria-hidden="true" /> {stage}</h2>
                <span className="count">{stageItems.length}<span className="sr-only"> tasks</span></span>
              </div>
              <div className="rows">
                {stageItems.length ? stageItems.map(item => (
                  <div
                    key={item.id}
                    className="board-item"
                    draggable
                    onDragStart={event => {
                      event.dataTransfer.setData('text/plain', item.id)
                      event.dataTransfer.effectAllowed = 'move'
                      setDraggedItem(item.id)
                    }}
                    onDragEnd={clearDrag}
                  >
                    {renderItem(item, true)}
                  </div>
                )) : <p className="empty">No tasks in this stage.</p>}
              </div>
            </BentoSpotlightCard>
          )
        })}
      </div>
      {shelf}
    </div>
  )
}

function DashboardActivity({ tasks, projects }: { tasks: Item[]; projects: Project[] }) {
  const completions = new Map<string, number>()
  const projectCounts = new Map<string, { total: number; done: number }>()
  const statusCounts = { 'To do': 0, 'In progress': 0, Done: 0 }
  for (const task of tasks) {
    statusCounts[task.stage] += 1
    const done = task.stage === 'Done'
    if (done && task.completedOn) completions.set(task.completedOn, (completions.get(task.completedOn) ?? 0) + 1)
    if (task.projectId) {
      const count = projectCounts.get(task.projectId) ?? { total: 0, done: 0 }
      count.total += 1
      count.done += Number(done)
      projectCounts.set(task.projectId, count)
    }
  }

  const now = new Date()
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index))
    return { label: date.toLocaleDateString(undefined, { weekday: 'short' }), value: completions.get(dayKey(date)) ?? 0 }
  })
  const projectProgress = projects
    .filter(project => projectCounts.has(project.id))
    .slice(-5)
    .map(project => {
      const count = projectCounts.get(project.id)!
      const value = Math.round((count.done / count.total) * 100)
      return { label: project.title, value, detail: `${value}%` }
    })
  const stageColors = { 'To do': 'var(--muted)', 'In progress': 'var(--accent)', Done: 'var(--ink)' }
  const taskStatus = stages.map(stage => ({ label: stage, value: statusCounts[stage], color: stageColors[stage] }))

  return (
    <section className="bento-activity" aria-labelledby="task-activity-title">
      <div className="bento-activity-head">
        <h2 id="task-activity-title">Task activity</h2>
        <span>{tasks.length} total tasks</span>
      </div>
      <Suspense fallback={<p role="status">Loading task activity…</p>}>
        <BentoCharts
          weekly={{
            title: 'Completions in the last 7 days',
            data: weekly,
            emptyMessage: weekly.every(day => day.value === 0) ? 'No recorded completions in the last 7 days.' : undefined,
          }}
          projects={{
            title: 'Recent project progress',
            data: projectProgress,
            emptyMessage: 'Add tasks to your projects to see their progress.',
          }}
          status={{
            title: 'Task status',
            data: taskStatus,
            totalLabel: 'Tasks',
            emptyMessage: tasks.length ? undefined : 'Add a task to see how your work is distributed.',
          }}
        />
      </Suspense>
    </section>
  )
}

export function Dashboard({
  items,
  projects,
  theme,
  renderItem,
  capture,
  addTask,
}: {
  items: Item[]
  projects: Project[]
  renderItem: RenderItem
  theme: 'light' | 'dark'
  capture: () => void
  addTask: () => void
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
      <BentoHeading
        title="Today"
        icon={<House size={24} />}
        context={date}
        actions={
          <button
            className="button primary"
            aria-keyshortcuts="Control+Enter Meta+Enter"
            title="Keyboard shortcut: Ctrl or Command + Enter"
            onClick={capture}
          >
            <Plus size={17} /> Quick capture
          </button>
        }
      />

      <div className="dashboard-hero-bento">
        <BentoSpotlightCard variant="featured" className="focus-panel" aria-labelledby="focus-title">
          <div className="focus-content">
            <div className="focus-label"><Sparkles size={13} /> Daily focus</div>
            <h2 id="focus-title">{pending ? `${pending} ${pending === 1 ? 'task' : 'tasks'} due today` : 'You’re clear for today'}</h2>
            {overdue > 0 && <p>{overdue} overdue {overdue === 1 ? 'task needs' : 'tasks need'} your attention.</p>}
            <a className="focus-link" href="#tasks">Open tasks <ArrowRight size={15} /></a>
          </div>
          <div className="focus-instruments">
            <Suspense fallback={null}>
              <div className="studio-eyes" aria-hidden="true">
                <EyeTracking
                  eyeSize={42}
                  gap={8}
                  irisColor="#FF7A1A"
                  irisColorSecondary="#FFC095"
                  scleraColor="#FFFFFF"
                  idleAnimation={false}
                />
              </div>
              <LensClock theme={theme === 'dark' ? 'light' : 'dark'} className="studio-lens" />
            </Suspense>
          </div>
        </BentoSpotlightCard>

        <div className="stats-rail">
          <BentoSpotlightCard className="stat-tile">
            <span className="metric-icon violet"><ListTodo size={18} /></span>
            <span>
              <small>Due today</small>
              <strong>{pending}</strong>
            </span>
          </BentoSpotlightCard>
          <BentoSpotlightCard className="stat-tile">
            <span className="metric-icon peach"><Clock3 size={18} /></span>
            <span>
              <small>Overdue</small>
              <strong>{overdue}</strong>
            </span>
          </BentoSpotlightCard>
          <BentoSpotlightCard className="stat-tile">
            <span className="metric-icon teal"><CircleCheck size={18} /></span>
            <span>
              <small>Done today</small>
              <strong>{done}</strong>
            </span>
          </BentoSpotlightCard>
        </div>
      </div>

      <BentoGrid
        ratio="7-5"
        left={
          <BentoSpotlightCard variant="elevated" className="panel" aria-labelledby="today-title">
            <div className="panel-head">
              <div>
                <h2 id="today-title">Today’s tasks</h2>
                <p>Tasks scheduled for today</p>
              </div>
              <button className="button secondary small" onClick={addTask}><Plus size={14} /> Add task</button>
            </div>
            <div className="rows">
              {todayTasks.length ? todayTasks.map(item => renderItem(item)) : <p className="empty">No tasks due today.</p>}
            </div>
            <a className="panel-footer" href="#tasks">View all tasks <ArrowRight size={14} /></a>
          </BentoSpotlightCard>
        }
        right={
          <>
            <BentoSpotlightCard className="panel" aria-labelledby="inbox-title">
              <div className="panel-head">
                <h2 id="inbox-title"><Inbox size={17} /> Inbox <span className="count">{inbox.length}</span></h2>
                <a className="icon-button" href="#inbox" aria-label="Open inbox"><ArrowUpRight size={17} /></a>
              </div>
              <div className="rows">
                {inbox.length ? inbox.slice(0, 3).map(item => renderItem(item, true)) : <p className="empty">Your inbox is clear.</p>}
              </div>
            </BentoSpotlightCard>
            <BentoSpotlightCard className="panel" aria-labelledby="projects-title">
              <div className="panel-head">
                <h2 id="projects-title"><Folder size={17} /> Active projects</h2>
                <a className="icon-button" href="#projects" aria-label="Open projects"><ArrowUpRight size={17} /></a>
              </div>
              <div className="rows">
                {projects.length ? projects.slice(0, 3).map(project => <ProjectRow key={project.id} project={project} items={items} />) : <p className="empty">Create a project to get started.</p>}
              </div>
            </BentoSpotlightCard>
          </>
        }
      />

      <DashboardActivity tasks={tasks} projects={projects} />
    </>
  )
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <ArrowDownLeft size={24} />
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}
