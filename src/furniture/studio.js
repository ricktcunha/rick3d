import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { cushion, disk, oval, print, ring, shade, sheet, tube } from './parts.js'
import { controller } from './gaming.js'
import { tag, part } from './product.js'

export function computer(p,m) {
  const top=group(p,0,.765,0)
  let g=part(top,'monitor')
  box(g,m.black,0,.007,-.17,.255,.013,.178,.005)
  box(g,m.iron,0,.257,-.208,.05,.5,.048,.005)
  box(g,m.black,0,.472,-.163,.699,.405,.043,.007)
  plane(g,m.display.clone(),0,.478,-.14,.676,.38).name='monitor'
  box(g,m.led,.315,.28,-.14,.009,.002,.003)
  // Suporte e notebook abaixo do monitor.
  tag(box(top,m.dark,0,.004,.103,.763,.006,.369,.003),'mousepad')
  g=part(top,'laptop')
  shade(g,m,0,.081,.49,.329,.008)
  box(g,m.iron,0,.018,.08,.36,.019,.234,.008)
  box(g,m.black,0,.028,.033,.333,.002,.117,.001)
  for(let i=0;i<6;i++)for(let j=0;j<15;j++) {
    if(i===5 && j>4 && j<10 && j!==7)continue
    box(g,m.ink,(j-7)*.022,.03,-.014+i*.019,i===5&&j===7?.106:.019,.004,.016)
  }
  box(g,m.graphite,0,.028,.141,.129,.002,.072)
  box(g,m.black,0,.029,-.033,.281,.009,.011,.004)
  const lid=group(g,0,.026,-.032)
  lid.rotation.x=-.225
  box(lid,m.black,0,.111,0,.362,.223,.01,.005)
  plane(lid,m.display.clone(),0,.111,.0056,.342,.199).name='macbook'
  g=part(top,'mouse')
  shade(g,m,.271,.104,.115,.18,.008)
  oval(g,m.black,.271,.026,.104,.069,.045,.114)
  cylinder(g,m.rubber,.271,.046,.087,.006,.006).rotation.z=Math.PI/2
  box(g,m.led,.271,.045,.075,.005,.003,.017)
  // Braço de mola, articulações e microfone com espuma.
  g=part(top,'arm')
  for(const y of [0,.028]) {
    tube(g,m.iron,.009,[.697,.047+y,-.176],[.753,.398+y,-.146])
    tube(g,m.black,.009,[.753,.398+y,-.146],[.473,.252+y,.234])
  }
  for(const [x,y,z] of [[.697,.054,-.176],[.753,.411,-.146],[.473,.27,.234]])
    disk(g,m.black,x,y,z,.025,.038)
  tube(g,m.rubber,.004,[.702,.006,-.225],[.706,.373,-.174],[.649,.348,.018],[.467,.273,.193])
  const mic=part(g,'mic',.44,.214,.218)
  mic.rotation.z=-.35
  cylinder(mic,m.black,0,0,0,.03,.153)
  oval(mic,m.dark,0,.071,0,.082,.094,.082)
  ring(mic,m.iron,0,.014,0,.05,.005).rotation.x=Math.PI/2
  tube(g,m.black,.008,[.476,.268,.233],[.498,.225,.225],[.477,.217,.217])
  for(const s of [-1,1])tube(mic,m.rubber,.003,[s*.047,.014,0],[s*.026,-.031,.016],[s*.025,.035,0])
  tube(g,m.ink,.004,[.442,.141,.214],[.48,.116,.21],[.502,.246,.222],[.596,.312,.062],[.742,.405,-.151])
  // Itens pequenos do tampo, telefone e cabo com conector.
  g=part(top,'personal')
  box(g,m.black,-.514,.011,.125,.095,.022,.158,.008)
  box(g,m.enamel,-.514,.038,.125,.054,.032,.118,.004)
  disk(g,m.rubber,-.515,.038,.185,.006,.003)
  box(g,m.ink,-.393,.009,-.016,.046,.017,.085,.006)
  box(g,m.red,-.394,.009,-.068,.023,.008,.023)
  g=part(top,'speakers')
  for(const s of [-1,1]){
    const x=.307*s
    shade(g,m,x,-.229,.18,.147)
    oval(g,m.black,x,.063,-.229,.115,.124,.115)
    disk(g,m.dark,x,.064,-.184,.044,.026)
    ring(g,m.iron,x,.064,-.17,.042,.0025)
    tube(g,m.ink,.003,[x,.026,-.28],[x,.01,-.304],[x*.38,.01,-.302],[x*.24,-.143,-.31])
  }
  g=part(top,'phones')
  shade(g,m,.517,-.054,.327,.365)
  shade(g,m,-.514,.125,.182,.24)
  const headset=group(g,.513,.059,.023)
  headset.rotation.y=-.37
  tube(headset,m.red,.016,[-.088,0,0],[-.094,0,-.112],[0,0,-.18],[.094,0,-.112],[.088,0,0])
  tube(headset,m.ink,.012,[-.094,0,-.065],[-.094,0,-.132],[0,0,-.197],[.094,0,-.132],[.094,0,-.065])
  for(const s of [-1,1]) {
    cylinder(headset,m.black,.08*s,0,.004,.051,.044).rotation.z=Math.PI/2
    ring(headset,m.dark,.048*s,0,.004,.037,.016).rotation.y=Math.PI/2
    oval(headset,m.ink,.101*s,0,.004,.028,.094,.086)
    ring(headset,m.iron,.111*s,0,.004,.029,.003).rotation.y=Math.PI/2
    tube(headset,m.black,.006,[.089*s,0,-.081],[.114*s,0,-.042],[.108*s,0,.008])
  }
  tube(g,m.enamel,.003,[-.58,.013,.13],[-.674,.018,.115],[-.625,.009,-.173],[-.436,.008,-.301])
}
export function desk(p,m,{w,d},empty=false) {
  shade(p,m,0,0,2.11,.985)
  box(p,m.cross,0,.749,0,w,.032,d,.005)
  for(const s of [-1,1]) {
    for(const z of [-.27,.27]) for(const x of [.461,.72])box(p,m.black,x*s,.373,z,.029,.73,.029)
    for(const y of [.046,.415])box(p,m.black,s*.589,y,0,.288,.024,.574)
  }
  box(p,m.black,0,.667,-.251,1.43,.084,.039)
  box(p,m.iron,0,.61,-.264,.826,.024,.081,.008)
  for(let i=0;i<3;i++)tube(p,m.ink,.004,[-.19+i*.028,.76,-.319],[-.14,.64+i*.008,-.297],
    [.326,.632+i*.008,-.251],[.521,.58,-.25],[.602,.513,-.184])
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
  if(!empty) computer(p,m)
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
  cushion(p,m.dark,0,.465,.018,.518,.078,.493,.31)
  tube(p,m.black,.009,[.06,.398,0],[.199,.398,.026],[.264,.376,.067])
  oval(p,m.rubber,.269,.376,.067,.062,.022,.031)
  for(const s of [-1,1]) {
    tube(p,m.black,.019,[.15*s,.406,0],[.246*s,.423,0],[.272*s,.464,.013],[.279*s,.558,.014])
    cylinder(p,m.chrome,.279*s,.559,.014,.018,.124)
    cylinder(p,m.black,.279*s,.623,.014,.023,.081)
    cylinder(p,m.iron,.298*s,.535,.014,.014,.017).rotation.z=Math.PI/2
    box(p,m.black,.279*s,.664,.036,.061,.032,.19,.014)
    box(p,m.rubber,.279*s,.686,.041,.092,.034,.274,.016)
    tube(p,m.chrome,.015,[.061*s,.41,-.214],[.079*s,.529,-.258],[.145*s,.735,-.305],
      [.208*s,.916,-.324],[.185*s,.96,-.319],[.118*s,.974,-.315],[0,.974,-.308])
    tube(p,m.black,.012,[s*.148,.966,-.314],[s*.151,.965,-.251])
    disk(p,m.chrome,s*.151,.966,-.302,.017,.017)
  }
  const net=canvasMap((c,n)=>{
    c.fillStyle='#262930'
    for(let i=0;i<n;i+=6) {c.fillRect(i,0,2,n);c.fillRect(0,i,n,2)}
  },512)
  const back=surface(0xffffff,{map:net,alphaTest:.18,transparent:true,side:T.DoubleSide})
  const spine=(u,v)=>{
    const a=u*2-1,lumbar=Math.exp(-((v-.33)**2)/.053)
    const width=.207-.031*lumbar+.021*Math.sin(Math.PI*v)-.032*v**14
    return [a*width,.533+.479*v-.032*a**6*(2*v-1),-.231+.074*lumbar-.053*v+.049*a*a]
  }
  sheet(p,back,42,46,spine)
  for(const edge of [0,1]){
    tube(p,m.black,.016,...Array.from({length:13},(_,i)=>spine(edge,i/12)))
    tube(p,m.black,.014,...Array.from({length:13},(_,i)=>spine(i/12,edge)))
  }
  box(p,m.black,0,.638,-.228,.294,.074,.036,.016)
  for(const s of [-1,1]) {
    tube(p,m.iron,.011,[s*.043,.963,-.304],[s*.043,1.086,-.298],[s*.043,1.13,-.246])
    disk(p,m.chrome,s*.043,1.114,-.284,.011,.009)
  }
  const head=(u,v)=>{
    const a=2*u-1,b=2*v-1
    return [a*(.145-.013*b**4),1.133+b*(.072-.022*a**4),-.24+.059*a*a+.015*b*b-.028*b]
  }
  sheet(p,m.cloth,40,16,head)
  const shell=m.black.clone()
  shell.side=T.DoubleSide
  sheet(p,shell,40,16,(u,v)=>{const [x,y,z]=head(u,v);return [x,y,z-.018]})
  for(const edge of [0,1])for(const along of [true,false])
    tube(p,m.black,.011,...Array.from({length:13},(_,i)=>{
      const [x,y,z]=along?head(edge,i/12):head(i/12,edge)
      return [x,y,z-.008]
    }))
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
  box(p,m.steel,w*.22,h*.333,.103,.009,.027,.005,.002).rotation.z=-.35
  tube(p,m.black,.007,[w*.31,h*.37,0],[w*.39,h*.417,.012],[w*.356,h*.479,.009],[w*.225,h*.515,0])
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
