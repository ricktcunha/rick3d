import * as T from 'three'
import { box, cylinder, group, mesh, plane } from './materials.js'
import { center, level, height } from './plan.js'
import { extinguisherX, stairs } from './path.js'
import { doorFrame, windowFrame } from './interior.js'
import { front as facade, useDrawing } from './front.js'

const { width, rise, tread, turn, start, back, front, risers, rail }=stairs
const half=rise*risers
const run=start-turn
const dado=.97
const incline=Math.atan(rise/tread)
const postHeight=1.12
const barSpacing=.112

// Barra de seção circular dobrada nos retornos, sem quinas nas emendas.
function tube(parent,material,radius,points,bend=.048) {
  const path=new T.CurvePath()
  const vertices=points.map(v=>new T.Vector3(...v))
  let tip=vertices[0]
  for(let i=1;i<vertices.length-1;i++) {
    const corner=vertices[i]
    const a=corner.clone().lerp(tip,bend/tip.distanceTo(corner))
    const b=corner.clone().lerp(vertices[i+1],bend/corner.distanceTo(vertices[i+1]))
    path.add(new T.LineCurve3(tip,a))
    path.add(new T.QuadraticBezierCurve3(a,corner,b))
    tip=b
  }
  path.add(new T.LineCurve3(tip,vertices.at(-1)))
  return mesh(parent,new T.TubeGeometry(path,Math.ceil(path.getLength()*48),radius,12,false),material)
}

function upright(p,m,x,y,z,h) {
  box(p,m.railing,x,y+.007,z,.079,.014,.078)
  box(p,m.railing,x,y+h/2,z,.034,h,.034)
}

function balustrade(p,m,base,side,sign,slope) {
  const x=center+side*.039
  const wall=center+side*width
  const end=risers-1
  const at=n=>base+rise*(1+n)
  const span=Math.hypot(run,end*rise)
  const mid=(turn+start)/2
  // O fechamento é feito de perfis retangulares paralelos ao corrimão.
  for(let i=0;i<=9;i++) {
    const size=i?.019:.031
    const h=at(end/2)+postHeight-i*barSpacing
    box(p,m.railing,x,h,mid,size,size,span+.018).rotation.x=sign*incline
  }
  for(const n of [0,3,end]) {
    const offset=n===end?0:.045
    upright(p,m,x,at(n),slope(n)-sign*offset,postHeight+offset*rise/tread)
    for(const [cx,dx] of [[wall-side*.086,side],[center+side*.119,-side]]) {
      const top=at(n)+rail
      const z=slope(n)
      cylinder(p,m.railing,cx,top-.044,z,.009,.088)
      cylinder(p,m.railing,cx+dx*.041,top-.081,z,.009,.084).rotation.z=Math.PI/2
      if(dx===side) cylinder(p,m.railing,wall-side*.016,top-.081,z,.032,.014).rotation.z=Math.PI/2
    }
  }
  const grip=wall-side*.086
  tube(p,m.railing,.019,[
    [wall,at(0)+rail,slope(0)],[grip,at(0)+rail,slope(0)],
    [grip,at(end)+rail,slope(end)],[wall,at(end)+rail,slope(end)],
  ])
}

// O corrimão interno volta em U no patamar. Prolongar o eixo por meio piso
// em cada ponta iguala a altura do fim de um lance e do início do próximo.
function handrail(p,m,y) {
  const dx=facade.firstFlight*.119
  const near=start+tread/2, far=turn-tread/2
  const h=y+rail+rise/2
  const a=center+dx, b=center-dx
  tube(p,m.railing,.021,[
    [center,h,near],[a,h,near],[a,h+half,far],
    [b,h+half,far],[b,h+half*2,near],[center,h+half*2,near],
  ],.069)
}

function stripe(p,m,x,y,z,sign) {
  box(p,m.nosing,x,y+.0007,z-sign*.051,width-.30,.0014,.055)
}

function cladding(p,m,base,side,foot,sign) {
  // Recorte inclinado sobre o reboco, em continuidade com a meia parede.
  const face=new T.Shape()
  face.moveTo(0,0)
  face.lineTo(0,dado)
  face.lineTo(-sign*side*run,dado+half)
  face.lineTo(-sign*side*run,half-rise)
  face.closePath()
  const panel=mesh(p,new T.ShapeGeometry(face),m.wainscot,center+side*(width-.008),base,foot)
  panel.rotation.y=-side*Math.PI/2
}

// Cortar piso e espelho na mesma placa: as juntas longitudinais ficam
// alinhadas e nenhuma junta atravessa um degrau na direção da largura.
function tile(p,m,x,y,z,w,h,d) {
  const part=box(p,m.step,x,y,z,w,h,d)
  const {position,normal,uv}=part.geometry.attributes
  const sy=m.step.userData.metres?.[1]
  if(sy) for(let i=0;i<uv.count;i++) {
    const v=Math.abs(normal.getY(i))>.7?position.getZ(i):position.getY(i)
    uv.setY(i,(.225+v)/sy)
  }
  return part
}

// O eixo de cada lance e as alturas acabadas usam os mesmos valores da caminhada.
function flight(parent,m,y,sign) {
  const sideSign=sign*facade.firstFlight
  const x=center+sideSign*width/2
  const mid=(start+turn)/2
  const foot=sign>0?start:turn
  const base=y+(sign>0?0:half)
  const length=Math.hypot(run,(risers-1)*rise)
  const slope=(i)=>foot-sign*tread*i
  const slab=.15
  const drop=rise/2+slab/(2*Math.cos(incline))+.012
  const under=box(parent,m.paint,x,base+half/2-drop,mid,width-.001,slab,length+.14)
  under.rotation.x=sign*incline
  for (let i=0;i<risers;i++) {
    const h=base+(i+1)*rise
    const z=slope(i+.5)
    const edge=slope(i)
    tile(parent,m,x,h-rise/2-.006,edge+sign*.003,width-.002,rise-.008,.012)
    // Mesma paginação de 45 cm no espelho, no piso e no patamar.
    for(let joint=Math.ceil((x-width/2)/.45)*.45;joint<x+width/2;joint+=.45) {
      box(parent,m.grout,joint,h-rise/2,edge+sign*.009,.0025,rise,.001)
      if(i<risers-1) box(parent,m.grout,joint,h,z+sign*.006,.0025,.0005,tread+.012)
    }
    stripe(parent,m,x,h,edge,sign)
    if(i===risers-1) break
    box(parent,m.paint,x,h-rise/2-.008,z,width-.004,rise-.008,tread-.001)
    tile(parent,m,x,h-.007,z+sign*.006,width-.001,.014,tread+.012)
    tile(parent,m,x+sideSign*(width/2-.011),h+.044,z,.022,.088,tread-.002)
  }
  cladding(parent,m,base,sideSign,foot,sign)
  balustrade(parent,m,base,sideSign,sign,slope)
}

function landing(p,m,y,a,b) {
  const z=(a+b)/2
  box(p,m.paint,center,y-.093,z,width*2,.114,b-a)
  box(p,m.step,center,y-.018,z,width*2,.036,b-a)
  const mid=a===back
  if(mid || y!==level.street) {
    const wall=mid?back:front
    const dir=mid?1:-1
    box(p,m.wainscot,center,y+dado/2,wall+dir*.004,width*2,dado,.008)
    box(p,m.step,center,y+.044,wall+dir*.011,width*2,.088,.022)
  }
  for(const s of [-1,1]) {
    // Não atravessar a guarnição das portas nas laterais do patamar.
    const sections=mid?[[a,b]]:[[a,11.284],[12.176,b]]
    for(const [l,r] of sections) {
      box(p,m.wainscot,center+s*(width-.004),y+dado/2,(l+r)/2,.008,dado,r-l)
      box(p,m.step,center+s*(width-.011),y+.044,(l+r)/2,.022,.088,r-l)
    }
  }
}

function guard(p,m,y,sign) {
  const x=center+sign*width/2, z=start+.048
  for(const dx of [.039,width-.039]) upright(p,m,center+sign*dx,y,z,postHeight)
  for(let i=0;i<=9;i++) {
    const size=i?.019:.031
    box(p,m.railing,x,y+postHeight-i*barSpacing,z,width-.05,size,size)
    if(y===level.above)
      box(p,m.railing,center,y+postHeight-i*barSpacing,z/2+start/2,.095,size,.022).rotation.y=-sign*.55
  }
  if(y===level.above) box(p,m.railing,x,y-.202,start+.04,width,.404,.09)
}

function extinguisher(p,m,y) {
  const g=group(p,extinguisherX,y,front-.1)
  g.rotation.y=Math.PI
  box(g,m.fireRed,0,1.83,-.095,.184,.184,.01)
  plane(g,m.fireSign,0,1.83,-.089,.18,.18)
  box(g,m.railing,0,1.31,-.076,.043,.145,.03)
  cylinder(g,m.fireRed,0,1.23,0,.067,.37)
  cylinder(g,m.fireRed,0,1.427,0,.03,.036,.067)
  cylinder(g,m.fireRed,0,1.042,0,.067,.017,.057)
  cylinder(g,m.railing,0,1.076,0,.068,.016)
  cylinder(g,m.chrome,0,1.469,0,.019,.055)
  box(g,m.railing,.033,1.498,0,.112,.012,.022).rotation.z=.26
  box(g,m.fireRed,.035,1.472,0,.109,.014,.023).rotation.z=-.26
  cylinder(g,m.chrome,0,1.46,.033,.026,.03).rotation.x=Math.PI/2
  cylinder(g,m.enamel,0,1.46,.05,.021,.007).rotation.x=Math.PI/2
  box(g,m.enamel,0,1.296,.065,.064,.102,.006)
  for(const h of [1.27,1.288,1.306,1.324]) box(g,m.fireRed,0,h,.069,.052,.008,.002)
  const hose=new T.CatmullRomCurve3([
    [-.01,1.47,0],[-.175,1.53,.016],[-.161,1.61,.013],[-.048,1.59,.01],[.069,1.46,.014],
  ].map(v=>new T.Vector3(...v)))
  mesh(g,new T.TubeGeometry(hose,28,.011,8),m.rubber)
}

function landingDetails(p,m,y) {
  if(y!==level.street) extinguisher(p,m,y)
  const side=-facade.firstFlight
  const wall=group(p,center+side*width,y,11.08)
  wall.rotation.y=-side*Math.PI/2
  box(wall,m.alu,0,1.45,.007,.075,.116,.014,.005)
  box(wall,m.enamel,0,1.45,.015,.034,.043,.009,.003)
  plane(wall,side>0?m.exitLeft:m.exitSign,0,1.92,.005,.36,.12)
  if(y===level.above) {
    const x=center+side*.83
    box(p,m.railing,x,height-.008,11.39,.54,.016,1.18)
    box(p,m.iron,x,height-.019,11.39,.49,.007,1.13)
  }
  cylinder(p,m.enamel,center,y+height-.02,11.49,.071,.04,.06)
  cylinder(p,m.enamel,center,y+height-.064,11.49,.04,.05,.033)
  mesh(p,new T.SphereGeometry(.047,18,12),m.hallBulb,center,y+height-.119,11.49).castShadow=false
}

export function stairwell(p,m) {
  const lamps=[]
  for (const y of [level.lower,level.street,level.above]) {
    landing(p,m,y,start,front)
    if (y!==level.above) {
      landing(p,m,y+half,back,turn)
      for (const s of [-1,1]) flight(p,m,y,s)
      handrail(p,m,y)
    }
    for(const s of [-1,1]) {
      if (y===level.above && s===1) continue
      // Somente a face da porta das demais unidades.
      const frame=group(p,center+s*(width+.068),y,11.73)
      frame.rotation.y=-s*Math.PI/2
      doorFrame(frame,m,.8,true).position.z=.072
    }
    landingDetails(p,m,y)
    const lamp=new T.PointLight(0xfff8ec,0,4.45,1.8)
    lamp.position.set(center,y+height-.205,11.49)
    p.add(lamp)
    lamps.push(lamp)
  }
  guard(p,m,0,facade.firstFlight)
  guard(p,m,level.lower,-facade.firstFlight)
  // Reboco contínuo no encontro entre alvenaria e borda das lajes.
  const mid=(height+level.lower)/2
  for(const side of [-1,1])
    box(p,m.paint,center+side*(width-.0015),mid,(back+start)/2,.003,height-level.lower,start-back)
  box(p,m.paint,center,mid,back+.0015,width*2,height-level.lower,.003)
  // Fechamento na base do vão, lajes e parede da janela do último andar.
  box(p,m.paint,center,level.lower-.08,9.31,width*2,.16,start-back)
  box(p,m.paint,center,level.lower+1.35,12.305,2.6,2.7,.15)
  box(p,m.paint,center,level.street+2.413,12.305,2.6,.574,.15)
  for (const y of [0,level.street]) box(p,m.paint,center,y-.075,12.305,2.6,.15,.15)
  const {w,h,sill}=facade.stair
  const jamb=width-w/2, head=sill+h
  for (const s of [-1,1]) box(p,m.paint,center+s*(width-jamb/2),height/2,12.305,jamb,height,.15)
  box(p,m.paint,center,sill/2,12.305,w,sill,.15)
  box(p,m.paint,center,(height+head)/2,12.305,w,height-head,.15)
  const frame=group(p,center,sill+h/2,12.305)
  windowFrame(frame,m,w,h,true)
  box(frame,m.alu,0,-.04,-.022,w-.071,.023,.042)
  plane(frame,m.hallGlass,0,0,-.009,w-.075,h-.075,Math.PI)
  box(p,m.ceiling,center,2.703,9.955,2.6,.006,4.55)
  for (const y of [level.lower+half,level.street+half]) {
    box(p,m.enamel,center,y+2.14,back+.029,.32,.114,.058,.014)
    box(p,m.lamp,center,y+2.14,back+.06,.28,.079,.01,.004).castShadow=false
    const lamp=new T.PointLight(0xffe2ba,0,3.9,1.7)
    lamp.position.set(center,y+2.08,back+.22)
    p.add(lamp)
    lamps.push(lamp)
  }
  return lamps
}

export function entrance(p,m) {
  const root=group(p,center,level.street,12.426)
  const panels=[]
  for (const s of [-1,1]) {
    if(useDrawing) box(root,m.base,s*2.8875,.44,-.042,3.125,.88,.008)
    box(root,m.alu,s*1.28,1.05,-.024,.04,2.1,.052)
    const panel=group(root,0,0,.066)
    panels.push(panel)
    box(panel,m.entryGlass,s*.627,1.05,0,1.2,2.04,.012).castShadow=false
    for(const h of [.016,2.084]) box(panel,m.alu,s*.628,h,0,1.25,.032,.027)
    for(const x of [.009,1.244]) box(panel,m.alu,s*x,1.05,0,.018,2.1,.021)
    for(const face of [-1,1]) {
      cylinder(panel,m.chrome,s*.113,1.057,face*.074,.012,.48)
      for(const h of [.857,1.257]) cylinder(panel,m.chrome,s*.113,h,face*.038,.008,.076).rotation.x=Math.PI/2
    }
  }
  box(root,m.alu,0,2.116,.017,2.6,.04,.136)
  box(root,m.stone,0,-.075,.063,2.79,.15,.526)
  box(root,m.alu,0,2.37,-.018,.47,.072,.102,.009)
  box(root,m.lamp,0,2.329,-.005,.408,.018,.075)
  box(root,m.alu,0,.003,.066,2.48,.006,.046)
  box(root,m.iron,1.49,1.35,-.005,.106,.227,.084,.01)
  for (let i=0;i<5;i++) box(root,m.alu,1.49,1.425-i*.01,.039,.069,.003,.002)
  cylinder(root,m.chrome,1.49,1.31,.042,.018,.009).rotation.x=Math.PI/2
  return panels
}
