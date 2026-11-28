"use client"
import { useEffect, useRef, type ComponentProps } from 'react'
import { useTheme } from 'next-themes'
import * as THREE from 'three'
import { cn } from '@/lib/utils'

type DottedSurfaceProps = Omit<ComponentProps<'div'>,'ref'> & {
  size?: number; opacity?: number; sizeAttenuation?: boolean; vertexColors?: boolean; animated?: boolean
}

export function DottedSurface({className, size=8, opacity=.8, sizeAttenuation=true, vertexColors=true, animated=true, ...props}: DottedSurfaceProps) {
  const host = useRef<HTMLDivElement>(null)
  const {resolvedTheme} = useTheme()
  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({alpha:true, antialias:true}) }
    catch { el.dataset.fallback='true'; return }
    delete el.dataset.fallback
    const scene = new THREE.Scene()
    const palette = getComputedStyle(el)
    scene.fog = new THREE.Fog(palette.getPropertyValue('--canvas').trim(),2000,10000)
    const camera = new THREE.PerspectiveCamera(60,1,1,10000)
    camera.position.set(0,355,1220)
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setClearColor(scene.fog.color,0)
    el.appendChild(renderer.domElement)
    const rows=40, columns=60
    const positions = new Float32Array(rows*columns*3)
    const colors = new Float32Array(positions.length)
    const ink = new THREE.Color(palette.getPropertyValue('--ink').trim())
    for(let x=0;x<rows;x++) for(let z=0;z<columns;z++){
      const i=(x*columns+z)*3
      positions[i]=(x-rows/2)*150
      positions[i+2]=(z-columns/2)*150
      ink.toArray(colors,i)
    }
    const geometry = new THREE.BufferGeometry()
    const position = new THREE.BufferAttribute(positions,3)
    geometry.setAttribute('position',position)
    if(vertexColors) geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
    const material = new THREE.PointsMaterial({size,opacity,transparent:true,vertexColors,sizeAttenuation,color:vertexColors ? 0xffffff : ink})
    scene.add(new THREE.Points(geometry,material))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible=true
    function render(time:number){
      const phase=animated && !motion.matches ? time*.003 : 0
      for(let x=0;x<rows;x++) for(let z=0;z<columns;z++) positions[(x*columns+z)*3+1]=50*(Math.sin((x+phase)*.3)+Math.sin((z+phase)*.5))
      position.needsUpdate=true
      renderer.render(scene,camera)
    }
    function refresh(){
      renderer.setAnimationLoop(null)
      if(!el || !visible || document.hidden || !el.clientWidth || !el.clientHeight) return
      camera.aspect=el.clientWidth/el.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(el.clientWidth,el.clientHeight,false)
      render(performance.now())
      if(animated && !motion.matches) renderer.setAnimationLoop(render)
    }
    const resize=new ResizeObserver(refresh)
    resize.observe(el)
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
    observer.observe(el)
    motion.addEventListener('change',refresh)
    document.addEventListener('visibilitychange',refresh)
    refresh()
    return ()=>{
      resize.disconnect();observer.disconnect()
      motion.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh)
      renderer.setAnimationLoop(null);geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()
    }
  },[resolvedTheme,size,opacity,sizeAttenuation,vertexColors,animated])
  return <div ref={host} aria-hidden="true" className={cn('dot-field pointer-events-none absolute inset-0',className)} {...props}/>
}
export default DottedSurface
