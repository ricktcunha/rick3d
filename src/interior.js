import * as T from 'three'
import { bounds, height, depth, outline, roomAt, sections, shower, solids, walls, width } from './plan.js'
import { switches } from './play.js'
import { box, cylinder, group, mesh, plane } from './materials.js'
import { fixtures } from './plumbing.js'

// Planta contínua: mesmo alinhamento de juntas e do reflexo entre os cômodos.
function floorSurface(root, m) {
  function surface(path,y) {
    const points = path.map(([x,z]) => new T.Vector2(x-width/2,depth/2-z))
    const geometry = new T.ShapeGeometry(new T.Shape(points))
    const { uv, position } = geometry.attributes
    for (let i=0; i<uv.count; i++)
      uv.setXY(i,.5+position.getX(i)/width,.5+position.getY(i)/depth)
    const floor = mesh(root, geometry, m.floor, width/2,y,depth/2)
    floor.userData.product='ceramic'
    floor.rotation.x = -Math.PI/2
    floor.castShadow = false
    return floor
  }
  const floor=surface([[0,2.5],[1.2,2.5],[1.2,0],...outline.slice(1)],0)
  // Cotas da prancha: 0,25 no corredor, 0,23 na área seca e 0,21 no banho.
  for (const [a,b,y] of [[0,shower.depth,shower.floor],[shower.depth,2.5,shower.dry]]) {
    surface([[0,a],[1.2,a],[1.2,b],[0,b]],y)
    for(const x of [0,1.2]) box(root,m.tile,x,y/2,(a+b)/2,.01,-y,b-a)
    box(root,m.tile,.6,y+.01,b+.002,1.2,.02,.004)
  }
  box(root,m.tile,.6,shower.floor/2,0,1.2,-shower.floor,.01)
  floor.userData.dimensions = { width, height:depth }
  return floor
}

// Máscara em coordenadas do piso, a partir dos trechos opacos das paredes.
function contactMap() {
  const w=256, h=512, data=new Uint8Array(w*h)
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const x=width*(i+.5)/w, z=depth*(1-(j+.5)/h)
    if ((x<1.35 && z>7.53) || (x>4.2 && (z<6.62 || z>9.33))) {
      data[j*w+i]=255
      continue
    }
    let nearest=.76
    for (const [a,b,c,d] of solids) {
      const dx=Math.max(a-x,0,x-c), dz=Math.max(b-z,0,z-d)
      if (dx<nearest && dz<nearest) nearest=Math.min(nearest, Math.sqrt(dx*dx+dz*dz))
    }
    data[j*w+i]=Math.round(76*(1-nearest/.76)**2)
  }
  const map = new T.DataTexture(data,w,h,T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// O eixo x local acompanha a abertura; z local positivo aponta para a fachada.
export function windowFrame(root, m, w, h, openView) {
  const awning = w < .8
  for (const side of [-1,1]) {
    box(root,m.alu,side*(w/2-.018),0,0,.036,h,.072)
    box(root,m.alu,0,side*(h/2-.019),0,w,.038,.075)
    box(root,m.rubber,side*(w/2-.038),0,0,.006,h-.078,.026)
    box(root,m.rubber,0,side*(h/2-.039),0,w-.078,.006,.028)
  }
  for (const side of awning ? [0] : [-1,1]) {
    const glass = plane(root,openView ? m.glass : m.outsideGlass,side*w/4,0,side*.01,
      awning?w-.075:w/2-.038,h-.075)
    glass.castShadow = false
    // Janelas pequenas (banheiro) mostram o exterior real; nas demais, a
    // película reflete a rua capturada pela sonda da fachada.
    if (openView && !awning) {
      const outer=plane(root,m.outsideGlass,side*w/4,0,side*.01+.002,w/2-.038,h-.075)
      outer.castShadow=false
    }
    if (!awning) box(root,m.alu,side*.009,0,side*.012,.021,h-.06,.021)
  }
  box(root,m.sill,0,-h/2+.008,0,w+.032,.025,.226,.003)
  if (!awning) box(root,m.alu,.034,-.09,-.032,.019,.108,.018,.004)
}

export function doorFrame(root,m,w,entry) {
  const top=2.1
  for (const s of [-1,1]) {
    box(root,m.oak,s*(w/2-.015),top/2,0,.032,top,.16)
    for (const k of [-1,1])
      box(root,m.oak,s*(w/2+.012),1.066,k*.083,.067,2.132,.019,.003)
    box(root,m.oak,0,2.116,s*.083,w+.09,.069,.019,.003)
  }
  box(root,m.oak,0,top-.014,0,w,.029,.16)
  const hinge = group(root, w/2-.043,0,-.074)
  if (!entry) hinge.rotation.y = -Math.PI*.485
  const length=w-.07
  box(hinge,m.oak,-length/2,1.038,0,length,2.055,.037,.004)
  for (const y of [.23,1.1,1.86]) cylinder(hinge,m.chrome,0,y,.019,.006,.09)
  for (const s of [-1,1]) {
    box(hinge,m.chrome,-length+.059,1,s*.022,.046,.157,.007,.003)
    box(hinge,m.chrome,-length+.059,1.036,s*.05,.018,.019,.055,.006)
    box(hinge,m.chrome,-length+.108,1.036,s*.077,.124,.02,.015,.005)
    cylinder(hinge,m.iron,-length+.059,.964,s*.027,.005,.005).rotation.x=Math.PI/2
  }
  if (entry || w<.75) box(root,m.sill,0,.001,0,w,.008,.157)
  if (entry) {
    cylinder(hinge,m.chrome,-length/2,1.54,.02,.012,.009).rotation.x=Math.PI/2
    cylinder(hinge,m.rubber,-length/2,1.54,.026,.007,.004).rotation.x=Math.PI/2
  }
  return hinge
}

function wallParts(root,m,wall,portals) {
  const { axis, base, opening:o, outside, tile, thickness=.15 }=wall
  const across=axis==='x'
  for (const [a,b,y,top] of sections(wall)) {
    const [x,z,end,back]=bounds(wall,a,b)
    box(root,m.plaster,(x+end)/2,(y+top)/2,(z+back)/2,end-x,top-y,back-z)
    for (const s of [-1,1]) {
      if (s===outside || (wall.party && s<0)) continue
      // Na caixa da escada o rodapé acompanha cada degrau e o patamar.
      if ((across && base===7.53 && s>0) || (!across && base===1.2 && a>=7.68 && s<0)) continue
      const tiled = tile===s
      if (!tiled && y>0) continue
      const t=tiled?.005:.014
      const face=base+thickness/2+s*(thickness+t)/2
      const line=(a+b)/2
      const finish=box(root,tiled?m.tile:m.skirting,across?line:face,tiled?(y+top)/2:.038,across?face:line,
        across?b-a:t,tiled?top-y:.076,across?t:b-a)
      if (!tiled && !across) {
        // No piso a segunda coordenada é medida da frente para os fundos.
        // Dobre a mesma paginação sobre o rodapé das paredes laterais.
        const {uv,position}=finish.geometry.attributes
        for(let i=0;i<uv.count;i++)
          uv.setXY(i,(.038+position.getY(i))/width,1-(line+position.getZ(i))/depth)
      }
    }
  }
  if (!o) return
  const normal = outside ?? (across?1:-1)
  const frame = group(root,across?o.at:base+thickness/2,o.sill,across?base+thickness/2:o.at)
  frame.rotation.y = across ? (normal>0?0:Math.PI) : normal*Math.PI/2
  if (o.type==='door') {
    if (across) {
      frame.rotation.y = Math.PI
      frame.scale.z = -1
    }
    const hinge=doorFrame(frame,m,o.w,o.entry)
    if(o.entry) hinge.name='porta-do-apartamento'
    return
  }
  frame.position.y+=o.h/2
  windowFrame(frame,m,o.w,o.h,true)
  portals.push({ frame, w:o.w, h:o.h })
}

function outlets(p,m) {
  // Posições aproximadas das tomadas e interruptores das fotos.
  const rockers={}
  for (const [x,z,y,r] of [
    ...switches,[1.35,10.18,.3,1],[4.2,10.54,.3,-1],
    [3.53,9.48,.3,0],
    [6.245,7.42,1.28,-1],[6.245,8.18,1.28,-1],[6.245,8.93,.45,-1],
    [5.92,6.625,1.16,0],[2.93,6.62,.3,0],[3.92,0,.3,0],
    [1.44,3.69,.3,0],[3.91,3.69,.3,0],[3.89,6.47,.3,2],
  ]) {
    const g=group(p,x,y,z)
    g.rotation.y=r*Math.PI/2
    box(g,m.enamel,0,0,.01,.076,.12,.014,.005)
    if (y>1 && x<2) rockers[roomAt(x,z).id]=box(g,m.enamel,0,0,.022,.035,.049,.013,.003)
    else for (const dir of [-1,0,1])
      cylinder(g,m.iron,dir*.01,dir?0:.005,.018,.002,.003).rotation.x=Math.PI/2
  }
  return rockers
}

export function apartment(scene,m) {
  const root=group(scene)
  const floor=floorSurface(root,m)
  const portals=[]
  for (const wall of walls) wallParts(root,m,wall,portals)
  box(root,m.tile,.002,1.35,1.25,.005,2.7,2.5)
  box(root,m.tile,.002,1.35,7.075,.005,2.7,.91)
  const lid = mesh(root,new T.ShapeGeometry(new T.Shape(outline.map(([x,z])=>new T.Vector2(x,z)))),m.ceiling,0,height,0)
  lid.rotation.x=Math.PI/2
  const showerWires=fixtures(root,m)
  const rockers=outlets(root,m)
  const lamps=[]
  for (const [x,z] of [[2.78,10.84],[4.24,7.94],[.5,4.94],[2.79,1.82],[2.71,5.04],[.6,1.29]]) {
    cylinder(root,m.enamel,x,2.684,z,.065,.032,.056)
    cylinder(root,m.enamel,x,2.644,z,.035,.049,.026)
    const bulb=mesh(root,new T.SphereGeometry(.046,18,12),m.bulb.clone(),x,2.59,z)
    bulb.castShadow=false
    const lamp=new T.PointLight(0xffdfb3,0,4.2,1.8)
    lamp.position.set(x,2.47,z)
    lamp.userData.diffuser=[.14,.14]
    root.add(lamp)
    const room=roomAt(x,z).id
    lamps.push({lamp,bulb,room,rocker:rockers[room]})
  }
  return {root,floor,portals,lamps,showerWires,originalKitchen:root.getObjectByName('bancada-e-tanque'),
    door:root.getObjectByName('porta-do-apartamento'),floorShade:contactMap()}
}
