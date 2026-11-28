import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, Box, CarFront, FolderKanban, Inbox, Link2, ListTodo, Maximize, Menu, Mouse, Network, Volume2, VolumeX } from 'lucide-react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { BentoHeading } from '../components/ui/bento-layout'
import { ensureGsap } from '../lib/motion'
import { destinations, makeRoom, type Destination } from './room'
import { makeUniverse, makeWorld, worldHotspots, type Hotspot, type World } from './worlds'
import { buildNoteGraph, selectGraphNotes } from '../workspace/note-graph'
import type { Item, Project } from '../workspace/data'
import type { Howl } from 'howler'
import { makeCar } from './car'
import { studioColors } from './palette'
import { RoomLoader } from './RoomLoader'
import UniverseExplorer from './UniverseExplorer'
import './studio.css'

const icons = { tasks: ListTodo, links: Link2, notes: BookOpen, projects: FolderKanban, inbox: Inbox }

// Label centers projected onto the bundled room render.
const fallbackPositions: Record<Destination, readonly [number, number]> = {
  tasks: [49.1, 32.9],
  links: [29.1, 35.4],
  notes: [50.5, 49.2],
  projects: [75.6, 26.3],
  inbox: [64.3, 62.1],
}

const worlds = [
  { id: 'studio', name: 'Studio', title: 'Horizon Studio', description: 'Explore the room. Select an object to open that part of your workspace.' },
  { id: 'universe', name: 'Knowledge', title: 'Knowledge Universe', description: 'Select a note to preview it and follow its connections.' },
  { id: 'desktop', name: 'Desktop', title: 'Retro Desktop', description: 'Drag the windows to arrange your 3D desktop. Select one to open it.' },
  { id: 'diorama', name: 'Diorama', title: 'Project Diorama', description: 'Scroll or use the slider to travel through your workflow.' },
] as const

export default function Studio({ world, items, projects, onOpenNote }: {
  world: World
  items: Item[]
  projects: Project[]
  onOpenNote: (note: Item) => void
}) {
  const isRoom = world === 'studio'
  const isUniverse = world === 'universe'
  const drive = useRef<(id: string) => void>(undefined)
  const [going, setGoing] = useState('')
  const [hoveredStation, setHoveredStation] = useState<string | null>(null)
  const [opening, setOpening] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setOpening(false), 550)
    return () => clearTimeout(timer)
  }, [])
  const mode = worlds.find(entry => entry.id === world) ?? worlds[0]
  const [selectedNoteId, setSelectedNoteId] = useState<string>()
  const [windowNoteId, setWindowNoteId] = useState<string>()
  const noteGraph = useMemo(() => isUniverse ? buildNoteGraph(items) : undefined, [isUniverse, items])
  const selectedNote = noteGraph?.notes.find(note => note.id === selectedNoteId)
  const sceneItems = useMemo(() => noteGraph ? selectGraphNotes(noteGraph, windowNoteId) : items, [noteGraph, windowNoteId, items])
  const hotspots = useMemo<readonly Hotspot[]>(() => isRoom ? destinations : worldHotspots(world, sceneItems), [isRoom, world, sceneItems])
  const selectNote = useCallback((id: string) => {
    setSelectedNoteId(id)
    if (!sceneItems.some(item => item.id === id)) setWindowNoteId(id)
  }, [sceneItems])
  const fallbackCar = useRef<HTMLDivElement>(null)
  const pendingFallback = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(pendingFallback.current), [])
  const stage = useRef<HTMLDivElement>(null)
  const labels = useRef(new Map<string, HTMLElement>())
  const focusNote = useRef<(id?: string) => void>(undefined)
  const webGLUnavailable = useRef(false)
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
      sound.current ??= new Howl({ src: ['/audio/studio-chime.wav'], volume: 0.32 })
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
    if (!host || webGLUnavailable.current) return
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      webGLUnavailable.current = true
      setState('fallback')
      return
    }

    const gsap = ensureGsap()
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(world === 'studio' ? 26 : 33, 1, 0.1, 100)
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.5
    const canvas = renderer.domElement
    canvas.setAttribute('aria-hidden', 'true')
    host.prepend(canvas)

    const controls = new OrbitControls(camera, canvas)
    controls.addEventListener('change', () => { dirty.current = true })
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = 0.11
    controls.enabled = true
    controls.enablePan = false
    controls.enableZoom = world !== 'diorama'
    controls.enableRotate = world !== 'diorama'
    controls.minDistance = isUniverse ? 4 : 9
    controls.maxDistance = world === 'studio' ? 95 : 34
    controls.minPolarAngle = 0.35
    controls.maxPolarAngle = 1.48

    const start = world === 'studio' ? new T.Vector3(10.8, 8.15, 14.2) : new T.Vector3(4.6, 5.35, 12.6)
    const aim = new T.Vector3(0, world === 'studio' ? 1.5 : 1, -0.1)
    controls.target.copy(aim)

    let cameraTween: gsap.core.Tween | undefined
    function targetCameraPosition() {
      const scale = Math.max(1, (world === 'studio' ? 1.25 : 0.93) / Math.max(0.4, camera.aspect))
      return start.clone().sub(aim).multiplyScalar(scale).add(aim)
    }

    function setCamera(animateIntro = false) {
      const goal = targetCameraPosition()
      cameraTween?.kill()
      if (animateIntro && !reducedMotion) {
        camera.position.copy(goal).add(new T.Vector3(1.6, 1.1, 1.8))
        controls.target.copy(aim)
        controls.update()
        cameraTween = gsap.to(camera.position, {
          x: goal.x,
          y: goal.y,
          z: goal.z,
          duration: 0.9,
          ease: 'power3.out',
          onUpdate: () => {
            controls.update()
            dirty.current = true
          },
        })
      } else {
        camera.position.copy(goal)
        controls.target.copy(aim)
        controls.update()
      }
    }

    reset.current = () => {
      cameraTween?.kill()
      const goal = targetCameraPosition()
      if (reducedMotion) {
        camera.position.copy(goal)
        controls.target.copy(aim)
        controls.update()
        dirty.current = true
      } else {
        cameraTween = gsap.to(camera.position, {
          x: goal.x,
          y: goal.y,
          z: goal.z,
          duration: 0.65,
          ease: 'power3.out',
          onUpdate: () => {
            controls.target.lerp(aim, 0.25)
            controls.update()
            dirty.current = true
          },
          onComplete: () => {
            controls.target.copy(aim)
            controls.update()
            dirty.current = true
          },
        })
      }
    }

    const sky = new T.HemisphereLight(studioColors.white, studioColors.gray, 2.15)
    const sun = new T.DirectionalLight(studioColors.white, 3.0)
    sun.position.set(3, 9, 5)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 22 })
    sun.shadow.normalBias = 0.025
    scene.add(sky, sun)
    const rim = new T.DirectionalLight(studioColors.white, 1.45)
    rim.position.set(-3, 5, -4)
    scene.add(rim)

    const universe = noteGraph && makeUniverse(scene, hotspots, noteGraph.edges)
    const objects = universe?.objects ?? (isRoom ? makeRoom(scene) : makeWorld(scene, world, [...hotspots], items))
    if (universe) {
      focusNote.current = (id) => {
        universe.select(id)
        dirty.current = true
        const hotspot = hotspots.find(note => note.id === `note/${id}`)
        if (!hotspot) return

        const target = new T.Vector3(hotspot.at[0], hotspot.at[1] - .24, hotspot.at[2])
        const startTarget = controls.target.clone()
        const startPosition = camera.position.clone()
        const distance = 7 / Math.max(.65, Math.min(1, camera.aspect))
        const position = startPosition.clone().sub(startTarget).setLength(distance).add(target)
        cameraTween?.kill()

        function move(progress: number) {
          controls.target.lerpVectors(startTarget, target, progress)
          camera.position.lerpVectors(startPosition, position, progress)
          controls.update()
          dirty.current = true
        }

        if (reducedMotion) move(1)
        else {
          const frame = { progress: 0 }
          cameraTween = gsap.to(frame, {
            progress: 1,
            duration: .65,
            ease: 'power3.out',
            onUpdate: () => move(frame.progress),
          })
        }
      }
    }
    const car = world === 'studio' ? makeCar(scene) : undefined
    let destination: Destination | undefined

    function select(id: string) {
      if (isUniverse) {
        selectNote(id.slice('note/'.length))
        return
      }
      if (!car) { window.location.hash = id; return }
      const stop = destinations.find(entry => entry.id === id)
      if (!stop || destination) return
      destination = stop.id
      setGoing(stop.name)
      car.start(stop.id)
      dirty.current = true
    }

    drive.current = select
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
    let currentHover: string | null = null

    function resize(animateIntro = false) {
      const firstSize = !width || !height
      width = host.clientWidth
      height = host.clientHeight
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      dirty.current = true
      if (firstSize || !isUniverse) setCamera(animateIntro)
    }

    function hit(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      ray.setFromCamera(pointer, camera)
      let object: T.Object3D | undefined = ray.intersectObjects(isUniverse ? objects : scene.children, true)[0]?.object
      while (object && !objects.includes(object)) object = object.parent ?? undefined
      return object
    }

    function onDown(event: PointerEvent) {
      cameraTween?.kill()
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
      const hitDestination = hit(event)?.userData.destination as string | undefined
      if (hitDestination) select(hitDestination)
    }

    function onMove(event: PointerEvent) {
      if (dragged && dragOrigin && down && event.pointerId === dragPointer) {
        dragged.position.x = T.MathUtils.clamp(dragOrigin.x + (event.clientX - down[0]) * 0.013, -3.5, 3.5)
        dragged.position.y = T.MathUtils.clamp(dragOrigin.y - (event.clientY - down[1]) * 0.013, -0.7, 2)
        dirty.current = true
        return
      }
      if (!down && event.pointerType === 'mouse') {
        const hitObj = hit(event)
        const nextHover = (hitObj?.userData.destination as string | undefined) ?? null
        canvas.style.cursor = nextHover ? 'pointer' : 'grab'
        if (nextHover !== currentHover) {
          currentHover = nextHover
          setHoveredStation(nextHover)
        }
      }
    }

    function cancelDrag() {
      down = undefined
      dragged = undefined
      controls.enabled = true
    }

    function onLost(event: Event) {
      event.preventDefault()
      lost = true
      webGLUnavailable.current = true
      if (destination) window.location.hash = destination
      drive.current = undefined
      setState('fallback')
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault()
      moveTimeline(Math.max(0, Math.min(3, viewPosition.current + Math.sign(event.deltaY) * 0.23)))
    }

    function render(time = 0) {
      if (!inView || lost || document.hidden || !width || !height) return
      if (simulation) {
        dirty.current = true
        physicsTime += Math.min(0.05, Math.max(0, (time - lastTime) / 1000))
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
      if (destination && car) {
        dirty.current = true
        if (car.advance(Math.min(0.06, Math.max(0, time - lastTime) / 1000), reducedMotion)) {
          window.location.hash = destination
          destination = undefined
        }
      }
      lastTime = time
      if (world === 'diorama') {
        const target = (viewPosition.current - 1.5) * 1.28
        const shift = (target - controls.target.x) * (reducedMotion ? 1 : 0.12)
        if (Math.abs(shift) > 0.0001) dirty.current = true
        controls.target.x += shift
        camera.position.x += shift
      }
      const changed = controls.update()
      if (!changed && !dirty.current) return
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
        label.style.transform = `translate3d(${((projection.x + 1) * width) / 2}px,${((1 - projection.y) * height) / 2}px,0) translate(-50%,-110%)`
        const onScreen = Math.abs(projection.x) < .97 && Math.abs(projection.y) < .94
        label.style.visibility = projection.z < 1 && (!isUniverse || onScreen) ? 'visible' : 'hidden'
      }
    }

    const sizeObserver = new ResizeObserver(() => resize(false))
    sizeObserver.observe(host)
    const viewObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting })
    viewObserver.observe(host)
    if (world === 'diorama') canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('pointerdown', onDown, true)
    canvas.addEventListener('pointercancel', cancelDrag)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('webglcontextlost', onLost)
    resize(true)
    render()
    setState('ready')
    renderer.setAnimationLoop(render)

    return () => {
      cameraTween?.kill()
      drive.current = undefined
      active = false
      simulation?.dispose()
      toss.current = undefined
      reset.current = undefined
      focusNote.current = undefined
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
      const geometries = new Set<T.BufferGeometry>()
      const materials = new Set<T.Material>()
      scene.traverse(object => {
        if (object instanceof T.Mesh || object instanceof T.Line) {
          geometries.add(object.geometry)
          for (const material of [object.material].flat()) materials.add(material)
        }
      })
      geometries.forEach(geometry => geometry.dispose())
      materials.forEach(material => material.dispose())
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [world, isRoom, isUniverse, hotspots, items, noteGraph, selectNote])

  useEffect(() => {
    focusNote.current?.(selectedNote?.id)
  }, [hotspots, selectedNote?.id])

  const loadingRoom = isRoom && (opening || state === 'loading')

  return (
    <div className={`studio-shell${isRoom ? ' room-only' : ''}`}>
      {loadingRoom && <RoomLoader />}
      {isRoom && (
        <div className="room-hud" inert={loadingRoom}>
          <a className="room-hud-pill" href="#today">
            <ArrowLeft size={15} /> Open 2D workspace
          </a>
        </div>
      )}
      {isRoom && (
        <details className="room-menu" inert={loadingRoom}>
          <summary aria-label="Room menu"><Menu size={19} aria-hidden="true" /></summary>
          <nav aria-label="Room options">
            <a href="#today">Open 2D workspace</a>
            {worlds.slice(1).map(entry => (
              <a key={entry.id} href={`#${entry.id}`}>{entry.title}</a>
            ))}
            <button onClick={() => reset.current?.()}>Reset view</button>
            <button disabled={state !== 'ready' || tossing} onClick={() => toss.current?.()}>Toss envelope</button>
            <button aria-pressed={audio} onClick={() => void toggleSound().catch(() => setAudio(false))}>
              {audio ? 'Sound off' : 'Sound on'}
            </button>
          </nav>
        </details>
      )}
      {!isRoom && (
        <header className="studio-header">
          <a className="studio-brand" href="#studio"><Box size={18} /> Horizon OS</a>
          <a className="studio-exit" href="#today"><ArrowLeft size={15} /> Open 2D workspace</a>
        </header>
      )}
      <main className="studio-main" aria-label={mode.title} inert={loadingRoom}>
        {!isRoom && (
          <BentoHeading
            title={mode.title}
            icon={isUniverse ? <Network size={24} /> : <Box size={24} />}
            description={mode.description}
            actions={
              <nav className="studio-modes" aria-label="Spatial modes">
                {worlds.map(entry => (
                  <a href={`#${entry.id}`} key={entry.id} aria-current={world === entry.id ? 'page' : undefined}>
                    {entry.name}
                  </a>
                ))}
              </nav>
            }
          />
        )}
        <div className="studio-stage" ref={stage} data-state={state} data-world={world} role={isUniverse ? 'region' : undefined} aria-label={isUniverse ? '3D note map' : undefined}>
          {!isRoom && state === 'loading' && <p className="studio-status" role="status">Loading the studio…</p>}
          {state === 'fallback' && world === 'studio' && (
            <div className="studio-render">
              <img src="/studio-render.png" alt="Isometric rendering of the Horizon Studio with a desk, bookshelf, pinboard and inbox postbox" />
              <div className="fallback-car" ref={fallbackCar} aria-hidden="true"><CarFront size={28} /></div>
              {destinations.map(({ id, name }) => {
                const Icon = icons[id]
                const [x, y] = fallbackPositions[id]
                return (
                  <a
                    key={id}
                    className="studio-marker fallback-marker"
                    style={{ left: `${x}%`, top: `${y}%` }}
                    href={`#${id}`}
                    onClick={event => {
                      if (event.ctrlKey || event.metaKey || event.shiftKey) return
                      event.preventDefault()
                      if (pendingFallback.current !== undefined) return
                      setGoing(name)
                      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
                      const fallbackCarEl = fallbackCar.current
                      if (fallbackCarEl) {
                        fallbackCarEl.style.left = `${x}%`
                        fallbackCarEl.style.top = `${y + 8}%`
                        fallbackCarEl.style.visibility = 'visible'
                        if (!reduced) fallbackCarEl.animate([{ left: '24%', top: '70%' }, { left: `${x}%`, top: `${y + 8}%` }], { duration: 900, easing: 'ease-in-out' })
                      }
                      pendingFallback.current = window.setTimeout(() => { window.location.hash = id }, reduced ? 220 : 1050)
                    }}
                  >
                    <Icon size={13} /> {name}
                  </a>
                )
              })}
            </div>
          )}
          {state === 'fallback' && world !== 'studio' && (
            <p className="studio-status" role="status">
              {isUniverse ? '3D graphics are unavailable. You can still browse and open notes here.' : '3D graphics are unavailable in this browser. Use the workspace shortcuts to continue.'}
            </p>
          )}
          {state === 'ready' && noteGraph && (
            noteGraph.notes.length === 0 ? (
              <p className="studio-status">Add a note to start your map.</p>
            ) : hotspots.length < noteGraph.notes.length ? (
              <p className="studio-map-count">{hotspots.length} of {noteGraph.notes.length} notes shown</p>
            ) : null
          )}
          {state === 'ready' &&
            hotspots.map(({ id, name }) => {
              function registerLabel(element: HTMLElement | null) {
                if (element) {
                  labels.current.set(id, element)
                  dirty.current = true
                } else labels.current.delete(id)
              }

              if (isUniverse) {
                const noteId = id.slice('note/'.length)
                return (
                  <button
                    key={id}
                    type="button"
                    className="studio-marker universe-marker"
                    aria-pressed={selectedNote?.id === noteId}
                    data-hovered={hoveredStation === id || undefined}
                    title={name}
                    ref={registerLabel}
                    onClick={() => selectNote(noteId)}
                  >
                    <BookOpen size={13} aria-hidden="true" /><span>{name}</span>
                  </button>
                )
              }
              const Icon = icons[id as Destination] ?? BookOpen
              return (
                <a
                  className={`studio-marker marker-${id}`}
                  data-hovered={hoveredStation === id || undefined}
                  key={id}
                  href={`#${id}`}
                  onClick={event => {
                    if (isRoom && drive.current && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
                      event.preventDefault()
                      drive.current(id)
                    }
                  }}
                  ref={registerLabel}
                >
                  <Icon size={13} /> {name}
                </a>
              )
            })}
        </div>
        {isRoom && (
          <nav className="room-destinations" aria-label="Studio destinations">
            {destinations.map(({ id, name }) => {
              const Icon = icons[id]
              return (
                <a key={id} href={`#${id}`}>
                  <Icon size={18} aria-hidden="true" /><span>{name}</span>
                </a>
              )
            })}
          </nav>
        )}
        {isRoom && going && <output className="room-trip">{going}</output>}
        {!isRoom && (
          <div className="studio-side">
            {state === 'ready' && (
              <div className="studio-toolbar" role="group" aria-label="View controls">
                {world === 'diorama' ? (
                  <label>
                    Timeline <input type="range" min="0" max="3" step=".05" value={travel} onChange={event => moveTimeline(Number(event.target.value))} />
                  </label>
                ) : (
                  <span><Mouse size={15} /> Drag to orbit · Scroll or pinch to zoom</span>
                )}
                <button onClick={() => {
                  if (isUniverse) setSelectedNoteId(undefined)
                  else if (world === 'diorama') moveTimeline(1.5)
                  reset.current?.()
                }}><Maximize size={15} /> {isUniverse ? 'Overview' : 'Reset view'}</button>
                <button aria-pressed={audio} onClick={() => { void toggleSound().catch(() => setAudio(false)) }}>
                  {audio ? <Volume2 size={15} /> : <VolumeX size={15} />}
                  {audio ? 'Sound on' : 'Sound off'}
                </button>
              </div>
            )}
            {noteGraph ? (
              <UniverseExplorer
                notes={noteGraph.notes}
                projects={projects}
                selectedNote={selectedNote}
                connections={selectedNote ? noteGraph.connections(selectedNote.id) : []}
                onSelect={selectNote}
                onOpen={onOpenNote}
              />
            ) : (
              <nav className="studio-nav" aria-label="Studio destinations">
                {hotspots.map(({ id, name, object }) => {
                  const Icon = icons[id as Destination] ?? BookOpen
                  return (
                    <a key={id} href={`#${id}`}>
                      <Icon size={18} />
                      <span><strong>{name}</strong><small>{object}</small></span>
                      <ArrowUpRight size={14} />
                    </a>
                  )
                })}
              </nav>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
