import { ChevronLeft, ChevronRight, LibraryBig } from 'lucide-react'
import { Component, useState, type CSSProperties, type ReactNode } from 'react'
import { bookFoilColor, bookshelfColors, NewsletterBookshelf } from '../components/ui/newsletter-bookshelf'
import { BentoSpotlightCard } from '../components/ui/bento-layout'
import './workspace-shelf.css'

export type ShelfEntry = {
  id: string
  title: string
  detail: string
  color?: string
} & ({ href: string; open?: never } | { href?: never; open: () => void })

class ShelfBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

const pageSize = 16

type ShelfBook = ShelfEntry & { color: string; foil: string }

function StillShelf({ entries }: { entries: ShelfBook[] }) {
  return (
    <ul className="workspace-shelf-still" role="list">
      {entries.map(entry => {
        const style = {
          '--book-color': entry.color,
          '--book-ink': entry.foil,
        } as CSSProperties
        const cover = (
          <>
            <strong>{entry.title}</strong>
            <small>{entry.detail}</small>
          </>
        )
        const label = `Open ${entry.title}`
        return (
          <li key={entry.id}>
            {entry.href ? (
              <a className="workspace-shelf-spine" href={entry.href} aria-label={label} style={style}>{cover}</a>
            ) : (
              <button className="workspace-shelf-spine" type="button" aria-label={label} onClick={entry.open} style={style}>{cover}</button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default function WorkspaceShelf({ label, entries }: { label: string; entries: ShelfEntry[] }) {
  const [requestedPage, setPage] = useState(0)
  const pageCount = Math.ceil(entries.length / pageSize)
  if (!pageCount) return null
  const page = Math.min(requestedPage, pageCount - 1)
  const start = page * pageSize
  const visible = entries.slice(start, start + pageSize).map((entry, index): ShelfBook => {
    const color = entry.color ?? bookshelfColors[(start + index) % bookshelfColors.length]
    return { ...entry, color, foil: bookFoilColor(color) }
  })
  const books = visible.map(({ id, title, detail, href, color, foil }) => ({
    id, title, date: detail, href, color, foil,
  }))

  return (
    <BentoSpotlightCard className="horizon-shelf workspace-shelf" reveal={false} aria-label={label}>
      <div className="panel-head">
        <h2><LibraryBig size={16} aria-hidden="true" /> {label}</h2>
        <span className="count">{entries.length}</span>
      </div>
      <ShelfBoundary fallback={<StillShelf entries={visible} />}>
        <NewsletterBookshelf
          key={JSON.stringify(books.map(book => book.id))}
          label={label}
          brand="Horizon OS"
          items={books}
          height={330}
          onOpen={book => visible.find(entry => entry.id === book.id)?.open?.()}
        />
      </ShelfBoundary>
      {pageCount > 1 && (
        <div className="bookshelf-pagination">
          <button type="button" className="icon-button" aria-label="Previous shelf page" disabled={page === 0} onClick={() => setPage(page - 1)}>
            <ChevronLeft size={16} />
          </button>
          <span role="status">Page {page + 1} of {pageCount}</span>
          <button type="button" className="icon-button" aria-label="Next shelf page" disabled={page === pageCount - 1} onClick={() => setPage(page + 1)}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </BentoSpotlightCard>
  )
}
