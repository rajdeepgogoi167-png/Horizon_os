import { Box } from 'lucide-react'

export function RoomLoader() {
  return <div className="room-loader" role="status">
    <Box size={46} strokeWidth={1.4} aria-hidden="true" />
    <strong>Horizon Studio</strong><span>Opening the room…</span>
    <i aria-hidden="true" />
  </div>
}
