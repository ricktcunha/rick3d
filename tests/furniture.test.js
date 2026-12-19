import test from 'node:test'
import assert from 'node:assert/strict'
import { canStand, roomAt, rooms, solids } from '../src/plan.js'
import { guide, location, move, route } from '../src/path.js'
import { closeups, freeSpot, furnitureBounds, inventory, layout } from '../src/furniture/layout.js'

test('a mobília cabe entre as paredes sem sobrepor peças de piso',()=>{
  const pieces=layout.filter(o=>o.id!=='rug')
  assert.deepEqual(furnitureBounds,pieces.map(o=>o.bounds))
  for(const [i,item] of pieces.entries()) {
    const [left,top,right,bottom]=item.bounds
    const overlaps=([l,t,r,b])=>left<r && right>l && top<b && bottom>t
    assert.ok(!solids.some(overlaps),item.name)
    for(const other of pieces.slice(i+1))
      assert.ok(!overlaps(other.bounds),`${item.name} / ${other.name}`)
  }
})

test('os ambientes e detalhes do inventário têm câmeras livres nas duas versões',()=>{
  assert.equal(new Set(inventory.map(o=>o.id)).size,inventory.length)
  for(const item of inventory){
    assert.ok(item.w>0 && item.d>0)
    assert.ok(rooms.some(r=>r.id===item.room))
    if(closeups[item.id]) assert.equal(roomAt(...closeups[item.id].eye).id,item.room,item.name)
  }
  for(const view of [...rooms,...rooms.map(r=>r.detail).filter(Boolean),...Object.values(closeups)]){
    assert.ok(canStand(...view.eye,.155,furnitureBounds),view.id)
    assert.deepEqual(freeSpot(...view.eye),view.eye)
  }
})

test('o Quarto 1 dá acesso à janela, aos nichos e à cama e reserva espaço para abrir o guarda-roupa',()=>{
  const p={x:.52,y:0,z:3.05}
  for(const [x,z] of [[2.58,3.05],[2.58,1.56],[3.91,1.56],[3.14,1.32],[2.04,1.32],
    [2.04,.79],[1.81,.79],[2.04,.79],[2.04,1.32],[2.66,1.68],[2.66,2.46],[3.58,2.46]]) {
    move(p,x-p.x,z-p.z,furnitureBounds)
    assert.ok(Math.hypot(x-p.x,z-p.z)<.001,`destino ${x}, ${z}`)
  }
  const wardrobe=layout.find(item=>item.id==='wardrobe')
  const [left,front,right]=wardrobe.bounds
  for(const o of layout.filter(item=>item.room==='quarto1' && item!==wardrobe)) {
    const [l,t,r,b]=o.bounds
    assert.ok(r<=left || l>=right || t>=front || b<=front-.8,o.name)
  }
})

test('ativar os móveis libera a câmera no mesmo cômodo; o tapete continua transitável',()=>{
  for(const {id,x,z,room} of layout){
    if(!canStand(x,z))continue
    assert.equal(canStand(x,z,.155,furnitureBounds),id==='rug',id)
    const spot=freeSpot(x,z)
    assert.equal(roomAt(...spot).id,room,id)
    assert.ok(canStand(...spot,.155,furnitureBounds),id)
    assert.deepEqual(freeSpot(...spot),spot)
  }
  const p={x:2.58,y:0,z:10.48}
  move(p,1,0,furnitureBounds)
  assert.ok(p.x<3)
  move(p,1,0)
  assert.ok(p.x>3.7)
})

test('o passeio mobiliado chega da rua e mantém acesso à pia, quartos e chuveiro',()=>{
  const p={x:route[0][0],z:route[0][1],y:-3.245}
  let index=1
  for(let i=0;i<1800 && index<route.length;i++){
    index=guide(p,index,1/30,furnitureBounds)
    assert.ok(index>0)
  }
  assert.equal(index,route.length)
  assert.equal(location(p).id,'sala')
  for(const [x,z] of [[2,11],[2,8],[5.37,8],[2,8],[2,7],[.49,7],[.49,5.96],
    [2.9,5.96],[.49,5.96],[.49,3.02],[2.84,3.02],[.49,3.02],[.37,3.02],[.37,.39]]){
    move(p,x-p.x,z-p.z,furnitureBounds)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.001,`destino ${x}, ${z}`)
  }
  assert.equal(location(p).id,'banheiro')
  assert.equal(p.y,-.04)
})
