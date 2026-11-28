import * as T from 'three'
import { studioColors } from './palette'

export const destinations = [
  { id: 'tasks', name: 'Tasks', object: 'Monitor', at: [-.75, 2.65, -.88] },
  { id: 'links', name: 'Saved links', object: 'Bookshelf', at: [-3.16, 2.32, .65] },
  { id: 'notes', name: 'Notes', object: 'Notebook', at: [.25, 1.48, .11] },
  { id: 'projects', name: 'Projects', object: 'Pinboard', at: [2.5, 3.48, -2.45] },
  { id: 'inbox', name: 'Inbox', object: 'Postbox', at: [3.05, 1.32, 1.15] },
] as const

export type Destination = (typeof destinations)[number]['id']

export function makeRoom(scene: T.Scene) {
  const targets: T.Object3D[] = []
  const materials = new Map<number, T.MeshStandardMaterial>()
  function mat(color: number) {
    let material = materials.get(color)
    if (!material) {
      material = new T.MeshStandardMaterial({ color, roughness: .82, metalness: .02 })
      materials.set(color, material)
    }
    return material
  }
  function shape(parent: T.Object3D, geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const mesh = new T.Mesh(geometry, mat(color))
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  function box(parent: T.Object3D, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    return shape(parent, new T.BoxGeometry(w, h, d), color, x, y, z)
  }
  function cylinder(parent: T.Object3D, color: number, x: number, y: number, z: number, radius: number, height: number, bottom = radius) {
    return shape(parent, new T.CylinderGeometry(radius, bottom, height, 20), color, x, y, z)
  }
  function object(id: Destination) {
    const group = new T.Group()
    group.userData.destination = id
    scene.add(group)
    targets.push(group)
    return group
  }
  const { black, charcoal, graphite, gray, silver, white, orange } = studioColors
  const floor = box(scene, black, 0, -.23, 0, 8.5, .44, 6)
  floor.castShadow = false
  box(scene, graphite, 0, .01, 0, 8.46, .08, 5.96)
  for (let i = 0; i < 11; i++) box(scene, charcoal, -3.85 + i * .77, .055, 0, .018, .009, 5.91)
  box(scene, charcoal, 0, 2.22, -2.9, 8.48, 4.4, .19)
  box(scene, graphite, -4.15, 2.22, -.35, .19, 4.4, 4.95)
  box(scene, gray, 0, .17, -2.76, 8.2, .22, .07)
  box(scene, gray, -4.02, .17, -.54, .08, .22, 4.4)

  // Recessed window with a layered sunset and mountain silhouettes.
  box(scene, white, -.55, 3.08, -2.76, 2.56, 1.76, .12)
  box(scene, graphite, -.55, 3.08, -2.68, 2.31, 1.51, .07)
  box(scene, silver, -.55, 3.08, -2.63, 2.19, 1.38, .036)
  const sunset = cylinder(scene, orange, -.18, 3.32, -2.59, .27, .023)
  sunset.rotation.x = Math.PI / 2
  const ranges = [[-1.61, -1.04, -.24, 2.63, 3.27], [-.94, -.13, .48, 2.57, 3.15]]
  ranges.forEach(([left, peak, right, base, top], index) => {
    const mountain = new T.Shape()
    mountain.moveTo(left, base); mountain.lineTo(peak, top); mountain.lineTo(right, base); mountain.closePath()
    shape(scene, new T.ShapeGeometry(mountain), index ? graphite : gray, 0, 0, -2.55 + index * .014)
  })
  box(scene, white, -.55, 3.08, -2.52, .06, 1.52, .062)
  box(scene, white, -.55, 2.89, -2.52, 2.29, .06, .062)
  box(scene, white, -.55, 2.2, -2.6, 2.68, .115, .28)

  box(scene, charcoal, -.03, .064, .63, 4.35, .027, 3.55)
  box(scene, silver, -.03, .079, .63, 4.04, .02, 3.25)
  for (const x of [-1.89, 1.83]) box(scene, white, x, .092, .63, .022, .012, 3.17)
  for (const z of [-.93, 2.18]) box(scene, white, -.03, .092, z, 3.76, .012, .022)

  for (const x of [-1.8, 1.23]) for (const z of [-1.76, .3]) box(scene, black, x, .69, z, .14, 1.28, .14)
  box(scene, silver, -.28, 1.37, -.73, 3.45, .19, 2.35)
  box(scene, white, -.28, 1.47, -.73, 3.47, .045, 2.36)

  const monitor = object('tasks')
  box(monitor, black, -.75, 2.18, -1.09, 1.72, .99, .155)
  const screen = box(monitor, charcoal, -.75, 2.2, -1, 1.56, .82, .045)
  screen.material = new T.MeshStandardMaterial({ color: charcoal, emissive: graphite, emissiveIntensity: .65, roughness: .45 })
  box(monitor, orange, -.75, 2.45, -.971, 1.42, .14, .027)
  for (const x of [-1.22, -.75, -.28]) {
    box(monitor, graphite, x, 2.13, -.971, .37, .43, .02)
    box(monitor, white, x, 2.24, -.951, .26, .058, .019)
    box(monitor, silver, x, 2.11, -.951, .26, .052, .019)
  }
  box(monitor, black, -.75, 1.64, -1.12, .13, .28, .13)
  box(monitor, black, -.75, 1.52, -1.06, .54, .075, .35)
  box(scene, white, -.76, 1.529, -.36, 1.12, .07, .34)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) box(scene, gray, -1.2 + i * .125, 1.57, -.46 + row * .092, .083, .018, .053)

  const notebook = object('notes')
  const book = new T.Group()
  book.position.set(.37, 1.54, .11)
  book.rotation.y = -.24
  notebook.add(book)
  box(book, orange, 0, 0, 0, .65, .06, .54)
  box(book, white, 0, .043, 0, .617, .045, .50)
  box(book, orange, 0, .072, 0, .65, .025, .54)
  box(book, white, .02, .088, -.02, .32, .009, .18)
  box(book, black, .23, .099, .05, .035, .035, .49)

  const shelf = object('links')
  for (const x of [-3.91, -2.68]) box(shelf, gray, x, 1.15, .48, .12, 2.22, .85)
  for (const y of [.19, .82, 1.48, 2.24]) box(shelf, gray, -3.295, y, .48, 1.32, .13, .84)
  const spines = [orange, charcoal, graphite, white, silver, black]
  for (const base of [.29, .92, 1.58]) for (let i = 0; i < 6; i++) {
    const h = .37 + ((i * 7) % 4) * .043
    const x = -3.77 + .188 * i
    box(shelf, spines[i], x, base + h / 2, .54, .145, h, .48)
    box(shelf, i === 0 || i === 3 || i === 4 ? black : white, x, base + h * .29, .790, .10, .024, .012)
  }

  const pinboard = object('projects')
  box(pinboard, silver, 2.51, 2.92, -2.76, 2.2, 1.56, .12)
  box(pinboard, graphite, 2.51, 2.92, -2.68, 2.00, 1.37, .035)
  for (const [index, color] of [white, silver, orange, white].entries()) {
    const x = 1.83 + (index % 2) * .78 + (index > 1 ? .21 : 0)
    const y = index < 2 ? 3.21 : 2.65
    box(pinboard, color, x, y, -2.64, .49, .41, .025).rotation.z = index % 2 ? .11 : -.08
    box(pinboard, black, x, y + .13, -2.616, .043, .043, .026)
    for (let j = 0; j < 2; j++) box(pinboard, graphite, x, y - .02 - j * .064, -2.621, .26, .02, .015)
  }

  const postbox = object('inbox')
  box(postbox, charcoal, 3.04, .46, 1.06, .13, .81, .13)
  box(postbox, gray, 3.04, .09, 1.06, .67, .10, .56)
  box(postbox, silver, 3.04, .99, 1.06, .83, .58, .69)
  box(postbox, orange, 3.04, 1.30, 1.06, .87, .11, .71)
  box(postbox, black, 3.04, 1.11, 1.42, .53, .092, .019)
  box(postbox, white, 3.04, .95, 1.423, .21, .085, .022)

  // An enamel clock above the bookcase.
  const clock = new T.Group()
  clock.position.set(-2.85, 3.22, -2.72)
  scene.add(clock)
  for (const [radius, depth, color] of [[.49, .08, black], [.44, .105, white]]) {
    cylinder(clock, color, 0, 0, 0, radius, depth).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    box(clock, black, Math.sin(angle)*.36, Math.cos(angle)*.36, .06, .021, .064, .018).rotation.z = -angle
  }
  box(clock, black, -.075, .06, .08, .032, .21, .02).rotation.z = .9
  box(clock, orange, .07, .12, .095, .028, .29, .02).rotation.z = -.52

  // Swivel chair.
  cylinder(scene, black, -.56, .41, 1.28, .081, .64)
  cylinder(scene, black, -.56, .13, 1.28, .43, .091)
  box(scene, graphite, -.56, .82, 1.28, .85, .17, .76)
  box(scene, black, -.56, .99, 1.6, .17, .49, .115)
  box(scene, graphite, -.56, 1.28, 1.67, .83, .61, .16).rotation.x = -.12

  // Lamp, plant, and side cabinet.
  cylinder(scene, black, .94, 1.51, -1.47, .21, .05)
  cylinder(scene, black, .94, 1.84, -1.47, .032, .70)
  cylinder(scene, white, .94, 2.18, -1.47, .13, .25, .34)
  const lamp = new T.PointLight(white, 11, 4)
  lamp.position.set(.94, 2.13, -1.32)
  scene.add(lamp)
  box(scene, gray, 2.46, .53, -1.86, 1.31, .98, 1.03)
  for (const y of [.29, .57, .84]) {
    box(scene, graphite, 2.46, y, -1.32, 1.19, .21, .055)
    box(scene, white, 2.46, y, -1.28, .21, .042, .047)
  }
  cylinder(scene, charcoal, 2.76, 1.16, -1.9, .25, .29, .19)
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4
    const leaf = shape(scene, new T.SphereGeometry(.14, 8, 6), i % 2 ? gray : silver, 2.76 + Math.cos(angle) * .19, 1.57 + i * .031, -1.9 + Math.sin(angle) * .16)
    leaf.scale.set(.57, 2.02, .68)
    leaf.rotation.z = Math.cos(angle) * .68
    leaf.rotation.x = Math.sin(angle) * .67
  }
  return targets
}
