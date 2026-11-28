import { Component, type ReactNode } from 'react'
import { NewsletterBookshelf } from '../components/ui/newsletter-bookshelf'
import { safeLink, type Item } from './data'

class ShelfBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed:false}
  static getDerivedStateFromError() { return {failed:true} }
  render() { return this.state.failed ? null : this.props.children }
}
const colors = ['#c21515','#596966','#efe8d4','#252526','#bf9873']
export default function LinkShelf({items}: {items:Item[]}) {
  const books = items.flatMap((item,i) => {
    const href = safeLink(item.content)
    return href ? [{ id:item.id, title:item.title, date:new URL(href).hostname, href, color:colors[i % colors.length] }] : []
  })
  if (!books.length) return null
  return <ShelfBoundary><NewsletterBookshelf key={books.map(book=>book.id).join(',')} brand="Horizon OS" items={books} height={330} className="horizon-shelf" /></ShelfBoundary>
}
