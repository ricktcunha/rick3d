import * as T from 'three'
import { group, mesh, surface } from './materials.js'
import { oval, tube } from './furniture/parts.js'
import { portrait } from './portrait.js'

// Seções horizontais da cabeça: altura a partir dos olhos (positiva para
// baixo), meia largura, frente e nuca. A escala é a mesma da pintura facial.
const profile=[
  [-344,0,5,5],[-337,63,74,-67],[-315,126,140,-122],
  [-275,175,184,-179],[-225,199,205,-209],[-165,212,219,-231],
  [-100,211,226,-240],[-45,206,228,-235],[0,205,221,-226],
  [49,206,227,-207],[104,203,229,-173],[169,201,229,-121],
  [204,195,225,-75],[232,182,220,-32],[263,158,216,34],
  [299,122,218,98],[327,84,202,133],[343,38,178,149],[346,0,161,161],
]

function sculpt(x,y) {
  const a=Math.abs(x)
  const bump=(u,v,w,h)=>Math.exp(-(((a-u)/w)**2+((y-v)/h)**2))
  return 16*bump(88,-32,75,21) - 18*bump(94,1,58,25) + 9*bump(94,2,34,12)
    + 14*bump(118,61,65,49) - 6*bump(136,133,56,53)
    + 38*bump(0,70,26,90) + 51*bump(0,127,39,34) + 23*bump(43,123,19,18)
    - 8*bump(30,142,14,7) + 9*bump(0,189,80,37)
    + 9*bump(0,202,57,9) + 12*bump(0,222,54,11)
    - 6*bump(0,244,48,12) + 10*bump(0,285,76,35)
}

function headGeometry() {
  const columns=208, rows=144
  const geo=new T.PlaneGeometry(1,1,columns,rows)
  const {position,uv}=geo.attributes
  const curve=new T.CatmullRomCurve3(profile.map(([,w,f,b])=>new T.Vector3(w,f,b)))
  let section=0
  for(let j=0;j<=rows;j++) {
    const y=T.MathUtils.lerp(profile[0][0],profile.at(-1)[0],j/rows)
    while(y>profile[section+1][0]) section++
    const t=T.MathUtils.inverseLerp(profile[section][0],profile[section+1][0],y)
    const {x:width,y:front,z:back}=curve.getPoint((section+t)/(profile.length-1))
    for(let i=0;i<=columns;i++) {
      const angle=(i/columns-.5)*2*Math.PI, cos=Math.cos(angle)
      const x=200*angle
      const depth=(front-back)/2
      let z=front-depth*(1-cos)
      if(cos>0) z+=depth*.39*cos*(1-cos)+sculpt(x,y)
      const k=j*(columns+1)+i
      position.setXYZ(k,width*Math.sin(angle),-y,z)
      uv.setXY(k,.5+x/1280,.5-y/720)
    }
  }
  geo.computeVertexNormals()
  return geo
}

function clothing(body) {
  // O caimento das mangas e o decote usam uma malha contínua.
  const shirt=surface(0xffffff,{vertexColors:true,roughness:.94})
  const collar=surface(0x16171b)
  const points=[
    [.283,-.67],[.278,-.38],[.264,-.274],[.25,-.241],[.23,-.222],
    [.192,-.206],[.143,-.19],[.087,-.163],[.079,-.159],[.061,-.157],
  ]
  const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),80)
  const v=geo.attributes.position
  for(let i=0;i<v.count;i++) {
    const x=v.getX(i), z=v.getZ(i), r=Math.hypot(x,z)
    const neck=1-T.MathUtils.smoothstep(r,.075,.21)
    const fold=.008*Math.sin(124*Math.abs(x)+v.getY(i)*14)*T.MathUtils.smoothstep(Math.abs(x),.09,.185)
    v.setXYZ(i,x,v.getY(i)-neck*.037*Math.max(0,z/r),z*(.52+.5*neck)+fold)
  }
  // Sombreamento de tecido: ombros mais claros, laterais e axilas mais fundas.
  const fabric=[]
  const shirtBase=new T.Color(0x2e3037)
  for(let i=0;i<v.count;i++) {
    const x=v.getX(i), y=v.getY(i), z=v.getZ(i)
    const shoulder=.7+.34*T.MathUtils.smoothstep(y,-.62,-.2)
    const side=1-.17*T.MathUtils.smoothstep(Math.abs(x),.14,.275)
    const front=.95+.06*T.MathUtils.smoothstep(z,0,.16)
    const wrinkle=.022*Math.sin(34*Math.abs(x)+y*8)+.014*Math.sin(57*x-y*6)
    const col=shirtBase.clone().multiplyScalar(T.MathUtils.clamp(shoulder*side*front+wrinkle,.5,1.15))
    fabric.push(col.r,col.g,col.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(fabric,3))
  geo.computeVertexNormals()
  mesh(body,geo,shirt)
  const rim=[]
  for(let i=0;i<=48;i++) {
    const a=i*Math.PI/24
    rim.push([.07*Math.sin(a),-.158-.037*Math.max(0,Math.cos(a)),.072*Math.cos(a)])
  }
  tube(body,collar,.006,...rim)
  const neck=new T.LatheGeometry([
    new T.Vector2(.084,-.23),new T.Vector2(.067,-.18),
    new T.Vector2(.054,-.143),new T.Vector2(.058,-.093),new T.Vector2(.065,-.05),
  ],48)
  const colors=[]
  const pos=neck.attributes.position
  for(let i=0;i<pos.count;i++) {
    const y=pos.getY(i), x=pos.getX(i)
    const shadow=T.MathUtils.smoothstep(y,-.18,-.096)
    const shade=new T.Color(0xc08a6d).lerp(new T.Color(0x6b4638),shadow*.86)
    shade.multiplyScalar(.86+.14*Math.cos(125*x+Math.sign(x)*y*37))
    colors.push(shade.r,shade.g,shade.b)
  }
  neck.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(body,neck,surface(0xffffff,{vertexColors:true}),0,0,-.009)
}

// Somente a câmera virtual do espelho enxerga a camada 2.
export function createAvatar(scene) {
  const body=group(scene), head=group(body)
  const skin=surface(0xc1846b)
  clothing(body)
  head.scale.set(.000419,.0004,.0004)
  const face=surface(0xffffff,{map:portrait(),roughness:.78,envMapIntensity:.55})
  mesh(head,headGeometry(),face)
  const ear=surface(0xcd8c74), inner=surface(0x9c5c4e)
  for(const s of [-1,1]) {
    const side=group(head,202*s,-28,0)
    side.rotation.z=-s*.19
    oval(side,ear,0,0,0,54,133,39)
    oval(side,inner,4*s,6,13,32,87,15)
    oval(side,skin,-4*s,-14,18,24,42,14)
  }
  body.traverse(o=>{o.layers.set(2); o.castShadow=false})
  body.visible=false
  return (camera,visible)=>{
    body.visible=visible
    if(!visible) return
    body.position.copy(camera.position)
    body.rotation.y=camera.rotation.y+Math.PI
    head.rotation.x=-camera.rotation.x*.7
  }
}
