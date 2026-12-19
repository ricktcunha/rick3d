import test from 'node:test'
import assert from 'node:assert/strict'
import { canStand, center, counter, laundry, roomAt, rooms, shaft, sink, walls, height, level } from '../src/plan.js'
import { fixtures } from '../src/plumbing.js'
import { access, extinguisherX, floorAt, gateOffset, gateSpan, gateZ, guide, move, route, location, stairs, stairView, streetView } from '../src/path.js'
import { driveway, streetGate } from '../src/gate.js'
import { stairwell } from '../src/staircase.js'
import { front } from '../src/front.js'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'

test('as câmeras começam em área livre no ambiente indicado', () => {
  for (const room of rooms) {
    for (const view of [room,room.detail].filter(Boolean)) {
      assert.ok(canStand(...view.eye),view.name)
      assert.equal(roomAt(...view.eye),room)
    }
  }
})

test('a bancada tem recorte para a cuba inox e borda acima da área molhada',()=>{
  const root=new Group()
  const m=new Proxy({}, {get:(o,key)=>o[key]??=new MeshBasicMaterial()})
  fixtures(root,m)
  root.updateMatrixWorld()
  const ray=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0))
  const middle=ray(sink.x+.11,sink.z).intersectObject(root)[0]
  assert.equal(middle.object.material,m.inox)
  const granite=ray(sink.x,counter.z+.2).intersectObject(root)[0]
  assert.equal(granite.object.material,m.granite)
  assert.ok(granite.point.y-middle.point.y>.1)
  const rim=ray(counter.x+.01,sink.z).intersectObject(root)[0]
  assert.ok(Math.abs(rim.point.y-counter.top)<.001)
  assert.ok(rim.point.y>granite.point.y)
  assert.equal(ray(shaft.x+.1,shaft.z+.1).intersectObject(granite.object).length,0)
})

test('o tanque fica no canto junto à pia, liberando a parede da janela',()=>{
  assert.equal(laundry.x,counter.x)
  assert.ok(laundry.z-6.62<.01 && Math.abs(laundry.z+laundry.d-counter.z)<.011)
  for(const z of [6.9,7.78]) {
    const p={x:3.2,y:0,z}
    move(p,3,0)
    assert.ok(p.x<counter.x && counter.x-p.x<.21)
    assert.equal(location(p).id,'cozinha')
  }
  assert.ok(canStand(4.52,6.87))
})

test('o banheiro mantém o lavatório à entrada, vaso no meio e banho rebaixado junto à janela',()=>{
  const p={x:.38,y:0,z:2.73}
  for(const [z,y] of [[2.03,-.02],[1.13,-.02],[.4,-.04]]) {
    move(p,0,z-p.z)
    assert.equal(p.y,y)
    assert.equal(location(p).id,'banheiro')
    assert.equal(canStand(.96,z),z===.4)
  }
  move(p,0,2.5)
  assert.equal(location(p).id,'corredor')
})

test('cotas verticais e aberturas da unidade superior direita', () => {
  assert.equal(height,2.70)
  assert.equal(level.above - level.street,2.85)
  assert.equal(level.street - level.lower,2.85)
  const windows=walls.filter(w=>w.opening?.type==='window')
  assert.equal(windows.length,6)
  assert.equal(windows.filter(w=>w.axis==='z' && w.outside===1).length,2)
  for (const {opening:o,from,to} of walls.filter(w=>w.opening)) {
    assert.ok(o.sill+o.h<=height)
    assert.ok(o.at-o.w/2>=from && o.at+o.w/2<=to)
  }
})

test('o percurso a pé da sala chega à cozinha, quartos e banheiro', () => {
  const p={x:2,y:0,z:11}
  move(p,0,-4)
  assert.equal(roomAt(p.x,p.z).id,'cozinha')
  move(p,-1.46,0)
  assert.equal(roomAt(p.x,p.z).id,'corredor')
  for (const [z,id] of [[5.88,'quarto2'],[3,'quarto1']]) {
    move(p,0,z-p.z)
    move(p,2.3,0)
    assert.equal(roomAt(p.x,p.z).id,id)
    move(p,-2.3,0)
  }
  move(p,0,-2.65)
  assert.equal(roomAt(p.x,p.z).id,'banheiro')
})

test('nem passos longos atravessam paredes, janela ou bancada', () => {
  for (const [x,z,dx,dz,id] of [[3,10,0,7,'sala'],[2,11,-8,0,'sala'],
    [2,1,0,6,'quarto1'],[3,8,10,0,'cozinha']]) {
    const p={x,y:0,z}
    move(p,dx,dz)
    assert.equal(roomAt(p.x,p.z).id,id)
    assert.ok(canStand(p.x,p.z))
    assert.ok(p.x<counter.x && p.z<12.23)
  }
})

test('o percurso guiado vence os 16 espelhos e pode ser feito de volta a pé',()=>{
  for (const fps of [12,30,60,120]) {
    const p={x:route[0][0],z:route[0][1],y:-3.245}
    let index=1
    const heights = new Set()
    const areas=new Set()
    for(let i=0;i<fps*35 && index<route.length;i++) {
      index=guide(p,index,1/fps)
      assert.ok(index>0,JSON.stringify(p))
      areas.add(location(p).id)
      if(p.y>=level.street) heights.add(p.y)
    }
    assert.equal(index,route.length)
    assert.deepEqual([...areas],['rua','garagem','hall','escada','andar','sala'])
    assert.equal(heights.size,2*stairs.risers+1)
    assert.equal(p.y,0)
    for(const [x,z] of route.slice(0,-1).reverse()) {
      move(p,x-p.x,z-p.z)
      assert.ok(Math.hypot(x-p.x,z-p.z)<.001,JSON.stringify(p))
    }
    assert.equal(location(p).id,'rua')
  }
})

test('a grade, o corrimão, o vazio da escada e os outros apartamentos bloqueiam a passagem',()=>{
  for(const point of [[-4,23.28,-3],[-.1,10,-2],[-.75,10.93,0],
    [1.25,11.68,level.street],[-1.36,11.66,0],[1.21,10.6,0]]) {
    assert.equal(floorAt(...point),null)
  }
})

test('a vista do patamar permite contornar o corrimão e respeita o espaço do extintor',()=>{
  const [x,z]=stairView.eye
  const y=floorAt(x,z,stairView.level)
  assert.equal(y,level.street/2)
  const p={x,y,z}
  assert.equal(location(p),stairView)
  move(p,center-p.x,0)
  move(p,0,1)
  assert.ok(p.z<stairs.turn-stairs.tread/2)
  move(p,.65,0)
  move(p,0,11.68-p.z)
  assert.equal(location(p).id,'andar')
  move(p,extinguisherX-p.x,0)
  move(p,0,1)
  assert.ok(p.z<stairs.front-.31)
  assert.equal(floorAt(extinguisherX,stairs.front,level.street),level.street)
})

test('cada espelho recebe uma faixa preta sobre o piso, inclusive nas chegadas',()=>{
  const root=new Group()
  const plain=new MeshBasicMaterial(), strip=new MeshBasicMaterial()
  stairwell(root,new Proxy({},{get:(_,key)=>key==='nosing'?strip:plain}))
  const strips=root.children.filter(o=>o.material===strip)
  assert.equal(strips.length,stairs.risers*4)
  for(const o of strips) {
    const {x,y,z}=o.position
    const floor=floorAt(x,z,y)
    assert.ok(floor!==null && Math.abs(floor-y)<.002)
    assert.ok(o.scale.x<stairs.width && o.scale.x>.95)
    assert.ok(o.scale.z>.045 && o.scale.z<.07)
  }
})

test('o portão, os painéis de vidro e a porta da sala liberam a passagem nas duas direções',()=>{
  const p={x:streetView.eye[0],y:-3.245,z:streetView.eye[1]}
  assert.deepEqual(access(p),{gate:0,hall:0,door:0})
  for(const [x,z,opening] of [[center,gateZ,'gate'],[.55,12.51,'hall'],[1.27,11.72,'door']]){
    for(const sign of [-1,1]){
      const point={x:x+(opening==='door'?sign*.2:0),y:opening==='door'?0:level.street,z:z+sign*.15}
      assert.equal(access(point)[opening],1)
    }
  }
})

test('a folha esquerda abre primeiro, as duas liberam o centro e as grades laterais ficam fixas',()=>{
  const root=new Group()
  const material=new MeshBasicMaterial()
  const leaves=streetGate(root,new Proxy({},{get:()=>material}))
  const meters=root.getObjectsByProperty('name','hidrômetro')
  assert.equal(meters.length,6)
  for(const meter of meters) assert.ok(meter.getWorldPosition(new Vector3()).x>center+gateSpan/2)
  // Interseção com a travessa de cima para não passar pelos vãos entre barras.
  const blocked=x=>new Raycaster(new Vector3(center+x,level.parking+2.015,gateZ+1),
    new Vector3(0,0,-1),0,2).intersectObject(root).length>0
  for(const [opening,left,right] of [[0,true,true],[.5,false,true],[1,false,false]]) {
    leaves.forEach((leaf,i)=>{leaf.position.x=gateOffset(i?1:-1,opening)})
    root.updateMatrixWorld()
    assert.equal(blocked(-gateSpan/4),left)
    assert.equal(blocked(gateSpan/4),right)
    for(const sign of [-1,1]) {
      assert.equal(blocked(sign*gateSpan),true)
      assert.equal(floorAt(center+sign*gateSpan,gateZ,level.parking),null)
    }
  }
})

test('a rampa e a altura dos pés coincidem da guia até a soleira',()=>{
  const root=new Group()
  const material=new MeshBasicMaterial()
  driveway(root,new Proxy({},{get:()=>material}))
  root.updateMatrixWorld()
  for(const x of [-5.1,center,4.9]) for(const z of [23.36,24,24.88,25.72]) {
    const ray=new Raycaster(new Vector3(x,-2,z),new Vector3(0,-1,0))
    const height=ray.intersectObject(root)[0].point.y
    const feet=floorAt(x,z,height)
    // Na soleira, só o vão do portão permite a passagem. As laterais
    // continuam bloqueadas pelo raio da câmera contra os painéis fixos.
    if(z===23.36 && x!==center) assert.equal(feet,null)
    else assert.ok(feet!==null && Math.abs(feet-height)<.002,`(${x}, ${z}): ${feet} / ${height}`)
  }
})

test('cada piso da escada 3D coincide com os pés da câmera e tem altura livre',()=>{
  const root=new Group()
  const material=new MeshBasicMaterial()
  stairwell(root,new Proxy({},{get:()=>material}))
  root.updateMatrixWorld()
  const cast=new Raycaster()
  for(const base of [level.lower,level.street]) {
    for(let n=0;n<=16;n++){
      const x=n<=8?-.75:.55
      const z=n===8?8.34:n<=7?stairs.start+(.5-n)*.28:stairs.turn+(n-8.5)*.28
      const y=base+n*stairs.rise
      const floor=floorAt(x,z,y)
      assert.ok(floor!==null && Math.abs(floor-y)<1e-6)
      cast.set(new Vector3(x,y+2,z),new Vector3(0,-1,0))
      const hit=cast.intersectObject(root)[0]
      assert.ok(Math.abs(hit.point.y-y)<.002,`nível ${base}, degrau ${n}: superfície em ${hit.point.y} em vez de ${y}`)
    }
  }
})

test('o lance que desce no térreo alcança o subsolo e volta à entrada de vidro',()=>{
  const p={x:.55,y:level.street,z:11.65}
  for (const [x,z] of [[.55,8.34],[-.75,8.34],[-.75,11.65]]) move(p,x-p.x,z-p.z)
  assert.equal(p.y,level.lower)
  assert.equal(location(p).id,'subsolo')
  move(p,0,2)
  assert.ok(p.z<12.23)
  for (const [x,z] of [[-.75,8.34],[.55,8.34],[.55,11.65]]) move(p,x-p.x,z-p.z)
  assert.equal(p.y,level.street)
  assert.equal(location(p).id,'hall')
  move(p,0,3)
  assert.equal(location(p).id,'garagem')
})

test('a fachada de referência alinha as vergas e mostra a subida à esquerda da rua',()=>{
  const living=walls.find(w=>w.base===12.23).opening
  assert.equal(living.h+living.sill,front.stair.h+front.stair.sill)
  assert.equal(living.h+living.sill,2.1)
  assert.ok(living.w>living.h)
  assert.ok(floorAt(-.75,10.85,level.street)>level.street)
  assert.ok(floorAt(.55,10.85,level.street)<level.street)
  assert.ok(front.pitch>.3 && front.pitch<.36)
})
