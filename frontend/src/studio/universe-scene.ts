import * as T from 'three'
import type { Item } from '../workspace/data'
import type { NoteEdge } from '../workspace/note-graph'
import { studioColors } from './palette'
import type { Hotspot } from './worlds'

const orbits = [
  { radius: 1.4, slots: 4, start: 0.3 },
  { radius: 2.8, slots: 6, start: 0.8 },
  { radius: 4.3, slots: 8, start: 0.15 },
]
const fullCircle = Math.PI * 2
const notePrefix = 'note/'
const orbOffset = 0.24
const skipRaycast = () => {}

export function universeHotspots(items: readonly Item[]): Hotspot[] {
  const notes = items.filter(item => item.kind === 'note')
  const hotspots: Hotspot[] = []

  for (const orbit of orbits) {
    for (let slot = 0; slot < orbit.slots && hotspots.length < notes.length; slot++) {
      const note = notes[hotspots.length]
      const angle = orbit.start + fullCircle * slot / orbit.slots
      hotspots.push({
        id: `${notePrefix}${note.id}`,
        name: note.title,
        object: 'Note',
        at: [
          Math.cos(angle) * orbit.radius,
          1.15 + (slot % 3) * 0.28 + orbit.radius * 0.14,
          Math.sin(angle) * orbit.radius,
        ],
      })
    }
  }
  return hotspots
}

function orbitGuides() {
  const vertices: number[] = []
  const steps = 64
  for (const { radius } of orbits) {
    for (let step = 0; step < steps; step++) {
      const from = fullCircle * step / steps
      const to = fullCircle * (step + 1) / steps
      vertices.push(
        Math.cos(from) * radius, 0.12, Math.sin(from) * radius,
        Math.cos(to) * radius, 0.12, Math.sin(to) * radius,
      )
    }
  }
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const material = new T.LineBasicMaterial({ color: studioColors.gray, transparent: true, opacity: 0.33, depthWrite: false })
  const guides = new T.LineSegments(geometry, material)
  guides.raycast = skipRaycast
  return guides
}

type NoteOrb = T.Mesh<T.IcosahedronGeometry, T.MeshStandardMaterial>

function connectionLines(nodes: Map<string, NoteOrb>, edges: readonly NoteEdge[]) {
  const vertices: number[] = []
  const paths: { sourceId: string; targetId: string; start: number; end: number }[] = []
  const drawnPairs = new Map<string, Set<string>>()

  for (const { sourceId, targetId } of edges) {
    const source = nodes.get(sourceId)
    const target = nodes.get(targetId)
    if (!source || !target || source === target) continue
    if (drawnPairs.get(targetId)?.has(sourceId) || drawnPairs.get(sourceId)?.has(targetId)) continue
    let targets = drawnPairs.get(sourceId)
    if (!targets) drawnPairs.set(sourceId, targets = new Set())
    targets.add(targetId)

    const start = vertices.length
    const midpoint = source.position.clone().lerp(target.position, 0.5)
    midpoint.y += 0.5 + source.position.distanceTo(target.position) * 0.16
    const points = new T.QuadraticBezierCurve3(source.position, midpoint, target.position).getPoints(7)
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1]
      const to = points[index]
      vertices.push(from.x, from.y, from.z, to.x, to.y, to.z)
    }
    paths.push({ sourceId, targetId, start, end: vertices.length })
  }

  const basePositions = new Float32Array(vertices)
  const activePositions = new Float32Array(basePositions.length)
  const baseMaterial = new T.LineBasicMaterial({ color: studioColors.gray, transparent: true, opacity: 0.82, depthWrite: false })
  const activeMaterial = new T.LineBasicMaterial({ color: studioColors.orange, transparent: true, opacity: 0.98, depthWrite: false })
  const base = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(basePositions, 3)), baseMaterial)
  const activeAttribute = new T.BufferAttribute(activePositions, 3).setUsage(T.DynamicDrawUsage)
  const active = new T.LineSegments(new T.BufferGeometry().setAttribute('position', activeAttribute), activeMaterial)
  base.raycast = active.raycast = skipRaycast
  active.frustumCulled = false
  active.visible = false
  active.renderOrder = 1

  function select(id?: string) {
    const neighbors = new Set<string>()
    let used = 0
    for (const { sourceId, targetId, start, end } of paths) {
      if (sourceId !== id && targetId !== id) continue
      neighbors.add(sourceId === id ? targetId : sourceId)
      activePositions.set(basePositions.subarray(start, end), used)
      used += end - start
    }
    activeAttribute.needsUpdate = used > 0
    active.geometry.setDrawRange(0, used / 3)
    active.visible = used > 0
    baseMaterial.opacity = id ? 0.26 : 0.82
    return neighbors
  }

  return { objects: [base, active], select }
}

export function makeUniverse(scene: T.Scene, hotspots: readonly Hotspot[], edges: readonly NoteEdge[]) {
  const { white, silver, gray, orange } = studioColors
  const objects: T.Object3D[] = []
  const nodes = new Map<string, NoteOrb>()
  const geometry = new T.IcosahedronGeometry(0.34, 1)

  for (const { id, at } of hotspots) {
    const group = new T.Group()
    group.userData.destination = id
    const material = new T.MeshStandardMaterial({ color: white, roughness: 0.57, metalness: 0.08, flatShading: true })
    const orb = new T.Mesh(geometry, material)
    orb.position.set(at[0], at[1] - orbOffset, at[2])
    group.add(orb)
    scene.add(group)
    nodes.set(id.slice(notePrefix.length), orb)
    objects.push(group)
  }
  if (!objects.length) geometry.dispose()

  const lines = connectionLines(nodes, edges)
  const ring = new T.Mesh(
    new T.RingGeometry(0.53, 0.59, 48),
    new T.MeshBasicMaterial({ color: orange, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = Math.PI / 2
  ring.visible = false
  ring.raycast = skipRaycast
  scene.add(orbitGuides(), ring, ...lines.objects)

  function select(id?: string) {
    const selected = id ? nodes.get(id) : undefined
    const neighbors = lines.select(selected ? id : undefined)
    for (const [noteId, orb] of nodes) {
      const current = orb === selected
      const related = neighbors.has(noteId)
      orb.material.color.setHex(current ? orange : related || !selected ? white : gray)
      orb.material.emissive.setHex(current ? orange : silver)
      orb.material.emissiveIntensity = current ? 0.25 : related ? 0.11 : 0
      orb.scale.setScalar(current ? 1.34 : related ? 1.1 : 1)
    }
    ring.visible = Boolean(selected)
    if (selected) {
      ring.position.copy(selected.position)
      ring.position.y -= 0.32
    }
  }

  return { objects, select }
}
