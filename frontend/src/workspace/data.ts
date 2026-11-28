import type { JSONContent } from '@tiptap/react'

export const kinds = ['task', 'link', 'note'] as const
export type Kind = (typeof kinds)[number]
export const stages = ['To do', 'In progress', 'Done'] as const
export type Stage = (typeof stages)[number]
export const colors = ['violet', 'teal', 'peach'] as const

export type Item = {
  id: string
  kind: Kind
  title: string
  content: string
  projectId: string
  inbox: boolean
  stage: Stage
  due: string
  completedOn?: string
  generatedFrom?: string
  repeat?: 'daily' | 'weekly' | 'monthly'
  note?: JSONContent
  favorite?: boolean
  readLater?: boolean
}

export type Project = {
  id: string
  title: string
  description: string
  color: (typeof colors)[number]
}

export type VaultEntry = { id: string; title: string; detail: string; date: string; amount: number; category: string }
export type FocusSession = { date: string; seconds: number }
export type VaultKind = 'ideas' | 'opportunities' | 'ledger'
export type WorkspaceData = { items: Item[]; projects: Project[]; vault?: Partial<Record<VaultKind, VaultEntry[]>>; focus?: FocusSession[] }


export type WorkspaceSection = WorkspaceData & { id: string; name: string }
export type Workspace = WorkspaceData & { sections?: WorkspaceSection[] }

export const storageKey = 'horizon-os.workspace.v1'

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
}

function sampleWorkspace(): Workspace {
  const today = dayKey()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return {
    projects: [
      { id: 'horizon', title: 'Horizon OS', description: 'Design and build a personal workspace.', color: 'violet' },
      { id: 'academic', title: 'Semester 3', description: 'Coursework, revision, and lab notes.', color: 'teal' },
      { id: 'research', title: 'Research', description: 'Collect and review ideas worth exploring.', color: 'peach' },
    ],
    items: [
      { id: 'task-1', kind: 'task', title: 'Sketch the workspace dashboard', content: '', projectId: 'horizon', inbox: false, stage: 'In progress', due: today },
      { id: 'task-2', kind: 'task', title: 'Review database normalization', content: '', projectId: 'academic', inbox: false, stage: 'To do', due: today },
      { id: 'task-3', kind: 'task', title: 'Collect references for the studio', content: '', projectId: 'horizon', inbox: false, stage: 'To do', due: today },
      { id: 'task-4', kind: 'task', title: 'Organize the reading list', content: '', projectId: 'research', inbox: false, stage: 'To do', due: dayKey(yesterday) },
      { id: 'task-5', kind: 'task', title: 'Set up the project workspace', content: '', projectId: 'horizon', inbox: false, stage: 'Done', due: today },
      { id: 'sample-link', kind: 'link', title: 'Bruno Simon’s portfolio', content: 'https://bruno-simon.com/', projectId: '', inbox: true, stage: 'To do', due: '' },
      { id: 'sample-note', kind: 'note', title: 'Ideas for quick capture', content: 'Try a single shortcut for capturing a task, link, or note.', projectId: '', inbox: true, stage: 'To do', due: '' },
      { id: 'sample-task', kind: 'task', title: 'Sort open browser tabs', content: '', projectId: '', inbox: true, stage: 'To do', due: '' },
    ],
  }
}

export function loadWorkspace(): Workspace {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const data = JSON.parse(saved) as Partial<Workspace> | null
      if (data && Array.isArray(data.items) && Array.isArray(data.projects)) {
        return { ...data, items: data.items, projects: data.projects }
      }
    }
  } catch {
    // Open a usable sample workspace when storage cannot be read.
  }
  return sampleWorkspace()
}

export function safeLink(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

export function noteReferences(content: string) {
  return [...new Set([...content.matchAll(/\[\[([^\[\]]+)\]\]/g)].map(match => match[1].trim().toLowerCase()))]
}

export function advanceDue(due: string, repeat: NonNullable<Item['repeat']>) {
  const date = new Date(`${due}T12:00:00`)
  if (repeat === 'monthly') {
    const day = date.getDate()
    date.setDate(1)
    date.setMonth(date.getMonth() + 1)
    const max = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    date.setDate(Math.min(day, max))
  } else {
    date.setDate(date.getDate() + (repeat === 'weekly' ? 7 : 1))
  }
  return dayKey(date)
}
