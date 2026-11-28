import { useTheme } from 'next-themes'
import { BentoHeading } from './components/ui/bento-layout'
import { animateBentoEntrance, createSmoothScroll } from './lib/motion'
import { RoomLoader } from './studio/RoomLoader'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Box,
  CalendarDays,
  Command,
  Database,
  Folder,
  House,
  Inbox,
  LibraryBig,
  Lightbulb,
  Link2,
  ListTodo,
  Menu,
  Moon,
  Network,
  PanelTop,
  Plus,
  Search,
  Sparkles,
  Sun,
  Target,
  Timer,
  Wallet,
  X,
} from 'lucide-react'
import type { World } from './studio/worlds'
import { useWorkspaceData } from './workspace/account'
import { AccountDialog } from './workspace/AccountDialog'
import type { ShelfEntry } from './workspace/WorkspaceShelf'
import { Dashboard, ItemRow, RecordWorkspace, TaskBoard } from './workspace/Views'
import { advanceDue, dayKey, safeLink, type Item, type Kind, type Project, type VaultKind, type WorkspaceData } from './workspace/data'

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
const ComponentStudio = lazy(() => import('./workspace/ComponentStudio'))
const WorkspaceShelf = lazy(() => import('./workspace/WorkspaceShelf'))
const ProjectTimeline = lazy(() => import('./workspace/ProjectTimeline'))
const DottedSurface = lazy(() => import('./components/ui/dotted-surface'))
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
  { id: 'components', label: 'Component studio', icon: Box },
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
const taskStages: Partial<Record<string, Item['stage']>> = {
  'tasks/todo': 'To do',
  'tasks/progress': 'In progress',
  'tasks/done': 'Done',
}
const projectBookColors: Record<Project['color'], string> = {
  violet: '#FF7A1A',
  teal: '#F2F2F2',
  peach: '#333333',
}
const bookshelvesKey = 'horizon-os.bookshelves'

function isVault(value: string): value is VaultKind {
  return vaultKinds.some(kind => kind === value)
}

type Overlay = { type: 'search' | 'project' | 'account' | 'section' } | { type: 'item'; kind: Kind; item?: Item; due?: string }

function currentPage() {
  return window.location.hash.slice(1) || 'studio'
}

export function App() {
  const { workspace: rootWorkspace, setWorkspace: setRootWorkspace, account, status, storageFailed, signIn, signOut, retry, pullRemote } = useWorkspaceData()
  const [spaceId, setSpaceId] = useState('')
  const [route, setRoute] = useState(currentPage)
  const [overlay, setOverlay] = useState<Overlay>()
  const [mobileNav, setMobileNav] = useState(false)
  const [taskView, setTaskView] = useState<'list' | 'board'>('list')
  const [bookshelvesVisible, setBookshelvesVisible] = useState(() => {
    try { return localStorage.getItem(bookshelvesKey) !== 'hidden' }
    catch { return true }
  })
  const [projectTimelineId, setProjectTimelineId] = useState<string>()
  const [linkFilter, setLinkFilter] = useState<'All' | 'Favorites' | 'Read later'>('All')
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  const mainRef = useRef<HTMLElement>(null)
  const mobileMenuRef = useRef<HTMLButtonElement>(null)
  const mobileCloseRef = useRef<HTMLButtonElement>(null)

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
  const PageIcon = project ? Folder : tool?.icon ?? page.icon
  const inboxCount = items.filter(item => item.inbox).length
  const pageKind = page.id === 'links' ? 'link' : page.id === 'notes' ? 'note' : 'task'
  const showProjects = !project && page.id === 'projects'
  const isSpatial = spatialRoutes.includes(route)

  const runPrimaryAction = useCallback(() => {
    setOverlay(showProjects ? { type: 'project' } : { type: 'item', kind: pageKind })
  }, [pageKind, showProjects])

  const dismissNavigation = useCallback(() => {
    setMobileNav(false)
    requestAnimationFrame(() => mobileMenuRef.current?.focus())
  }, [])

  useEffect(() => {
    if (!mobileNav) return
    mobileCloseRef.current?.focus()
    const mobileViewport = matchMedia('(max-width: 760px)')
    const resetOnDesktop = () => { if (!mobileViewport.matches) setMobileNav(false) }
    mobileViewport.addEventListener('change', resetOnDesktop)
    return () => mobileViewport.removeEventListener('change', resetOnDesktop)
  }, [mobileNav])

  function toggleBookshelves() {
    const next = !bookshelvesVisible
    setBookshelvesVisible(next)
    try { localStorage.setItem(bookshelvesKey, next ? 'visible' : 'hidden') }
    catch { /* The preference still applies until the page closes. */ }
  }

  // Smooth scrolling via Lenis + GSAP ScrollTrigger sync in 2D workspace
  useEffect(() => {
    if (isSpatial || overlay) return
    return createSmoothScroll() ?? undefined
  }, [isSpatial, overlay])

  // Bento stagger choreography when route or sub-view changes
  useEffect(() => {
    if (isSpatial) return
    return animateBentoEntrance(mainRef.current)
  }, [isSpatial, route, taskView, projectTimelineId, linkFilter, spaceId])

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
    const capturedTitle = (params.get('title') || url || '').slice(0, 140)
    window.location.hash = 'inbox'
    if (!url) return
    const existing = items.find(item => item.kind === 'link' && safeLink(item.content) === url)
    const item: Item = existing ?? { id: crypto.randomUUID(), kind: 'link', title: capturedTitle, content: url, inbox: true, stage: 'To do', due: '', projectId: '' }
    setOverlay({ type: 'item', kind: 'link', item })
  }, [route, items])

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOverlay({ type: 'search' })
      }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key === 'Enter' &&
        !event.defaultPrevented && !event.repeat && !event.isComposing && !overlay && !mobileNav &&
        !spatialRoutes.includes(route) && !document.querySelector('dialog[open]')) {
        const target = event.target
        if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return
        event.preventDefault()
        runPrimaryAction()
      }
      if (event.key === 'Escape' && !overlay) {
        if (mobileNav) dismissNavigation()
        if (spatialRoutes.includes(route)) window.location.hash = 'today'
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  }, [route, overlay, mobileNav, runPrimaryAction, dismissNavigation])

  function capture(kind: Kind = 'task', due?: string) {
    setOverlay({ type: 'item', kind, due })
  }

  const openItem = useCallback((item: Item) => {
    setOverlay({ type: 'item', kind: item.kind, item })
  }, [])

  function saveItem(item: Item) {
    const nextId = crypto.randomUUID()
    setWorkspace(previous => {
      const old = previous.items.find(entry => entry.id === item.id)
      const current = item.kind === 'task' ? {
        ...item, completedOn: item.stage === 'Done' ? (old?.stage === 'Done' ? old.completedOn ?? dayKey() : dayKey()) : undefined,
      } : item
      const nextItems = old ? previous.items.map(entry => entry.id === item.id ? current : entry) : [current, ...previous.items]
      if (item.kind === 'task' && item.stage === 'Done' && old?.stage !== 'Done' && item.repeat && item.due &&
        !nextItems.some(entry => entry.generatedFrom === item.id)) {
        nextItems.unshift({ ...item, id: nextId, generatedFrom: item.id, stage: 'To do', due: advanceDue(item.due, item.repeat) })
      }
      return { ...previous, items: nextItems }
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
    return (
      <ItemRow
        key={item.id}
        item={item}
        project={projects.find(entry => entry.id === item.projectId)}
        open={() => openItem(item)}
        toggle={() => saveItem({ ...item, stage: item.stage === 'Done' ? 'To do' : 'Done' })}
        compact={compact}
      />
    )
  }

  const showLinks = !project && page.id === 'links'
  const taskStage = taskStages[route]
  const visibleItems = useMemo(() => items.filter(item => {
    if (project) return item.projectId === project.id
    if (page.id === 'inbox') return item.inbox
    if (route.startsWith('tasks/')) {
      return item.kind === 'task' && (!taskStage || item.stage === taskStage)
    }
    if (showLinks && linkFilter !== 'All') return item.kind === 'link' && (linkFilter === 'Favorites' ? item.favorite : item.readLater)
    return item.kind === pageKind
  }), [items, linkFilter, page.id, pageKind, project, route, showLinks, taskStage])

  const isToday = !tool && !project && page.id === 'today'
  const showTasks = !project && page.id === 'tasks'
  const showProjectTimeline = project !== undefined && project.id === projectTimelineId
  const showShelf = !tool && !isToday && !showProjectTimeline

  const shelfEntries = useMemo<ShelfEntry[]>(() => {
    if (!showShelf) return []
    if (showProjects) return projects.map(entry => ({
      id: entry.id,
      title: entry.title,
      detail: 'Project',
      color: projectBookColors[entry.color],
      href: `#project/${entry.id}`,
    }))
    return visibleItems.flatMap<ShelfEntry>(item => {
      if (showLinks) {
        const href = safeLink(item.content)
        return href ? [{ id: item.id, title: item.title, detail: new URL(href).hostname, href }] : []
      }
      const detail = item.kind === 'task' ? item.stage : item.kind === 'note' ? 'Note' : 'Saved link'
      return [{ id: item.id, title: item.title, detail, open: () => openItem(item) }]
    })
  }, [openItem, projects, showLinks, showProjects, showShelf, visibleItems])

  const shelf = bookshelvesVisible && shelfEntries.length > 0 ? (
    <Suspense fallback={null}>
      <WorkspaceShelf key={showLinks ? `${route}/${linkFilter}` : route} label={`${title} bookshelf`} entries={shelfEntries} />
    </Suspense>
  ) : null

  const recordView = project ? 'project' : showProjects ? 'projects' : page.id === 'inbox' ? 'inbox' : page.id === 'tasks' ? 'tasks' : page.id === 'links' ? 'links' : 'notes'

  const itemDialog = overlay?.type === 'item' && (
    <ItemEditor
      key={overlay.item?.id ?? 'new'}
      item={overlay.item}
      initialKind={overlay.kind}
      initialProject={project?.id ?? ''}
      initialDue={overlay.due}
      inbox={!isSpatial && !project && (page.id === 'today' || page.id === 'inbox') && !overlay.due}
      projects={projects}
      items={items}
      account={account}
      openItem={openItem}
      save={saveItem}
      remove={removeItem}
      close={() => setOverlay(undefined)}
    />
  )

  if (isSpatial) {
    return (
      <>
        <Suspense fallback={<RoomLoader />}>
          <Studio key={route} world={route as World} items={items} projects={projects} onOpenNote={openItem} />
        </Suspense>
        <Suspense fallback={<p className="sr-only" role="status">Opening dialog…</p>}>
          {route === 'universe' && itemDialog}
          {overlay?.type === 'search' && (
            <SearchDialog
              items={items}
              projects={projects}
              openItem={item => {
                if (route !== 'universe' || item.kind !== 'note') window.location.hash = `${item.kind}s`
                openItem(item)
              }}
              openProject={id => { window.location.hash = `project/${id}`; setOverlay(undefined) }}
              close={() => setOverlay(undefined)}
            />
          )}
        </Suspense>
      </>
    )
  }

  return (
    <div className="workspace">
      <a href="#main" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus() }}>
        Skip to content
      </a>
      {mobileNav && <button className="nav-backdrop" tabIndex={-1} aria-label="Close navigation" onClick={dismissNavigation} />}
      <aside id="workspace-nav" className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <a href="#today" onClick={() => setMobileNav(false)}>
            <span className="brand-mark"><PanelTop size={18} /></span>
            <span>Horizon OS</span>
          </a>
          <button ref={mobileCloseRef} className="icon-button mobile-close" aria-label="Close navigation" onClick={dismissNavigation}>
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-tile sidebar-controls">
          <div className="workspace-switch">
            <select
              aria-label="Current workspace"
              value={section?.id ?? ''}
              onChange={event => {
                setSpaceId(event.target.value)
                setOverlay(undefined)
                setMobileNav(false)
                window.location.hash = 'today'
              }}
            >
              <option value="">Main workspace</option>
              {rootWorkspace.sections?.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
            <button className="icon-button" aria-label="New workspace" onClick={() => setOverlay({ type: 'section' })}>
              <Plus size={16} />
            </button>
          </div>
          <button className="sidebar-search" onClick={() => setOverlay({ type: 'search' })}>
            <Search size={15} /> Search <kbd>Ctrl K</kbd>
          </button>
        </div>
        <div className="sidebar-navigation" data-lenis-prevent>
          <nav aria-label="Workspace" className="sidebar-tile">
            <p className="nav-label">Workspace</p>
            <a href="#studio" className="sidebar-studio-link"><Box size={16} /> 3D Studio</a>
            {navigation.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setMobileNav(false)}
                aria-current={!tool && !project && page.id === id ? 'page' : undefined}
              >
                <Icon size={16} /> {label}
                {id === 'inbox' && inboxCount > 0 && <small>{inboxCount}</small>}
              </a>
            ))}
          </nav>
          <nav aria-label="Tools" className="sidebar-tile">
            <p className="nav-label">Tools</p>
            {tools.map(({ id, label, icon: Icon }) => (
              <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined}>
                <Icon size={16} /> {label}
              </a>
            ))}
          </nav>
          <nav aria-label="Projects" className="sidebar-tile project-nav">
            <div className="nav-label">
              <span>My projects</span>
              <button className="icon-button" aria-label="New project" onClick={() => setOverlay({ type: 'project' })}>
                <Plus size={15} />
              </button>
            </div>
            {projects.map(entry => (
              <a
                href={`#project/${entry.id}`}
                key={entry.id}
                onClick={() => setMobileNav(false)}
                aria-current={project?.id === entry.id ? 'page' : undefined}
              >
                <span className={`project-dot ${entry.color}`} /> <span className="nav-text">{entry.title}</span>
              </a>
            ))}
          </nav>
        </div>
        <div className="sidebar-tile sidebar-footer">
          <span className="local-indicator" />
          <button className="account-button" onClick={() => setOverlay({ type: 'account' })}>
            {account ? 'Account' : 'Local workspace'}
          </button>
          <button
            className="icon-button"
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </aside>
      <div className="workspace-body" inert={mobileNav}>
        <header className="topbar">
          <button
            ref={mobileMenuRef}
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            aria-controls="workspace-nav"
            aria-expanded={mobileNav}
            onClick={() => setMobileNav(true)}
          >
            <Menu size={20} />
          </button>
          <span className="crumb">
            {section?.name ?? 'Workspace'} <span>/</span> <strong>{title}</strong>
          </span>
          <div className="topbar-actions">
            <a className="button secondary small topbar-studio" href="#studio">
              <Box size={14} /> <span>3D Studio</span>
            </a>
            <button className="button secondary small top-search" onClick={() => setOverlay({ type: 'search' })}>
              <Command size={14} /> <span>Search</span>
            </button>
          </div>
        </header>
        <main id="main" ref={mainRef} tabIndex={-1} className="page">
          {route !== 'components' && (
            <div className="workspace-surface" aria-hidden="true">
              <Suspense fallback={null}><DottedSurface size={10} animated={false} /></Suspense>
            </div>
          )}
          {account && ['offline', 'conflict', 'error'].includes(status) && (
            <div className="sync-status" role="status">
              {status === 'offline'
                ? 'Offline. Changes are queued on this device.'
                : status === 'conflict'
                  ? 'The server has a newer version. Export your local copy before loading it.'
                  : 'Sync could not finish. Your latest changes are queued.'}
              {status === 'conflict' ? (
                <button
                  className="button secondary small"
                  onClick={() => {
                    if (confirm('Replace this device’s queued changes with the server version?')) {
                      void pullRemote().catch(() => alert('Could not load the server version.'))
                    }
                  }}
                >
                  Load server version
                </button>
              ) : (
                <button className="button secondary small" onClick={() => { void retry() }}>
                  Retry sync
                </button>
              )}
            </div>
          )}
          {storageFailed && (
            <p className="storage-error" role="status">
              Browser storage is unavailable. Changes will last until this page closes.
            </p>
          )}
          {tool ? (
            <>
              <BentoHeading
                title={title}
                icon={<PageIcon size={24} />}
                actions={route === 'knowledge' && <a className="button secondary" href="#universe"><Box size={16} aria-hidden="true" /> Open Knowledge Universe</a>}
              />
              <Suspense fallback={<p role="status">Loading {title.toLowerCase()}…</p>}>
                {route === 'components' && <ComponentStudio />}
                {route === 'calendar' && <Calendar items={items} open={openItem} />}
                {route === 'focus' && (
                  <Focus
                    sessions={workspace.focus ?? []}
                    complete={entry => setWorkspace(previous => ({ ...previous, focus: [...(previous.focus ?? []), entry] }))}
                  />
                )}
                {route === 'knowledge' && <Knowledge notes={items.filter(item => item.kind === 'note')} open={openItem} />}
                {route === 'assistant' && <Assistant workspace={workspace} account={account} sectionId={section?.id} open={openItem} />}
                {isVault(route) && (
                  <Vault
                    key={route}
                    kind={route}
                    entries={workspace.vault?.[route] ?? []}
                    update={entries => setWorkspace(previous => ({ ...previous, vault: { ...previous.vault, [route]: entries } }))}
                  />
                )}
                {route === 'data' && (
                  <DataTools
                    snapshot={rootWorkspace}
                    exportData={() => {
                      void import('./workspace/exports').then(module => module.exportWorkspace(rootWorkspace)).catch(() => alert('Export failed. Try again.'))
                    }}
                  />
                )}
              </Suspense>
            </>
          ) : isToday ? (
            <Dashboard
              items={items}
              projects={projects}
              theme={dark ? 'dark' : 'light'}
              renderItem={renderItem}
              capture={() => capture()}
              addTask={() => capture('task', dayKey())}
            />
          ) : (
            <>
              <BentoHeading
                title={title}
                icon={<PageIcon size={24} />}
                description={project?.description}
                actions={
                  <>
                    {showLinks && (
                      <div className="segmented" role="group" aria-label="Link filter">
                        {(['All', 'Favorites', 'Read later'] as const).map(filter => (
                          <button key={filter} aria-pressed={linkFilter === filter} onClick={() => setLinkFilter(filter)}>
                            {filter}
                          </button>
                        ))}
                      </div>
                    )}
                    {showTasks && (
                      <>
                        {taskStage && <a className="button secondary" href="#tasks">All stages</a>}
                        <div className="segmented" role="group" aria-label="Task view">
                          <button aria-pressed={taskView === 'list'} onClick={() => setTaskView('list')}>List</button>
                          <button aria-pressed={taskView === 'board'} onClick={() => setTaskView('board')}>Board</button>
                        </div>
                      </>
                    )}
                    {project && (
                      <div className="segmented" role="group" aria-label="Project view">
                        <button aria-pressed={!showProjectTimeline} onClick={() => setProjectTimelineId(undefined)}>Items</button>
                        <button aria-pressed={showProjectTimeline} onClick={() => setProjectTimelineId(project.id)}>Timeline</button>
                      </div>
                    )}
                    {shelfEntries.length > 0 && (
                      <button
                        type="button"
                        className="button secondary shelf-toggle"
                        aria-pressed={bookshelvesVisible}
                        title="Show or hide workspace bookshelves"
                        onClick={toggleBookshelves}
                      >
                        <LibraryBig size={16} aria-hidden="true" /> Bookshelves
                      </button>
                    )}
                    <button
                      className="button primary"
                      aria-keyshortcuts="Control+Enter Meta+Enter"
                      title="Keyboard shortcut: Ctrl or Command + Enter"
                      onClick={runPrimaryAction}
                    >
                      <Plus size={17} /> {showProjects ? 'New project' : page.id === 'inbox' || project ? 'Quick capture' : `Add ${pageKind}`}
                    </button>
                  </>
                }
              />
              {showProjectTimeline ? (
                <Suspense fallback={<p role="status">Loading timeline…</p>}>
                  <ProjectTimeline key={project.id} items={visibleItems} openItem={openItem} />
                </Suspense>
              ) : showTasks && taskView === 'board' ? (
                <TaskBoard items={visibleItems} shelf={shelf} renderItem={renderItem} moveItem={(item, stage) => saveItem({ ...item, stage })} />
              ) : (
                <RecordWorkspace
                  view={recordView}
                  items={showProjects ? items : visibleItems}
                  projects={projects}
                  shelf={shelf}
                  renderItem={renderItem}
                  openItem={openItem}
                  capture={capture}
                  taskStage={taskStage}
                />
              )}
            </>
          )}
        </main>
      </div>
      <Suspense fallback={<p className="sr-only" role="status">Opening dialog…</p>}>
        {overlay?.type === 'section' && <WorkspaceEditor save={createSection} close={() => setOverlay(undefined)} />}
        {overlay?.type === 'account' && <AccountDialog account={account} signIn={signIn} signOut={signOut} close={() => setOverlay(undefined)} />}
        {itemDialog}
        {overlay?.type === 'project' && <ProjectEditor count={projects.length} save={saveProject} close={() => setOverlay(undefined)} />}
        {overlay?.type === 'search' && (
          <SearchDialog
            items={items}
            projects={projects}
            openItem={openItem}
            openProject={id => { window.location.hash = `project/${id}`; setOverlay(undefined); setMobileNav(false) }}
            close={() => setOverlay(undefined)}
          />
        )}
      </Suspense>
    </div>
  )
}
