import test from 'node:test'
import assert from 'node:assert/strict'

test('a opção da foto inverte a escada, preserva a fachada e permite voltar do apê à rua', async()=>{
  globalThis.location={search:'?escada=foto'}
  const {front,useDrawing}=await import('../src/front.js')
  delete globalThis.location
  const {floorAt,guide,location,move,route,stairView,uphill,downhill}=await import('../src/path.js')
  const {center,level}=await import('../src/plan.js')
  assert.equal(useDrawing,false)
  assert.equal(front.pitch,.33)
  assert.ok(uphill>center && downhill<center)
  assert.equal(floorAt(...stairView.eye,stairView.level),level.street/2)
  assert.ok(floorAt(downhill,9.1,stairView.level)>stairView.level)
  assert.ok(floorAt(uphill,9.1,stairView.level)<stairView.level)
  const p={x:route[0][0],z:route[0][1],y:-3.245}
  let next=1
  for(let i=0;i<1200 && next<route.length;i++) {
    next=guide(p,next,1/30)
    assert.ok(next>0)
  }
  assert.equal(next,route.length)
  assert.equal(location(p).id,'sala')
  for(const [x,z] of route.slice(0,-1).reverse()) {
    move(p,x-p.x,z-p.z)
    assert.ok(Math.hypot(p.x-x,p.z-z)<.001)
  }
  assert.equal(location(p).id,'rua')
})
