import * as T from 'three'
import { bounds, center, level, height, sections, walls } from './plan.js'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from './materials.js'
import { windowFrame } from './interior.js'
import { streetTrees } from './streetTrees.js'
import { facadePaint, front, useDrawing } from './front.js'
import { parkedCars } from './streetCars.js'
import { entrance, stairwell } from './staircase.js'
import { stairs } from './path.js'
import { driveway, houseNumber, streetGate } from './gate.js'

// Os dois blocos deixam livre a caixa da escada, da laje ao teto.
function wing(p,material,y,h,inset=0) {
  const cut=stairs.back
  box(p,material,2.125-inset/2,y,(cut-.15+inset)/2,4.45-inset,h,cut+.15-inset)
  box(p,material,2.775-inset/2,y,(cut+12.38-inset)/2,3.15-inset,h,12.38-cut-inset)
}

// Corte AA: desnível entre pisos de 2,85 m e lajes de 15 cm.
// Somente os volumes externos das demais unidades são construídos.
function shell(p,m,y,side) {
  const a=group(p,side<0?2*center:0,y,0)
  a.scale.x=side
  wing(a,m.paint,height/2,height,.15)
  box(a,m.trim,5.3,height/2,7.975,2.2,height,3.01-.30)
  for (const wall of walls) {
    const {outside,opening:o,axis,base}=wall
    if (!outside) continue
    if (base===6.25) continue
    for(const [start,end,low,high] of sections(wall)) {
      const [x,z,r,b]=bounds(wall,start,end)
      box(a,x>=4.35?m.trim:m.paint,(x+r)/2,(low+high)/2,(z+b)/2,r-x,high-low,b-z)
    }
    if (!o) continue
    const line=base+.075
    const frame=group(a,axis==='x'?o.at:line,o.sill+o.h/2,axis==='x'?line:o.at)
    frame.rotation.y=axis==='z'?Math.PI/2:outside<0?Math.PI:0
    windowFrame(frame,m,o.w,o.h,false)
  }
  box(a,m.paint,-.05,height/2,-.075,.1,height,.15)
  box(a,m.paint,4.275,height/2,6.545,.15,height,.15)
  box(a,m.paint,4.275,height/2,9.405,.15,height,.15)
  if (y===level.lower) {
    const g=group(a,4.37,1.05,11)
    g.rotation.y=Math.PI/2
    windowFrame(g,m,1.4,2.1,false)
  }
}

function slab(root,m,y) {
  for (const sign of [-1,1]) {
    const side=group(root,sign<0?2*center:0)
    side.scale.x=sign
    // Reserva de contrapiso para os dois rebaixos do banheiro.
    const gap=y===0 && sign>0?.045:0
    wing(side,m.paint,y-(.15+gap)/2,.15-gap)
    box(side,m.trim,5.375,y-(.15+gap)/2,7.975,2.05,.15-gap,3.01)
    if (gap) {
      box(side,m.paint,2.775,y-gap/2,12.305,3.15,gap,.15)
      box(side,m.paint,4.275,y-gap/2,6.115,.15,gap,12.53)
      box(side,m.paint,2.05,y-gap/2,-.075,4.3,gap,.15)
    }
  }
}

function roof(parent,m) {
  const {pitch,eave,overhang}=front
  const angle=Math.atan(pitch)
  const ridge=eave+4.45*pitch
  const run=(4.45+overhang)/Math.cos(angle)
  const tile=m.roof
  const wood=surface(0x775039,{roughness:.87})
  // As abas recuadas cobrem as cozinhas sem reduzir o pé-direito.
  const wingSlope=(eave-2.73)/2.05
  const gable = new T.Shape()
  gable.moveTo(-4.45,2.85)
  gable.lineTo(-4.45,ridge-4.45*pitch)
  gable.lineTo(0,ridge)
  gable.lineTo(4.45,ridge-4.45*pitch)
  gable.lineTo(4.45,2.85)
  gable.closePath()
  mesh(parent,new T.ExtrudeGeometry(gable,{depth:12.53,bevelEnabled:false}),m.paint,center,0,-.15)
  for (const sign of [-1,1]) {
    const edge=group(parent,center,0,6.47)
    edge.scale.x=sign
    const end=new T.Shape()
    end.moveTo(4.45,2.704)
    end.lineTo(4.45,ridge-4.45*pitch)
    end.lineTo(6.5,2.73)
    end.lineTo(6.5,2.704)
    end.closePath()
    mesh(edge,new T.ExtrudeGeometry(end,{depth:3.01,bevelEnabled:false}),m.trim)
    const side=group(parent,center)
    side.scale.x=sign
    const sheets=group(side,0,ridge)
    sheets.rotation.z=-angle
    box(sheets,wood,run/2,.012,6.115,run,.054,13.43)
    box(sheets,tile,run/2,.063,6.115,run+.02,.052,13.51)
    const wingRoof=group(side,4.45,eave)
    wingRoof.rotation.z=-Math.atan(wingSlope)
    const span=2.14*Math.hypot(1,wingSlope)
    box(wingRoof,wood,span/2,.012,7.975,span,.054,3.29)
    box(wingRoof,tile,span/2,.064,7.975,span,.052,3.32)
    for(let i=0;i<=71;i++)
      cylinder(sheets,tile,run/2,.082,-.598+i*.189, .035,run+.05).rotation.z=Math.PI/2
    for(let i=0;i<18;i++) box(wingRoof,tile,span/2,.091,6.36+i*.19,span,.03,.054)
    for (const z of [-.45,12.68]) {
      if(!useDrawing && z>0) {
        // Testeira clara contínua sob a telha, inclusive na aba da cozinha.
        box(sheets,m.paint,run/2,-.024,12.842,run,.148,.052)
        box(sheets,m.paint,run/2,-.035,12.595,run,.043,.46)
        box(wingRoof,m.paint,span/2,-.015,9.615,span,.122,.047)
      } else {
        for(let j=.19;j<run;j+=.52) box(sheets,wood,j,-.066,z,.059,.106,.36)
        box(sheets,wood,run/2,-.008,z+(z>0?.125:-.125),run,.085,.044)
      }
    }
    box(sheets,wood,run-.052,-.07,6.115,.096,.112,13.43)
    cylinder(side,m.alu,4.507,(eave+level.yard)/2,.04,.046,eave-level.yard)
  }
  cylinder(parent,tile,center,ridge+.088,6.115,.082,13.57).rotation.x=Math.PI/2
}

function coat(parent,outline,material,z,windows=[],depth=0) {
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  for(const [x,y,{w,h,sill}] of windows) {
    const hole=new T.Path()
    hole.moveTo(x-w/2,y+sill)
    hole.lineTo(x-w/2,y+sill+h)
    hole.lineTo(x+w/2,y+sill+h)
    hole.lineTo(x+w/2,y+sill)
    hole.closePath()
    shape.holes.push(hole)
  }
  const geometry=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape)
  const uv=geometry.attributes.uv
  const scale=material.userData.metres?.[0]??1
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/scale,uv.getY(i)/scale)
  mesh(parent,geometry,material,center,0,z-depth).castShadow=depth>0
}

// Campos de pintura contíguos. Os vãos atravessam a pintura até a
// esquadria e os recuos das cozinhas mantêm a profundidade da planta.
export function frontFinish(parent,m) {
  const half=facadePaint.middle/2
  const base=level.parking+facadePaint.plinth
  const ridge=front.eave+4.45*front.pitch
  const shoulder=ridge-half*front.pitch
  const kitchen=walls.find(w=>w.axis==='x' && w.base===9.33 && w.outside===1)
  const windows=[[0,0,front.stair]]
  for(const s of [-1,1]) {
    for(const y of [0,level.street]) windows.push([s*(front.living.x-center),y,front.living])
    coat(parent,[
      [s*1.3,level.parking],[s*4.45,level.parking],[s*4.45,front.eave],
      [s*half,shoulder],[s*half,base],[s*1.3,base],
    ],m.graphite,12.384)
    const cutouts=[0,level.street,level.lower].map(y=>[s*(kitchen.opening.at-center),y,kitchen.opening])
    coat(parent,[
      [s*4.45,level.yard],[s*6.5,level.yard],[s*6.5,2.73],[s*4.45,front.eave],
    ],m.graphite,9.486,cutouts)
  }
  const lintel=level.street+2.126
  coat(parent,[
    [-half,base],[-1.3,base],[-1.3,lintel],[1.3,lintel],[1.3,base],
    [half,base],[half,shoulder],[0,ridge],[-half,shoulder],
  ],m.ivory,12.384,windows)
}

// Estudo exterior da perspectiva comercial: três fileiras de janelas no
// mesmo plano. Não altera a implantação nem entra nas colisões do passeio.
export function projectElevation(parent,m) {
  const half=facadePaint.middle/2
  const pitch=.19, eave=6.02, ridge=eave+6.5*pitch
  const shoulder=ridge-half*pitch
  const panel={w:1.14,h:1.02,sill:1.04}
  const middle=[], ends=[]
  const shape=new T.Shape([
    [-6.5,level.parking],[6.5,level.parking],[6.5,eave],[0,ridge],[-6.5,eave],
  ].map(([x,y])=>new T.Vector2(x,y)))
  const body=new T.ExtrudeGeometry(shape,{depth:12.38,bevelEnabled:false})
  mesh(parent,body,m.paint,center,0,-.15)
  for(const side of [-1,1]) {
    const roof=group(parent,center,ridge,6.115)
    roof.rotation.z=-side*Math.atan(pitch)
    const length=6.72*Math.hypot(1,pitch)
    box(roof,m.paint,side*length/2,-.028,0,length,.15,13.45)
    box(roof,m.roof,side*length/2,.081,0,length+.04,.071,13.55)
    for(const y of [level.street,0,-level.street]) for(const offset of [2.6,5.18]) {
      const x=side*offset
      const frame=group(parent,center+x,y+panel.sill+panel.h/2,12.313)
      windowFrame(frame,m,panel.w,panel.h,false)
      for(const s of [-1,1]) box(frame,m.alu,s*panel.w/4,0,.033,.012,panel.h-.056,.018)
      box(frame,m.alu,0,0,.048,.054,.083,.025)
      const openings=offset<half && y>=0?middle:ends
      openings.push([x,y,panel])
    }
  }
  coat(parent,[
    [-half,0],[half,0],[half,shoulder],[0,ridge],[-half,shoulder],
  ],m.ivory,12.38,middle,.15)
  const lintel=level.street+2.126
  coat(parent,[
    [-6.5,level.parking],[-1.3,level.parking],[-1.3,lintel],[1.3,lintel],
    [1.3,level.parking],[6.5,level.parking],[6.5,eave],[half,shoulder],
    [half,0],[-half,0],[-half,shoulder],[-6.5,eave],
  ],m.graphite,12.38,ends,.15)
  box(parent,m.iron,center,level.street+1.05,12.25,2.6,2.1,.025)
}

function facade(lower,top,m) {
  for (const s of [-1,1]) shell(lower,m,level.lower,s)
  for (const s of [-1,1]) shell(lower,m,level.street,s)
  shell(top,m,0,-1)
  for (const y of [level.street,0]) slab(lower,m,y)
  box(top,m.paint,center,2.778,6.115,8.9,.144,12.53)
  for(const z of [-.075,12.305]) box(top,m.paint,center,2.703,z,8.9,.006,.15)
  for(const x of [-4.475,4.275]) {
    box(top,m.paint,x,2.703,3.31,.15,.006,6.62)
    box(top,m.paint,x,2.703,10.78,.15,.006,2.9)
  }
  roof(top,m)
  if(!useDrawing) frontFinish(top,m)
  // Revestimento da faixa lateral, com recorte para a janela da cozinha.
  for (const wall of walls.filter(w=>w.axis==='x' && w.from===4.35)) {
    if (!useDrawing && wall.outside===1) continue // já pintada em frontFinish
    const o=wall.opening
    const z=wall.base+(wall.outside===1?.152:-.002)
    for (const [a,b,low,high] of [
      [4.35,o.at-o.w/2,0,height],[o.at+o.w/2,6.4,0,height],
      [o.at-o.w/2,o.at+o.w/2,0,o.sill],[o.at-o.w/2,o.at+o.w/2,o.sill+o.h,height],
    ]) if (b>a) box(top,m.trim,(a+b)/2,(high+low)/2,z,b-a,high-low,.004)
  }
  box(top,m.trim,6.402,1.35,7.975,.004,2.7,3.01)
}

function grounds(p,m,structure) {
  const { parking:y,yard }=level
  box(p,m.concrete,center,yard-.11,5.4,13,.22,14.1)
  box(p,m.base,center,y-1.5,17.865,13,3,10.97)
  box(p,m.concrete,center,y-.061,17.865,12.99,.125,10.97)
  box(p,m.paving,center,y-.016,17.865,12.69,.042,10.97)
  // Retaining walls rise towards the road. The basement patio stays level.
  for (const s of [-1,1]) {
    const x=center+s*6.424
    box(p,m.trim,x,yard+1.1,2.41,.15,2.2,8.12)
    box(p,m.trim,x,yard+2.525,10.93,.15,5.05,2.9)
    const perimeter=useDrawing?m.paint:s<0?m.graphite:m.ivory
    const cap=useDrawing?m.roof:m.base
    box(p,perimeter,x,y+1.1,17.865,.15,2.2,10.97)
    box(p,cap,x,y+2.207,17.865,.19,.044,10.98)
    // O muro de arrimo fecha o recuo da cozinha apenas no terreno em declive.
    box(structure,useDrawing?m.paint:m.graphite,center+s*5.475,yard+2.525,12.3,2.05,5.05,.16)
    box(structure,cap,center+s*5.475,y+2.207,12.3,2.05,.044,.21)
    for(let j=0;j<53;j++) box(p,cap,x,y+2.235,12.45+j*.206,.205,.045,.042)
    for (const z of [14.12,18.04,21.94]) {
      box(p,m.iron,x-s*.114,y+1.56,z,.09,.21,.132,.008)
      for (const dy of [-1,1]) box(p,m.lamp,x-s*.115,y+1.56+dy*.102,z,.091,.016,.116)
    }
  }
  // A iluminação das arandelas é projetada nas faces internas do muro.
  // O feixe se alarga com a distância à luminária.
  const beam=new T.MeshBasicMaterial({
    map:canvasMap((c,size)=>{
      const data=c.createImageData(size,size)
      for (let row=0;row<size;row++) for(let col=0;col<size;col++) {
        const v=row/size, u=col/size-.5
        const light=Math.exp(-3.6*v-1.9*(u/(.056+v*.44))**2)*(1-v*v)
        data.data.set([255,211,149,255*light],(row*size+col)*4)
      }
      c.putImageData(data,0,0)
    }),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,
  })
  for(const s of [-1,1]) for(const z of [14.12,18.04,21.94]) {
    const x=center+s*6.345
    plane(p,beam,x,y+.73,z,1.56,1.46,-s*Math.PI/2)
    plane(p,beam,x,y+1.93,z,.69,.54,-s*Math.PI/2).rotateZ(Math.PI)
    const pool=plane(p,beam,center+s*5.66,y+.012,z,1.62,1.36,0,-Math.PI/2)
    pool.rotateZ(-s*Math.PI/2)
  }
  box(p,m.trim,center,yard+1.1,-1.575,13,2.2,.15)
  box(p,m.trim,center,yard+1.1,-.84,.13,2.2,1.42)
  for(let i=0;i<6;i++) {
    const z=18.97+i*.36
    box(p,m.trim,-6.397,y+1.57,z,.11,.404,.295,.014)
    box(p,m.enamel,-6.337,y+1.57,z,.015,.376,.27,.006)
    box(p,m.rubber,-6.327,y+1.64,z,.009,.112,.153)
    box(p,m.alu,-6.32,y+1.641,z,.007,.052,.088)
  }
  const stripe=surface(0xf2cb66)
  for (let i=0;i<=4;i++) box(p,stripe,-4.15,y+.011,12.54+i*2.3,4.5,.008,.045)
  for (const x of [3.84,6.14]) box(p,stripe,x,y+.008,14.74,.042,.007,4.5)
  box(p,stripe,4.99,y+.009,17,2.34,.007,.044)
  const gate=streetGate(p,{...m,houseNumber:houseNumber()})
  driveway(p,m)
  for(const s of [-1,1]) {
    box(p,m.concrete,0,y-.293,30+s*4,132,.1,.3)
  }
  box(p,m.road,0,y-.35,30,132,.212,8.3)
  box(p,m.concrete,0,y-.204,35.35,132,.21,2.5)
  if(useDrawing) parkedCars(p,{group,surface,canvasMap,plane},y+.004,m.shade)
  return {gate,beam}
}

function streetDetails(p,m) {
  const ground=-3.1
  const light=group(p,-10.05,ground,25.27)
  cylinder(light,m.concrete,0,4.56,0,.072,9.12,.141)
  cylinder(light,m.steel,0,6.77,1.05,.034,2.18).rotation.x=1.34
  box(light,m.alu,0,6.97,2.27,.34,.105,.63,.043)
  box(light,m.lamp,0,6.91,2.27,.255,.02,.48,.009)
  for(const dy of [0,.38,.76]) {
    cylinder(light,m.iron,0,8+dy,0,.105,.074)
    const line=new T.CatmullRomCurve3([-36,-18,0,18,36,54].map((x,i)=>new T.Vector3(x,8+dy-(i%2)*.73,0)))
    mesh(light,new T.TubeGeometry(line,60,.011,5),m.iron)
  }
  // Muros, recuos e garagens da vizinhança, apenas para referência de escala.
  for(const [z,start,count] of [[36.76,-32,8],[23.25,6.4,4],[23.25,-38.6,4]]) {
    for(let i=0;i<count;i++) {
      const x=start+4+i*8,h=1.78+.15*(i%3)
      const paint=[m.paint,m.trim,m.base][i%3]
      box(p,paint,x,ground+h/2-.1,z,8,h+.2,.16)
      box(p,m.sill,x,ground+h+.022,z,8,.04,.212)
      const face=z<30?1:-1
      const door=group(p,x-1.2,ground,z+face*.09)
      door.rotation.y=face===1?0:Math.PI
      box(door,m.iron,0,1,0,3.64,2,.05)
      for(let k=0;k<17;k++) box(door,m.base,0,.09+k*.114,.032,3.53,.092,.023)
      for(const sign of [-1,1]) box(door,m.trim,sign*1.9,1.02,0,.16,2.14,.22)
      box(door,m.paint,0,2.1,0,4.02,.13,.45)
    }
  }
}

// Volumes ilustrativos fora dos limites do lote, para dar profundidade às vistas.
function surroundings(p,m) {
  const tree=streetTrees({texture:m.texture,group,surface})
  const grass=m.grass
  const colors=[0xe3dcd0,0xbdb9b4,0xeadbbf,0xe1e5e0].map(v=>surface(v))
  const roofColor=surface(0x974830)
  box(p,grass,0,-6.19,0,200,.28,190)
  for (const side of [-1,1]) {
    box(p,grass,center+side*35,-4.59,9.85,57,2.8,27)
    for (const z of [3,11,17]) tree(p,side*(z===3?10:14),z,6.9+side, false).position.y=-3.24
    tree(p,side*9.95,19.81,6.35,side<0).position.y=-3.19
  }
  streetDetails(p,m)
  box(p,grass,0,-4.62,53,133,2.86,33)
  for (const x of [-12,-7,9,16]) tree(p,x,36.45,7.7,x===9).position.y=-3.15
  for (let row=0; row<3; row++) for (let i=-7; i<=7; i++) {
    const n=(i+8)*17+row*9
    const x=i*8+row*2
    const z=row===0?-12:row===1?43:7
    if(row===2 && Math.abs(x)<18) continue
    const top=(row===0?-2:-.9)+(n%4)*1.09
    box(p,colors[n%4],x,(top-6)/2,z,6.7,top+6,8)
    const front=row===1?-1:1
    box(p,colors[n%4],x,top+.06,z,6.94,.19,8.3)
    if (n%3!==1) for(const s of [-1,1]) {
      box(p,roofColor,x+s*1.79,top+.48,z,3.69,.125,8.76).rotation.z=-s*.22
      box(p,colors[n%4],x+s*.81,top+.18,z,1.62,.58,7.99)
    }
    for (const s of [-1,1]) {
      const wx=x+1.71*s
      box(p,m.trim,wx,top-1.37,z+front*4.01,1.61,1.17,.085)
      box(p,m.outsideGlass,wx,top-1.37,z+front*4.06,1.48,1.04,.048)
      box(p,m.alu,wx,top-1.37,z+front*4.09,.047,1.04,.03)
      box(p,m.sill,wx,top-1.94,z+front*4.05,1.72,.048,.28)
    }
    if (row===0 && i%2) tree(p,x,-6,7,false).position.y=-6.06
  }
}

export function building(scene,m) {
  const lower=group(scene), upper=group(scene)
  const structure=group(lower)
  facade(structure,upper,m)
  const {gate,beam}=grounds(lower,m,structure)
  const panels=entrance(lower,m)
  const lamps=stairwell(structure,m)
  const context=group(scene)
  surroundings(context,m)
  return {lower,upper,structure,context,gate,panels,lamps,beam}
}
