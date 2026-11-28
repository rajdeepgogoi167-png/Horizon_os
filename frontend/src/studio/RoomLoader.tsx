import { DitheredLogo } from '../components/ui/dithered-logo'

export function RoomLoader() {
  return <div className="room-loader" role="status">
    <DitheredLogo imageSrc="/dithered-logo.svg" gridSize={200} scale={0.36} dotScale={1} invert cornerRadius={0.2} gamma={1} blur={3.75} diffusionStrength={1} className="studio-dither" />
    <strong>Horizon Studio</strong><span>Opening the room…</span>
    <i aria-hidden="true" />
  </div>
}
