import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { frontFinish, projectElevation } from '../src/building.js'
import { facadePaint, front } from '../src/front.js'
import { center, level } from '../src/plan.js'

function elevation(build) {
  const root=new Group()
  const materials=new Proxy({}, {get:(o,k)=>o[k]??=new MeshBasicMaterial()})
  build(root,materials)
  root.updateMatrixWorld()
  function paint(x,y) {
    const ray=new Raycaster(new Vector3(center+x,y,14),new Vector3(0,0,-1))
    return ray.intersectObject(root)[0]?.object.material
  }
  return {paint,materials}
}

test('a pintura contorna os vãos das salas, das cozinhas e da escada',()=>{
  const {paint,materials:m}=elevation(frontFinish)
  assert.equal(paint(0,2.45),m.ivory)
  assert.equal(paint(0,front.stair.sill+.2),undefined)
  assert.equal(paint(0,level.street+1),undefined)
  const base=level.parking+facadePaint.plinth
  for(const s of [-1,1]) {
    assert.equal(paint(s*2,base-.02),m.graphite)
    assert.equal(paint(s*2,base+.02),m.ivory)
    for(const y of [0,level.street]) {
      assert.equal(paint(s*4,y+1.5),m.graphite)
      assert.equal(paint(s*6,y+1.5),m.graphite)
      assert.equal(paint(s*(front.living.x-center),y+1.5),undefined)
      assert.equal(paint(s*5.15,y+1.5),undefined)
    }
  }
})

test('o estudo do projeto mantém as doze janelas livres e mostra a base e as laterais em grafite',()=>{
  const {paint,materials:m}=elevation(projectElevation)
  for(const y of [level.street,0,-level.street]) {
    for(const x of [-5.18,-2.6,2.6,5.18])
      assert.equal(paint(x+.15,y+1.5),m.outsideGlass)
    assert.equal(paint(1.8,y+1.5),y<0?m.graphite:m.ivory)
    for(const s of [-1,1]) assert.equal(paint(s*4.08,y+1.5),m.graphite)
  }
})
