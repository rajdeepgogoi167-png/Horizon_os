import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownToLine, ChevronLeft, ChevronRight, Network, Pause, Play, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Modal } from './Modal'
import { api, type Identity } from './account'
import { dayKey, noteReferences, type FocusSession, type Item, type VaultEntry, type VaultKind, type Workspace, type WorkspaceData } from './data'

export function Calendar({ items, open }: { items: Item[]; open: (item: Item) => void }) {
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1) })
  const [selected, setSelected] = useState(dayKey)
  const title = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const days = Array.from({ length: 42 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - month.getDay() + 1))
  const tasks = items.filter(item => item.kind === 'task' && item.due)
  function shift(delta: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1)
    setMonth(next)
    setSelected(dayKey(next))
  }
  return <div className="panel calendar">
    <div className="panel-head"><h2>{title}</h2><div className="inline-actions">
      <button className="icon-button" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={19} /></button>
      <button className="icon-button" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={19} /></button>
    </div></div>
    <div className="calendar-grid">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <small key={day}>{day}</small>)}
      {days.map(date => {
        const key = dayKey(date)
        return <button key={key} aria-label={date.toLocaleDateString(undefined, { dateStyle: 'full' })} aria-pressed={key === selected}
          data-other={date.getMonth() !== month.getMonth()} onClick={() => setSelected(key)}>{date.getDate()}{tasks.some(task => task.due === key) && <i />}</button>
      })}
    </div>
    <div className="calendar-detail">
      <h3>{new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'long' })}</h3>
      {tasks.some(task => task.due === selected) ? tasks.filter(task => task.due === selected).map(task => <button key={task.id} onClick={() => open(task)}>{task.title} <small>{task.stage}</small></button>) : <p>No tasks scheduled.</p>}
    </div>
  </div>
}

type Timer = { end: number | null; remaining: number; minutes: number }
const timerKey = 'horizon-os.timer'
function initialTimer(): Timer {
  try { const raw = localStorage.getItem(timerKey); if (raw) return JSON.parse(raw) as Timer } catch { /* Use default. */ }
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
    return { day: date.toLocaleDateString(undefined, { weekday: 'short' }), minutes: Math.round(sessions.filter(session => session.date === dayKey(date)).reduce((sum, session) => sum + session.seconds, 0) / 60) }
  })
  return <div className="feature-grid">
    <div className="panel feature-card timer-card"><h2>Focus timer</h2><label>Session length <select value={timer.minutes} disabled={Boolean(timer.end)} onChange={event => { const minutes = Number(event.target.value); setTimer({ end: null, remaining: minutes * 60, minutes }) }}>
      {[1, 15, 25, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} min</option>)}
    </select></label>
      <strong className="timer-clock">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong>
      <div className="inline-actions"><button className="button primary" onClick={() => {
        if (timer.end) setTimer({ ...timer, end: null, remaining })
        else { const start = Date.now(); setNow(start); setTimer({ ...timer, end: start + remaining * 1000 }) }
      }}>{timer.end ? <Pause size={16} /> : <Play size={16} />}{timer.end ? 'Pause' : 'Start'}</button>
      <button className="button secondary" onClick={() => setTimer({ ...timer, end: null, remaining: timer.minutes * 60 })}><RotateCcw size={16} /> Reset</button></div>
    </div>
    <div className="panel feature-card"><h2>Last seven days</h2><p>{days.reduce((sum, day) => sum + day.minutes, 0)} minutes focused</p>
      <div className="focus-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={days}><XAxis dataKey="day" tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} /><YAxis allowDecimals={false} width={28} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--line)' }} /><Bar name="Minutes" dataKey="minutes" fill="var(--accent)" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <p className="sr-only">{days.map(day => `${day.day} ${day.minutes} minutes`).join(', ')}</p>
    </div>
  </div>
}

const vaultInfo = {
  ideas: { name: 'Idea vault', action: 'Add idea', title: 'Idea', category: 'Theme' },
  opportunities: { name: 'Opportunities', action: 'Add opportunity', title: 'Opportunity', category: 'Status' },
  ledger: { name: 'Finance ledger', action: 'Add transaction', title: 'Description', category: 'Type' },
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
    const next = { ...draft, title, detail: String(fields.get('detail')), category: String(fields.get('category')), date: String(fields.get('date')), amount: Math.round(Number(fields.get('amount') ?? 0) * 100) }
    update([next, ...entries.filter(entry => entry.id !== next.id)])
    setDraft(undefined)
  }
  return <>
    <section className="panel">
      <div className="panel-head"><h2>{kind === 'ledger' ? `Balance ${currency.format(amount / 100)}` : `${entries.length} saved`}</h2><button className="button primary small" onClick={() => setDraft({ id: crypto.randomUUID(), title: '', detail: '', date: kind === 'ledger' ? dayKey() : '', amount: 0, category: '' })}><Plus size={15} /> {info.action}</button></div>
      <div className="rows">{entries.length ? entries.map(entry => <div key={entry.id} className="item-row">
        <button className="item-info" onClick={() => setDraft(entry)}>{entry.title}<small>{[entry.category, entry.date].filter(Boolean).join(' · ')}</small></button>
        {kind === 'ledger' && <strong>{entry.category === 'Expense' ? '−' : '+'}{currency.format(entry.amount / 100)}</strong>}
      </div>) : <p className="empty">Nothing saved yet.</p>}</div>
    </section>
    {draft && <Modal title={draft.title ? `Edit ${info.title.toLowerCase()}` : info.action} close={() => setDraft(undefined)}><form className="editor" onSubmit={submit}>
      <label>{info.title}<input name="title" defaultValue={draft.title} required maxLength={140} /></label>
      <label>Details<textarea name="detail" defaultValue={draft.detail} rows={4} /></label>
      <div className="form-grid"><label>{info.category}{kind === 'ideas' ? <input name="category" defaultValue={draft.category} /> : <select name="category" defaultValue={draft.category || (kind === 'ledger' ? 'Expense' : 'Saved')}>
        {(kind === 'ledger' ? ['Expense', 'Income'] : ['Saved', 'Applied', 'Accepted', 'Closed']).map(option => <option key={option}>{option}</option>)}
      </select>}</label><label>{kind === 'opportunities' ? 'Deadline' : 'Date'}<input type="date" name="date" defaultValue={draft.date} required={kind === 'ledger'} /></label></div>
      {kind === 'ledger' && <label>Amount (₹)<input name="amount" type="number" min=".01" max="1000000000" step=".01" required defaultValue={draft.amount / 100 || undefined} /></label>}
      <div className="modal-foot">{draft.title && <button type="button" className="button danger" onClick={() => {
        if (window.confirm('Delete this entry?')) { update(entries.filter(entry => entry.id !== draft.id)); setDraft(undefined) }
      }}><Trash2 size={15} /> Delete</button>}<button className="button primary" type="submit">Save</button></div>
    </form></Modal>}
  </>
}

export function Knowledge({ notes, open }: { notes: Item[]; open: (item: Item) => void }) {
  const graph = notes.slice(0, 24).map((note, index, list) => {
    const angle = index / list.length * Math.PI * 2 - Math.PI / 2
    return { note, x: 50 + Math.cos(angle) * 35, y: 50 + Math.sin(angle) * 35 }
  })
  return <section className="panel feature-card">
    <div className="inline-actions"><Network size={20} /><h2>Note connections</h2></div>
    <p>Select a note to open it. References use [[Note title]].</p>
    {graph.length ? <div className="knowledge-graph">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{graph.flatMap((source, sourceIndex) => graph.flatMap((target, targetIndex) =>
        sourceIndex !== targetIndex && noteReferences(source.note.content).includes(target.note.title.toLowerCase())
          ? [<line key={`${source.note.id}-${target.note.id}`} x1={source.x} y1={source.y} x2={target.x} y2={target.y} />] : []))}</svg>
      {graph.map(({ note, x, y }) => <button key={note.id} className="button secondary small" style={{ left: `${x}%`, top: `${y}%` }} onClick={() => open(note)}>{note.title}</button>)}
    </div> : <p className="empty">Add a note to start your graph.</p>}
  </section>
}

type Source = { item: Item; excerpt: string; score: number }
const stopWords = new Set(['about', 'this', 'from', 'what', 'where', 'when', 'that', 'with', 'have', 'tell', 'which', 'find', 'need'])
function findSources(items: Item[], query: string): Source[] {
  const tokens = [...new Set((query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(token => token.length > 2 && !stopWords.has(token)))]
  return items.flatMap(item => {
    const excerpts = item.content.split(/(?<=[.!?])\s+|\n+/).map(excerpt => ({ excerpt, score: tokens.filter(token => excerpt.toLowerCase().includes(token)).length }))
      .sort((left, right) => right.score - left.score)
    const score = tokens.filter(token => item.title.toLowerCase().includes(token)).length * 2 + (excerpts[0]?.score ?? 0)
    return score ? [{ item, excerpt: excerpts[0]?.excerpt.slice(0, 320) || item.title, score }] : []
  }).sort((left, right) => right.score - left.score).slice(0, 5)
}

type ModelReply = { statements: { text: string; citations: number[] }[]; sources: { number: number; id: string; title: string }[] }

export function Assistant({ workspace, account, sectionId, open }: { workspace: WorkspaceData; account?: Identity; sectionId?: string; open: (item: Item) => void }) {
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
  useEffect(() => { setAllowed([]); setSearched(false); setModelReply(undefined) }, [sectionId])
  async function generate(question: string) {
    setBusy(true)
    setError('')
    try {
      setModelReply(await api<ModelReply>('/assistant/ask', { question, projects: allowed, section_id: sectionId, consent: true }, 'POST', account?.id))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not generate an answer.')
    } finally { setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = String(fields.get('question'))
    setModelReply(undefined)
    setError('')
    if (fields.has('consent')) { setSearched(false); void generate(query); return }
    setSources(findSources(workspace.items.filter(item => item.kind !== 'task' && allowed.includes(item.projectId)), query))
    setSearched(true)
  }
  return <section className="panel feature-card assistant-card">
    <div className="inline-actions"><Sparkles size={19} /><h2>Ask your workspace</h2></div>
    <p>Search approved notes and links for cited excerpts. This local mode uses keyword retrieval.</p>
    <form className="editor" onSubmit={submit}>
      <fieldset disabled={busy}><legend>Sources you allow for this session</legend>
        {[{ id: '', title: 'Unassigned notes and links' }, ...workspace.projects].map(project => <label className="check-label" key={project.id}>
          <input type="checkbox" checked={allowed.includes(project.id)} onChange={event => {
            setAllowed(event.target.checked ? [...allowed, project.id] : allowed.filter(id => id !== project.id))
            setSources([]); setModelReply(undefined); setSearched(false)
          }} />{project.title}</label>)}
      </fieldset>
      <label>Question<input name="question" required minLength={3} maxLength={600} placeholder="What did I capture about browser tabs?" /></label>
      {modelAvailable && <label className="check-label"><input type="checkbox" name="consent" /> Use OpenAI for this question and send matching excerpts from approved sources</label>}
      <button className="button primary" disabled={!allowed.length || busy}>{busy ? 'Generating…' : 'Ask'}</button>
    </form>
    {error && <p role="alert" className="form-error">{error}</p>}
    {modelReply && <div className="assistant-results" aria-live="polite">
      {modelReply.statements.length ? modelReply.statements.map((statement, index) => <article key={index}>{statement.text} {statement.citations.map(number => {
        const source = modelReply.sources.find(entry => entry.number === number)
        const item = workspace.items.find(entry => entry.id === source?.id)
        return item ? <button key={number} onClick={() => open(item)} title={source?.title}>[{number}]</button> : null
      })}</article>) : <p>The approved excerpts did not support an answer.</p>}
    </div>}
    {searched && <div className="assistant-results" aria-live="polite">{sources.length ? sources.map(({ item, excerpt }, index) =>
      <article key={item.id}><p>{excerpt}</p><button onClick={() => open(item)}>[{index + 1}] {item.title}</button></article>) : <p>No approved source matched this question.</p>}</div>}
  </section>
}

export function DataTools({ snapshot, exportData }: { snapshot: Workspace; exportData: () => void }) {
  return <section className="panel feature-card data-tools"><h2>Workspace export</h2>
    <p>Download your {snapshot.items.length} items and {snapshot.projects.length} projects as JSON, with each note in a Markdown file.</p>
    <button className="button primary" onClick={exportData}><ArrowDownToLine size={17} /> Export ZIP</button>
  </section>
}
