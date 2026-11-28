import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDownToLine, ArrowUpRight, CalendarClock, ChevronLeft, ChevronRight, FileArchive, ListTodo, Network, Pause, Play, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BentoGrid, BentoSpotlightCard } from '@/components/ui/bento-layout'
import { CalendarBoard, type CalendarDay } from '@/components/ui/calendar-board'
import { Modal } from './Modal'
import { api, type Identity } from './account'
import { dayKey, type FocusSession, type Item, type VaultEntry, type VaultKind, type Workspace, type WorkspaceData } from './data'
import { buildNoteGraph } from './note-graph'
import './workspace-tools.css'

export function Calendar({ items, open }: { items: Item[]; open: (item: Item) => void }) {
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const today = dayKey()
  const title = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const tasksByDay = new Map<string, Item[]>()
  const monthPrefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-`
  const monthTasks: Item[] = []

  for (const item of items) {
    if (item.kind !== 'task' || !item.due) continue
    const tasks = tasksByDay.get(item.due)
    if (tasks) tasks.push(item)
    else tasksByDay.set(item.due, [item])
    if (item.due.startsWith(monthPrefix)) monthTasks.push(item)
  }
  monthTasks.sort((a, b) => a.due.localeCompare(b.due))
  const overdueCount = monthTasks.filter(task => task.due < today && task.stage !== 'Done').length

  const days = Array.from({ length: 42 }, (_, index): CalendarDay => {
    const date = new Date(month.getFullYear(), month.getMonth(), index - month.getDay() + 1)
    const key = dayKey(date)
    const dateLabel = date.toLocaleDateString(undefined, { dateStyle: 'full' })
    const tasks = tasksByDay.get(key) ?? []
    const hasTasks = tasks.length > 0
    const overdue = key < today && tasks.some(task => task.stage !== 'Done')
    return {
      key,
      number: date.getDate(),
      label: hasTasks ? `${dateLabel}, ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}` : dateLabel,
      today: key === today,
      active: key === today,
      outsideMonth: date.getMonth() !== month.getMonth(),
      icon: hasTasks ? <ListTodo /> : undefined,
      dot: hasTasks ? (overdue ? 'red' : 'teal') : undefined,
      detail: {
        title: dateLabel,
        body: openAction =>
          hasTasks ? (
            <ul className="cal-task-list">
              {tasks.map(task => (
                <li key={task.id}>
                  <button type="button" onClick={() => openAction(() => open(task))}>
                    <span>{task.title}</span>
                    <small>{task.stage}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No tasks scheduled.</p>
          ),
      },
    }
  })

  function shift(delta: number) {
    setMonth(current => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  }

  return (
    <BentoGrid
      ratio="7-5"
      left={
        <BentoSpotlightCard className="calendar-bento-frame" reveal={false}>
          <CalendarBoard
            label="Workspace calendar"
            className="workspace-calendar"
            toolbar={
              <>
                <h2 className="cal-month-title" aria-live="polite">{title}</h2>
                <div className="inline-actions calendar-month-actions">
                  <button type="button" className="button secondary small" onClick={() => {
                    const now = new Date()
                    setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
                  }}>Today</button>
                  <button type="button" className="icon-button" aria-label="Previous month" onClick={() => shift(-1)}>
                    <ChevronLeft size={18} />
                  </button>
                  <button type="button" className="icon-button" aria-label="Next month" onClick={() => shift(1)}>
                    <ChevronRight size={18} />
                  </button>
                </div>
              </>
            }
            headings={['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <span key={day} className="cal-header">{day}</span>
            ))}
            days={days}
          />
        </BentoSpotlightCard>
      }
      right={
        <>
          {overdueCount > 0 && (
            <BentoSpotlightCard variant="quiet" className="panel feature-card calendar-overdue">
              <CalendarClock size={18} aria-hidden="true" />
              <h2>{overdueCount} overdue {overdueCount === 1 ? 'task' : 'tasks'}</h2>
            </BentoSpotlightCard>
          )}
          <BentoSpotlightCard variant="elevated" className="panel calendar-agenda-card" aria-label="Monthly schedule">
            <div className="panel-head">
              <h2>Monthly agenda</h2>
              <span className="count">{monthTasks.length}</span>
            </div>
            <div className="rows">
              {monthTasks.length ? (
                monthTasks.map(task => (
                  <button key={task.id} className="item-row tool-record" type="button" onClick={() => open(task)}>
                    <span className="item-info">
                      <span className={task.stage === 'Done' ? 'done' : ''}>{task.title}</span>
                      <small><time dateTime={task.due}>{task.due}</time> · {task.stage}</small>
                    </span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                ))
              ) : (
                <p className="empty">No tasks scheduled.</p>
              )}
            </div>
          </BentoSpotlightCard>
        </>
      }
    />
  )
}

type Timer = { end: number | null; remaining: number; minutes: number }
const timerKey = 'horizon-os.timer'
function initialTimer(): Timer {
  try {
    const raw = localStorage.getItem(timerKey)
    if (raw) return JSON.parse(raw) as Timer
  } catch { /* Use default. */ }
  return { end: null, remaining: 1500, minutes: 25 }
}

export function Focus({ sessions, complete }: { sessions: FocusSession[]; complete: (entry: FocusSession) => void }) {
  const [timer, setTimer] = useState(initialTimer)
  const [now, setNow] = useState(Date.now)
  const remaining = timer.end ? Math.max(0, Math.ceil((timer.end - now) / 1000)) : timer.remaining

  useEffect(() => {
    try { localStorage.setItem(timerKey, JSON.stringify(timer)) } catch { /* Timer remains functional. */ }
    if (!timer.end) return
    const interval = window.setInterval(() => setNow(Date.now()), 300)
    return () => window.clearInterval(interval)
  }, [timer])

  useEffect(() => {
    if (timer.end && remaining === 0) {
      complete({ date: dayKey(new Date(timer.end)), seconds: timer.minutes * 60 })
      setTimer({ ...timer, end: null, remaining: timer.minutes * 60 })
    }
  }, [remaining, timer, complete])

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    return {
      day: date.toLocaleDateString(undefined, { weekday: 'short' }),
      minutes: Math.round(
        sessions.filter(session => session.date === dayKey(date)).reduce((sum, session) => sum + session.seconds, 0) / 60,
      ),
    }
  })

  const totalSeconds = Math.max(1, timer.minutes * 60)
  const progress = Math.max(0, Math.min(1, remaining / totalSeconds))
  const ringCircumference = 2 * Math.PI * 52

  return (
    <BentoGrid
      stretch
      ratio="5-7"
      left={
        <BentoSpotlightCard variant="featured" className="panel feature-card timer-card focus-timer-bento">
          <div className="focus-timer-head">
            <h2>Focus timer</h2>
            <label>
              Session length{' '}
              <select
                value={timer.minutes}
                disabled={Boolean(timer.end)}
                onChange={event => {
                  const minutes = Number(event.target.value)
                  setTimer({ end: null, remaining: minutes * 60, minutes })
                }}
              >
                {[1, 15, 25, 45, 60].map(minutes => (
                  <option key={minutes} value={minutes}>{minutes} min</option>
                ))}
              </select>
            </label>
          </div>
          <div className="focus-dial">
            <svg viewBox="0 0 120 120" className="focus-ring" aria-hidden="true">
              <circle cx="60" cy="60" r="52" className="focus-ring-track" />
              <circle
                cx="60"
                cy="60"
                r="52"
                className="focus-ring-progress"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - progress)}
              />
            </svg>
            <strong className="timer-clock">
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
            </strong>
          </div>
          <div className="inline-actions">
            <button
              className="button primary"
              onClick={() => {
                if (timer.end) setTimer({ ...timer, end: null, remaining })
                else {
                  const start = Date.now()
                  setNow(start)
                  setTimer({ ...timer, end: start + remaining * 1000 })
                }
              }}
            >
              {timer.end ? <Pause size={15} /> : <Play size={15} />}
              {timer.end ? 'Pause' : 'Start'}
            </button>
            <button className="button secondary" onClick={() => setTimer({ ...timer, end: null, remaining: timer.minutes * 60 })}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </BentoSpotlightCard>
      }
      right={
        <BentoSpotlightCard variant="elevated" className="panel feature-card focus-history">
          <h2>Last seven days</h2>
          <p><strong className="tool-total">{days.reduce((sum, day) => sum + day.minutes, 0)}</strong> minutes focused</p>
          <div className="focus-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days}>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} width={30} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'var(--hover)' }}
                  contentStyle={{
                    background: 'var(--surface-elevated)',
                    borderColor: 'var(--line-strong)',
                    borderRadius: '10px',
                    color: 'var(--ink)',
                  }}
                />
                <Bar name="Minutes" dataKey="minutes" fill="var(--accent-fill)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="sr-only">{days.map(day => `${day.day} ${day.minutes} minutes`).join(', ')}</p>
        </BentoSpotlightCard>
      }
    />
  )
}

const vaultInfo = {
  ideas: { summary: 'Ideas saved', entries: 'Ideas', action: 'Add idea', title: 'Idea', category: 'Theme' },
  opportunities: { summary: 'Opportunities saved', entries: 'Opportunities', action: 'Add opportunity', title: 'Opportunity', category: 'Status' },
  ledger: { summary: 'Balance', entries: 'Transactions', action: 'Add transaction', title: 'Description', category: 'Type' },
}

export function Vault({ kind, entries, update }: { kind: VaultKind; entries: VaultEntry[]; update: (entries: VaultEntry[]) => void }) {
  const [draft, setDraft] = useState<VaultEntry>()
  const info = vaultInfo[kind]
  const amount = entries.reduce((sum, entry) => sum + (entry.category === 'Expense' ? -entry.amount : entry.amount), 0)
  const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim()
    if (!title) return
    const next = {
      ...draft,
      title,
      detail: String(fields.get('detail')),
      category: String(fields.get('category')),
      date: String(fields.get('date')),
      amount: Math.round(Number(fields.get('amount') ?? 0) * 100),
    }
    update([next, ...entries.filter(entry => entry.id !== next.id)])
    setDraft(undefined)
  }

  return (
    <>
      <BentoGrid
        ratio="4-8"
        left={
          <BentoSpotlightCard variant="featured" className="panel feature-card vault-summary">
            <h2>{info.summary}</h2>
            <strong className="tool-total">{kind === 'ledger' ? currency.format(amount / 100) : entries.length}</strong>
            <button
              className="button primary"
              onClick={() =>
                setDraft({
                  id: crypto.randomUUID(),
                  title: '',
                  detail: '',
                  date: kind === 'ledger' ? dayKey() : '',
                  amount: 0,
                  category: '',
                })
              }
            >
              <Plus size={15} /> {info.action}
            </button>
          </BentoSpotlightCard>
        }
        right={
          <BentoSpotlightCard variant="elevated" className="panel">
            <div className="panel-head">
              <h2>{info.entries}</h2>
              <span className="count">{entries.length}</span>
            </div>
            <div className="rows">
              {entries.length ? (
                entries.map(entry => (
                  <div key={entry.id} className="item-row">
                    <button className="item-info" onClick={() => setDraft(entry)}>
                      <span>{entry.title}</span>
                      <small>{[entry.category, entry.date].filter(Boolean).join(' · ')}</small>
                    </button>
                    {kind === 'ledger' && (
                      <strong className="vault-amount">
                        {entry.category === 'Expense' ? '−' : '+'}
                        {currency.format(entry.amount / 100)}
                      </strong>
                    )}
                  </div>
                ))
              ) : (
                <p className="empty">Nothing saved yet.</p>
              )}
            </div>
          </BentoSpotlightCard>
        }
      />
      {draft && (
        <Modal title={draft.title ? `Edit ${info.title.toLowerCase()}` : info.action} close={() => setDraft(undefined)}>
          <form className="editor" onSubmit={submit}>
            <label>{info.title}<input name="title" defaultValue={draft.title} required maxLength={140} /></label>
            <label>Details<textarea name="detail" defaultValue={draft.detail} rows={4} /></label>
            <div className="form-grid">
              <label>
                {info.category}
                {kind === 'ideas' ? (
                  <input name="category" defaultValue={draft.category} />
                ) : (
                  <select name="category" defaultValue={draft.category || (kind === 'ledger' ? 'Expense' : 'Saved')}>
                    {(kind === 'ledger' ? ['Expense', 'Income'] : ['Saved', 'Applied', 'Accepted', 'Closed']).map(option => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                )}
              </label>
              <label>{kind === 'opportunities' ? 'Deadline' : 'Date'}<input type="date" name="date" defaultValue={draft.date} required={kind === 'ledger'} /></label>
            </div>
            {kind === 'ledger' && (
              <label>Amount (₹)<input name="amount" type="number" min=".01" max="1000000000" step=".01" required defaultValue={draft.amount / 100 || undefined} /></label>
            )}
            <div className="modal-foot">
              {draft.title && (
                <button
                  type="button"
                  className="button danger"
                  onClick={() => {
                    if (window.confirm('Delete this entry?')) {
                      update(entries.filter(entry => entry.id !== draft.id))
                      setDraft(undefined)
                    }
                  }}
                >
                  <Trash2 size={15} /> Delete
                </button>
              )}
              <button className="button primary" type="submit">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export function Knowledge({ notes, open }: { notes: Item[]; open: (item: Item) => void }) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const activeId = hoveredId ?? focusedId
  const { points, edges } = useMemo(() => {
    const graph = buildNoteGraph(notes.slice(0, 24))
    const points = new Map(graph.notes.map((note, index, list) => {
      const angle = (index / list.length) * Math.PI * 2 - Math.PI / 2
      return [note.id, { note, x: 50 + Math.cos(angle) * 35, y: 50 + Math.sin(angle) * 35 }]
    }))
    return { points, edges: graph.edges }
  }, [notes])

  const graphCard = (
    <BentoSpotlightCard className="panel feature-card knowledge-card">
      <div className="inline-actions">
        <Network size={20} />
        <h2>Note connections</h2>
      </div>
      <p>Link notes by writing [[Note title]] in any note.</p>
      {points.size > 0 ? (
        <div className="knowledge-graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {edges.map(({ sourceId, targetId }) => {
              const source = points.get(sourceId)!
              const target = points.get(targetId)!
              return <line
                key={`${sourceId}-${targetId}`}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                data-active={activeId === sourceId || activeId === targetId}
              />
            })}
          </svg>
          {[...points.values()].map(({ note, x, y }) => (
            <button
              key={note.id}
              type="button"
              className="button secondary small"
              title={note.title}
              data-active={activeId === note.id}
              style={{ left: `${x}%`, top: `${y}%` }}
              onPointerEnter={() => setHoveredId(note.id)}
              onPointerLeave={() => setHoveredId(null)}
              onFocus={() => setFocusedId(note.id)}
              onBlur={() => setFocusedId(null)}
              onClick={() => open(note)}
            >
              {note.title}
            </button>
          ))}
        </div>
      ) : (
        <p className="empty">Add a note to start your graph.</p>
      )}
    </BentoSpotlightCard>
  )

  if (!notes.length) return graphCard

  return (
    <BentoGrid
      ratio="7-5"
      left={graphCard}
      right={
        <BentoSpotlightCard variant="elevated" className="panel knowledge-index">
          <div className="panel-head">
            <h2>Workspace notes</h2>
            <span className="count">{notes.length}</span>
          </div>
          <ul className="rows">
            {notes.map(note => (
              <li key={note.id}>
                <button
                  type="button"
                  className="item-row tool-record"
                  onFocus={() => setFocusedId(note.id)}
                  onBlur={() => setFocusedId(null)}
                  onPointerEnter={() => setHoveredId(note.id)}
                  onPointerLeave={() => setHoveredId(null)}
                  onClick={() => open(note)}
                >
                  <span className="item-info"><span>{note.title}</span></span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </BentoSpotlightCard>
      }
    />
  )
}

type Source = { item: Item; excerpt: string; score: number }
const stopWords = new Set(['about', 'this', 'from', 'what', 'where', 'when', 'that', 'with', 'have', 'tell', 'which', 'find', 'need'])

function findSources(items: Item[], query: string): Source[] {
  const tokens = [...new Set((query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(token => token.length > 2 && !stopWords.has(token)))]
  return items
    .flatMap(item => {
      const excerpts = item.content
        .split(/(?<=[.!?])\s+|\n+/)
        .map(excerpt => ({ excerpt, score: tokens.filter(token => excerpt.toLowerCase().includes(token)).length }))
        .sort((left, right) => right.score - left.score)
      const score = tokens.filter(token => item.title.toLowerCase().includes(token)).length * 2 + (excerpts[0]?.score ?? 0)
      return score ? [{ item, excerpt: excerpts[0]?.excerpt.slice(0, 320) || item.title, score }] : []
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 5)
}

type ModelReply = { statements: { text: string; citations: number[] }[]; sources: { number: number; id: string; title: string }[] }

export function Assistant({
  workspace,
  account,
  sectionId,
  open,
}: {
  workspace: WorkspaceData
  account?: Identity
  sectionId?: string
  open: (item: Item) => void
}) {
  const [allowed, setAllowed] = useState<string[]>([])
  const [searched, setSearched] = useState(false)
  const [sources, setSources] = useState<Source[]>([])
  const [modelAvailable, setModelAvailable] = useState(false)
  const [modelReply, setModelReply] = useState<ModelReply>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (account) void api<{ enabled: boolean }>('/assistant/availability').then(reply => setModelAvailable(reply.enabled)).catch(() => setModelAvailable(false))
  }, [account])

  useEffect(() => {
    setAllowed([])
    setSearched(false)
    setModelReply(undefined)
  }, [sectionId])

  async function generate(question: string) {
    setBusy(true)
    setError('')
    try {
      setModelReply(await api<ModelReply>('/assistant/ask', { question, projects: allowed, section_id: sectionId, consent: true }, 'POST', account?.id))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not generate an answer.')
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = String(fields.get('question'))
    setModelReply(undefined)
    setError('')
    if (fields.has('consent')) {
      setSearched(false)
      void generate(query)
      return
    }
    setSources(findSources(workspace.items.filter(item => item.kind !== 'task' && allowed.includes(item.projectId)), query))
    setSearched(true)
  }

  const resultsPanel = (
    <>
      {modelReply && (
        <BentoSpotlightCard variant="elevated" className="panel feature-card assistant-results" aria-live="polite">
          <h2>Answer</h2>
          {modelReply.statements.length ? (
            modelReply.statements.map((statement, index) => (
              <article key={index}>
                {statement.text}{' '}
                {statement.citations.map(number => {
                  const source = modelReply.sources.find(entry => entry.number === number)
                  const item = workspace.items.find(entry => entry.id === source?.id)
                  return item ? (
                    <button key={number} onClick={() => open(item)} title={source?.title}>
                      [{number}]
                    </button>
                  ) : null
                })}
              </article>
            ))
          ) : (
            <p>The approved excerpts did not support an answer.</p>
          )}
        </BentoSpotlightCard>
      )}
      {searched && (
        <BentoSpotlightCard variant="elevated" className="panel feature-card assistant-results" aria-live="polite">
          <h2>Matching sources</h2>
          {sources.length ? (
            sources.map(({ item, excerpt }, index) => (
              <article key={item.id}>
                <p>{excerpt}</p>
                <button onClick={() => open(item)}>
                  [{index + 1}] {item.title}
                </button>
              </article>
            ))
          ) : (
            <p>No approved source matched this question.</p>
          )}
        </BentoSpotlightCard>
      )}
      {!modelReply && !searched && (
        <BentoSpotlightCard variant="quiet" className="panel feature-card assistant-placeholder">
          <h2>Results</h2>
          <p role="status">{busy ? 'Looking for an answer…' : 'Select sources and ask a question to see excerpts and citations here.'}</p>
        </BentoSpotlightCard>
      )}
    </>
  )

  return (
    <BentoGrid
      ratio="5-7"
      left={
        <BentoSpotlightCard className="panel feature-card assistant-card">
          <div className="inline-actions">
            <Sparkles size={19} />
            <h2>Ask your workspace</h2>
          </div>
          <p>Search approved notes and links for cited excerpts. This local mode uses keyword retrieval.</p>
          <form className="editor" onSubmit={submit}>
            <fieldset disabled={busy}>
              <legend>Sources you allow for this session</legend>
              {[{ id: '', title: 'Unassigned notes and links' }, ...workspace.projects].map(project => (
                <label className="check-label" key={project.id}>
                  <input
                    type="checkbox"
                    checked={allowed.includes(project.id)}
                    onChange={event => {
                      setAllowed(event.target.checked ? [...allowed, project.id] : allowed.filter(id => id !== project.id))
                      setSources([])
                      setModelReply(undefined)
                      setSearched(false)
                    }}
                  />
                  {project.title}
                </label>
              ))}
            </fieldset>
            <label>
              Question
              <input name="question" required minLength={3} maxLength={600} placeholder="What did I capture about browser tabs?" />
            </label>
            {modelAvailable && (
              <label className="check-label">
                <input type="checkbox" name="consent" /> Use OpenAI for this question and send matching excerpts from approved sources
              </label>
            )}
            <button className="button primary" disabled={!allowed.length || busy}>
              {busy ? 'Generating…' : 'Ask'}
            </button>
          </form>
          {error && <p role="alert" className="form-error">{error}</p>}
        </BentoSpotlightCard>
      }
      right={resultsPanel}
    />
  )
}

export function DataTools({ snapshot, exportData }: { snapshot: Workspace; exportData: () => void }) {
  const spaces = [snapshot, ...(snapshot.sections ?? [])]
  const totalItems = spaces.reduce((total, space) => total + space.items.length, 0)
  const totalProjects = spaces.reduce((total, space) => total + space.projects.length, 0)
  const totalNotes = spaces.reduce((total, space) => total + space.items.filter(item => item.kind === 'note').length, 0)

  return (
    <BentoGrid
      ratio="7-5"
      left={
        <BentoSpotlightCard variant="featured" className="panel feature-card data-tools">
          <FileArchive size={20} aria-hidden="true" />
          <h2>Workspace export</h2>
          <p>Download a ZIP archive containing all your workspaces.</p>
          <button type="button" className="button primary" onClick={exportData}>
            <ArrowDownToLine size={17} aria-hidden="true" /> Export ZIP
          </button>
        </BentoSpotlightCard>
      }
      right={
        <BentoSpotlightCard variant="elevated" className="panel">
          <div className="panel-head"><h2>Included files</h2></div>
          <ul className="rows export-files">
            <li className="item-row">
              <span className="item-info">
                <span>Workspace data</span>
                <small>{totalProjects} {totalProjects === 1 ? 'project' : 'projects'} · {totalItems} {totalItems === 1 ? 'item' : 'items'}</small>
              </span>
              <span className="count">JSON</span>
            </li>
            <li className="item-row">
              <span className="item-info">
                <span>Notes</span>
                <small>{totalNotes} {totalNotes === 1 ? 'file' : 'files'}</small>
              </span>
              <span className="count">Markdown</span>
            </li>
          </ul>
        </BentoSpotlightCard>
      }
    />
  )
}
