import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { actionAt, mirrorPose, openBounds, playViews, seats, swingBounds, switches } from '../src/play.js'
import { furnitureBounds, layout } from '../src/furniture/layout.js'
import { eyeHeight, floorAt, move } from '../src/path.js'
import { roomAt, rooms } from '../src/plan.js'

function aim(eye,target) {
  const origin=new Vector3(...eye)
  return new Ray(origin,new Vector3(...target).sub(origin).normalize())
}
function standing([x,z]) {
  const floor=floorAt(x,z,0,furnitureBounds)
  assert.notEqual(floor,null,`posição ${x}, ${z}`)
  return [x,floor+eyeHeight,z]
}

test('o modo de jogo começa com a ação do cômodo ao alcance da mira',()=>{
  const expected={sala:'sofa',cozinha:'fridge',quarto1:'bed',quarto2:'chair',banheiro:'mirror'}
  for(const [room,id] of Object.entries(expected)) {
    const {eye,target}=playViews[room]
    const start=standing(eye??rooms.find(r=>r.id===room).eye)
    assert.equal(actionAt(aim(start,target),room,false,null),id,room)
  }
})

test('é possível levantar sem atravessar móveis e controlar a TV do sofá',()=>{
  for(const {stand,eye} of Object.values(seats)) {
    standing(stand)
    assert.equal(roomAt(...stand),roomAt(eye[0],eye[2]))
  }
  const {eye,target}=seats.sofa
  const ray=aim(eye,target)
  assert.equal(actionAt(ray,'sala',false,seats.sofa),'tv')
  assert.equal(actionAt(ray,'cozinha',false,null),null)
  assert.equal(actionAt(aim([2,1.6,7.6],[2,1.6,2]),'cozinha',false,null),null)
  assert.equal(actionAt(aim(standing(mirrorPose.stand),mirrorPose.target),'banheiro',false,null),'mirror')
})

test('a porta da geladeira bloqueia a passagem só na área ocupada',()=>{
  const p={x:3.75,z:8.24,y:0}
  move(p,0,-.57,swingBounds)
  assert.ok(p.z>8.12)
  move(p,0,7.68-p.z,openBounds)
  assert.ok(Math.abs(p.z-7.68)<.001)
  move(p,.8,0,openBounds)
  assert.ok(p.x<4)
  const ray=aim([p.x,1.6,p.z],[4.18,1.36,p.z])
  assert.equal(actionAt(ray,'cozinha',true,null),'fridge')
  assert.equal(actionAt(ray,'cozinha',false,null),null)
  move(p,.8,0,furnitureBounds)
  assert.ok(p.x>4.5)
})

test('cada ambiente tem um interruptor reconhecido pela mira',()=>{
  assert.deepEqual(switches.map(([x,z])=>roomAt(x,z)),rooms)
  for(const [x,z,y,side] of switches) {
    const ray=aim([x+side*.5,1.6,z],[x,y,z])
    assert.equal(actionAt(ray,roomAt(x,z).id,false,null),'light')
  }
})

test('a cadeira dá acesso ao MacBook e a cama ao ventilador',()=>{
  const {chair,bed}=seats
  const laptop=aim(chair.eye,chair.target)
  assert.equal(actionAt(laptop,'quarto2',false,chair),'laptop')
  const {x,z}=layout.find(item=>item.id==='fan')
  assert.equal(actionAt(aim(bed.eye,[x,1.21,z]),'quarto1',false,bed),'fan')
})
