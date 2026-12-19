import { group } from '../materials.js'
import { layout } from './layout.js'
import { finishes } from './parts.js'
import { rack, rug, sofa } from './living.js'
import { cooker, fridge, cart, cleaning, sinkTools, table } from './kitchen.js'
import { bed, cabinet, coat, fan, vacuum, wardrobe } from './bedroom.js'
import { ball, cases, chair, desk, exerciseBar } from './studio.js'
import { bathroom } from './bathroom.js'

const models={rug,sofa,rack,cooker,fridge,cart,cleaning,table,bed,wardrobe,cabinet,coat,fan,vacuum,desk,chair,cases,ball}

export function furnish(parent,materials) {
  const root=group(parent)
  root.name='Mobília'
  const m=finishes(materials)
  exerciseBar(root,m)
  sinkTools(root,m)
  bathroom(root,m)
  for(const item of layout) {
    const g=group(root,item.x,0,item.z)
    g.rotation.y=item.turn*Math.PI/2
    g.name=item.name
    models[item.id](g,m,item)
  }
  root.updateMatrixWorld()
  root.traverse(o=>{o.updateMatrix(); o.matrixAutoUpdate=false})
  return root
}
