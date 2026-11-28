import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, Box, FolderKanban, Inbox, Link2, ListTodo, Maximize, Mouse, Send, Volume2, VolumeX } from 'lucide-react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { destinations, makeRoom, type Destination } from './room'
import { makeWorld, worldHotspots, type Hotspot, type World } from './worlds'
import type { Item } from '../workspace/data'
import type { Howl } from 'howler'
import './studio.css'

const icons = { tasks: ListTodo, links: Link2, notes: BookOpen, projects: FolderKanban, inbox: Inbox }

const worlds = [
  { id: 'studio', name: 'Studio', title: 'Horizon Studio', description: 'Explore the room. Select an object to open that part of your workspace.' },
  { id: 'universe', name: 'Knowledge', title: 'Knowledge Universe', description: 'Orbit your notes and follow the connections between them.' },
  { id: 'desktop', name: 'Desktop', title: 'Retro Desktop', description: 'Drag the windows to arrange your 3D desktop. Select one to open it.' },
  { id: 'diorama', name: 'Diorama', title: 'Project Diorama', description: 'Scroll or use the slider to travel through your workflow.' },
] as const

export default function Studio({ world, items }: { world: World; items: Item[] }) {
  const mode = worlds.find(entry => entry.id === world) ?? worlds[0]
  const hotspots = useMemo<readonly Hotspot[]>(() => world === 'studio' ? destinations : worldHotspots(world, items), [world, items])
  const stage = useRef<HTMLDivElement>(null)
  const labels = useRef(new Map<string, HTMLAnchorElement>())
  const dirty = useRef(true)
  const reset = useRef<() => void>(undefined)
  const toss = useRef<() => void>(undefined)
  const viewPosition = useRef(1.5)
  const sound = useRef<Howl>(undefined)
  const soundPending = useRef(false)
  const [audio, setAudio] = useState(false)
  const [tossing, setTossing] = useState(false)
  const [travel, setTravel] = useState(1.5)
  const [state, setState] = useState<'loading' | 'ready' | 'fallback'>('loading')

  useEffect(() => () => { sound.current?.unload() }, [])
  async function toggleSound() {
    if (soundPending.current) return
    if (audio) { sound.current?.stop(); setAudio(false); return }
    soundPending.current = true
    try {
      const { Howl } = await import('howler')
      sound.current ??= new Howl({ src: ['/audio/studio-chime.wav'], volume: .32 })
      sound.current.play()
      setAudio(true)
    } finally { soundPending.current = false }
  }
  function moveTimeline(value: number) {
    dirty.current = true
    viewPosition.current = value
    setTravel(value)
  }

  useEffect(() => {
    const host = stage.current
    if (!host) return
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      setState('fallback')
      return
    }

    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(33, 1, .1, 100)
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.55
    const canvas = renderer.domElement
    canvas.setAttribute('aria-hidden', 'true')
    host.prepend(canvas)

    const controls = new OrbitControls(camera, canvas)
    controls.addEventListener('change', () => { dirty.current = true })
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = .12
    controls.enabled = true
    controls.enablePan = false
    controls.enableZoom = world !== 'diorama'
    controls.enableRotate = world !== 'diorama'
    controls.minDistance = 9
    controls.maxDistance = 34
    controls.minPolarAngle = .35
    controls.maxPolarAngle = 1.48
    const start = world === 'studio' ? new T.Vector3(10.8, 8.15, 14.2) : new T.Vector3(4.6, 5.35, 12.6)
    const aim = new T.Vector3(0, world === 'studio' ? 1.5 : 1, -.1)
    controls.target.copy(aim)
    let resetting = false
    function setCamera() {
      const scale = Math.max(1, .93 / camera.aspect)
      camera.position.copy(start).sub(aim).multiplyScalar(scale).add(aim)
      controls.target.copy(aim)
      controls.update()
    }
    reset.current = () => {
      if (reducedMotion) { setCamera(); dirty.current = true }
      else resetting = true
    }
    const sky = new T.HemisphereLight(0xfff6ff, 0x9a78a9, 2.2)
    const sun = new T.DirectionalLight(0xffe1b7, 3.05)
    sun.position.set(3, 9, 5)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 22 })
    sun.shadow.normalBias = .025
    scene.add(sky, sun)
    const rim = new T.DirectionalLight(0x9ea6ff, 1.45)
    rim.position.set(-3, 5, -4)
    scene.add(rim)
    const objects = world === 'studio' ? makeRoom(scene) : makeWorld(scene, world, [...hotspots], items)
    let active = true
    let simulation: Awaited<ReturnType<typeof import('./toss')['createToss']>> | undefined
    let physicsTime = 0
    let lastTime = 0
    toss.current = async () => {
      setTossing(true)
      try {
        const { createToss } = await import('./toss')
        if (!active) return
        const result = await createToss(scene)
        if (!active) result.dispose()
        else simulation = result
      } catch {
        if (active) setTossing(false)
      }
    }
    const ray = new T.Raycaster()
    const pointer = new T.Vector2()
    const projection = new T.Vector3()
    let down: [number, number] | undefined
    let dragged: T.Object3D | undefined
    let dragOrigin: T.Vector3 | undefined
    let dragPointer = -1
    let inView = true
    let lost = false
    let width = 0
    let height = 0
    function resize() {
      if (!host) return
      width = host.clientWidth
      height = host.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      dirty.current = true
      setCamera()
    }
    function hit(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      ray.setFromCamera(pointer, camera)
      let object: T.Object3D | undefined = ray.intersectObjects(scene.children, true)[0]?.object
      while (object && !objects.includes(object)) object = object.parent ?? undefined
      return object
    }
    function onDown(event: PointerEvent) {
      resetting = false
      down = [event.clientX, event.clientY]
      if (world !== 'desktop' || event.button !== 0) return
      const candidate = hit(event)
      if (!candidate || candidate.userData.destination === 'inbox') return
      dragged = candidate
      dragOrigin = candidate.position.clone()
      dragPointer = event.pointerId
      controls.enabled = false
      canvas.setPointerCapture(event.pointerId)
    }
    function onUp(event: PointerEvent) {
      const startPoint = down
      down = undefined
      if (dragged && dragPointer === event.pointerId) {
        dragged = undefined
        controls.enabled = true
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      }
      if (!startPoint || event.button !== 0 || Math.hypot(event.clientX - startPoint[0], event.clientY - startPoint[1]) > 6) return
      const destination = hit(event)?.userData.destination as string | undefined
      if (destination) window.location.hash = destination
    }
    function onMove(event: PointerEvent) {
      if (dragged && dragOrigin && down && event.pointerId === dragPointer) {
        dragged.position.x = T.MathUtils.clamp(dragOrigin.x + (event.clientX - down[0]) * .013, -3.5, 3.5)
        dragged.position.y = T.MathUtils.clamp(dragOrigin.y - (event.clientY - down[1]) * .013, -.7, 2)
        dirty.current = true
        return
      }
      if (!down && event.pointerType === 'mouse') canvas.style.cursor = hit(event) ? 'pointer' : 'grab'
    }
    function cancelDrag() {
      down = undefined
      dragged = undefined
      controls.enabled = true
    }
    function onLost(event: Event) {
      event.preventDefault()
      lost = true
      setState('fallback')
    }
    function onWheel(event: WheelEvent) {
      event.preventDefault()
      moveTimeline(Math.max(0, Math.min(3, viewPosition.current + Math.sign(event.deltaY) * .23)))
    }
    function render(time = 0) {
      if (!inView || lost || document.hidden || !width || !height) return
      if (resetting) {
        const scale = Math.max(1, .93 / camera.aspect)
        const goal = projection.copy(start).sub(aim).multiplyScalar(scale).add(aim)
        camera.position.lerp(goal, .135)
        if (camera.position.distanceToSquared(goal) < .001) resetting = false
      }
      if (simulation) {
        dirty.current = true
        physicsTime += Math.min(.05, Math.max(0, (time - lastTime) / 1000))
        while (physicsTime >= 1 / 60) {
          physicsTime -= 1 / 60
          if (!simulation.advance()) {
            simulation.dispose()
            simulation = undefined
            setTossing(false)
            break
          }
        }
      }
      lastTime = time
      if (world === 'diorama') {
        const target = (viewPosition.current - 1.5) * 1.28
        const shift = (target - controls.target.x) * (reducedMotion ? 1 : .12)
        if (Math.abs(shift) > .0001) dirty.current = true
        controls.target.x += shift
        camera.position.x += shift
      }
      const changed = controls.update()
      if (!changed && !resetting && !dirty.current) return
      dirty.current = false
      renderer.render(scene, camera)
      for (const { id, at } of hotspots) {
        const label = labels.current.get(id)
        if (!label) continue
        projection.set(at[0], at[1], at[2])
        if (world === 'desktop') {
          const anchor = objects.find(object => object.userData.destination === id)
          if (anchor) projection.add(anchor.position)
        }
        projection.project(camera)
        label.style.transform = `translate3d(${(projection.x + 1) * width / 2}px,${(1 - projection.y) * height / 2}px,0) translate(-50%,-110%)`
        label.style.visibility = projection.z < 1 ? 'visible' : 'hidden'
      }
    }
    const sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(host)
    const viewObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting })
    viewObserver.observe(host)
    if (world === 'diorama') canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('pointerdown', onDown, true)
    canvas.addEventListener('pointercancel', cancelDrag)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('webglcontextlost', onLost)
    resize()
    render()
    setState('ready')
    renderer.setAnimationLoop(render)
    return () => {
      active = false
      simulation?.dispose()
      toss.current = undefined
      reset.current = undefined
      canvas.removeEventListener('wheel', onWheel)
      renderer.setAnimationLoop(null)
      sizeObserver.disconnect()
      viewObserver.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', onDown, true)
      canvas.removeEventListener('pointercancel', cancelDrag)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('webglcontextlost', onLost)
      const materials = new Set<T.Material>()
      scene.traverse(object => {
        if (object instanceof T.Mesh || object instanceof T.Line) {
          object.geometry.dispose()
          for (const material of [object.material].flat()) materials.add(material)
        }
      })
      materials.forEach(material => material.dispose())
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [world, hotspots, items])

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <a className="studio-brand" href="#studio"><Box size={19} /> Horizon OS</a>
        <a className="studio-exit" href="#today"><ArrowLeft size={16} /> Open 2D workspace</a>
      </header>
      <main className="studio-main">
        <div className="studio-title">
          <h1>{mode.title}</h1>
          <p>{mode.description}</p>
          <nav className="studio-modes" aria-label="Spatial modes">{worlds.map(entry => <a href={`#${entry.id}`} key={entry.id} aria-current={world === entry.id ? 'page' : undefined}>{entry.name}</a>)}</nav>
        </div>
        <div className="studio-stage" ref={stage} data-state={state} data-world={world}>
          {state === 'loading' && <p className="studio-status" role="status">Loading the studio…</p>}
          {state === 'fallback' && world === 'studio' && <div className="studio-render">
            <img src="/studio-render.png" alt="Isometric rendering of the Horizon Studio with a desk, bookshelf, pinboard and inbox postbox" />
            {destinations.map(({ id, name }, index) => {
              const Icon = icons[id]
              const [x, y] = [[49.5, 34.8], [38.2, 36.7], [50.3, 48.5], [64.5, 29.5], [58.2, 59.3]][index]
              return <a key={id} className="studio-marker fallback-marker" style={{ left: `${x}%`, top: `${y}%` }} href={`#${id}`}><Icon size={13} /> {name}</a>
            })}
          </div>}
          {state === 'fallback' && world !== 'studio' && <p className="studio-status" role="status">3D graphics are unavailable in this browser. Your workspace shortcuts are below.</p>}
          {state === 'ready' && hotspots.map(({ id, name }) => {
            const Icon = icons[id as Destination] ?? BookOpen
            return <a className={`studio-marker marker-${id}`} key={id} href={`#${id}`}
              ref={element => { if (element) { labels.current.set(id, element); dirty.current = true } else labels.current.delete(id) }}><Icon size={13} /> {name}</a>
          })}
        </div>
        <div className="studio-toolbar">
          {state === 'fallback' && world === 'studio' && <span role="status">Static room view · WebGL is unavailable in this browser</span>}
          {state === 'ready' && <>
            {world === 'diorama' ? <label>Timeline <input type="range" min="0" max="3" step=".05" value={travel} onChange={event => moveTimeline(Number(event.target.value))} /></label> :
              <span><Mouse size={15} /> Drag to orbit · Scroll or pinch to zoom</span>}
            <button onClick={() => { moveTimeline(1.5); reset.current?.() }}><Maximize size={15} /> Reset view</button>
            {world === 'studio' && <button disabled={tossing} onClick={() => { if (audio) sound.current?.play(); toss.current?.() }}><Send size={14} />{tossing ? 'Tossing…' : 'Toss envelope'}</button>}
            <button aria-pressed={audio} onClick={() => { void toggleSound().catch(() => setAudio(false)) }}>{audio ? <Volume2 size={15} /> : <VolumeX size={15} />}{audio ? 'Sound on' : 'Sound off'}</button></>}
        </div>
        <nav className="studio-nav" aria-label="Studio destinations">
          {!hotspots.length && <a href="#notes"><BookOpen size={18} /> Open notes</a>}
          {hotspots.map(({ id, name, object }) => {
            const Icon = icons[id as Destination] ?? BookOpen
            return <a key={id} href={`#${id}`}><Icon size={19} /><span><strong>{name}</strong><small>{object}</small></span><ArrowUpRight size={14} /></a>
          })}
        </nav>
      </main>
    </div>
  )
}
