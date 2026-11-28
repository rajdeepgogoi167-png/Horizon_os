import { useRef, useState, type FormEvent } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ArrowUpRight, CircleCheck, Folder, FolderPlus, Inbox, Link as LinkIcon, NotebookPen, PanelsTopLeft, Search } from 'lucide-react'
import { colors, kinds, noteReferences, safeLink, stages, type Item, type Kind, type Project } from './data'
import { Modal } from './Modal'
import { api, type Identity } from './account'

export const kindNames = { task: 'Task', link: 'Link', note: 'Note' }
const kindIcons = { task: CircleCheck, link: LinkIcon, note: NotebookPen }

export function ItemEditor({ item, initialKind, initialProject, initialDue, inbox, projects, items, account, openItem, save, remove, close }: {
  item?: Item
  initialKind: Kind
  initialProject: string
  initialDue?: string
  inbox: boolean
  projects: Project[]
  items: Item[]
  account?: Identity
  openItem: (item: Item) => void
  save: (item: Item) => void
  remove: (id: string) => void
  close: () => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const [fetching, setFetching] = useState(false)
  const [kind, setKind] = useState(item?.kind ?? initialKind)
  const [formError, setFormError] = useState('')
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: false })],
    content: item?.note ?? { type: 'doc', content: [{ type: 'paragraph', content: item?.content ? [{ type: 'text', text: item.content }] : [] }] },
    editorProps: { attributes: { 'aria-label': 'Note content', role: 'textbox', 'aria-multiline': 'true' } },
  })
  const due = item?.due ?? initialDue
  const linked = item?.kind === 'note' ? items.filter(other => other.kind === 'note' && other.id !== item.id &&
    (noteReferences(other.content).includes(item.title.toLowerCase()) || noteReferences(item.content).includes(other.title.toLowerCase()))) : []


  async function fetchTitle() {
    if (!account || !form.current || fetching) return
    const fields = form.current.elements
    const address = fields.namedItem('content') as HTMLInputElement | null
    const title = fields.namedItem('title') as HTMLInputElement | null
    const url = safeLink(address?.value ?? '')
    if (!url || !title) { setFormError('Enter a public web address first.'); return }
    setFetching(true)
    setFormError('')
    try {
      const result = await api<{ title: string }>('/links/title', { url }, 'POST', account.id)
      if (result.title && address?.value && safeLink(address.value) === url) title.value = result.title
      else setFormError('This page did not return a title.')
    } catch (error) { setFormError(error instanceof Error ? error.message : 'Could not load the page title.') }
    finally { setFetching(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim()
    const content = (kind === 'note' ? editor?.getText({ blockSeparator: '\n' }) ?? '' : String(fields.get('content') ?? '')).trim()
    if (!title) return setFormError('Enter a title.')
    const url = kind === 'link' ? safeLink(content) : null
    if (kind === 'link' && !url) return setFormError('Enter a valid HTTP or HTTPS URL.')
    if (url && items.some(other => other.kind === 'link' && other.id !== item?.id && safeLink(other.content) === url)) return setFormError('This URL is already saved.')
    const repeat = fields.get('repeat') as Item['repeat'] | ''
    if (repeat && !fields.get('due')) return setFormError('Set a due date for recurring tasks.')
    save({
      ...item, id: item?.id ?? crypto.randomUUID(), kind, title, content,
      projectId: String(fields.get('projectId')), inbox: fields.has('inbox'),
      stage: kind === 'task' ? (fields.get('stage') as Item['stage']) : 'To do',
      favorite: kind === 'link' ? fields.has('favorite') : undefined, readLater: kind === 'link' ? fields.has('readLater') : undefined,
      due: String(fields.get('due') ?? ''), repeat: repeat || undefined, note: kind === 'note' ? editor?.getJSON() : undefined,
    })
  }

  return (
    <Modal title={item ? `Edit ${kind.toLowerCase()}` : 'Quick capture'} icon={item ? kindIcons[kind] : Inbox} close={close}>
      <form ref={form} className="editor" onSubmit={submit}>
        {!item && <div className="segmented modal-kind-switch" role="group" aria-label="Item type">
          {kinds.map(value => {
            const Icon = kindIcons[value]
            return <button key={value} type="button" aria-pressed={value === kind} onClick={() => { setKind(value); setFormError('') }}>
              <Icon size={15} aria-hidden="true" /> {kindNames[value]}
            </button>
          })}
        </div>}
        <div className="bento-card modal-tile modal-fields">
          <label>Title<input name="title" defaultValue={item?.title} required maxLength={140} autoFocus placeholder={kind === 'task' ? 'What needs doing?' : 'Give it a title'} /></label>
          {kind === 'link' ? <div className="modal-link-field">
            <label>URL<input name="content" type="url" required defaultValue={item?.content} placeholder="https://example.com" /></label>
            {account && <button className="button secondary small" disabled={fetching} type="button" onClick={() => { void fetchTitle() }}>{fetching ? 'Fetching…' : 'Fetch page title'}</button>}
          </div> : kind === 'note' ? <div className="rich-note"><span>Note</span><div className="note-tools" role="group" aria-label="Note formatting">
              <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()}><b>Bold</b></button>
              <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()}><i>Italic</i></button>
              <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()}>List</button>
              <button type="button" onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>Code</button>
            </div><EditorContent editor={editor} /><small>Use [[Note title]] to connect notes.</small></div>
            : <label>Details<textarea name="content" defaultValue={item?.content} rows={2} /></label>}
        </div>
        <div className="bento-card modal-tile modal-fields">
          <div className="form-grid">
            <label>Project<select name="projectId" defaultValue={item?.projectId ?? initialProject}>
              <option value="">No project</option>
              {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select></label>
            {kind === 'task' && <label>Status<select name="stage" defaultValue={item?.stage ?? 'To do'}>{stages.map(stage => <option key={stage}>{stage}</option>)}</select></label>}
          </div>
          {kind === 'task' && <div className="form-grid">
            <label>Due date<input name="due" type="date" defaultValue={due} /></label>
            <label>Repeat<select name="repeat" defaultValue={item?.repeat ?? ''}><option value="">Never</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
          </div>}
          <div className="modal-checks">
            {kind === 'link' && <>
              <label className="check-label"><input type="checkbox" name="favorite" defaultChecked={item?.favorite} /> Favorite</label>
              <label className="check-label"><input type="checkbox" name="readLater" defaultChecked={item?.readLater} /> Read later</label>
            </>}
            <label className="check-label"><input type="checkbox" name="inbox" defaultChecked={item?.inbox ?? inbox} /> Keep in inbox</label>
          </div>
        </div>
        {linked.length > 0 && <div className="bento-card modal-tile related-notes"><strong>Linked notes</strong>{linked.map(other => <button type="button" key={other.id} onClick={() => openItem(other)}>{other.title}</button>)}</div>}
        {formError && <p className="form-error modal-tile" role="alert">{formError}</p>}
        <div className="modal-foot bento-card modal-tile">
          {item && <button type="button" className="button danger" onClick={() => confirmRemoval ? remove(item.id) : setConfirmRemoval(true)}>{confirmRemoval ? 'Confirm delete' : 'Delete'}</button>}
          <button className="button secondary" type="button" onClick={close}>Cancel</button>
          <button className="button primary" type="submit">Save {kind}</button>
        </div>
      </form>
    </Modal>
  )
}

export function ProjectEditor({ count, save, close }: { count: number; save: (project: Project) => void; close: () => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title')).trim()
    if (!title) return
    save({ id: crypto.randomUUID(), title, description: String(fields.get('description')).trim(), color: colors[count % colors.length] })
  }

  return (
    <Modal title="New project" icon={FolderPlus} close={close}>
      <form className="editor" onSubmit={submit}>
        <div className="bento-card modal-tile modal-fields">
          <label>Project name<input name="title" required maxLength={80} autoFocus /></label>
          <label>Description<textarea name="description" rows={3} maxLength={250} /></label>
        </div>
        <div className="modal-foot bento-card modal-tile">
          <button className="button secondary" type="button" onClick={close}>Cancel</button>
          <button className="button primary" type="submit">Create project</button>
        </div>
      </form>
    </Modal>
  )
}

export function SearchDialog({ items, projects, openItem, openProject, close }: {
  items: Item[]; projects: Project[]; openItem: (item: Item) => void; openProject: (id: string) => void; close: () => void
}) {
  const [query, setQuery] = useState('')
  const term = query.toLowerCase().trim()
  const resultItems = items.filter(item => `${item.title} ${item.content}`.toLowerCase().includes(term))
  const resultProjects = projects.filter(project => `${project.title} ${project.description}`.toLowerCase().includes(term))
  return (
    <Modal title="Search workspace" icon={Search} close={close}>
      <div className="search-field bento-card modal-tile"><input aria-label="Search tasks, links, notes, and projects" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search anything…" autoFocus /></div>
      <div className="search-results bento-card" role="region" aria-label="Search results">
        {resultProjects.map(project => <button type="button" key={project.id} onClick={() => openProject(project.id)}>
          <Folder size={16} aria-hidden="true" /><span>{project.title}</span><small>Project</small><ArrowUpRight size={15} aria-hidden="true" />
        </button>)}
        {resultItems.map(item => {
          const Icon = kindIcons[item.kind]
          return <button type="button" key={item.id} onClick={() => openItem(item)}>
            <Icon size={16} aria-hidden="true" /><span>{item.title}</span><small>{kindNames[item.kind]}</small><ArrowUpRight size={15} aria-hidden="true" />
          </button>
        })}
        {!resultItems.length && !resultProjects.length && <p className="empty" role="status">No matches found.</p>}
      </div>
    </Modal>
  )
}

export function WorkspaceEditor({ save, close }: { save: (name: string) => void; close: () => void }) {
  return <Modal title="New workspace" icon={PanelsTopLeft} close={close}><form className="editor" onSubmit={event => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (name) save(name)
  }}>
    <div className="bento-card modal-tile modal-fields"><label>Workspace name<input name="name" maxLength={80} required /></label></div>
    <div className="modal-foot bento-card modal-tile">
      <button className="button secondary" type="button" onClick={close}>Cancel</button>
      <button className="button primary" type="submit">Create workspace</button>
    </div>
  </form></Modal>
}
