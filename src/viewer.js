import * as T from 'three'
import { apartment } from './interior.js'
import { building, projectElevation } from './building.js'
import { daylight } from './daylight.js'
import { materials } from './materials.js'
import { furnish } from './furniture/index.js'
import { closeups, freeSpot, furnitureBounds } from './furniture/layout.js'
import { access, eyeHeight, floorAt, gateOffset, gateZ, guide, heading, location, move, route, stairView, streetView, uphill } from './path.js'
import { center, level, roomAt, rooms } from './plan.js'
import { createAvatar } from './avatar.js'
import { actionAt, mirrorPose, openBounds, playViews, seats, swingBounds } from './play.js'
import { initialScreens, nextPhoto, photos } from './media.js'
import { createLighting } from './visualizacao/lighting.js'
import { adaptiveQuality, savedQuality, pixelRatio, profiles, saveQuality } from './visualizacao/quality.js'

// Nas vistas de frente, enquadre a largura do prédio em telas estreitas
// sem cortar o telhado nem a base em telas largas.
const gateView={id:'portao',name:'Portão',orbit:[.635,.152,10.35],
  aim:[1.94,level.parking+.96,gateZ],lens:[.505,29,108]}
export const views = [
  { id:'frente', name:'Fachada', orbit:[0,.059,27],aim:[center,.56,7.13],lens:[.36,29,105] },
  { id:'projeto', name:'Projeto', title:'Fachada do projeto', study:true, orbit:[.42,-.09,23.8],
    aim:[center+.74,2.17,12.38],lens:[.392,34,105] },
  gateView,
  { id:'aerea', name:'Vista aérea', orbit:[.72,.9,30],aim:[center,-1.25,10.5] },
  { id:'fundos', name:'Fundos', orbit:[2.56,.3,20.3],aim:[center,-1.25,7.13] },
]
const clamp=T.MathUtils.clamp
const arrows=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD']

export function createViewer(canvas, events, furnished=true) {
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.025,180)
  camera.rotation.order='YXZ'
  const stop=new AbortController()
  const listen=(target,type,fn,opts)=>target.addEventListener(type,fn,{...opts,signal:stop.signal})
  let ready=false, failed=false, frame, last, stillTimer, moving=false
  let active=views[0], hour=15, light=null, paused=false, zoom=1
  let angle, elevation, distance, cameraHeight=eyeHeight
  let quality=adaptiveQuality(savedQuality())
  const keys=new Set(), stick=new T.Vector2()
  const pointers=new Map()
  const ray=new T.Raycaster()
  const coords=new T.Vector2()
  let tap, destination
  const feet=new T.Vector3()
  let routeIndex=0, heldTour=false, measuring=false
  let shadowPose=[0,0,0]
  const marks=[]
  const manager=new T.LoadingManager()
  const m=materials(manager)
  const home=apartment(scene,m)
  const furniture=furnish(home.root,m)
  let avatar
  const mirror=furniture.getObjectByName('espelho')
  const hinge=furniture.getObjectByName('dobradiça-geladeira')
  const tv=furniture.getObjectByName('tv-ligada')
  const screens={tv,laptop:furniture.getObjectByName('macbook'),monitor:furniture.getObjectByName('monitor')}
  const pictures=photos.map(photo=>m.texture(photo.url))
  const selected={...initialScreens}
  for(const [name,screen] of Object.entries(screens)) screen.material.map=pictures[selected[name]]
  const rotor=furniture.getObjectByName('hélice')
  const drinks=[0,1,2].map(i=>furniture.getObjectByName(`suco-${i}`))
  let notebook=false, resumeLock=false, fan=false, notice='', noticeTimer
  let playing=false, locked=false, crouched=false, seat=null, looking=false, transition
  let open=false, swing=0, hud, roomLights={}
  const lit=()=>roomLights[active.id]??light??(hour>=18.5)
  function showFurniture(enabled) {
    furniture.visible=enabled
    home.showerWires.visible=!enabled
  }
  showFurniture(furnished)
  const obstacles=()=>!furniture.visible?undefined:swing!==Number(open)?swingBounds:open?openBounds:furnitureBounds
  const exterior=building(scene,m)
  let study
  const lights=daylight(scene,renderer,m,home,exterior)
  const pipeline=createLighting(renderer,{...home,bounce:lights.bounce})
  if(!renderer.extensions.has('EXT_color_buffer_float')) mirror.getRenderTarget().texture.type=T.UnsignedByteType
  const outside=()=>!!active.orbit
  const inApartment=()=>!outside() && !active.walk
  const renderProfile=()=>quality.mode==='auto' && !moving
    ? (quality.constrained?profiles.medium:profiles.high)
    : quality.profile

  function refresh() {
    if (!paused && ready && !frame && !stop.signal.aborted) frame=requestAnimationFrame(render)
  }
  function resize() {
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(pixelRatio(renderProfile(),w,h,devicePixelRatio))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    lens()
    refresh()
  }
  function lens() {
    const aspect=camera.aspect
    const portrait=Math.max(0,1-aspect)
    // Mais precisão entre o reboco e as paredes distantes na vista da rua.
    camera.near=outside() ? .15 : .025
    if(active.lens) {
      const [span,min,max]=active.lens
      camera.fov=clamp(2*Math.atan(span/aspect)*180/Math.PI,min,max)
    } else camera.fov=outside()?clamp(59+portrait*48,55,92):clamp(68+portrait*32,62,91)
    camera.zoom=zoom
    camera.updateProjectionMatrix()
  }
  function relight() {
    lights.update(hour,light,!inApartment(),roomLights)
    events.roomLight(lit())
    refresh()
  }
  function select(view,focus=false) {
    endPlay()
    const wasInside=inApartment()
    stopTour()
    ruler(false)
    if(!!view.study!==!!active.study) {
      if(!study) {
        study=new T.Group()
        projectElevation(study,m)
        scene.add(study)
      }
      study.visible=!!view.study
      home.root.visible=exterior.structure.visible=exterior.upper.visible=!study.visible
      renderer.shadowMap.needsUpdate=true
    }
    active=view
    reset()
    const pose=typeof focus==='object'?focus:focus && view.detail?view.detail:view
    zoom=pose.zoom??1
    cameraHeight=pose.cameraHeight??eyeHeight
    if (view.orbit) {
      ;[angle,elevation,distance]=view.orbit
    } else {
      const [x,z]=pose.eye
      feet.set(x,floorAt(x,z,view.level??0,obstacles()),z)
      camera.position.set(x,feet.y+cameraHeight,z)
      const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
      camera.lookAt(...(aspect<.86 && pose.portraitTarget || pose.target))
      if(focus) {
        const wide=T.MathUtils.smoothstep(aspect,.48,1.32)
        if(pose.id==='pia') {
          camera.rotation.y-=.051*(1-wide)
          zoom=.68+.54*wide
        } else if(pose.zoom) {
          zoom=Math.max(.67,pose.zoom*(.64+.36*wide))
        } else {
          camera.rotation.y+=.12*(1-wide)
          zoom=1.04+.24*wide
        }
      }
      if(view===stairView) {
        // Simular a foto com o telefone abaixo dos olhos, só até o primeiro passo.
        const wide=T.MathUtils.smoothstep(aspect,.56,1)
        zoom=.75-.07*wide
        camera.rotation.x+=wide*(.135-.055*T.MathUtils.smoothstep(aspect,1,1.4))
      }
    }
    lens()
    doors()
    if (wasInside!==inApartment()) relight()
    else events.roomLight(lit())
    events.view(view)
    refresh()
  }
  function reset() {
    keys.clear()
    stick.set(0,0)
    pointers.clear()
    tap=destination=null
    moving=false
    last=undefined
    refresh()
  }
  function startPlay() {
    if(playing || paused || !ready) return
    if(!inApartment()) select(rooms[0])
    stopTour()
    ruler(false)
    reset()
    showFurniture(true)
    const [a,b]=active.eye
    const view=Math.hypot(feet.x-a,feet.z-b)<.02?playViews[active.id]:null
    const [x,z]=view?.eye??freeSpot(feet.x,feet.z)
    feet.set(x,floorAt(x,z,feet.y,furnitureBounds),z)
    playing=true
    cameraHeight=eyeHeight
    camera.position.copy(feet)
    camera.position.y+=eyeHeight
    zoom=1
    lens()
    if(view) camera.lookAt(...view.target)
    renderer.shadowMap.needsUpdate=true
    canvas.focus()
    updateHud()
    lockMouse()
    refresh()
  }
  function lockMouse() {
    if(matchMedia('(pointer:fine)').matches && canvas.requestPointerLock) {
      // A captura pode ser recusada em iframes. Arrastar continua funcionando.
      try { canvas.requestPointerLock()?.catch(()=>{}) } catch { /* navegador sem suporte */ }
    }
  }
  function endPlay() {
    if(!playing) return
    playing=locked=crouched=looking=open=false
    notebook=resumeLock=fan=false
    notice=''
    clearTimeout(noticeTimer)
    for(const bottle of drinks) bottle.visible=true
    seat=transition=hud=null
    if(document.pointerLockElement===canvas) document.exitPointerLock()
    swing=hinge.rotation.y=0
    hinge.updateMatrix()
    tv.visible=false
    showFurniture(furnished)
    renderer.shadowMap.needsUpdate=true
    zoom=1
    lens()
    cameraHeight=eyeHeight
    camera.position.copy(feet)
    camera.position.y+=eyeHeight
    events.play(null)
    reset()
  }
  function aim(x=0,y=0) {
    camera.updateMatrixWorld()
    ray.setFromCamera(coords.set(x,y),camera)
    return actionAt(ray.ray,active.id,open,seat)
  }
  function updateHud() {
    const id=transition || notebook?null:aim()
    const label=seats[id]?.label ?? ({
      tv:tv.visible?'Desligar TV':'Ligar TV',
      laptop:'Usar MacBook',
      fan:fan?'Desligar ventilador':'Ligar ventilador',
      fridge:open?'Fechar geladeira':'Abrir geladeira',
      mirror:looking?'Afastar do espelho':'Olhar no espelho',
      light:lit()?'Apagar luz':'Acender luz',
    })[id]
    const hideAim=!!transition || (looking && id==='mirror') || (seat && (id==='tv' || id==='laptop'))
    const extra=id==='tv' && tv.visible?'Trocar foto':
      id==='fridge' && open && drinks.some(b=>b.visible)?'Beber suco':
      seat===seats.bed && !transition?`Descansar até ${hour<18?'20h':'7h'}`:null
    const next={label,extra,crouched,seated:!!seat,locked,lit:lit(),hideAim:!!hideAim,
      notebook,atDesk:id==='laptop',notice,...selected,tvOn:tv.visible}
    if(!hud || Object.keys(next).some(k=>hud[k]!==next[k])) {
      hud=next
      events.play(next)
    }
  }
  function notify(text) {
    notice=text
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>{ notice=''; refresh() },2200)
    refresh()
  }
  function showPhoto(device,index) {
    selected[device]=index
    screens[device].material.map=pictures[index]
    if(device==='tv') tv.visible=true
    refresh()
  }
  function secondary() {
    if(!playing || transition || notebook) return
    const id=aim()
    if(id==='tv' && tv.visible) {
      showPhoto('tv',nextPhoto(selected.tv))
      notify(photos[selected.tv].title)
    } else if(id==='fridge' && open) {
      const bottle=drinks.find(b=>b.visible)
      if(!bottle) return
      bottle.visible=false
      renderer.shadowMap.needsUpdate=true
      notify(`Suco gelado! Restam ${drinks.filter(b=>b.visible).length} de 3.`)
    } else if(seat===seats.bed) {
      hour=hour<18?20:7
      light=null
      roomLights={}
      for(const bottle of drinks) bottle.visible=true
      events.hour(hour)
      relight()
      notify(hour===7?'Bom dia!':'Anoiteceu no apê.')
    }
  }
  function useNotebook(enabled) {
    if(!playing || enabled===notebook) return
    notebook=enabled
    reset()
    if(enabled) {
      resumeLock=locked
      locked=false
      if(document.pointerLockElement===canvas) document.exitPointerLock()
    } else {
      canvas.focus()
      if(resumeLock) lockMouse()
    }
    updateHud()
  }
  function positionAt([x,z],target) {
    feet.set(x,floorAt(x,z,feet.y,obstacles()),z)
    const from=camera.position.clone()
    const to=seat?new T.Vector3(...seat.eye):feet.clone().add(new T.Vector3(0,eyeHeight,0))
    const start=camera.quaternion.clone()
    if(target) {
      camera.position.copy(to)
      camera.lookAt(...target)
    }
    transition={from,to,start,end:camera.quaternion.clone(),elapsed:0}
    camera.position.copy(from)
    camera.quaternion.copy(start)
    crouched=false
    cameraHeight=eyeHeight
    destination=null
    refresh()
  }
  function stand() {
    if(!seat) return
    const {stand}=seat
    seat=null
    positionAt(stand)
  }
  function toggleLight() {
    roomLights[active.id]=!lit()
    relight()
  }
  function toggleCrouch() {
    if(seat) return stand()
    crouched=!crouched
    cameraHeight=crouched?.95:eyeHeight
    looking=false
    zoom=1
    lens()
    refresh()
  }
  function interact(id=aim()) {
    if(!playing || transition || notebook || !id) return
    destination=null
    if(seats[id]) {
      seat=seats[id]
      positionAt(seat.stand,seat.target)
    } else if(id==='fridge') {
      // Se o visitante estiver no arco da porta, dê um passo para trás.
      if(floorAt(feet.x,feet.z,feet.y,swingBounds)==null) {
        positionAt([feet.x,8.23])
      }
      open=!open
    } else if(id==='tv') tv.visible=!tv.visible
    else if(id==='laptop') useNotebook(true)
    else if(id==='fan') fan=!fan
    else if(id==='light') toggleLight()
    else if(id==='mirror') {
      looking=!looking
      if(looking) positionAt(mirrorPose.stand,mirrorPose.target)
      zoom=looking?1.65:1
      lens()
    }
    refresh()
  }
  function animatePlay(dt) {
    if(fan && active.id==='quarto1') {
      rotor.rotation.z=(rotor.rotation.z+dt*8)%(2*Math.PI)
      rotor.updateMatrix()
      markMotion()
    }
    if(transition) {
      const pose=transition
      pose.elapsed+=dt
      const t=T.MathUtils.smoothstep(pose.elapsed,0,.38)
      camera.position.lerpVectors(pose.from,pose.to,t)
      camera.quaternion.slerpQuaternions(pose.start,pose.end,t)
      if(t===1) {
        transition=null
        doors()
      }
      markMotion()
    }
    if(swing!==Number(open)) {
      swing=clamp(swing+(open?1:-1)*dt*1.55,0,1)
      hinge.rotation.y=T.MathUtils.smoothstep(swing,0,1)*Math.PI/2
      hinge.updateMatrix()
      if(swing===Number(open)) renderer.shadowMap.needsUpdate=true
      markMotion()
    }
    updateHud()
  }
  function orbit() {
    const [x,y,centerZ]=active.aim
    const radius=active.lens?distance:distance*(1+Math.max(0,.9-camera.aspect)*.78)
    if(active.study) {
      angle=clamp(angle,-.56,.56)
      elevation=clamp(elevation,-.13,.43)
    } else elevation=clamp(elevation,.014,1.49)
    const horizontal=radius*Math.cos(elevation)
    camera.position.set(x+Math.sin(angle)*horizontal,y+radius*Math.sin(elevation),centerZ+Math.cos(angle)*horizontal)
    camera.lookAt(x,y,centerZ)
  }
  function doors() {
    const openings=access(outside()?null:feet)
    const {hall,door}=openings
    const gate=active===gateView?.5:openings.gate
    const swing=-Math.PI*.498*door
    const pose=[gate,hall,door]
    if(pose.some((v,i)=>Math.abs(shadowPose[i]-v)>.075 || (v!==shadowPose[i] && (v===0 || v===1 || !moving)))) {
      renderer.shadowMap.needsUpdate=true
      shadowPose=pose
    }
    exterior.gate.forEach((leaf,i)=>{leaf.position.x=gateOffset(i?1:-1,gate)})
    exterior.panels.forEach((panel,i)=>{panel.position.x=(i?1:-1)*1.25*hall})
    home.door.rotation.y=swing
  }
  function stopTour() {
    if (!routeIndex) return
    routeIndex=0
    heldTour=false
    events.tour('')
  }
  function follow(dt) {
    const {yaw,pitch}=heading(feet,routeIndex)
    const diff=yaw-camera.rotation.y
    const t=1-Math.exp(-6*dt)
    camera.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*t
    camera.rotation.x+=(pitch-camera.rotation.x)*t
    routeIndex=guide(feet,routeIndex,dt,obstacles())
    if(routeIndex<0 || routeIndex>=route.length) stopTour()
  }
  function step(dt) {
    const held=(a,b)=>Number(keys.has(a)||keys.has(b))
    let dz=held('ArrowDown','KeyS')-held('ArrowUp','KeyW')+stick.y
    let dx=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')+stick.x
    if (outside()) {
      angle+=dx*dt*1.15
      elevation-=dz*dt
      orbit()
      return
    }
    if(transition) return
    const walking=dx || dz || destination
    if(seat) {
      if(walking) stand()
      return
    }
    if(looking && walking) {
      looking=false
      zoom=1
      lens()
    }
    const pos=feet
    const speed=dt*(crouched?.72:playing && held('ShiftLeft','ShiftRight')?2.65:active.id==='escada'?1.02:active.walk?1.76:1.45)
    if (routeIndex && !heldTour) follow(dt)
    else if (destination) {
      dx=destination.x-pos.x
      dz=destination.z-pos.z
      const d=Math.hypot(dx,dz)
      const before=pos.clone()
      const scale=Math.min(1,speed/Math.max(.001,d))
      move(pos,dx*scale,dz*scale,obstacles())
      if (d<.05 || pos.distanceTo(before)<speed*.01) destination=null
    } else if (dx || dz) {
      const a=camera.rotation.y, c=Math.cos(a), s=Math.sin(a)
      const k=speed/Math.max(1,Math.hypot(dx,dz))
      move(pos,(dx*c+dz*s)*k,(dz*c-dx*s)*k,obstacles())
    }
    camera.position.x=pos.x
    camera.position.z=pos.z
    if(walking || routeIndex) cameraHeight=crouched?.95:eyeHeight
    const delta=pos.y+cameraHeight-camera.position.y
    if (Math.abs(delta)>.001) {
      camera.position.y+=delta*(1-Math.exp(-14*dt))
      refresh()
    } else camera.position.y=pos.y+cameraHeight
    const room=location(pos)
    if (room!==active) {
      const change=!!active.walk!==!!room.walk
      active=room
      if(playing && room.walk) endPlay()
      events.view(room)
      if(change) relight()
      else events.roomLight(lit())
    }
    doors()
  }
  function render(now) {
    frame=undefined
    if (paused || !ready) return
    const navigating=arrows.some(k=>keys.has(k)) || !!stick.lengthSq() || !!destination || (routeIndex>0 && !heldTour)
    const dt=last==null?1/60:clamp((now-last)/1000,0,.09)
    last=now
    if(!notebook) step(dt)
    if(playing) animatePlay(dt)
    if (navigating) markMotion()
    quality.sample(now,navigating || pointers.size>0 || (fan && active.id==='quarto1'))
    const profile=renderProfile()
    const dpr=pixelRatio(profile,canvas.clientWidth,canvas.clientHeight,devicePixelRatio)
    if (renderer.getPixelRatio()!==dpr) resize()
    // Só a câmera do visitante usa o espelho. A sonda da rua e o reflexo do piso ficam na camada 0.
    const reflecting=furniture.visible && active.id==='banheiro' && (playing || profile.mirror)
    if(playing && reflecting && !avatar) avatar=createAvatar(scene)
    avatar?.(camera,playing && reflecting)
    if(reflecting) camera.layers.enable(1)
    else camera.layers.disable(1)
    const glass=furniture.visible && profile.mirror && !moving
    if(glass && active.id==='sala' && !tv.visible) camera.layers.enable(3)
    else camera.layers.disable(3)
    if(glass && active.id==='cozinha') camera.layers.enable(4)
    else camera.layers.disable(4)
    pipeline.draw(scene,camera,null,0,1,profile,moving?quality.motionScale:1)
    if (measuring) drawRuler()
    if (navigating) refresh()
  }
  function markMotion() {
    moving=true
    clearTimeout(stillTimer)
    stillTimer=setTimeout(()=>{moving=false; refresh()},230)
    refresh()
  }
  function ruler(enabled) {
    measuring=enabled
    marks.length=0
    if(enabled) {
      stopTour()
      destination=null
    }
    events.ruler(enabled?{points:[]}:null)
  }
  function drawRuler() {
    const points=marks.map(mark=>{
      const v=mark.clone().project(camera)
      return {x:(1+v.x)*canvas.clientWidth/2,y:(1-v.y)*canvas.clientHeight/2,visible:v.z<1 && v.z>=-1}
    })
    events.ruler({points,length:marks.length===2?marks[0].distanceTo(marks[1]):0})
  }
  function travel(x,y) {
    const r=canvas.getBoundingClientRect()
    coords.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2)
    if(playing) {
      const id=aim(coords.x,coords.y)
      if(id) return interact(id)
      if(seat || transition) return
    }
    ray.setFromCamera(coords,camera)
    // Raycaster também visita filhos de grupos invisíveis.
    const hits=ray.intersectObjects([...home.root.children.filter(o=>o.visible),exterior.lower,exterior.upper])
    const hit=hits.find(h=>h.object.visible && h.object.material.visible && !h.object.material.transparent)
    if (!hit) return
    if(measuring) {
      if(marks.length===2) marks.length=0
      marks.push(hit.point)
      drawRuler()
      return
    }
    const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
    const part=hit.object
    if (exterior.gate.includes(part.parent)) {
      destination=new T.Vector3(center,0,feet.z>gateZ?gateZ-1.4:gateZ+1.4)
    } else if (exterior.panels.includes(part.parent)) {
      destination=new T.Vector3(uphill,0,feet.z>12.49?11.65:13.75)
    } else if (part.parent===home.door) {
      destination=new T.Vector3(feet.x<1.28?1.75:.55,0,11.73)
    } else if (normal.y>.65 || part.material===m.step) {
      destination=hit.point
    }
    if(destination) markMotion()
  }
  function turn(dx,dy) {
    if(transition) return
    if (outside()) {
      angle-=dx*.006
      elevation+=dy*.006
    } else {
      camera.rotation.y+=dx*.0036/zoom
      camera.rotation.x=clamp(camera.rotation.x+dy*.0036/zoom,-1.46,1.46)
    }
    markMotion()
  }
  function magnify(factor) {
    if (outside()) distance=clamp(distance*factor,active===gateView?6:11,active.study?24:36)
    else {
      zoom=clamp(zoom/factor,.68,2.3)
      lens()
    }
    markMotion()
  }
  listen(canvas,'pointerdown',e=>{
    if (e.button!==0 || paused || notebook) return
    if(locked) return interact()
    stopTour()
    canvas.setPointerCapture(e.pointerId)
    const p=new T.Vector2(e.clientX,e.clientY)
    tap=pointers.size===0?p.clone():null
    pointers.set(e.pointerId,p)
    destination=null
  })
  listen(canvas,'pointermove',e=>{
    if(locked) return
    const prev=pointers.get(e.pointerId)
    if (!prev) return
    const p=new T.Vector2(e.clientX,e.clientY)
    if (tap && tap.distanceTo(p)>5) tap=null
    if (pointers.size===1) turn(p.x-prev.x,p.y-prev.y)
    else {
      const other=[...pointers.values()].find(q=>q!==prev)
      magnify(prev.distanceTo(other)/Math.max(1,p.distanceTo(other)))
    }
    pointers.set(e.pointerId,p)
  })
  listen(canvas,'pointerup',e=>{
    if (tap && (!outside() || measuring)) travel(e.clientX,e.clientY)
    tap=null
    pointers.delete(e.pointerId)
  })
  listen(canvas,'pointercancel',reset)
  listen(document,'pointerlockchange',()=>{
    if(document.pointerLockElement===canvas) {
      if(!playing || notebook) return document.exitPointerLock()
      locked=true
      refresh()
    } else if(locked) endPlay()
  })
  listen(document,'mousemove',e=>{
    if(locked && !paused) turn(-e.movementX*.63,-e.movementY*.63)
  })
  listen(canvas,'wheel',e=>{ e.preventDefault(); if(!notebook) magnify(Math.exp(e.deltaY*.001)) },{passive:false})
  listen(window,'keydown',e=>{
    if(notebook) {
      if(e.code==='Escape') {
        e.preventDefault()
        useNotebook(false)
      }
      return
    }
    if(playing && e.code==='Escape') return endPlay()
    if(e.code==='Escape' && !paused) {stopTour(); ruler(false); destination=null}
    if (paused || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select')) return
    if(playing) {
      if(e.code==='ShiftLeft' || e.code==='ShiftRight') keys.add(e.code)
      const action={KeyE:interact,KeyQ:secondary,KeyL:toggleLight,KeyC:toggleCrouch,Space:stand}[e.code]
      if(action) {
        e.preventDefault()
        if(!e.repeat) action()
        return
      }
    }
    if(!arrows.includes(e.code)) return
    e.preventDefault()
    stopTour()
    keys.add(e.code)
    destination=null
    refresh()
  })
  listen(window,'keyup',e=>keys.delete(e.code))
  listen(window,'blur',reset)
  listen(window,'resize',resize)
  listen(canvas,'webglcontextlost',e=>{
    e.preventDefault()
    ready=false
    reset()
    events.error('O navegador perdeu a conexão com o 3D.')
  })
  manager.onError=()=>{ failed=true; events.error('Um dos materiais não carregou.') }
  manager.onLoad=()=>{
    if (stop.signal.aborted || failed) return
    ready=true
    resize()
    relight()
    events.ready()
  }
  const shortcut=()=>{
    const id=window.location.hash.slice(1)
    const detail=rooms.find(r=>r.detail?.id===id)
    const item=Object.values(closeups).find(v=>v.id===id)
    if(item) select(roomAt(...item.eye),item)
    else if(detail) select(detail,true)
    else select([...views,stairView,streetView,...rooms].find(v=>v.id===id)??views[0])
  }
  listen(window,'hashchange',shortcut)
  shortcut()
  return {
    select,
    ruler,
    startPlay,endPlay,interact,secondary,toggleCrouch,toggleLight,useNotebook,showPhoto,
    setFurnished(enabled){
      furnished=enabled
      showFurniture(enabled)
      destination=null
      ruler(false)
      let moved=false
      if(enabled && inApartment()) {
        const [x,z]=freeSpot(feet.x,feet.z)
        moved=x!==feet.x || z!==feet.z
        feet.set(x,floorAt(x,z,feet.y,obstacles()),z)
      }
      renderer.shadowMap.needsUpdate=true
      refresh()
      return moved
    },
    pose:()=>inApartment()?{x:feet.x,z:feet.z,yaw:camera.rotation.y}:null,
    tour(){
      if (!routeIndex) {
        select(streetView)
        routeIndex=1
      } else heldTour=!heldTour
      events.tour(heldTour?'paused':'playing')
      refresh()
    },
    setPause(v){paused=v; reset()},
    setLight(h,l){hour=h; light=l; roomLights={}; relight()},
    setQuality(mode){saveQuality(mode); quality=adaptiveQuality(mode); resize()},
    joystick(x,y){if(x||y) stopTour(); stick.set(x,y); destination=null; refresh()},
    save(){
      if (!ready || paused) return
      moving=false
      resize()
      pipeline.draw(scene,camera,null,0,1,renderProfile())
      const a=document.createElement('a')
      a.download=`santa-branca-${active.id}${inApartment()?(furniture.visible?'-com-moveis':'-sem-moveis'):''}.png`
      a.href=canvas.toDataURL('image/png')
      a.click()
    },
    dispose(){
      if(document.pointerLockElement===canvas) document.exitPointerLock()
      stop.abort()
      cancelAnimationFrame(frame)
      clearTimeout(stillTimer)
      clearTimeout(noticeTimer)
      const resources=new Set(pictures)
      scene.traverse(o=>{
        if (o.geometry) resources.add(o.geometry)
        if (o.isReflector) resources.add(o.getRenderTarget())
        if (o.material) {
          resources.add(o.material)
          for(const t of Object.values(o.material)) if(t?.isTexture) resources.add(t)
        }
      })
      for (const r of resources) r.dispose()
      home.floorShade.dispose()
      pipeline.dispose()
      lights.dispose()
      renderer.dispose()
    },
  }
}
