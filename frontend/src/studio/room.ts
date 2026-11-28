import * as T from 'three'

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
  const navy = 0x27263d
  const wood = 0xe3a57e
  const ivory = 0xffeed7
  const lilac = 0x9b88ed
  const coral = 0xff896f
  const mint = 0x71c7a7
  const floor = box(scene, 0x976ed5, 0, -.23, 0, 8.5, .44, 6)
  floor.castShadow = false
  box(scene, ivory, 0, .01, 0, 8.46, .08, 5.96)
  for (let i = 0; i < 11; i++) box(scene, 0xe2c4ad, -3.85 + i * .77, .055, 0, .018, .009, 5.91)
  box(scene, 0xb9a6eb, 0, 2.22, -2.9, 8.48, 4.4, .19)
  box(scene, 0xc7b3f3, -4.15, 2.22, -.35, .19, 4.4, 4.95)
  box(scene, 0xe8d7fc, 0, .17, -2.76, 8.2, .22, .07)
  box(scene, 0xe8d7fc, -4.02, .17, -.54, .08, .22, 4.4)

  // Recessed window with a layered sunset and mountain silhouettes.
  box(scene, ivory, -.55, 3.08, -2.76, 2.56, 1.76, .12)
  box(scene, 0x655782, -.55, 3.08, -2.68, 2.31, 1.51, .07)
  box(scene, 0xf3b6ac, -.55, 3.08, -2.63, 2.19, 1.38, .036)
  const sunset = cylinder(scene, 0xffdd9f, -.18, 3.32, -2.59, .27, .023)
  sunset.rotation.x = Math.PI / 2
  const ranges = [[-1.61, -1.04, -.24, 2.63, 3.27], [-.94, -.13, .48, 2.57, 3.15]]
  ranges.forEach(([left, peak, right, base, top], index) => {
    const mountain = new T.Shape()
    mountain.moveTo(left, base); mountain.lineTo(peak, top); mountain.lineTo(right, base); mountain.closePath()
    shape(scene, new T.ShapeGeometry(mountain), index ? 0x8e77ad : 0xa883ad, 0, 0, -2.55 + index * .014)
  })
  box(scene, ivory, -.55, 3.08, -2.52, .06, 1.52, .062)
  box(scene, ivory, -.55, 2.89, -2.52, 2.29, .06, .062)
  box(scene, ivory, -.55, 2.2, -2.6, 2.68, .115, .28)

  box(scene, 0xd88d9b, -.03, .064, .63, 4.35, .027, 3.55)
  box(scene, 0xefb1bb, -.03, .079, .63, 4.04, .02, 3.25)
  for (const x of [-1.89, 1.83]) box(scene, ivory, x, .092, .63, .022, .012, 3.17)
  for (const z of [-.93, 2.18]) box(scene, ivory, -.03, .092, z, 3.76, .012, .022)

  for (const x of [-1.8, 1.23]) for (const z of [-1.76, .3]) box(scene, navy, x, .69, z, .14, 1.28, .14)
  box(scene, wood, -.28, 1.37, -.73, 3.45, .19, 2.35)
  box(scene, 0xffd0a1, -.28, 1.47, -.73, 3.47, .045, 2.36)

  const monitor = object('tasks')
  box(monitor, navy, -.75, 2.18, -1.09, 1.72, .99, .155)
  const screen = box(monitor, 0x6278d8, -.75, 2.2, -1, 1.56, .82, .045)
  screen.material = new T.MeshStandardMaterial({color: 0x7785e2, emissive: 0x394caf, emissiveIntensity: .65, roughness: .45})
  box(monitor, 0xb7caff, -.75, 2.45, -.971, 1.42, .14, .027)
  for (const x of [-1.22, -.75, -.28]) {
    box(monitor, 0x475eaa, x, 2.13, -.971, .37, .43, .02)
    box(monitor, 0xc0ceff, x, 2.24, -.951, .26, .058, .019)
    box(monitor, 0x99aafd, x, 2.11, -.951, .26, .052, .019)
  }
  box(monitor, navy, -.75, 1.64, -1.12, .13, .28, .13)
  box(monitor, navy, -.75, 1.52, -1.06, .54, .075, .35)
  box(scene, ivory, -.76, 1.529, -.36, 1.12, .07, .34)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) box(scene, 0xbba1bb, -1.2 + i * .125, 1.57, -.46 + row * .092, .083, .018, .053)

  const notebook = object('notes')
  const book = new T.Group()
  book.position.set(.37, 1.54, .11)
  book.rotation.y = -.24
  notebook.add(book)
  box(book, coral, 0, 0, 0, .65, .06, .54)
  box(book, ivory, 0, .043, 0, .617, .045, .50)
  box(book, coral, 0, .072, 0, .65, .025, .54)
  box(book, ivory, .02, .088, -.02, .32, .009, .18)
  box(book, navy, .23, .099, .05, .035, .035, .49)

  const shelf = object('links')
  for (const x of [-3.91, -2.68]) box(shelf, wood, x, 1.15, .48, .12, 2.22, .85)
  for (const y of [.19, .82, 1.48, 2.24]) box(shelf, wood, -3.295, y, .48, 1.32, .13, .84)
  const spines = [coral, mint, lilac, ivory, 0xf2b454, 0x678cbd]
  for (const base of [.29, .92, 1.58]) for (let i = 0; i < 6; i++) {
    const h = .37 + ((i * 7) % 4) * .043
    const x = -3.77 + .188 * i
    box(shelf, spines[i], x, base + h / 2, .54, .145, h, .48)
    box(shelf, ivory, x, base + h * .29, .790, .10, .024, .012)
  }

  const pinboard = object('projects')
  box(pinboard, wood, 2.51, 2.92, -2.76, 2.2, 1.56, .12)
  box(pinboard, 0x9a726c, 2.51, 2.92, -2.68, 2.00, 1.37, .035)
  for (const [index, color] of [ivory, mint, coral, 0xdcbeef].entries()) {
    const x = 1.83 + (index % 2) * .78 + (index > 1 ? .21 : 0)
    const y = index < 2 ? 3.21 : 2.65
    box(pinboard, color, x, y, -2.64, .49, .41, .025).rotation.z = index % 2 ? .11 : -.08
    box(pinboard, navy, x, y + .13, -2.616, .043, .043, .026)
    for (let j = 0; j < 2; j++) box(pinboard, 0xc59caa, x, y - .02 - j * .064, -2.621, .26, .02, .015)
  }

  const postbox = object('inbox')
  box(postbox, 0x7a6790, 3.04, .46, 1.06, .13, .81, .13)
  box(postbox, wood, 3.04, .09, 1.06, .67, .10, .56)
  box(postbox, mint, 3.04, .99, 1.06, .83, .58, .69)
  box(postbox, 0xa2e7cf, 3.04, 1.30, 1.06, .87, .11, .71)
  box(postbox, navy, 3.04, 1.11, 1.42, .53, .092, .019)
  box(postbox, ivory, 3.04, .95, 1.423, .21, .085, .022)

  // Swivel chair.
  cylinder(scene, navy, -.56, .41, 1.28, .081, .64)
  cylinder(scene, navy, -.56, .13, 1.28, .43, .091)
  box(scene, lilac, -.56, .82, 1.28, .85, .17, .76)
  box(scene, navy, -.56, .99, 1.6, .17, .49, .115)
  box(scene, lilac, -.56, 1.28, 1.67, .83, .61, .16).rotation.x = -.12

  // Lamp, plant, and side cabinet.
  cylinder(scene, navy, .94, 1.51, -1.47, .21, .05)
  cylinder(scene, navy, .94, 1.84, -1.47, .032, .70)
  cylinder(scene, 0xffc575, .94, 2.18, -1.47, .13, .25, .34)
  const lamp = new T.PointLight(0xffba88, 11, 4)
  lamp.position.set(.94, 2.13, -1.32)
  scene.add(lamp)
  box(scene, 0x925d98, 2.46, .53, -1.86, 1.31, .98, 1.03)
  for (const y of [.29, .57, .84]) {
    box(scene, lilac, 2.46, y, -1.32, 1.19, .21, .055)
    box(scene, ivory, 2.46, y, -1.28, .21, .042, .047)
  }
  cylinder(scene, coral, 2.76, 1.16, -1.9, .25, .29, .19)
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4
    const leaf = shape(scene, new T.SphereGeometry(.14, 8, 6), i % 2 ? 0x459b81 : 0x66b897, 2.76 + Math.cos(angle) * .19, 1.57 + i * .031, -1.9 + Math.sin(angle) * .16)
    leaf.scale.set(.57, 2.02, .68)
    leaf.rotation.z = Math.cos(angle) * .68
    leaf.rotation.x = Math.sin(angle) * .67
  }
  return targets
}
