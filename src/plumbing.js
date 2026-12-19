import * as T from 'three'
import { box, cylinder, group, mesh, plane } from './materials.js'
import { basin as lavatory, counter, height, laundry, shaft, shower, sink, toilet } from './plan.js'
import { part } from './furniture/product.js'

function tube(parent,material,path,r) {
  const curve = new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  return mesh(parent,new T.TubeGeometry(curve,28,r,12),material)
}
function tap(p,m,x,y,z) {
  cylinder(p,m.chrome,x,y,z,.044,.022).rotation.z=Math.PI/2
  tube(p,m.chrome,[[x,y,z],[x-.065,y,z],[x-.104,y-.082,z],[x-.17,y-.134,z],[x-.192,y-.17,z]],.013)
  cylinder(p,m.chrome,x-.074,y+.027,z,.018,.04)
  box(p,m.chrome,x-.074,y+.052,z,.012,.012,.079,.005)
  cylinder(p,m.chrome,x-.192,y-.17,z,.016,.03)
}
function basin(p,m,x,y,z,w,d,h,wall,steel=false) {
  // Seções superelípticas formam a cuba, a borda arredondada e o fundo inclinado.
  const material=steel?m.inox:m.enamel
  const rim=steel?.012:.026
  const taper=steel?.034:.074
  const lip=steel?4.5:7
  const rings=[
    [.096,-h-.006,2],[taper,-h,3],[taper-.014,-h+.013,4],
    [.009,-.062,lip-1],[.001,-.021,lip],[0,-.008,lip],[.005,-.001,lip],
    [rim-.004,0,lip],[rim,-.006,lip],[rim+.005,-.032,lip-1],
    [rim+taper*.67,-h+.041,4],[rim+taper,-h+.028,4],[.108,-h+.021,3],
  ]
  const coords=[],indices=[]
  const count=64
  for(const [j,[margin,dy,curve]] of rings.entries()) {
    const power=t=>Math.sign(t)*Math.abs(t)**(2/curve)
    for(let i=0;i<count;i++) {
      const a=i/count*Math.PI*2
      const v=j*count+i, next=j*count+(i+1)%count
      coords.push((w/2-margin)*power(Math.cos(a)),dy,(d/2-margin)*power(Math.sin(a)))
      if(j) indices.push(v-count,v,next,next,next-count,v-count)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  mesh(p,geometry,material,x,y,z).name=steel?'cuba inox':'cuba de louça'
  box(p,material,x,y-h+.003,z,w-.176,.034,d-.176,.015)
  cylinder(p,m.chrome,x,y-h+.023,z,.036,.007)
  cylinder(p,m.rubber,x,y-h+.027,z,.022,.003)
  cylinder(p,m.chrome,x,y-h+.029,z,.013,.003)
  if(steel) {
    p=part(p,'drain')
    const base=y-h
    cylinder(p,m.chrome,x,base-.013,z,.045,.028)
    cylinder(p,m.enamel,x,base-.058,z,.025,.086)
    cylinder(p,m.enamel,x,base-.088,z,.033,.034)
    const bend=tube(p,m.enamel,[
      [x,base-.104,z],[x,base-.216,z],[x+.038,base-.287,z],
      [x+.102,base-.296,z],[wall-.068,base-.19,z],[wall,base-.19,z],
    ],.022)
    for(let i=0;i<30;i++) {
      const t=(i+.5)/30
      const curve=bend.geometry.parameters.path
      const rib=mesh(p,new T.TorusGeometry(.022,.0018,5,18),m.enamel)
      rib.position.copy(curve.getPointAt(t))
      rib.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),curve.getTangentAt(t))
    }
    cylinder(p,m.chrome,wall-.008,base-.19,z,.04,.015).rotation.z=Math.PI/2
    return
  }
  tube(p,m.enamel,[[x,y-h,z],[x,y-h-.163,z],[x+.036,y-h-.212,z],[wall,y-h-.212,z]],.021)
  for (const down of [.02,.092]) cylinder(p,m.enamel,x,y-h-down,z,.028,.032)
  cylinder(p,m.enamel,wall-.021,y-h-.212,z,.038,.03).rotation.z=Math.PI/2
}
function drain(p,m,x,z) {
  box(p,m.enamel,x,.002,z,.119,.004,.119)
  for (let i=-3;i<=3;i++) box(p,m.chrome,x,.004,z+i*.013,.09,.001,.004)
}
function kitchenTap(p,m) {
  const g=group(p,counter.x+counter.w,1.105,sink.z)
  for(const [x,r,h] of [[-.009,.035,.018],[-.037,.017,.05],[-.068,.024,.03],[-.091,.014,.028]])
    cylinder(g,m.inox,x,0,0,r,h).rotation.z=Math.PI/2
  box(g,m.inox,-.101,0,0,.013,.018,.076,.006)
  tube(g,m.inox,[
    [-.064,0,0],[-.069,.078,0],[-.113,.166,0],[-.181,.2,0],
    [-.235,.176,0],[-.249,.132,0],
  ],.009)
  cylinder(g,m.inox,-.249,.127,0,.014,.028)
  cylinder(g,m.iron,-.249,.112,0,.01,.002)
}

export function countertop(p,m,dimensions=counter) {
  // A prumada fica depois do espaço do fogão, fora do granito.
  const {x,z,w,d,top}=dimensions
  const wet=top-.019
  const slab=new T.Shape()
  slab.moveTo(x,-z)
  slab.lineTo(x+w,-z)
  slab.lineTo(x+w,-z-d)
  slab.lineTo(x,-z-d)
  slab.closePath()
  const hole=new T.Path()
  const a=sink.w/2-.01,b=sink.d/2-.01
  for(let i=0;i<64;i++) {
    const angle=Math.PI*2*i/64
    const round=v=>Math.sign(v)*Math.abs(v)**(2/4.5)
    const u=sink.x+a*round(Math.cos(angle)),v=-sink.z+b*round(Math.sin(angle))
    if(i) hole.lineTo(u,v)
    else hole.moveTo(u,v)
  }
  hole.closePath()
  slab.holes.push(hole)
  const thickness=.026
  const geometry=new T.ExtrudeGeometry(slab,{depth:thickness,bevelEnabled:false})
  geometry.rotateX(-Math.PI/2)
  const {position,normal,uv}=geometry.attributes
  const repeat=m.granite.userData.metres?.[0]??1
  for(let i=0;i<position.count;i++) {
    const u=Math.abs(normal.getX(i))>.7?position.getZ(i):position.getX(i)
    const v=Math.abs(normal.getY(i))>.7?-position.getZ(i):position.getY(i)
    uv.setXY(i,u/repeat,v/repeat)
  }
  mesh(p,geometry,m.granite,0,wet-thickness,0).name='bancada da cozinha'
  const edge=(x,z,w,d,h)=>box(p,m.granite,x,wet+h/2,z,w,h,d,.002)
  // Bordas elevadas nas faces expostas e rodabanca junto à parede.
  edge(x+.011,z+d/2,.022,d,.019)
  edge(x+w/2,z+.011,w,.022,.019)
  edge(x+w/2,z+d-.011,w,.022,.019)
  edge(x+w-.011,z+d/2,.022,d,.078)
  for(const index of [.16,d-.16]) {
    box(p,m.iron,x+w-.234,wet-.054,z+index,.465,.056,.034,.002)
    box(p,m.iron,x+w-.012,wet-.099,z+index,.024,.143,.034)
  }
  basin(part(p,'basin'),m,sink.x,wet-.004,sink.z,sink.w,sink.d,.13,x+w,true)
  kitchenTap(part(p,'tap'),m)
}

function kitchen(p,m) {
  const original=group(p)
  original.name='bancada-e-tanque'
  countertop(original,m)
  box(p,m.tile,shaft.x+shaft.w/2,height/2,shaft.z+shaft.d/2,shaft.w,height,shaft.d)
  const tank=group(original,laundry.x+laundry.w,0,laundry.z+laundry.d/2)
  basin(tank,m,-.231,.836,0,.462,laundry.d,.243,0)
  box(tank,m.enamel,-.493,.81,0,.113,.05,laundry.d-.018,.012)
  for(let i=0;i<5;i++) box(tank,m.enamel,-.457-i*.019,.835,0,.01,.009,.45,.004)
  tap(tank,m,0,1.105,0)
  for(const [x,y] of [[5.39,1.045],[5.50,.884]])
    cylinder(original,m.chrome,x,y,6.635,.019,.025).rotation.x=Math.PI/2
  cylinder(p,m.chrome,6.232,2.01,8.925,.031,.026).rotation.z=Math.PI/2
  drain(original,m,5.53,6.83)
  for (const z of [6.635,9.315]) box(p,m.enamel,5.29,2.67,z,1.91,.062,.052,.008)
  box(p,m.enamel,6.215,2.67,7.975,.058,.062,2.65,.008)
}
function bathroom(p,m) {
  const wc=part(p,'toilet',toilet.x+.24,shower.dry,toilet.z+toilet.d/2)
  const body = new T.LatheGeometry([
    [.125,0],[.132,.04],[.102,.18],[.151,.235],[.178,.31],
    [.179,.38],[.172,.39],[.132,.39],[.122,.32],[.049,.222],[0,.22],
  ].map(([r,y]) => new T.Vector2(r,y)),48)
  mesh(wc,body,m.enamel).scale.x=1.33
  const rim=mesh(wc,new T.TorusGeometry(.154,.019,14,64),m.enamel,0,.399,0)
  rim.rotation.x=Math.PI/2
  rim.scale.x=1.32
  cylinder(wc,m.water,0,.284,0,.107,.004).scale.x=1.33
  box(wc,m.enamel,.227,.331,0,.258,.092,.249,.041)
  box(wc,m.enamel,.31,.56,0,.18,.39,.352,.038)
  box(wc,m.enamel,.31,.77,0,.2,.046,.37,.02)
  cylinder(wc,m.chrome,.31,.795,0,.026,.01)
  plane(wc,m.shade,0,.003,0,.61,.45,0,-Math.PI/2)
  const {x,z,w,d}=lavatory
  basin(part(p,'lavatory'),m,x+w/2,.843+shower.dry,z+d/2,w,d,.157,x+w)
  tap(part(p,'bathTap'),m,x+w,1.14+shower.dry,z+d/2)
  const bath=group(p,0,shower.floor,shower.depth/2)
  // A foto da entrega mostra só as esperas. O lado acompanha o WC desta unidade.
  drain(bath,m,1.047,-.24)
  for(const [y,z] of [[1.16,0],[2.015,-.19]]) {
    cylinder(bath,m.chrome,1.187,y,z,.027,.018).rotation.z=Math.PI/2
    cylinder(bath,m.steel,1.158,y,z,.015,.055).rotation.z=Math.PI/2
    cylinder(bath,m.chrome,1.136,y,z,.018,.018).rotation.z=Math.PI/2
    cylinder(bath,m.iron,1.126,y,z,.011,.003).rotation.z=Math.PI/2
  }
  box(bath,m.enamel,1.188,2.407,.123,.014,.126,.083,.003)
  cylinder(bath,m.rubber,1.179,2.407,.123,.012,.005).rotation.z=Math.PI/2
  for(const x of [.027,1.173]) box(p,m.enamel,x,2.668,1.25,.048,.064,2.5,.009)
  for(const z of [.027,2.473]) box(p,m.enamel,.6,2.668,z,1.11,.064,.048,.009)
  const wires=group(p,0,shower.floor,shower.depth/2)
  for(const [i,[x,y,z]] of [[.968,2.354,.091],[1.009,2.296,.113],[1.114,2.24,.162]].entries())
    tube(wires,i===1?m.rubber:m.iron,[[1.179,2.407,.123],[1.118,2.394-i*.019,.12],[x,y,z]],.003)
  return wires
}
export function fixtures(p,m) {
  kitchen(p,m)
  return bathroom(p,m)
}
