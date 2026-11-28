import { noteReferences, type Item } from './data'

export type NoteConnection = {
  note: Item
  outgoing: boolean
  incoming: boolean
}

export type NoteEdge = { sourceId: string; targetId: string }

export type NoteGraph = {
  notes: Item[]
  edges: NoteEdge[]
  connections: (id: string) => NoteConnection[]
}

export function buildNoteGraph(items: readonly Item[]): NoteGraph {
  const notes = items.filter(item => item.kind === 'note')
  const notesByTitle = new Map<string, Item[]>()
  const order = new Map<string, number>()
  const byNoteId = new Map<string, Map<string, NoteConnection>>()
  const edges: NoteEdge[] = []

  notes.forEach((note, index) => {
    const title = note.title.toLowerCase()
    const matches = notesByTitle.get(title)
    if (matches) matches.push(note)
    else notesByTitle.set(title, [note])
    order.set(note.id, index)
    byNoteId.set(note.id, new Map())
  })

  function connection(sourceId: string, note: Item) {
    const connections = byNoteId.get(sourceId)!
    let entry = connections.get(note.id)
    if (!entry) {
      entry = { note, outgoing: false, incoming: false }
      connections.set(note.id, entry)
    }
    return entry
  }

  for (const source of notes) {
    for (const title of noteReferences(source.content)) {
      for (const target of notesByTitle.get(title) ?? []) {
        if (target.id === source.id) continue
        edges.push({ sourceId: source.id, targetId: target.id })
        connection(source.id, target).outgoing = true
        connection(target.id, source).incoming = true
      }
    }
  }

  return {
    notes,
    edges,
    connections: id => [...(byNoteId.get(id)?.values() ?? [])]
      .sort((left, right) => order.get(left.note.id)! - order.get(right.note.id)!),
  }
}

export function selectGraphNotes(graph: NoteGraph, windowId?: string, limit = 18): Item[] {
  const count = Math.max(0, Math.min(graph.notes.length, Math.trunc(limit) || 0))
  if (!count || !windowId || !graph.notes.some(note => note.id === windowId)) {
    return graph.notes.slice(0, count)
  }

  const included = new Set([windowId])
  for (const { note } of graph.connections(windowId)) {
    if (included.size >= count) break
    included.add(note.id)
  }
  for (const note of graph.notes) {
    if (included.size >= count) break
    included.add(note.id)
  }
  return graph.notes.filter(note => included.has(note.id))
}
