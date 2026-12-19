import { Box3, Vector3 } from 'three'
import { furnitureBounds, layout } from './furniture/layout.js'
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
const targets=[]
function target(id,x,y,z,w,h,d,reach) {
  targets.push({id,room:roomAt(x,z).id,reach,box:new Box3().setFromCenterAndSize(
    new Vector3(x,y,z),new Vector3(w,h,d))})
}
for(const {id,x,z,bounds:[l,t,r,b]} of layout) {
  const height={sofa:1.1,bed:.85,chair:1.29,fridge:1.83}[id]
  if(height) target(id,x,height/2,z,r-l+.08,height,b-t+.08,2.45)
  if(id==='desk') target('laptop',x,1.08,z-.03,.68,.7,.48,2.25)
  if(id==='fan') target(id,x,.83,z,.51,1.29,.39,2.35)
}
target('tv',1.54,.91,10.532,.1,.63,.98,2.8)
target('mirror',1.09,1.58,mirrorPose.stand[1],.16,.68,.53,1.55)
target('door',4.17,.91,7.62,.17,1.82,.7,2.45)
for(const [x,z,y,r] of switches) target('light',x+.025*r,y,z,.09,.29,.25,1.9)

// Volumes simples para a mira e o toque, sem percorrer as milhares de malhas da casa.
export function actionAt(ray,room,opened,seat) {
  const point=new Vector3()
  let closest=Infinity, selected=null
  for(const {id,room:zone,box,reach} of targets) {
    if(room!==zone || (id==='door' && !opened) || (seat && id in seats)) continue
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
export const openBounds=[...furnitureBounds,[4.095,7.28,4.215,7.97]]
export const swingBounds=[...furnitureBounds,[3.51,7.28,4.215,7.97]]
