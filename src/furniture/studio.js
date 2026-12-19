import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { cushion, disk, oval, print, ring, shade, tube } from './parts.js'
import { controller } from './gaming.js'

function computer(p,m) {
  const g=group(p,0,.765,0)
  box(g,m.black,0,.007,-.17,.255,.013,.178,.005)
  box(g,m.iron,0,.257,-.208,.05,.5,.048,.005)
  box(g,m.black,0,.478,-.163,.651,.374,.051,.009)
  // A foto mostra o passeio no monitor e o editor no notebook.
  plane(g,m.display,0,.482,-.136,.623,.348)
  box(g,m.led,.288,.302,-.137,.009,.002,.003)
  // Suporte e notebook abaixo do monitor.
  box(g,m.dark,0,.004,.103,.763,.006,.369,.003)
  box(g,m.steel,0,.023,.08,.36,.024,.234,.009)
  for(let i=0;i<6;i++)for(let j=0;j<15;j++)
    box(g,m.ink,(j-7)*.022,.037,-.015+i*.02,.019,.004,.016)
  box(g,m.alu,0,.035,.141,.119,.002,.062)
  const lid=group(g,0,.026,-.032)
  lid.rotation.x=-.225
  box(lid,m.black,0,.111,0,.362,.223,.01,.005)
  const screen=canvasMap((c,n)=>{
    c.fillStyle='#171c2c'; c.fillRect(0,0,n,n)
    c.fillStyle='#383e56'; c.fillRect(0,0,n,16); c.fillRect(0,18,60,n)
    for(let i=0;i<25;i++) {
      c.fillStyle=['#e7b691','#71b0a8','#fff0d1','#e28caf'][i%4]
      c.fillRect(69+(i%3)*8,27+i*9,41+i*27%105,3)
      c.fillStyle='#8d9fb0'; c.fillRect(6,27+i*9,16+i%4*7,3)
    }
  })
  plane(lid,new T.MeshBasicMaterial({map:screen}),0,.111,.0056,.342,.199)
  oval(g,m.black,.271,.024,.104,.069,.045,.114)
  box(g,m.led,.271,.045,.075,.005,.003,.017)
  // Braço de mola, articulações e microfone com espuma.
  for(const y of [0,.028]) {
    tube(g,m.iron,.009,[.697,.047+y,-.176],[.753,.398+y,-.146])
    tube(g,m.black,.009,[.753,.398+y,-.146],[.473,.252+y,.234])
  }
  for(const [x,y,z] of [[.697,.054,-.176],[.753,.411,-.146],[.473,.27,.234]])
    disk(g,m.black,x,y,z,.025,.038)
  tube(g,m.rubber,.004,[.702,.006,-.225],[.706,.373,-.174],[.649,.348,.018],[.467,.273,.193])
  const mic=group(g,.44,.214,.218)
  mic.rotation.z=-.35
  cylinder(mic,m.black,0,0,0,.03,.153)
  oval(mic,m.dark,0,.071,0,.082,.094,.082)
  ring(mic,m.iron,0,.014,0,.05,.005).rotation.x=Math.PI/2
  // Itens pequenos do tampo, telefone e cabo com conector.
  box(g,m.black,-.514,.011,.125,.095,.022,.158,.008)
  box(g,m.enamel,-.514,.038,.125,.054,.032,.118,.004)
  disk(g,m.rubber,-.515,.038,.185,.006,.003)
  box(g,m.ink,-.393,.009,-.016,.046,.017,.085,.006)
  box(g,m.red,-.394,.009,-.068,.023,.008,.023)
  for(const s of [-1,1])oval(g,m.dark,.294*s,.063,-.229,.115,.124,.115)
  const headset=group(g,.505,.051,.005)
  headset.rotation.y=-.37
  tube(headset,m.red,.016,[-.088,0,0],[-.094,0,-.112],[0,0,-.18],[.094,0,-.112],[.088,0,0])
  for(const s of [-1,1]) {
    cylinder(headset,m.black,.08*s,0,.004,.047,.048).rotation.z=Math.PI/2
    ring(headset,m.dark,.053*s,0,.004,.033,.014).rotation.y=Math.PI/2
  }
  tube(g,m.enamel,.003,[-.58,.013,.13],[-.674,.018,.115],[-.625,.009,-.173],[-.436,.008,-.301])
}
export function desk(p,m,{w,d}) {
  shade(p,m,0,0,2.11,.985)
  box(p,m.ash,0,.749,0,w,.032,d,.005)
  for(const s of [-1,1]) {
    for(const z of [-.27,.27]) for(const x of [.461,.72])box(p,m.black,x*s,.373,z,.029,.73,.029)
    for(const y of [.046,.415])box(p,m.black,s*.589,y,0,.288,.024,.574)
  }
  box(p,m.black,0,.667,-.251,1.43,.084,.039)
  box(p,m.ink,0,.688,.157,.895,.081,.25,.004)
  box(p,m.slate,0,.683,.285,.234,.016,.015)
  box(p,m.black,.591,.235,0,.207,.335,.446,.014)
  for(const y of [.167,.318]) {
    disk(p,m.iron,.591,y,.224,.067,.005)
    ring(p,m.black,.591,y,.228,.054,.004)
  }
  box(p,m.ink,.591,.494,0,.221,.122,.361,.006)
  for(const s of [-1,1])disk(p,s>0?m.signal:m.led,.591+s*.051,.51,.183,.007,.007)
  for(let i=0;i<5;i++)box(p,i%2?m.cream:m.slate,-.591,.074+i*.024,.073,.211,.024,.289)
  box(p,m.dark,-.591,.539,0,.209,.211,.361,.018)
  computer(p,m)
  print(p,m.cards,-.329,1.721,-.338,.492,.138,4)
  const mount=group(p,.17,1.702,-.332)
  box(mount,m.black,0,.017,0,.068,.208,.018,.006)
  for(const y of [-.025,.098]) {
    box(mount,m.ink,0,y,.03,.068,.014,.066,.004)
    box(mount,m.black,0,y+.008,.062,.068,.023,.012,.003)
  }
  const ps=group(mount,0,.008,.041)
  ps.rotation.x=-.19
  controller(ps,m,true)
  const rest=group(p,.031,.071,-.057)
  rest.rotation.x=.23
  box(rest,m.ink,0,0,0,.397,.045,.319,.01)
  for(let i=-6;i<=6;i++)box(rest,m.rubber,0,.024,i*.023,.388,.009,.009)
}

export function exerciseBar(p,m) {
  const bar=group(p,1.075,1.997,5.97)
  disk(bar,m.chrome,0,0,0,.014,.74)
  for(const s of [-1,1]) {
    disk(bar,m.ink,0,0,.358*s,.027,.024)
    disk(bar,m.black,0,0,.198*s,.018,.153)
  }
  // Faixa recolhida perto do batente, fora do caminho da câmera.
  const band=group(bar,0,0,-.304)
  const green=surface(0x17744b,{roughness:.65,side:T.DoubleSide})
  for(const s of [-1,1]) box(band,green,.022*s,-.421,0,.003,.842,.045)
  for(const y of [0,-.842]) {
    const curve=new T.CylinderGeometry(.022,.022,.045,20,1,true,-Math.PI/2,Math.PI)
    mesh(band,curve,green,0,y,0).rotation.x=y?Math.PI/2:-Math.PI/2
  }
}
export function chair(p,m) {
  shade(p,m,0,0,.974,.969)
  for(let i=0;i<5;i++) {
    const leg=group(p)
    leg.rotation.y=i*Math.PI*2/5
    tube(leg,m.chrome,.017,[0,.128,0],[0,.108,.208],[0,.063,.282])
    for (const x of [-.016,.016])
      cylinder(leg,m.black,x,.033,.283,.031,.021).rotation.z=Math.PI/2
  }
  cylinder(p,m.chrome,0,.239,0,.031,.249)
  cylinder(p,m.black,0,.377,0,.043,.091)
  box(p,m.black,0,.431,0,.501,.071,.46,.034)
  cushion(p,m.dark,0,.47,.018,.518,.087,.493,.29)
  for(const s of [-1,1]) {
    box(p,m.black,.273*s,.554,.014,.035,.208,.056,.014)
    box(p,m.rubber,.273*s,.674,.041,.081,.036,.268,.016)
    tube(p,m.chrome,.017,[.061*s,.41,-.215],[.092*s,.635,-.264],[.209*s,.889,-.281],
      [.214*s,.965,-.282],[.117*s,.994,-.278],[0,.994,-.278])
  }
  const net=canvasMap((c,n)=>{
    c.fillStyle='#262930'
    for(let i=0;i<n;i+=6) {c.fillRect(i,0,3,n);c.fillRect(0,i,n,3)}
  })
  const back=surface(0xffffff,{map:net,alphaTest:.38,side:T.DoubleSide})
  plane(p,back,0,.786,-.224,.429,.462).rotation.x=-.118
  for(const s of [-1,1])box(p,m.black,s*.221,.786,-.225,.034,.483,.034,.016).rotation.x=-.118
  box(p,m.black,0,1.038,-.247,.046,.193,.031)
  box(p,m.black,0,1.124,-.259,.292,.145,.079,.036)
  box(p,m.cloth,0,1.124,-.221,.288,.138,.042,.021)
  box(p,m.black,0,.634,-.258,.323,.077,.045,.018)
  for(const x of [-.086,.086]) {
    box(p,m.iron,x,1.056,-.269,.016,.114,.017)
    disk(p,m.chrome,x,1.117,-.308,.011,.008)
  }
}

function instrument(p,m,h,w,mat) {
  const shape=new T.Shape()
  shape.moveTo(0,0)
  for(const s of [1,-1]) {
    const profile=[[0,0],[.41,.024],[.5,.152],[.39,.294],[.375,.42],[.21,.52],[.189,.598],[.18,.947],[.134,.991],[0,1]]
    const path=s===1?profile:profile.reverse()
    shape.splineThru(path.slice(1).map(([x,y])=>new T.Vector2(x*w*s,y*h)))
  }
  const make=(depth,r)=>new T.ExtrudeGeometry(shape,{depth,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:6})
  mesh(p,make(.102,.014),mat,0,0,-.051)
  mesh(p,make(.007,.017),m.ink,0,0,.023)
  box(p,mat,0,h*.255,.066,w*.74,h*.294,.065,.028)
  box(p,m.black,0,h*.343,.098,w*.691,.012,.007)
  box(p,mat,0,h*.728,.073,w*.315,h*.303,.051,.019)
  for(const s of [-1,1])tube(p,m.black,.012,[s*w*.175,h*.23,.082],[s*w*.262,h*.497,.152],[s*w*.092,h*.688,.083])
}
export function cases(p,m) {
  shade(p,m,0,0,1.23,.83)
  box(p,m.iron,0,.06,0,.76,.026,.037)
  for(const s of [-1,1])box(p,m.black,.293*s,.037,0,.031,.035,.508)
  for(const [x,z,h,w,angle,mat] of [
    [-.221,-.137,1.243,.348,-.11,m.dark],[.203,-.128,1.117,.361,.114,m.cloth],[.012,.131,1.023,.357,-.059,m.dark],
  ]) {
    const g=group(p,x,.058,z)
    g.rotation.set(-.048,angle,-angle*.5)
    instrument(g,m,h,w,mat)
  }
}
export function ball(p,m) {
  shade(p,m,0,0,.322,.322)
  const g=group(p,0,.11,0)
  oval(g,m.enamel,0,0,0,.219,.219,.219)
  const geo=new T.IcosahedronGeometry(.11)
  const points=geo.attributes.position, seen=new Set()
  for(let i=0;i<points.count;i++) {
    const v=new T.Vector3().fromBufferAttribute(points,i)
    const key=v.toArray().join()
    if(seen.has(key))continue
    seen.add(key)
    const badge=group(g,...v.toArray())
    badge.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize())
    for(let j=0;j<5;j++) {
      const petal=group(badge)
      petal.rotation.z=2*Math.PI*j/5
      oval(petal,j%2?m.red:m.black,0,.026,-.004,.025,.051,.004).rotation.x=-.25
    }
  }
  geo.dispose()
}
