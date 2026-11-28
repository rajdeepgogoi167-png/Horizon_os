import type { JSONContent } from '@tiptap/react'
import JSZip from 'jszip'
import { dayKey, type Workspace } from './data'

function markdown(node: JSONContent): string {
  if (node.type === 'text') {
    const text = node.text ?? ''
    return (node.marks ?? []).reduce((value, { type }) => {
      if (type === 'bold') return `**${value}**`
      if (type === 'italic') return `*${value}*`
      if (type === 'strike') return `~~${value}~~`
      if (type === 'code') return `\`${value}\``
      return value
    }, text)
  }
  const children = node.content?.map(markdown) ?? []
  const text = children.join('')
  if (node.type === 'doc') return children.join('\n\n')
  if (node.type === 'heading') return `${'#'.repeat(Math.min(6, Math.max(1, Number(node.attrs?.level) || 1)))} ${text}`
  if (node.type === 'bulletList' || node.type === 'orderedList') {
    return children.map((line, index) => `${node.type === 'bulletList' ? '-' : `${index + 1}.`} ${line.replaceAll('\n', '\n  ')}`).join('\n')
  }
  if (node.type === 'listItem') return children.join('\n')
  if (node.type === 'blockquote') return children.join('\n').split('\n').map(line => `> ${line}`).join('\n')
  if (node.type === 'codeBlock') return `\`\`\`\n${text}\n\`\`\``
  if (node.type === 'horizontalRule') return '---'
  if (node.type === 'hardBreak') return '  \n'
  return text
}

export async function exportWorkspace(workspace: Workspace) {
  const zip = new JSZip()
  zip.file('workspace.json', JSON.stringify(workspace, null, 2))
  for (const space of [{ items: workspace.items, id: 'main' }, ...(workspace.sections ?? [])]) {
    for (const note of space.items.filter(item => item.kind === 'note')) {
      const name = note.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 80) || 'Note'
      const body = note.note ? markdown(note.note) : note.content
      zip.file(`notes/${space.id}/${name}-${note.id}.md`, `# ${note.title}\n\n${body}\n`)
    }
  }
  const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `horizon-os-${dayKey()}.zip`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
