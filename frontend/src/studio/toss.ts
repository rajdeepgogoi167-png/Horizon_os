import * as T from 'three'
import { studioColors } from './palette'

export async function createToss(scene: T.Scene) {
  const { default: RAPIER } = await import('@dimforge/rapier3d-compat')
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.createCollider(RAPIER.ColliderDesc.cuboid(4.26, .13, 3).setTranslation(0, -.083, 0))
  world.createCollider(RAPIER.ColliderDesc.cuboid(.43, .063, .34).setTranslation(3.04, 1.31, 1.06).setRestitution(.25))
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(-.2, 2.1, -.1))
  world.createCollider(RAPIER.ColliderDesc.cuboid(.23, .023, .15).setRestitution(.18), body)
  body.setLinvel({ x: 4.22, y: 2.66, z: 1.51 }, true)
  body.setAngvel({ x: .1, y: 3, z: 1.2 }, true)
  const geometry = new T.BoxGeometry(.46, .046, .30)
  const material = new T.MeshStandardMaterial({ color: studioColors.orange, emissive: studioColors.orange, emissiveIntensity: .12 })
  const envelope = new T.Mesh(geometry, material)
  envelope.castShadow = true
  scene.add(envelope)
  let frames = 0
  return {
    advance() {
      world.step()
      const translation = body.translation()
      const rotation = body.rotation()
      envelope.position.set(translation.x, translation.y, translation.z)
      envelope.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w)
      return ++frames < 230
    },
    dispose() {
      envelope.removeFromParent()
      geometry.dispose()
      material.dispose()
      world.free()
    },
  }
}
