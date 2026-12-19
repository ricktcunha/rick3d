import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Ray, Raycaster, Vector3 } from 'three'
import { surface } from '../src/materials.js'
import { laminate } from '../src/furniture/decor.js'
import { freeSpot } from '../src/furniture/layout.js'
import { plannedBounds, plannedCloseups, plannedDetails, plannedInventory, plannedLayout, plannedViews } from '../src/furniture/plannedLayout.js'
import { canStand, laundry, rooms, roomAt, solids } from '../src/plan.js'
import { guide, location, move, route } from '../src/path.js'
import { actionAt, plannedPlay } from '../src/play.js'

test('os planejados cabem na planta, com espaço para a máquina onde ficava o tanque',()=>{
  const pieces=plannedLayout.filter(p=>p.id!=='rug')
  assert.deepEqual(plannedBounds,pieces.map(p=>p.bounds))
  for(const [i,p] of pieces.entries()) {
    const [left,top,right,bottom]=p.bounds
    const overlaps=([l,t,r,b])=>left<r && right>l && top<b && bottom>t
    assert.ok(!solids.some(overlaps),p.id)
    for(const other of pieces.slice(i+1)) assert.ok(!overlaps(other.bounds),`${p.id} / ${other.id}`)
    if(canStand(p.x,p.z)) {
      const spot=freeSpot(p.x,p.z,plannedBounds)
      assert.equal(roomAt(...spot).id,p.room)
      assert.ok(canStand(...spot,.155,plannedBounds),p.id)
    }
  }
  const washer=pieces.find(p=>p.id==='washer')
  assert.equal(washer.w,.6)
  const [l,t,r,b]=washer.bounds
  assert.ok(l<laundry.x && t<laundry.z+laundry.d/2 && r>laundry.x+laundry.w/2 && b>=laundry.z+laundry.d)
})

test('as câmeras dos ambientes e do inventário planejado ficam em áreas livres',()=>{
  const check=(pose,room)=>{
    assert.equal(roomAt(...pose.eye).id,room)
    assert.deepEqual(freeSpot(...pose.eye,plannedBounds),pose.eye,pose.id)
  }
  for(const room of rooms) {
    check(plannedViews[room.id]??room,room.id)
    if(room.detail) check(plannedDetails[room.detail.id]??room.detail,room.id)
  }
  assert.equal(new Set(plannedInventory.map(p=>p.id)).size,plannedInventory.length)
  for(const p of plannedInventory) {
    assert.ok(p.w>0 && p.d>0)
    if(plannedCloseups[p.id]) check(plannedCloseups[p.id],p.room)
  }
})

test('as réguas de madeira cobrem sala e quartos e preservam as áreas com cerâmica',()=>{
  const root=new Group()
  laminate(root,{wood:surface(0xffffff),walnut:surface(0x664422),gold:surface(0xffcc77),random:()=>.5})
  root.updateMatrixWorld()
  const floorAt=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(root)[0]
  for(const [x,z] of [[2.53,11.2],[2.53,2.4],[2.53,5.86]]) {
    const hit=floorAt(x,z)
    assert.ok(hit.object.material.vertexColors)
    assert.ok(Math.abs(hit.point.y-.003)<1e-6)
  }
  for(const [x,z] of [[.54,4.25],[.5,1.45],[2.6,8.4],[5.15,7.3]])assert.equal(floorAt(x,z),undefined)
})

test('o passeio chega à sala e permite caminhar até a lavanderia, os dois lados da cama e o box',()=>{
  const p={x:route[0][0],z:route[0][1],y:-3.245}
  let index=1
  for(let i=0;i<1800 && index<route.length;i++) {
    index=guide(p,index,1/30,plannedBounds)
    assert.ok(index>0)
  }
  assert.equal(index,route.length)
  assert.equal(location(p).id,'sala')
  for(const [x,z] of [[2,11],[2,8.35],[5.33,8.35],[5.33,6.91],[5.33,8.35],[2,8.35],[2,7],
    [.49,7],[.49,5.96],[2.9,5.96],[.49,5.96],[.49,3.02],[1.71,3.02],[1.71,.68],[1.71,2.46],
    [3.91,2.46],[3.91,.68],[3.91,2.46],[1.71,2.46],[1.71,3.02],[.37,3.02],[.37,.39]]) {
    move(p,x-p.x,z-p.z,plannedBounds)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.001,`destino ${x}, ${z}`)
  }
  assert.equal(location(p).id,'banheiro')
  assert.equal(p.y,-.04)
  assert.equal(canStand(.93,.786,.155,plannedBounds),false)
})

test('a mira reconhece as ações, as duas cadeiras de jantar e o banco do escritório',()=>{
  function aim(eye,target,seat) {
    const origin=new Vector3(...eye)
    const ray=new Ray(origin,new Vector3(...target).sub(origin).normalize())
    return actionAt(ray,roomAt(origin.x,origin.z).id,false,seat,true)
  }
  const standing=([x,z])=>{
    assert.ok(canStand(x,z,.155,plannedBounds))
    return [x,1.6,z]
  }
  const expected={sala:'sofa',cozinha:'fridge',quarto1:'bed',quarto2:'chair',banheiro:'mirror'}
  for(const [room,id] of Object.entries(expected)) {
    const {eye,target}=plannedPlay.views[room]
    assert.equal(aim(standing(eye??plannedViews[room].eye),target),id)
  }
  for(const id of ['diningLeft','diningRight','bench','bed','chair','sofa']) {
    const seat=plannedPlay.seats[id]
    const {x,z}=plannedLayout.find(p=>p.id===id)
    assert.equal(aim(standing(seat.stand),[x,.58,z]),id)
    const view=plannedCloseups[id]
    if(view.playTarget) assert.equal(aim(standing(view.eye),view.playTarget),id)
    const action={bed:'fan',chair:'laptop',sofa:'tv'}[id]
    if(action) assert.equal(aim(seat.eye,seat.target,seat),action)
  }
})
