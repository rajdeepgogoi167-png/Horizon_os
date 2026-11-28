import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, NotebookPen, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Badge } from '../components/ui/badge'
import { BentoSpotlightCard } from '../components/ui/bento-layout'
import { Button } from '../components/ui/button'
import type { Item, Project } from '../workspace/data'
import type { NoteConnection } from '../workspace/note-graph'
import './universe-explorer.css'

const notesPerPage = 5
const excerptLength = 260

function noteExcerpt(content: string) {
  const text = content.replace(/\[\[([^\[\]]+)\]\]/g, '$1').replace(/\s+/g, ' ').trim()
  if (!text) return 'This note is empty.'
  return text.length > excerptLength ? `${text.slice(0, excerptLength).trimEnd()}…` : text
}

export default function UniverseExplorer({
  notes,
  projects,
  selectedNote,
  connections,
  onSelect,
  onOpen,
}: {
  notes: Item[]
  projects: Project[]
  selectedNote?: Item
  connections: NoteConnection[]
  onSelect: (id: string) => void
  onOpen: (note: Item) => void
}) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const titleId = useId()
  const browserId = useId()
  const previewTitle = useRef<HTMLHeadingElement>(null)
  const focusPreview = useRef(false)
  const projectTitles = useMemo(() => new Map(projects.map(project => [project.id, project.title])), [projects])
  const search = query.trim().toLowerCase()
  const matches = useMemo(() => search
    ? notes.filter(note => note.title.toLowerCase().includes(search) || note.content.toLowerCase().includes(search))
    : notes, [notes, search])
  const lastPage = Math.max(0, Math.ceil(matches.length / notesPerPage) - 1)
  const activePage = Math.min(page, lastPage)
  const offset = activePage * notesPerPage
  const selectedProject = selectedNote && projectTitles.get(selectedNote.projectId)

  useEffect(() => {
    if (focusPreview.current) {
      focusPreview.current = false
      previewTitle.current?.focus()
    }
  }, [selectedNote?.id])

  return (
    <div className="universe-explorer">
      {selectedNote && (
        <BentoSpotlightCard className="universe-preview" aria-labelledby={titleId} reveal={false}>
          <div className="universe-preview-body">
            <div className="universe-preview-head">
              <span className="universe-note-icon"><NotebookPen size={18} aria-hidden="true" /></span>
              <div>
                <h2 ref={previewTitle} id={titleId} tabIndex={-1}>{selectedNote.title}</h2>
                {selectedProject && <p>{selectedProject}</p>}
              </div>
            </div>
            <p className="universe-excerpt">{noteExcerpt(selectedNote.content)}</p>
            <Button type="button" className="universe-open-note" onClick={() => onOpen(selectedNote)}>
              Open note <ArrowUpRight size={15} aria-hidden="true" />
            </Button>
          </div>
          <div className="universe-links">
            <div className="universe-explorer-heading">
              <h3>Connections</h3>
              <Badge variant="secondary" aria-label={`${connections.length} connected notes`}>{connections.length}</Badge>
            </div>
            {connections.length ? (
              <ul className="universe-note-list universe-connection-list">
                {connections.map(({ note, incoming, outgoing }) => {
                  const Direction = incoming && outgoing ? ArrowLeftRight : incoming ? ArrowDownLeft : ArrowUpRight
                  const relation = incoming && outgoing ? 'Links both ways' : incoming ? 'Backlink' : 'Outgoing link'
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        className="universe-note-row"
                        onClick={() => {
                          focusPreview.current = true
                          onSelect(note.id)
                        }}
                      >
                        <Direction size={16} aria-hidden="true" />
                        <span><strong>{note.title}</strong><small>{relation}</small></span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="universe-list-message">Add <code>[[Note title]]</code> in a note to connect it.</p>
            )}
          </div>
        </BentoSpotlightCard>
      )}

      <BentoSpotlightCard className="universe-note-browser" aria-labelledby={browserId} reveal={false}>
        <div className="universe-explorer-heading">
          <h2 id={browserId}>Workspace notes</h2>
          <Badge variant="secondary" aria-label={`${matches.length} matching notes`}>{matches.length}</Badge>
        </div>
        {notes.length ? (
          <>
            <label className="universe-note-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search notes</span>
              <input
                type="search"
                value={query}
                placeholder="Search notes"
                onChange={event => {
                  setPage(0)
                  setQuery(event.currentTarget.value)
                }}
              />
            </label>
            <ul className="universe-note-list">
              {matches.slice(offset, offset + notesPerPage).map(note => {
                const project = projectTitles.get(note.projectId)
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      className="universe-note-row"
                      aria-pressed={note.id === selectedNote?.id}
                      onClick={() => onSelect(note.id)}
                    >
                      <NotebookPen size={16} aria-hidden="true" />
                      <span><strong>{note.title}</strong>{project && <small>{project}</small>}</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
            {matches.length === 0 && <p className="universe-list-message" role="status">No notes match your search.</p>}
            {lastPage > 0 && <nav className="universe-note-pages" aria-label="Note result pages">
              <Button type="button" variant="outline" size="icon" aria-label="Previous notes" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}>
                <ChevronLeft size={16} aria-hidden="true" />
              </Button>
              <span role="status">{offset + 1}–{Math.min(offset + notesPerPage, matches.length)} of {matches.length}</span>
              <Button type="button" variant="outline" size="icon" aria-label="Next notes" disabled={activePage === lastPage} onClick={() => setPage(activePage + 1)}>
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </nav>}
          </>
        ) : (
          <div className="universe-no-notes">
            <p className="universe-list-message">Create a note to start exploring your Knowledge Universe.</p>
            <Button asChild size="sm" variant="outline">
              <a href="#notes">Go to Notes <ArrowRight size={15} aria-hidden="true" /></a>
            </Button>
          </div>
        )}
      </BentoSpotlightCard>
    </div>
  )
}
