import * as T from 'three'
import type { Destination } from './room'
import { studioColors } from './palette'

// Approach each piece of furniture from an open aisle on the studio floor.
const stops: Record<Destination, [number, number][]> = {
  projects: [[1.95, 2.45], [2, 1.3], [2.05, -.72]],
  links: [[-2.4, 2.46], [-2.75, 2.15], [-3.13, 1.38]],
  notes: [[.57, 2.46], [.68, 1.74], [.61, .82]],
  tasks: [[-1.7, 2.46], [-1.46, 1.92], [-1.4, .86]],
  inbox: [[2.36, 2.46], [2.87, 2.27], [3.04, 1.79]],
}

export function makeCar(scene: T.Scene) {
  const car = new T.Group()
  const { black, graphite, white, orange } = studioColors
  const rubber = new T.MeshStandardMaterial({ color: black })
  const enamel = new T.MeshStandardMaterial({ color: orange, roughness: .36 })
  const trim = new T.MeshStandardMaterial({ color: white })
  const glass = new T.MeshStandardMaterial({ color: graphite, roughness: .27 })
  function part(material: T.Material, size: [number, number, number], x: number, y: number, z: number) {
    const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    car.add(mesh)
  }
  part(enamel, [.52,.18,.91], 0,.24,0)
  part(glass, [.44,.17,.43], 0,.405,-.06)
  part(trim, [.46,.045,.44], 0,.51,-.07)
  part(trim, [.08,.01,.23], 0,.335,.31)
  for (const x of [-.17,.17]) part(trim,[.11,.08,.025],x,.25,.46)
  for (const x of [-.26,.26]) for (const z of [-.28,.29]) {
    const wheel = new T.Mesh(new T.CylinderGeometry(.123,.123,.105,14), rubber)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(x,.149,z)
    car.add(wheel)
  }
  scene.add(car)
  car.visible = false
  let path: T.CatmullRomCurve3
  let elapsed = 0
  return {
    start(id: Destination) {
      const points: [number, number][] = [[-3.66,2.48], ...stops[id]]
      path = new T.CatmullRomCurve3(points.map(([x,z]) => new T.Vector3(x,.095,z)))
      car.visible = true
      elapsed = 0
    },
    advance(dt: number, reduced: boolean) {
      elapsed += dt
      const t = reduced ? 1 : Math.min(1, elapsed / 1.25)
      const u = t*t*(3-2*t)
      path.getPointAt(u, car.position)
      const tangent = path.getTangentAt(u)
      car.rotation.y = Math.atan2(tangent.x,tangent.z)
      return elapsed >= (reduced ? .22 : 1.48)
    },
  }
}
