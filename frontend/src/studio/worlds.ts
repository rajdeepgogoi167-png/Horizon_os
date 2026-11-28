import * as T from 'three'
import { noteReferences, type Item } from '../workspace/data'

export type World = 'studio' | 'universe' | 'desktop' | 'diorama'
export type Hotspot = { id: string; name: string; object: string; at: readonly number[] }
const desktop: Hotspot[] = [
  { id: 'tasks', name: 'Tasks', object: 'Task window', at: [-2.7, 2.9, -.2] },
  { id: 'notes', name: 'Notes', object: 'Notes window', at: [0, 3.45, -.6] },
  { id: 'links', name: 'Links', object: 'Browser window', at: [2.55, 2.6, -.05] },
  { id: 'inbox', name: 'Inbox', object: 'Dock', at: [.2, .65, 1] },
]

export function worldHotspots(world: World, items: Item[]): Hotspot[] {
  if (world === 'desktop') return desktop
  if (world === 'diorama') return [
    { id: 'inbox', name: 'Inbox', object: 'Capture', at: [-3.5, 1.1, 0] },
    { id: 'tasks/todo', name: 'To do', object: 'Plan', at: [-1.2, 1.1, 0] },
    { id: 'tasks/progress', name: 'In progress', object: 'Work', at: [1.1, 1.1, 0] },
    { id: 'tasks/done', name: 'Done', object: 'Review', at: [3.45, 1.1, 0] },
  ]
  const notes = items.filter(item => item.kind === 'note').slice(0, 18)
  return notes.map((note, index) => {
    const angle = index * 2.39996
    const radius = 1.15 + Math.sqrt(index) * .74
    return { id: `note/${note.id}`, name: note.title, object: 'Note', at: [Math.cos(angle) * radius, 1.1 + (index % 4) * .36, Math.sin(angle) * radius] }
  })
}

export function makeWorld(scene: T.Scene, world: World, hotspots: Hotspot[], items: Item[]) {
  const palette = [0xc21515, 0x8a9991, 0xbf9873, 0x596966]
  const targets: T.Object3D[] = []
  function mesh(group: T.Object3D, geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const object = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: .63, metalness: .08 }))
    object.position.set(x, y, z)
    object.castShadow = true
    object.receiveShadow = true
    group.add(object)
    return object
  }
  if (world === 'universe') {
    const hub = mesh(scene, new T.IcosahedronGeometry(.82, 1), 0xbf9873, 0, .75, 0)
    hub.material.emissive.setHex(0x462c20)
    for (let i = 0; i < 44; i++) {
      const angle = i * 2.39996
      mesh(scene, new T.IcosahedronGeometry(.017 + i % 3 * .012, 0), palette[i % 4], Math.cos(angle) * (4 + i % 5 * .43), .1 + i % 7 * .37, Math.sin(angle) * (4 + i % 5 * .35))
    }
  }
  if (world === 'desktop' || world === 'diorama') {
    mesh(scene, new T.BoxGeometry(9, .32, 4.9), 0x363636, 0, -.28, 0)
    mesh(scene, new T.BoxGeometry(8.94, .10, 4.85), 0xe1ded5, 0, -.077, 0)
  }
  hotspots.forEach(({ id, at }, index) => {
    const [x, y, z] = at
    const group = new T.Group()
    group.userData.destination = id
    const color = palette[index % palette.length]
    scene.add(group)
    targets.push(group)
    if (world === 'universe') {
      const orb = mesh(group, new T.IcosahedronGeometry(.24, 1), color, x, y - .22, z)
      orb.material.emissive.setHex(color)
      orb.material.emissiveIntensity = .2
      const note = items.find(item => `note/${item.id}` === id)
      const references = noteReferences(note?.content ?? '')
      for (const target of hotspots.filter(entry => entry.id !== id && references.includes(entry.name.toLowerCase()))) {
        const [a, b, c] = target.at
        const path = new T.BufferGeometry().setFromPoints([new T.Vector3(x, y - .22, z), new T.Vector3(a, b - .22, c)])
        scene.add(new T.Line(path, new T.LineBasicMaterial({ color: 0x8a9991 })))
      }
    } else if (world === 'desktop') {
      const dock = id === 'inbox'
      const w = dock ? 4.1 : 2.35
      const h = dock ? .48 : 1.63
      mesh(group, new T.BoxGeometry(w + .09, h + .09, .15), color, x, y - h / 2, z)
      mesh(group, new T.BoxGeometry(w - .08, h - .1, .1), 0x373a3c, x, y - h / 2, z + .06)
      mesh(group, new T.BoxGeometry(w - .1, .19, .1), color, x, y - .12, z + .12)
      for (let j = 0; j < (dock ? 1 : 4); j++) mesh(group, new T.BoxGeometry(w * (.56 - .064 * j), .06, .045), 0xfff9eb, x - .26, y - .43 - .25 * j, z + .14)
    } else {
      mesh(group, new T.BoxGeometry(1.85, .38, 3.3), color, x, .20, 0)
      const stage = ['Inbox', 'To do', 'In progress', 'Done'][index]
      const count = items.filter(item => index === 0 ? item.inbox : item.kind === 'task' && item.stage === stage).length
      for (let i = 0; i < Math.min(9, count); i++) {
        mesh(group, new T.BoxGeometry(.40, .20, .62), 0xfff9eb, x + (i % 3 - 1) * .47, .5 + Math.floor(i / 3) * .22, Math.floor(i / 3) * .61 - .65)
      }
    }
  })
  return targets
}
