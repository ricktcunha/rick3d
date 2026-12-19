import { front } from './front.js'

// Unidade à direita de quem olha da rua. Origem no canto interno do WC,
// X cresce para a direita na prancha, Z em direção à rua, Y para cima.
export const height = 2.70
export const center = -0.10
export const level = { above: 0, street: -2.85, lower: -5.70, yard: -5.85, parking: -3 }
export const width = 6.25
export const depth = 12.23
// Símbolos escalados pelas paredes cotadas de 2,71 m e 2,50 m da prancha.
// x,z marcam o canto menor, exceto na cuba de inox, marcada pelo eixo.
export const laundry={x:5.695,z:6.625,w:.55,d:.54}
export const counter={x:5.695,z:7.175,w:.55,d:1.20,top:.91}
export const sink={x:5.975,z:counter.z+counter.d/2,w:.32,d:.47}
export const stove={x:5.59,z:8.405,w:.63,d:.52}
export const shaft={x:6.055,z:9.055,w:.19,d:.27}
export const basin={x:.765,z:1.775,w:.43,d:.51}
export const toilet={x:.545,z:.945,w:.65,d:.37}
export const shower={depth:.8, floor:-.04, dry:-.02}
export function apartmentLevel(x,z) {
  if (x>=1.2 || z>=2.5) return 0
  return z<shower.depth ? shower.floor : shower.dry
}
export const outline = [
  [0, 0], [4.2, 0], [4.2, 6.62], [width, 6.62], [width, 9.33],
  [4.2, 9.33], [4.2, depth], [1.35, depth], [1.35, 7.53], [0, 7.53],
]

// Posição inicial, alvo e área conforme o quadro de cada ambiente da prancha.
export const rooms = [
  { id: 'sala', name: 'Sala', area: '7,93', label: [2.45,10.9], eye: [2.01,9.44], target: [2.61,.75,10.96],cameraHeight:1.25,zoom:.72,
    portraitTarget:[3.47,.72,10.73],
    detail:{id:'tv',name:'Ver a TV',eye:[2.9,11.61],target:[1.48,.98,10.31],cameraHeight:1.25,zoom:.84} },
  { id: 'cozinha', name: 'Cozinha', title: 'Cozinha e área de serviço', area: '13,68', label: [4.01,7.925], eye: [1.64,8.17], target: [3.96,.98,7.95],zoom:.82,
    detail:{id:'pia',name:'Ver a pia',eye:[4.46,8.62],target:[6.03,.79,7.71],cameraHeight:1.41} },
  { id: 'corredor', name: 'Corredor', area: '4,88', label: [.5,5.05], eye: [.5,6.95], target: [.5,1.32,2.2] },
  { id: 'quarto1', name: 'Quarto 1', area: '10,28', label: [2.64,2.58], eye: [2.766,2.925], target: [2.85,.784,.683],zoom:.92,
    detail:{id:'janela-quarto',name:'Ver da janela',eye:[3.98,1.25],target:[2.72,1.01,2.898],cameraHeight:1.44,zoom:.72} },
  { id: 'quarto2', name: 'Quarto 2', area: '8,49', label: [2.68,5.67], eye: [1.65,6.04], target: [2.89,.97,4.32],zoom:.87,
    detail:{id:'piso',name:'Ver o piso',eye:[1.47,4.28],target:[2.91,0,5.11],cameraHeight:1.27} },
  { id: 'banheiro', name: 'Banheiro', area: '2,99', label: [.31,1.39], eye: [.41,2.54], target: [.72,1.04,1.01],zoom:.79,
    detail:{id:'chuveiro',name:'Ver o chuveiro',eye:[.257,1.575],target:[.922,1.72,.33],cameraHeight:1.54,zoom:.96} },
]
export function roomAt(x, z) {
  if (z >= 9.405) return rooms[0]
  if (z > 6.545 && (x >= 1.075 || z >= 7.52)) return rooms[1]
  if (z < 2.575 && x < 1.275) return rooms[5]
  if (x < 1.075) return rooms[2]
  return rooms[z < 3.615 ? 3 : 4]
}

// axis: direção do comprimento da parede. base: face de menor coordenada.
// tile: face revestida (-1 ou +1). Os peitoris são estimados pelas fotos.
const pane = (at, w, h, sill) => ({ type: 'window', at, w, h, sill })
const door = (at, w, entry = false) => ({ type: 'door', at, w, h: 2.1, sill: 0, entry })
export const walls = [
  { axis:'z', base:-.2, thickness:.2, from:-.15, to:7.53, party:true },
  { axis:'x', base:-.15, from:0, to:1.2, outside:-1, tile:1, opening:pane(.6,.6,.6,1.5) },
  { axis:'x', base:-.15, from:1.2, to:4.35, outside:-1 },
  { axis:'z', base:1.2, from:0, to:2.5, tile:-1 },
  { axis:'x', base:2.5, from:0, to:1.35, tile:-1, opening:door(.42,.7) },
  { axis:'z', base:1, from:2.65, to:3.54, opening:door(3.095,.8) },
  { axis:'x', base:3.54, from:1, to:4.2 },
  { axis:'z', base:1, from:3.69, to:6.47, opening:door(5.97,.8) },
  { axis:'z', base:4.2, from:0, to:3.54, outside:1, opening:pane(1.56,1.2,1.4,.9) },
  { axis:'z', base:4.2, from:3.54, to:6.47, outside:1, opening:pane(4.94,1.2,1.2,1.05) },
  { axis:'x', base:6.47, from:1, to:4.35, tile:1 },
  { axis:'x', base:6.47, from:4.35, to:6.4, outside:-1, tile:1, opening:pane(5.05,1.2,1,1.12) },
  { axis:'z', base:6.25, from:6.62, to:9.33, tile:-1, outside:1 },
  { axis:'x', base:7.53, from:-.2, to:1.35, tile:-1 },
  { axis:'z', base:1.2, from:7.68, to:9.33, tile:1 },
  { axis:'x', base:9.33, from:2.55, to:4.35, tile:-1 },
  { axis:'x', base:9.33, from:4.35, to:6.4, outside:1, tile:-1, opening:pane(5.05,1.2,.9,1.15) },
  { axis:'z', base:1.2, from:9.33, to:12.23, opening:door(11.73,.8,true) },
  { axis:'z', base:4.2, from:9.48, to:12.23, outside:1 },
  { axis:'x', base:12.23, from:1.2, to:4.35, outside:1, opening:pane(front.living.x,front.living.w,front.living.h,front.living.sill) },
]

export function sections(wall) {
  const { from, to, opening: o } = wall
  if (!o) return [[from,to,0,height]]
  const a = o.at - o.w/2, b = o.at + o.w/2
  return [[from,a,0,height],[b,to,0,height],[a,b,0,o.sill],[a,b,o.sill+o.h,height]]
    .filter(([l,r,y,top]) => r-l > .001 && top-y > .001)
}
export function bounds(wall, a, b) {
  const lo = wall.base, hi = lo + (wall.thickness ?? .15)
  return wall.axis === 'x' ? [a,lo,b,hi] : [lo,a,hi,b]
}
export const solids = walls.flatMap(w => sections(w)
  .filter(([, , y]) => !y).map(([a,b]) => bounds(w,a,b)))

// Folhas abertas e louças ocupam espaço mesmo com a porta do cômodo livre.
const obstacles = [
  ...solids, [1.15,3.43,1.95,3.49],
  [1.15,6.3,1.95,6.36], [.09,1.81,.17,2.5],
  ...[counter,laundry,shaft,basin,toilet].map(({x,z,w,d})=>[x,z,x+w,z+d]),
]
export function canStand(x, z, radius = .155, furniture = []) {
  if (x > 4.2 && (z < 6.62 || z > 9.33)) return false
  if (x < 1.2 && z > 7.53) return false
  if (x <= 2.22 && z > 11.92) return false
  const intersects=([l,t,r,b])=>Math.max(l-x,0,x-r)**2 + Math.max(t-z,0,z-b)**2 < radius**2
  return x >= radius && z >= radius && x <= width-radius && z <= depth-radius &&
    !obstacles.some(intersects) && !furniture.some(intersects)
}
