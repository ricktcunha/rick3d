import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Ray, Raycaster, Vector3 } from 'three'
import { alternatives, calculate, catalogue, floorOrder, initialReuse } from '../src/budget.js'
import { mixedLayout, plannedViews, replacements } from '../src/furniture/plannedLayout.js'
import { actionAt, mixedPlay } from '../src/play.js'
import { canStand, roomAt, rooms, solids } from '../src/plan.js'
import { tag } from '../src/furniture/product.js'
import { box } from '../src/materials.js'
import { mergeDetails } from '../src/visualizacao/visibility.js'

const all=Object.keys(alternatives)
const sum=values=>values.reduce((a,b)=>a+b,0)
const cost=(reuse=[],quotes={})=>calculate({reuse,quotes})

test('catálogo com IDs únicos, fontes de preços e cômodos válidos',()=>{
  assert.equal(catalogue.length,new Set(catalogue.map(i=>i.id)).size)
  for(const item of catalogue){
    assert.ok(rooms.some(r=>r.id===item.room))
    assert.ok(item.model && item.label && item.count>0,item.id)
    if(item.reuse)assert.ok(all.includes(item.reuse))
    if(item.kind==='pending')assert.equal(item.price,null)
    else if(item.kind!=='existing'){
      assert.ok(Number.isInteger(item.price)&&item.price>0,item.id)
      assert.ok(item.store && new URL(item.url).protocol==='https:',item.id)
    }
  }
  for(const key of initialReuse)assert.ok(all.includes(key))
})

test('cada troca zera apenas o conjunto correspondente e preserva a soma dos cômodos',()=>{
  const base=cost()
  for(const reuse of [initialReuse,all,...all.map(id=>[id])]){
    const {items,totals,subtotals}=cost(reuse)
    assert.ok(totals.saved>0)
    assert.equal(totals.total+totals.saved,base.totals.total)
    assert.equal(totals.total,sum(Object.values(subtotals)))
    assert.equal(totals.total,totals.published+totals.estimate+totals.quoted)
    for(const item of items)assert.equal(item.amount,reuse.includes(item.reuse)?0:item.cost)
  }
  const cook=cost(['cooker']).items
  for(const id of ['cooker','oven','base','cookTop'])assert.equal(cook.find(i=>i.id===id).amount,0)
  for(const id of ['hood','ovenCase','drawers'])assert.ok(cook.find(i=>i.id===id).amount>0)
  assert.equal(cost(['tv']).totals.saved,catalogue.find(i=>i.id==='tv').price)
})

test('piso e acessórios arredondam no pedido conjunto e o rateio preserva cada centavo',()=>{
  assert.deepEqual(floorOrder,{area:26.7,boxes:12,underlay:25})
  for(const [key,total] of Object.entries({floor:12*14811,underlay:25*1188,trim:2*5859,skirting:17*6696,install:2670*32.5})){
    const lines=cost().items.filter(i=>i.id.startsWith(key+'-'))
    assert.deepEqual(lines.map(i=>i.room),['sala','quarto1','quarto2'])
    assert.equal(sum(lines.map(i=>i.amount)),total)
  }
})

test('cotação substitui o lote, volta ao original e só entra quando há compra',()=>{
  const before=cost()
  const after=cost([],{freight:12345,pads:2000,kitchenWork:-1,electrical:'100'})
  assert.equal(after.totals.quoted,14345)
  assert.equal(after.totals.pending,before.totals.pending-1)
  assert.equal(after.totals.total,before.totals.total-before.items.find(i=>i.id==='pads').amount+14345)
  assert.equal(cost(['sofa'],{pads:2000}).totals.quoted,0)
  assert.equal(cost([],{freight:0}).totals.pending,before.totals.pending-1)
  assert.deepEqual(cost([],{pads:undefined}),before)
})

test('alternativas conservam circulação, assentos, mira e posições válidas na planta',()=>{
  const ids=Object.keys(replacements)
  for(const reuse of [[],all,...ids.map(id=>[id]),['tv'],['rack','sofa'],['fan','bed']]){
    const pieces=mixedLayout(reuse).filter(o=>o.id!=='rug')
    const play=mixedPlay(reuse)
    assert.deepEqual(play.bounds,pieces.map(o=>o.bounds))
    for(const [i,p] of pieces.entries()){
      const [left,top,right,bottom]=p.bounds
      const hit=([l,t,r,b])=>left<r && right>l && top<b && bottom>t
      assert.ok(!solids.some(hit),p.id)
      assert.ok(!pieces.slice(i+1).some(o=>hit(o.bounds)),p.id)
    }
    for(const [id,seat] of Object.entries(play.seats)){
      assert.ok(canStand(...seat.stand,.155,play.bounds),id)
      const eye=new Vector3(...seat.eye)
      const target={sofa:'tv',chair:'laptop',bed:'fan'}[id]
      if(!target)continue
      const ray=new Ray(eye,new Vector3(...seat.target).sub(eye).normalize())
      assert.equal(actionAt(ray,roomAt(eye.x,eye.z).id,false,seat,true,play.targets),target)
    }
    for(const [room,view] of Object.entries(play.views))
      assert.ok(canStand(...(view.eye??plannedViews[room].eye),.155,play.bounds))
  }
})

test('a otimização agrupa ferragens sem misturar produtos no raycast',()=>{
  const root=new Group(), m=new MeshBasicMaterial()
  for(let i=0;i<6;i++)tag(box(root,m,i*.15,0,0,.08,.08,.08),i%2?'oven':'base')
  mergeDetails(root)
  assert.equal(root.children.length,2)
  for(let i=0;i<6;i++){
    const ray=new Raycaster(new Vector3(i*.15,0,1),new Vector3(0,0,-1))
    assert.equal(ray.intersectObject(root)[0].object.userData.product,i%2?'oven':'base')
  }
})
