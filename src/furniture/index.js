import { group } from '../materials.js'
import { part, tag } from './product.js'
import { layout } from './layout.js'
import { finishes } from './parts.js'
import { rack, rug, sofa } from './living.js'
import { cooker, fridge, cart, cleaning, sinkTools, table } from './kitchen.js'
import { bed, cabinet, coat, fan, vacuum, wardrobe } from './bedroom.js'
import { ball, cases, chair, desk, exerciseBar } from './studio.js'
import { bathroom } from './bathroom.js'
import { plannedLayout, replacements } from './plannedLayout.js'
import { ceilingLights, laminate, plannedFinishes } from './decor.js'
import { kitchenModels, kitchenWall } from './plannedKitchen.js'
import { livingModels, livingDecor } from './plannedLiving.js'
import { roomDecor, roomModels } from './plannedRooms.js'

const models={rug,sofa,rack,cooker,fridge,cart,cleaning,table,bed,wardrobe,cabinet,coat,fan,vacuum,desk,chair,cases,ball}
const designed={...livingModels,...kitchenModels,...roomModels}

// Cada etapa monta uma peça completa. A mesma sequência serve para um
// atalho direto ao cômodo e para adiantar a montagem enquanto a rua é vista.
export function* furnishingSteps(root,materials,planned=false,lamps=[]) {
  root.name=planned?'Planejado':'Mobília'
  const m=planned?plannedFinishes(materials,lamps):finishes(materials)
  yield
  if(planned) {
    ceilingLights(root,m,lamps)
    laminate(part(root,'floor'),m)
    yield
    livingDecor(root,m)
    yield
    kitchenWall(root,m)
    yield
    roomDecor(root,m)
  } else {
    exerciseBar(root,m)
    sinkTools(root,m)
  }
  yield
  bathroom(root,m,planned)
  yield
  const builders=planned?designed:models
  for(const item of planned?plannedLayout:layout) {
    const g=group(root,item.x,0,item.z)
    g.rotation.y=item.turn*Math.PI/2
    g.name=item.name
    if(planned && !['sofa','table','cooker','desk','bed'].includes(item.id)){
      tag(g,({fridge:'fridgeTop',nightLeft:'night',nightRight:'night',diningLeft:'chairs',diningRight:'chairs'})[item.id]??item.id)
    }
    builders[item.id](g,m,item)
    yield
  }
  root.updateMatrixWorld()
  root.traverse(o=>{o.updateMatrix(); o.matrixAutoUpdate=false})
  return root
}

// Montagem síncrona para quem precisa da cena completa de uma vez.
export function furnish(parent,materials,planned=false,lamps=[]) {
  const steps=furnishingSteps(group(parent),materials,planned,lamps)
  let result=steps.next()
  while(!result.done) result=steps.next()
  return result.value
}

// A versão mista compartilha a cena planejada. Crie apenas a alternativa
// escolhida, uma vez, sem reconstruir o apartamento ou clonar o espelho.
export function customize(root,materials,prepare){
  const slots=new Map(), built=new Map(), finishesByMesh=[]
  const variants={air:'iron',kettle:'steel',chair:'rubber',shower:'chrome',laptop:'alu',
    monitor:'iron',mouse:'steel',mousepad:'iron',phones:'rubber',mic:'iron',arm:'iron',speakers:'iron'}
  function scan(o,id){
    if(o.userData.product) {
      id=o.userData.product
      slots.set(id,o)
    }
    if(o.isMesh && variants[id] && !o.name && !o.material.transparent && !o.material.isMeshBasicMaterial &&
      ![materials.chrome,materials.steel,materials.alu].includes(o.material))
      finishesByMesh.push({o,id:id==='arm'?'mic':id,original:o.material,alternate:materials[variants[id]]})
    for(const child of o.children)scan(child,id)
  }
  scan(root)
  const dishes=root.getObjectByName('louça')
  const mirror=slots.get('mirror')
  const screen=slots.get('tv'),panel=screen.parent
  let existingTV
  let real
  return reuse=>{
    for(const [id,item] of Object.entries(replacements)){
      const selected=reuse.includes(id)
      slots.get(id).visible=!selected
      if(selected && !built.has(id)){
        real??=finishes(materials)
        const alt=part(root,id,item.x,0,item.z)
        alt.rotation.y=item.turn*Math.PI/2
        models[id](alt,real,item,true)
        if(id==='rack')existingTV=alt.children.find(o=>o.userData.product==='tv')
        prepare(alt)
        built.set(id,alt)
      }
      if(built.has(id))built.get(id).visible=selected
    }
    // A TV pode ser reaproveitada independentemente do rack. Sobre o rack
    // antigo, a de 43″ fica com os pés; a de 55″ vai presa à parede.
    const oldRack=reuse.includes('rack'),small=reuse.includes('tv')
    if(existingTV)existingTV.visible=small
    const support=oldRack?built.get('rack'):panel
    if(screen.parent!==support)support.add(screen)
    screen.visible=!(small&&oldRack)
    screen.scale.setScalar(small?43/55:1)
    screen.position.set(...(oldRack?[0,1.045,-.094]:[.07,1.16,-.064]))
    screen.updateMatrix()
    const fridgeSlot=slots.get('fridge')
    fridgeSlot.visible=reuse.includes('fridge')
    if(!fridgeSlot.visible&&!built.has('fridge')){
      const other=part(fridgeSlot.parent,'fridge')
      real??=finishes(materials)
      fridge(other,real,layout.find(o=>o.id==='fridge'),'Consul')
      prepare(other)
      built.set('fridge',other)
    }
    if(built.has('fridge'))built.get('fridge').visible=!fridgeSlot.visible
    for(const {o,id,original,alternate} of finishesByMesh)o.material=reuse.includes(id)?original:alternate
    mirror.scale.set(reuse.includes('mirror')?1:1.35,1,reuse.includes('mirror')?1:1.3)
    mirror.updateMatrix()
    slots.get('oven').visible=!reuse.includes('cooker')
    dishes.position.set(...(reuse.includes('table')?[-.115,.06,.07]:[0,0,0]))
    dishes.updateMatrix()
    root.updateMatrixWorld(true)
  }
}
