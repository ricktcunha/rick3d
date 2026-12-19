import { apartmentLevel, canStand, center, level, roomAt } from './plan.js'
import { front, useDrawing } from './front.js'

// Detalhe da escada: 1,30 + 7 pisos de 28 cm + patamar frontal de ~1,31 m.
// Preservamos o desnível de 2,85 m entre pavimentos; 18 cm é a cota arredondada.
export const stairs = {
  width: 1.30, risers: 8, tread: .28, rise: (level.above-level.street)/16,
  turn: 8.98, start: 10.94, back: 7.68, front: 12.23, rail: .90,
}
// Três trechos da grade na testada de 13 m. A foto mostra a passagem
// esquerda livre. No passeio, a segunda folha também abre ao se aproximar.
export const gateZ=23.14
export const gateSpan=4.2
export const gatePost=.10
export function gateOffset(side,open) {
  const travel=Math.min(1,Math.max(0,open*2-(side>0?1:0)))
  return center+side*gateSpan*(.25+travel/2)
}
export const sidewalk={start:23.35,end:25.85,drop:.18}
export const eyeHeight = 1.6
export const extinguisherX=center+front.firstFlight*.76
export const uphill=center+front.firstFlight*stairs.width/2
export const downhill=center-front.firstFlight*stairs.width/2
export const streetView = {id:'rua', name:'Rua dos Dourados', walk:true, eye:[.94,31.35],target:[center,-.13,12.38]}
const parking={id:'garagem',name:'Estacionamento',walk:true}
const lobby={id:'hall',name:'Entrada',walk:true}
export const stairView={
  id:'escada',name:'Escada',walk:true,
  eye:[center+.35*front.firstFlight,stairs.back+.25], level:level.street+stairs.risers*stairs.rise,
  cameraHeight:1.44, target:[center-.11*front.firstFlight,-.71,stairs.start],
}
const basement={id:'subsolo',name:'Patamar do subsolo',walk:true}
const landing={id:'andar',name:'Último andar',walk:true}
export function location({x,z,y}) {
  if(z>gateZ) return streetView
  if(z>12.38) return parking
  if(y===apartmentLevel(x,z) && (x>=1.28 || z<7.68)) return roomAt(x,z)
  if(z<stairs.start) return stairView
  if(y===0) return landing
  return y===level.lower ? basement : lobby
}

const radius=.155
function stairHeight(x,z,y) {
  const { back,turn,start,risers,tread,rise }=stairs
  if(x < -1.4+radius || x > 1.2-radius || z < back+radius) return null
  // Folga também na curva do corrimão, que avança meio piso no patamar.
  if(Math.abs(x-center)<.30 && z>turn-.32 && z<start+.32) return null
  const choices=[]
  const side=(x-center)*front.firstFlight
  if (z >= start) {
    if (y>-.25 && side>-.18 && z<start+.19) return null
    if (y<level.lower+.25 && side<.18 && z<start+.19) return null
    choices.push(level.above,level.street,level.lower)
  } else {
    let n=risers
    if (z>turn) {
      n=1+Math.floor((start-z)/tread)
      if(side<0) n=risers*2-n
    }
    for (const base of [level.lower,level.street]) choices.push(base+n*rise)
  }
  return choices.find(h=>Math.abs(y-h)<.205) ?? null
}

export function floorAt(x,z,y,furniture) {
  if (z>34 || Math.abs(x-center)>9) return null
  const offset=Math.abs(x-center)
  const clear=(gateSpan-gatePost)/2-radius
  if(z>gateZ-.20 && z<sidewalk.start+.16 && offset>clear) return null
  if (z>=sidewalk.start) {
    if (z>=sidewalk.end) return -3.245
    if (offset<=6.5) return level.parking-sidewalk.drop*(z-sidewalk.start)/(sidewalk.end-sidewalk.start)
    return -3.1
  }
  if (z>=12.38) {
    if (offset>6.18) return null
    if (useDrawing && x<-1.9 && Math.abs(z-15.99)<1.12) return null
    if (z<12.56 && Math.abs(x-center)>1.08) return null
    return z<12.752 && Math.abs(x-center)<1.395 ? level.street : level.parking
  }
  if (Math.abs(y)<.21 && (x>=1.2 || z<7.68)) return canStand(x,z,radius,furniture)?apartmentLevel(x,z):null
  if ((y===level.above || y===level.lower) && Math.abs(x-extinguisherX)<.245 && z>stairs.front-.33) return null
  if (z>stairs.front-radius) {
    return Math.abs(y-level.street)<.21 && Math.abs(x-center)<1.08 ? level.street : null
  }
  // A parede do hall só tem passagem para o apê do último andar.
  if (y===0 && x>1.2-radius && z>11.49 && z<=11.92) return 0
  return stairHeight(x,z,y)
}

// A altura dos pés decide em qual dos lances sobrepostos a câmera está.
// Subpassos evitam que um quadro lento atravesse o corrimão ou uma parede.
export function move(p,dx,dz,furniture) {
  const count=Math.ceil(Math.hypot(dx,dz)/.045)
  const advance=(x,z)=>{
    const y=floorAt(x,z,p.y,furniture)
    if(y==null || Math.abs(y-p.y)>.205) return
    p.x=x; p.z=z; p.y=y
  }
  for(let i=0;i<count;i++) {
    advance(p.x+dx/count,p.z)
    advance(p.x,p.z+dz/count)
  }
}

export const route=[
  streetView.eye,[center,gateZ],[center,20.2],[uphill,14.05],[uphill,11.51],
  [uphill,8.34],[downhill,8.34],[downhill,11.67],[1.67,11.67],[2.66,11.42],[2.72,10.97],
]

// Antecipar as curvas dá tempo de olhar para o lance seguinte antes de subir.
export function heading(p,index) {
  let x=p.x,z=p.z
  let ahead=p.z>13?2.65:1.02
  for (let i=index;i<route.length && ahead>0;i++) {
    const dx=route[i][0]-x,dz=route[i][1]-z
    const length=Math.hypot(dx,dz)
    const k=Math.min(1,ahead/Math.max(.001,length))
    x+=dx*k
    z+=dz*k
    ahead-=length
  }
  if(ahead>0) {x-=.4*ahead; z-=ahead}
  const pitch=index>=route.length-2?-.2:p.z>15?.09:p.z<10.94 && p.z>8.75?.045:-.14
  return {yaw:Math.atan2(p.x-x,p.z-z),pitch}
}

export function access(p) {
  if(!p) return {gate:0,hall:0,door:0}
  const {x,y,z}=p
  const opening=(d,inside,outer)=>{
    const t=Math.min(1,Math.max(0,(outer-d)/(outer-inside)))
    return t*t*(3-2*t)
  }
  return {
    gate:opening(Math.hypot(z-gateZ,Math.max(0,Math.abs(x-center)-gateSpan/2)),.65,5.2),
    hall:opening(Math.hypot(z-12.49,y-level.street,Math.max(0,Math.abs(x-center)-1.2)),.46,2.5),
    door:opening(Math.hypot(z-11.73,y,(x-1.52)*.9),.87,1.73),
  }
}

// The same collision solver is used for the guided walk, touch and keyboard.
export function guide(p,index,dt,furniture) {
  const [x,z]=route[index]
  const dx=x-p.x,dz=z-p.z,distance=Math.hypot(dx,dz)
  const speed=p.z>13 ? 1.68 : .94
  const k=Math.min(1,dt*speed/Math.max(.001,distance))
  move(p,dx*k,dz*k,furniture)
  const remaining=Math.hypot(x-p.x,z-p.z)
  return remaining<.012?index+1:remaining>=distance && dt>0?-1:index
}
