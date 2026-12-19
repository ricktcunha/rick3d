import { Box3, Vector3 } from 'three'
import { furnitureBounds, layout } from './furniture/layout.js'
import { mixedLayout, plannedBounds, plannedLayout, tabletopFan } from './furniture/plannedLayout.js'
import { basin, roomAt } from './plan.js'

// A câmera vai até o assento, mas os pés ficam num ponto livre para levantar.
export const seats={
  sofa:{label:'Sentar no sofá',eye:[3.49,1.15,10.31],target:[1.54,.91,10.53],stand:[2.76,10.31]},
  chair:{label:'Sentar na cadeira',eye:[2.4,1.21,4.76],target:[2.4,1.07,3.94],stand:[2.4,5.47]},
  bed:{label:'Sentar na cama',eye:[3.14,1.24,.78],target:[2.59,.98,3.12],stand:[3.14,1.32]},
}
export const mirrorPose={stand:[.56,basin.z+basin.d/2],target:[1.084,1.56,basin.z+basin.d/2]}
export const playViews={
  sala:{target:[3.48,.73,10.45]},
  cozinha:{eye:[3.39,8.47],target:[3.86,1.06,7.3]},
  quarto1:{eye:[2.68,2.54],target:[3.14,.58,.71]},
  quarto2:{target:[2.4,.84,4.79]},
  banheiro:{target:mirrorPose.target},
}

export const switches=[
  [1.35,11.05,1.12,1],[1.35,8.04,1.14,1],[0,5.99,1.12,1],
  [1.35,2.36,1.12,1],[1.15,5.36,1.12,1],[1.2,1.7,1.19,-1],
]
function targetsFor(pieces,planned,reuse=[]) {
  const targets=[]
  function target(id,x,y,z,w,h,d,reach) {
    targets.push({id,room:roomAt(x,z).id,reach,box:new Box3().setFromCenterAndSize(
      new Vector3(x,y,z),new Vector3(w,h,d))})
  }
  for(const {id,x,z,bounds:[l,t,r,b]} of pieces) {
    const height={sofa:1.1,bed:.85,chair:1.29,fridge:1.83,diningLeft:.85,diningRight:.85,bench:.74}[id]
    if(height) target(id,x,height/2,z,r-l+.08,height,b-t+.08,2.45)
    if(id==='desk') target('laptop',planned&&!reuse.includes(id)?x+.175:x,1.08,z-.03,.68,.7,.48,2.25)
    if(id==='fan') target(id,x,.83,z,.51,1.29,.39,2.35)
  }
  if(planned&&!reuse.includes('fan'))target('fan',tabletopFan.x,.86,tabletopFan.z,.35,.48,.34,2.35)
  if(planned&&!reuse.includes('rack')){
    const scale=reuse.includes('tv')?43/55:1
    target('tv',1.51,1.16,10.32,.14,.73*scale,1.24*scale,2.8)
  }
  else if(planned&&!reuse.includes('tv'))target('tv',1.47,1.045,10.38,.14,.73,1.24,2.8)
  else target('tv',1.54,.91,10.532,.1,.63,.98,2.8)
  target('mirror',1.09,1.58,mirrorPose.stand[1],.16,.68,.53,1.55)
  target('door',4.17,.91,7.62,.17,1.82,.7,2.45)
  for(const [x,z,y,r] of switches) target('light',x+.025*r,y,z,.09,.29,.25,1.9)
  return targets
}
const realTargets=targetsFor(layout,false)
const plannedTargets=targetsFor(plannedLayout,true)
const diningSeat=x=>({label:'Sentar à mesa',eye:[x,1.2,7.74],target:[2.82,.86,7.04],stand:[x,8.32]})
export const plannedSeats={
  ...seats,
  sofa:{...seats.sofa,eye:[3.56,1.16,10.46],target:[1.51,1.16,10.32]},
  bed:{...seats.bed,eye:[2.54,1.24,1.84],stand:[2.54,2.36],target:[tabletopFan.x,.89,tabletopFan.z]},
  diningLeft:diningSeat(2.5),diningRight:diningSeat(3.14),
  bench:{label:'Sentar no banco',eye:[3.84,1.18,5.46],target:[2.29,1.05,4.24],stand:[3.15,5.46]},
}

// Volumes simples para a mira e o toque, sem percorrer as milhares de malhas da casa.
export function actionAt(ray,room,opened,seat,planned=false,targets=planned?plannedTargets:realTargets) {
  const point=new Vector3()
  let closest=Infinity, selected=null
  for(const {id,room:zone,box,reach} of targets) {
    if(room!==zone || (id==='door' && !opened) || (seat && id in plannedSeats)) continue
    if(!ray.intersectBox(box,point)) continue
    const distance=point.distanceTo(ray.origin)
    if(distance<closest && distance<=reach) {
      closest=distance
      selected=id==='door'?'fridge':id
    }
  }
  return selected
}

// O intervalo de giro fica reservado durante a animação. Ao abrir, só a
// folha à direita impede a passagem e é possível chegar perto das prateleiras.
const openDoor=[4.095,7.28,4.215,7.97], swingingDoor=[3.51,7.28,4.215,7.97]
export const openBounds=[...furnitureBounds,openDoor]
export const swingBounds=[...furnitureBounds,swingingDoor]
export const plannedPlay={
  bounds:plannedBounds,openBounds:[...plannedBounds,openDoor],swingBounds:[...plannedBounds,swingingDoor],
  seats:plannedSeats,views:{...playViews,quarto1:{eye:[2.68,2.54],target:[2.77,.61,1.19]}},
}
export const realPlay={bounds:furnitureBounds,openBounds,swingBounds,seats,views:playViews}

export function mixedPlay(reuse){
  const layout=mixedLayout(reuse)
  const bounds=layout.filter(o=>o.id!=='rug').map(o=>o.bounds)
  const sofa={...(reuse.includes('sofa')?seats:plannedSeats).sofa,
    target:reuse.includes('rack')?(reuse.includes('tv')?seats.sofa.target:[1.47,1.045,10.38]):plannedSeats.sofa.target}
  const bed={...plannedSeats.bed}
  if(reuse.includes('fan'))bed.target=[1.623,1.21,1.416]
  return {...plannedPlay,bounds,openBounds:[...bounds,openDoor],swingBounds:[...bounds,swingingDoor],
    targets:targetsFor(layout,true,reuse),seats:{...plannedSeats,sofa,bed}}
}
