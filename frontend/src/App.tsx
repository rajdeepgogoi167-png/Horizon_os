import { RoomLoader } from './studio/RoomLoader'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Box, BookOpen, CalendarDays, Database, Lightbulb, Network, Sparkles, Target, Timer, Wallet, Command, Folder, House, Inbox, Link2, ListTodo, Menu, Moon, PanelTop, Plus, Search, Sun, X } from 'lucide-react'
import type { World } from './studio/worlds'
import { useWorkspaceData } from './workspace/account'
import { AccountDialog } from './workspace/AccountDialog'
import { Dashboard, EmptyState, ItemRow, ProjectRow } from './workspace/Views'
import { advanceDue, dayKey, safeLink, stages, type Item, type Kind, type Project, type VaultKind, type WorkspaceData } from './workspace/data'

const ItemEditor = lazy(() => import('./workspace/Dialogs').then(module => ({ default: module.ItemEditor })))
const WorkspaceEditor = lazy(() => import('./workspace/Dialogs').then(module => ({ default: module.WorkspaceEditor })))
const ProjectEditor = lazy(() => import('./workspace/Dialogs').then(module => ({ default: module.ProjectEditor })))
const SearchDialog = lazy(() => import('./workspace/Dialogs').then(module => ({ default: module.SearchDialog })))
const Calendar = lazy(() => import('./workspace/Tools').then(module => ({ default: module.Calendar })))
const Focus = lazy(() => import('./workspace/Tools').then(module => ({ default: module.Focus })))
const Vault = lazy(() => import('./workspace/Tools').then(module => ({ default: module.Vault })))
const Knowledge = lazy(() => import('./workspace/Tools').then(module => ({ default: module.Knowledge })))
const Assistant = lazy(() => import('./workspace/Tools').then(module => ({ default: module.Assistant })))
const DataTools = lazy(() => import('./workspace/Tools').then(module => ({ default: module.DataTools })))
const LinkShelf = lazy(() => import('./workspace/LinkShelf'))
const Studio = lazy(() => import('./studio/Studio'))

const navigation = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'links', label: 'Links', icon: Link2 },
  { id: 'notes', label: 'Notes', icon: BookOpen },
  { id: 'projects', label: 'Projects', icon: Folder },
] as const

const tools = [
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'knowledge', label: 'Knowledge graph', icon: Network },
  { id: 'assistant', label: 'Assistant', icon: Sparkles },
  { id: 'ideas', label: 'Idea vault', icon: Lightbulb },
  { id: 'opportunities', label: 'Opportunities', icon: Target },
  { id: 'ledger', label: 'Finance ledger', icon: Wallet },
  { id: 'data', label: 'Data & export', icon: Database },
] as const
const spatialRoutes = ['studio', 'desktop', 'diorama', 'universe']
const vaultKinds = ['ideas', 'opportunities', 'ledger'] as const
function isVault(value: string): value is VaultKind {
  return vaultKinds.some(kind => kind === value)
}

type Overlay = { type: 'search' | 'project' | 'account' | 'section' } | { type: 'item'; kind: Kind; item?: Item; due?: string }

function currentPage() {
  return window.location.hash.slice(1) || 'studio'
}

function prefersDark() {
  try {
    const saved = localStorage.getItem('horizon-os.theme')
    if (saved === 'dark' || saved === 'light') return saved === 'dark'
  } catch {
    // Fall back to the system preference when storage is restricted.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function App() {
  const { workspace: rootWorkspace, setWorkspace: setRootWorkspace, account, status, storageFailed, signIn, signOut, retry, pullRemote } = useWorkspaceData()
  const [spaceId, setSpaceId] = useState('')
  const [route, setRoute] = useState(currentPage)
  const [overlay, setOverlay] = useState<Overlay>()
  const [mobileNav, setMobileNav] = useState(false)
  const [taskView, setTaskView] = useState<'list' | 'board'>('list')
  const [linkFilter, setLinkFilter] = useState<'All' | 'Favorites' | 'Read later'>('All')
  const [dark, setDark] = useState(prefersDark)

  const section = rootWorkspace.sections?.find(entry => entry.id === spaceId)
  const workspace = section ?? rootWorkspace
  const { items, projects } = workspace
  function setWorkspace(update: (data: WorkspaceData) => WorkspaceData) {
    setRootWorkspace(previous => section ? {
      ...previous,
      sections: previous.sections?.map(entry => entry.id === section.id ? { ...entry, ...update(entry) } : entry),
    } : { ...previous, ...update(previous) })
  }
  function createSection(name: string) {
    const id = crypto.randomUUID()
    setRootWorkspace(previous => ({ ...previous, sections: [...(previous.sections ?? []), { id, name, items: [], projects: [] }] }))
    setSpaceId(id)
    setOverlay(undefined)
    window.location.hash = 'today'
  }
  const project = route.startsWith('project/') ? projects.find(entry => entry.id === route.slice(8)) : undefined
  const page = navigation.find(entry => entry.id === route.split('/')[0]) ?? (route.startsWith('note/') ? navigation[4] : navigation[0])
  const tool = tools.find(entry => entry.id === route)
  const title = project?.title ?? tool?.label ?? page.label
  const inboxCount = items.filter(item => item.inbox).length

  useEffect(() => {
    function navigate() {
      const next = currentPage()
      setRoute(next)
      if (next.startsWith('tasks/')) setTaskView('board')
      if (next.startsWith('note/')) {
        const item = items.find(entry => entry.kind === 'note' && entry.id === next.slice(5))
        if (item) setOverlay({ type: 'item', kind: 'note', item })
      }
      setMobileNav(false)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [items])

  useEffect(() => {
    if (!route.startsWith('capture?')) return
    const params = new URLSearchParams(route.slice(8))
    const url = safeLink(params.get('url') ?? '')
    const title = (params.get('title') || url || '').slice(0, 140)
    window.location.hash = 'inbox'
    if (!url) return
    const existing = items.find(item => item.kind === 'link' && safeLink(item.content) === url)
    const item: Item = existing ?? { id: crypto.randomUUID(), kind: 'link', title, content: url, inbox: true, stage: 'To do', due: '', projectId: '' }
    setOverlay({ type: 'item', kind: 'link', item })
  }, [route, items])

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOverlay({ type: 'search' })
      }
      if (event.key === 'Escape') {
        setMobileNav(false)
        if (!overlay && spatialRoutes.includes(route)) window.location.hash = 'today'
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  }, [route, overlay])

  useEffect(() => {
    const theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('horizon-os.theme', theme)
    } catch {
      // The theme still applies to the current page.
    }
  }, [dark])

  function capture(kind: Kind = 'task', due?: string) {
    setOverlay({ type: 'item', kind, due })
  }

  function openItem(item: Item) {
    setOverlay({ type: 'item', kind: item.kind, item })
  }

  function saveItem(item: Item) {
    const nextId = crypto.randomUUID()
    setWorkspace(previous => {
      const old = previous.items.find(entry => entry.id === item.id)
      const current = item.kind === 'task' ? {
        ...item, completedOn: item.stage === 'Done' ? (old?.stage === 'Done' ? old.completedOn ?? dayKey() : dayKey()) : undefined,
      } : item
      const items = old ? previous.items.map(entry => entry.id === item.id ? current : entry) : [current, ...previous.items]
      if (item.kind === 'task' && item.stage === 'Done' && old?.stage !== 'Done' && item.repeat && item.due &&
        !items.some(entry => entry.generatedFrom === item.id)) {
        items.unshift({ ...item, id: nextId, generatedFrom: item.id, stage: 'To do', due: advanceDue(item.due, item.repeat) })
      }
      return { ...previous, items }
    })
    setOverlay(undefined)
  }

  function removeItem(id: string) {
    setWorkspace(previous => ({ ...previous, items: previous.items.filter(item => item.id !== id) }))
    setOverlay(undefined)
  }

  function saveProject(entry: Project) {
    setWorkspace(previous => ({ ...previous, projects: [...previous.projects, entry] }))
    setOverlay(undefined)
    window.location.hash = `project/${entry.id}`
  }

  function renderItem(item: Item, compact = false) {
    return <ItemRow key={item.id} item={item} project={projects.find(entry => entry.id === item.projectId)}
      open={() => openItem(item)} toggle={() => saveItem({ ...item, stage: item.stage === 'Done' ? 'To do' : 'Done' })} compact={compact} />
  }

  const pageKind = page.id === 'links' ? 'link' : page.id === 'notes' ? 'note' : 'task'
  const [draggedItem, setDraggedItem] = useState<string>()
  const [dropStage, setDropStage] = useState<Item['stage']>()
  const visibleItems = items.filter(item => {
    if (project) return item.projectId === project.id
    if (page.id === 'inbox') return item.inbox
    if (route.startsWith('tasks/')) {
      const stage = { 'tasks/todo': 'To do', 'tasks/progress': 'In progress', 'tasks/done': 'Done' }[route]
      return item.kind === 'task' && (!stage || item.stage === stage)
    }
    if (page.id === 'links' && linkFilter !== 'All') return item.kind === 'link' && (linkFilter === 'Favorites' ? item.favorite : item.readLater)
    return item.kind === pageKind
  })
  const isToday = !tool && !project && page.id === 'today'
  const showProjects = !project && page.id === 'projects'
  const showTasks = !project && page.id === 'tasks'

  if (spatialRoutes.includes(route)) return <Suspense fallback={<RoomLoader />}>
    <Studio key={route} world={route as World} items={items} />
    {overlay?.type === 'search' && <SearchDialog items={items} projects={projects}
      openItem={item => { window.location.hash = `${item.kind}s`; openItem(item) }}
      openProject={id => { window.location.hash = `project/${id}`; setOverlay(undefined) }}
      close={() => setOverlay(undefined)} />}
  </Suspense>

  return (
    <div className="workspace">
      <a href="#main" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      {mobileNav && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <aside id="workspace-nav" className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <a href="#today" onClick={() => setMobileNav(false)}><span className="brand-mark"><PanelTop size={20} /></span><span>Horizon OS<small>Personal workspace</small></span></a>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={19} /></button>
        </div>
        <div className="workspace-switch">
          <select aria-label="Current workspace" value={section?.id ?? ''} onChange={event => {
            setSpaceId(event.target.value)
            setOverlay(undefined)
            setMobileNav(false)
            window.location.hash = 'today'
          }}><option value="">Main workspace</option>{rootWorkspace.sections?.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select>
          <button className="icon-button" aria-label="New workspace" onClick={() => setOverlay({ type: 'section' })}><Plus size={16} /></button>
        </div>
        <button className="sidebar-search" onClick={() => setOverlay({ type: 'search' })}><Search size={17} /> Search <kbd>Ctrl K</kbd></button>
        <nav aria-label="Workspace">
          <p className="nav-label">Workspace</p>
          <a href="#studio"><Box size={18} /> 3D Studio</a>
          {navigation.map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`} onClick={() => setMobileNav(false)}
            aria-current={!tool && !project && page.id === id ? 'page' : undefined}><Icon size={18} /> {label}{id === 'inbox' && inboxCount > 0 && <small>{inboxCount}</small>}</a>)}
        </nav>
        <nav aria-label="Tools">
          <p className="nav-label">Tools</p>
          {tools.map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined}><Icon size={17} /> {label}</a>)}
        </nav>
        <nav aria-label="Projects" className="project-nav">
          <div className="nav-label"><span>My projects</span><button className="icon-button" aria-label="New project" onClick={() => setOverlay({ type: 'project' })}><Plus size={16} /></button></div>
          {projects.map(entry => <a href={`#project/${entry.id}`} key={entry.id} onClick={() => setMobileNav(false)} aria-current={project?.id === entry.id ? 'page' : undefined}>
            <span className={`project-dot ${entry.color}`} /> <span className="nav-text">{entry.title}</span>
          </a>)}
        </nav>
        <div className="sidebar-footer"><span className="local-indicator" /> <button className="account-button" onClick={() => setOverlay({ type: 'account' })}>{account ? 'Account' : 'Local workspace'}</button> <button className="icon-button" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(value => !value)}>{dark ? <Sun size={18} /> : <Moon size={17} />}</button></div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" aria-controls="workspace-nav" aria-expanded={mobileNav} onClick={() => setMobileNav(true)}><Menu size={21} /></button>
          <span className="crumb">{section?.name ?? 'Workspace'} <span>/</span> <strong>{title}</strong></span>
          <button className="button secondary small top-search" onClick={() => setOverlay({ type: 'search' })}><Command size={15} /> <span>Search</span></button>
        </header>
        <main id="main" tabIndex={-1} className="page">
          {account && ['offline', 'conflict', 'error'].includes(status) && <div className="sync-status" role="status">
            {status === 'offline' ? 'Offline. Changes are queued on this device.' : status === 'conflict' ? 'The server has a newer version. Export your local copy before loading it.' : 'Sync could not finish. Your latest changes are queued.'}
            {status === 'conflict' ? <button className="button secondary small" onClick={() => {
              if (confirm('Replace this device’s queued changes with the server version?')) void pullRemote().catch(() => alert('Could not load the server version.'))
            }}>Load server version</button> : <button className="button secondary small" onClick={() => { void retry() }}>Retry sync</button>}
          </div>}
          {storageFailed && <p className="storage-error" role="status">Browser storage is unavailable. Changes will last until this page closes.</p>}
          {tool ? <><div className="page-heading inner-heading"><h1>{title}</h1></div>
            <Suspense fallback={<p role="status">Loading {title.toLowerCase()}…</p>}>
              {route === 'calendar' && <Calendar items={items} open={openItem} />}
              {route === 'focus' && <Focus sessions={workspace.focus ?? []} complete={entry => setWorkspace(previous => ({ ...previous, focus: [...(previous.focus ?? []), entry] }))} />}
              {route === 'knowledge' && <Knowledge notes={items.filter(item => item.kind === 'note')} open={openItem} />}
              {route === 'assistant' && <Assistant workspace={workspace} account={account} sectionId={section?.id} open={openItem} />}
              {isVault(route) && <Vault key={route} kind={route} entries={workspace.vault?.[route] ?? []} update={entries => setWorkspace(previous => ({ ...previous, vault: { ...previous.vault, [route]: entries } }))} />}
              {route === 'data' && <DataTools snapshot={rootWorkspace} exportData={() => { void import('./workspace/exports').then(module => module.exportWorkspace(rootWorkspace)).catch(() => alert('Export failed. Try again.')) }} />}
            </Suspense>
          </> : isToday ? <Dashboard items={items} projects={projects} renderItem={renderItem} capture={() => capture()} addTask={() => capture('task', dayKey())} /> : <>
            <div className="page-heading inner-heading"><div><h1>{title}</h1>{project?.description && <p>{project.description}</p>}</div>
              <button className="button primary" onClick={() => showProjects ? setOverlay({ type: 'project' }) : capture(pageKind)}><Plus size={18} /> {showProjects ? 'New project' : page.id === 'inbox' || project ? 'Quick capture' : `Add ${pageKind}`}</button>
            </div>
            {!project && page.id === 'links' && <div className="segmented view-switch" aria-label="Link filter">
              {(['All', 'Favorites', 'Read later'] as const).map(filter => <button key={filter} aria-pressed={linkFilter === filter} onClick={() => setLinkFilter(filter)}>{filter}</button>)}
            </div>}
            {!project && page.id === 'links' && visibleItems.length > 0 && <Suspense fallback={null}><LinkShelf items={visibleItems} /></Suspense>}
            {showTasks && <div className="segmented view-switch" aria-label="Task view">
              {route.startsWith('tasks/') && <a className="button secondary small" href="#tasks">All stages</a>}
              <button aria-pressed={taskView === 'list'} onClick={() => setTaskView('list')}>List</button>
              <button aria-pressed={taskView === 'board'} onClick={() => setTaskView('board')}>Board</button>
            </div>}
            {showTasks && taskView === 'board' ? <div className="board">
              {stages.map(stage => <section key={stage} className="panel" data-drop={Boolean(draggedItem && dropStage === stage)}
                onDragOver={event => { if (draggedItem) { event.preventDefault(); setDropStage(stage) } }}
                onDrop={event => {
                  event.preventDefault()
                  const task = visibleItems.find(item => item.id === draggedItem && item.kind === 'task')
                  if (task && task.stage !== stage) saveItem({ ...task, stage })
                  setDraggedItem(undefined); setDropStage(undefined)
                }}>
                <div className="panel-head"><h2>{stage} <span className="count">{visibleItems.filter(item => item.stage === stage).length}</span></h2></div>
                <div className="rows">{visibleItems.filter(item => item.stage === stage).map(item => <div key={item.id} className="board-item" draggable
                  onDragStart={event => { event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; setDraggedItem(item.id) }}
                  onDragEnd={() => { setDraggedItem(undefined); setDropStage(undefined) }}>{renderItem(item, true)}</div>)}</div>
              </section>)}
            </div> : <section className="panel full-panel" aria-label={title}>
              {showProjects ? projects.length ? <div className="rows">{projects.map(entry => <ProjectRow key={entry.id} project={entry} items={items} />)}</div> : <EmptyState title="No projects yet" description="Create your first project to organize related work." /> :
                visibleItems.length ? <div className="rows">{visibleItems.map(item => renderItem(item))}</div> : <EmptyState title={page.id === 'inbox' ? 'Inbox is clear' : 'Nothing here yet'} description="Use the button above to add something." />}
            </section>}
          </>}
        </main>
      </div>
      <Suspense fallback={<p className="sr-only" role="status">Opening dialog…</p>}>
      {overlay?.type === 'section' && <WorkspaceEditor save={createSection} close={() => setOverlay(undefined)} />}
      {overlay?.type === 'account' && <AccountDialog account={account} signIn={signIn} signOut={signOut} close={() => setOverlay(undefined)} />}
      {overlay?.type === 'item' && <ItemEditor key={overlay.item?.id ?? 'new'} item={overlay.item} initialKind={overlay.kind} initialProject={project?.id ?? ''} initialDue={overlay.due}
        inbox={!project && (page.id === 'today' || page.id === 'inbox') && !overlay.due} projects={projects} items={items} account={account} openItem={openItem} save={saveItem} remove={removeItem} close={() => setOverlay(undefined)} />}
      {overlay?.type === 'project' && <ProjectEditor count={projects.length} save={saveProject} close={() => setOverlay(undefined)} />}
      {overlay?.type === 'search' && <SearchDialog items={items} projects={projects} openItem={openItem}
        openProject={id => { window.location.hash = `project/${id}`; setOverlay(undefined); setMobileNav(false) }} close={() => setOverlay(undefined)} />}
      </Suspense>
    </div>
  )
}
