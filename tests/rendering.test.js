import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { box, group, surface } from '../src/materials.js'
import { hardwareTier, pixelRatio, profiles, qualityControl } from '../src/visualizacao/quality.js'
import { exteriorView, mergeDetails, roomRenderer } from '../src/visualizacao/visibility.js'
import { walls } from '../src/plan.js'

test('todos os níveis automáticos evitam a segunda câmera e o MSAA em movimento',()=>{
  let pixels=0
  for(let tier=0;tier<3;tier++){
    const control=qualityControl('auto',tier===0,tier)
    assert.equal(control.profile.samples,0)
    assert.equal(control.profile.mirror,0)
    assert.ok(control.still.mirror>0)
    const ratio=pixelRatio(control.profile,2560,1440,2)*control.motionScale
    const budget=2560*1440*ratio**2
    assert.ok(budget>pixels && budget<1400000)
    pixels=budget
  }
})

test('a rua continua visível em cada janela e a escada pela porta da sala',()=>{
  const view=exteriorView(), camera=new T.PerspectiveCamera(65,1,.025,100)
  const frustum=new T.Frustum(), matrix=new T.Matrix4()
  for(const {outside,axis,base,opening:o} of walls.filter(w=>w.opening && (w.outside || w.opening.entry))){
    const depth=axis==='x'?'z':'x', sign=outside??-1
    const centre=new T.Vector3()
    centre[depth]=base+.075
    centre[axis]=o.at
    centre.y=(o.sill??0)+o.h/2
    camera.position.copy(centre)
    camera.position[depth]-=sign
    camera.lookAt(centre)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    view.update(camera.position,frustum)
    const beyond=centre.clone()
    beyond[depth]+=sign*2
    const size=new T.Vector3(.1,.1,.1)
    const box=new T.Box3().setFromCenterAndSize(beyond,size)
    assert.ok(view.intersects(box))
    beyond[axis]+=1.5*o.w
    assert.ok(view.intersects(box.setFromCenterAndSize(beyond,size)))
  }
  const eye=new T.Vector3(2.73,1.6,10.5)
  camera.position.copy(eye)
  camera.lookAt(2.73,1.6,12.3)
  camera.updateMatrixWorld()
  view.update(eye,frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)))
  const blocked=new T.Box3(new T.Vector3(3.9,1.6,12.8),new T.Vector3(4,1.7,12.9))
  assert.equal(view.intersects(blocked),false)
})

test('o tecido simplificado mantém a borda e a malha de medição volta após cada quadro',()=>{
  const camera=new T.PerspectiveCamera(60,1,.1,20), scene=new T.Scene()
  const fabric=new T.PlaneGeometry(2,2,51,41)
  const panel=new T.Mesh(fabric,surface(0xffffff))
  panel.position.z=-3
  scene.add(panel)
  const frames=[]
  const render=roomRenderer({
    shadowMap:{},domElement:{height:600},getRenderTarget:()=>null,
    render(){frames.push(panel.geometry)},
  })
  render(scene,camera,false,true)
  assert.equal(panel.geometry,fabric)
  assert.ok(frames[0].index.count<fabric.index.count/3)
  assert.equal(frames[0].attributes.position,fabric.attributes.position)
  assert.ok(frames[0].index.array.includes(fabric.attributes.position.count-1))
  render(scene,camera)
  assert.equal(frames[1],fabric)
  assert.ok(new T.Raycaster(camera.position,new T.Vector3(0,0,-1)).intersectObject(panel).length)
  render.dispose()
})

test('o automático reage a travamentos e recupera a qualidade sem alterar a imagem em repouso',()=>{
  const changes=[]
  const control=qualityControl('auto',false,2,level=>changes.push(level))
  for(let i=0;i<=4;i++) control.sample(i*55,true)
  assert.deepEqual(changes,[0])
  assert.equal(control.profile.samples,0)
  assert.equal(control.profile.mirror,0)
  assert.equal(control.still,profiles.high)
  control.sample(1000,false)
  for(let i=0;i<=120;i++) control.sample(2000+i*16,true)
  assert.deepEqual(changes,[0,1])
  assert.equal(control.still,profiles.high)
})

test('desktops limitados começam com menos pixels, sem alterar a escolha manual',()=>{
  assert.equal(hardwareTier({hardwareConcurrency:4},false,1920,1080,1),0)
  const auto=qualityControl('auto',true)
  assert.equal(auto.smallShadows,true)
  assert.equal(auto.still,profiles.medium)
  const ratio=pixelRatio(auto.profile,1920,1080,2)
  assert.ok(1920*1080*ratio**2<=680001)
  assert.ok(auto.motionScale<1)
  for(const [mode,profile] of Object.entries(profiles)) {
    const manual=qualityControl(mode,true)
    for(let i=0;i<20;i++) manual.sample(i*60,true)
    assert.equal(manual.profile,profile)
    assert.equal(manual.still,profile)
    assert.equal(manual.motionScale,1)
  }
})

test('agrupar peças conserva as posições, o clique na folha móvel e os objetos interativos',()=>{
  const root=new T.Scene(), leaf=group(root,1,0,-3), steel=surface(0x888888)
  const bar=x=>box(leaf,steel,x,0,0,.1,1,.1)
  for(const x of [-.5,0,.5]) bar(x)
  const named=bar(1), animated=bar(1.5), hidden=bar(2)
  named.name='interruptor'
  hidden.visible=false
  const wall=box(leaf,steel,0,0,-1,3,2,.15)
  const before=new T.Box3().setFromObject(root)
  mergeDetails(root,new Set([animated]))
  assert.equal(leaf.children.length,5)
  for(const part of [named,animated,hidden,wall]) assert.equal(part.parent,leaf)
  const after=new T.Box3().setFromObject(root)
  assert.ok(before.min.distanceTo(after.min)<1e-6 && before.max.distanceTo(after.max)<1e-6)
  leaf.position.x=2
  root.updateMatrixWorld()
  const ray=new T.Raycaster(new T.Vector3(2,0,0),new T.Vector3(0,0,-1))
  const [hit]=ray.intersectObject(root)
  assert.equal(hit.object.parent,leaf)
  assert.ok(Math.abs(hit.distance-2.95)<1e-6)
  assert.equal(hit.object.castShadow,true)
})

test('móveis adicionados após a primeira vista usam instâncias e voltam a aceitar cliques',()=>{
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.1,20)
  const counts=[]
  const render=roomRenderer({
    shadowMap:{},domElement:{height:600},getRenderTarget:()=>null,
    render(root) {root.traverseVisible(o=>{if(o.isInstancedMesh) counts.push(o.count)})},
  })
  render(scene,camera)
  const furniture=group(scene,0,0,-3), mat=surface(0xffffff)
  for(const x of [-.5,.5]) box(furniture,mat,x,0,0,.1,.1,.1)
  render.addGroup(furniture)
  render(scene,camera)
  assert.deepEqual(counts,[2])
  assert.equal(scene.children.length,1)
  assert.ok(furniture.children.every(o=>o.visible))
  render.dispose()
})
