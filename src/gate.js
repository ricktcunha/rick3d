import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from './materials.js'
import { center, level } from './plan.js'
import { gateOffset, gatePost, gateSpan, gateZ, sidewalk } from './path.js'

const height=2.04
const fenceZ=sidewalk.start-.085
const thickness=.019

// Perfis de metalon: os montantes ficam entre as travessas, sem passar
// sobre elas. O recorte na grade da direita acomoda os seis hidrômetros.
function grille(p,steel,length,meters=false) {
  const bays=Math.round(length/.139)
  const pitch=(length-.044)/bays
  const first=-length/2+.022
  for(const h of [.068,height-.026]) box(p,steel,0,h,0,length,.052,.055)
  for(const side of [-1,1]) box(p,steel,side*first,(height+.042)/2,0,.044,height-.062,.055)
  for(let i=1;i<bays;i++) {
    const x=first+i*pitch
    const bottom=meters && Math.abs(x-.93)<.785?.87:.094
    const top=height-.052
    box(p,steel,x,(bottom+top)/2,0,thickness,top-bottom,.024)
  }
}

function waterMeters(p,m) {
  const casing=group(p,.93,0,.012)
  const pipe=surface(0xb7b5a6,{metalness:.24,roughness:.59})
  const blue=surface(0x1865ae,{metalness:.08,roughness:.37})
  const brass=surface(0xaa8853,{metalness:.58,roughness:.46})
  box(casing,m.iron,0,.446,-.069,1.57,.88,.031)
  for(const s of [-1,1]) box(casing,m.iron,s*.771,.449,-.012,.033,.894,.146)
  for(const h of [.025,.884]) box(casing,m.iron,0,h,-.012,1.58,.04,.146)
  for(const column of [-1,1]) {
    const x=column*.381
    for(let row=0;row<3;row++) {
      const y=.245+row*.233
      const half=.145+row*.084
      const meter=group(casing,x,y,.002)
      meter.name='hidrômetro'
      for(const s of [-1,1]) {
        const h=y-.046
        cylinder(meter,pipe,s*half,-h/2,0,.012,h)
        cylinder(meter,pipe,s*(half+.05)/2,0,0,.012,half-.05).rotation.z=Math.PI/2
        cylinder(meter,pipe,s*half,0,0,.016,.035)
        cylinder(meter,brass,s*.069,0,0,.021,.042).rotation.z=Math.PI/2
        cylinder(meter,blue,s*.096,0,0,.023,.027).rotation.z=Math.PI/2
        box(meter,blue,s*.096,.021,.007,.012,.049,.019)
      }
      cylinder(meter,blue,0,0,0,.032,.128).rotation.z=Math.PI/2
      cylinder(meter,m.rubber,0,.024,.009,.04,.047).rotation.x=.58
      cylinder(meter,m.enamel,0,.043,.022,.033,.006).rotation.x=.58
      cylinder(meter,blue,0,.069,-.016,.035,.008).rotation.x=1.61
    }
  }
}

function intercom(p,m,x) {
  const panel=group(p,x,1.28,.091)
  box(panel,m.iron,0,0,0,.157,.275,.064,.009)
  for(let i=0;i<6;i++) box(panel,m.steel,0,.098-i*.009,.033,.091,.003,.003)
  for(let i=0;i<6;i++)
    cylinder(panel,m.chrome,-.023+(i%2)*.046,-.015-Math.floor(i/2)*.037,.034,.011,.008).rotation.x=Math.PI/2
  box(panel,m.iron,0,.28,0,.21,.14,.027,.005)
  plane(panel,m.houseNumber,0,.28,.014,.175,.175)
}

export function houseNumber() {
  const map=canvasMap(c=>{
    c.fillStyle='#f5f0e4'
    c.font='bold 145px Arial'
    c.textAlign='center'
    c.fillText('25',128,178)
  })
  return new T.MeshBasicMaterial({map,transparent:true})
}

export function streetGate(parent,m) {
  const fence=group(parent,center,level.parking,fenceZ)
  const steel=m.iron
  const half=gateSpan/2
  for(const side of [-1,1]) {
    box(fence,m.base,side*6.405,1.12,0,.19,2.24,.205)
    box(fence,m.trim,side*6.405,2.245,0,.203,.038,.22)
    const fixed=group(fence,side*gateSpan)
    grille(fixed,steel,gateSpan-gatePost,side>0)
    if(side>0) waterMeters(fixed,m)
  }
  const cap=new T.ConeGeometry(.091,.106,4)
  for(const x of [-3*half,-half-1.02,-half,half,3*half]) {
    box(fence,steel,x,1.201,0,gatePost,2.402,gatePost)
    box(fence,steel,x,2.402,0,.118,.018,.118)
    mesh(fence,cap,m.steel,x,2.464,0).rotation.y=Math.PI/4
  }
  intercom(fence,m,-half)
  const leaves=[]
  for(const sign of [-1,1]) {
    const leaf=group(parent,gateOffset(sign,0),level.parking,gateZ)
    leaf.name=sign<0?'portão esquerdo':'portão direito'
    leaves.push(leaf)
    grille(leaf,steel,half-.006)
    for(const x of [-.85,.85]) {
      cylinder(leaf,m.steel,x,.05,0,.042,.028).rotation.x=Math.PI/2
      box(leaf,steel,x,.078,0,.13,.051,.052)
    }
    box(fence,steel,sign*half,1.96,-.074,.054,.036,.167)
    cylinder(fence,m.rubber,sign*half,1.915,-.175,.02,.062)
  }
  box(parent,m.steel,center,level.parking+.011,gateZ,gateSpan*2,.013,.026)
  return leaves
}

export function driveway(p,m) {
  const y=level.parking
  const {start,end,drop}=sidewalk
  const run=end-start
  const length=Math.hypot(run,drop)
  // O plano superior da calçada liga a soleira ao meio-fio rebaixado.
  const ramp=group(p,center,y-drop/2,(start+end)/2)
  ramp.rotation.x=Math.atan(drop/run)
  box(ramp,m.concrete,0,-.075,0,13,.15,length)
  for(let i=-5;i<=5;i++) box(ramp,m.grout,i*1.15,.0005,0,.006,.001,length)
  box(ramp,m.grout,0,.0005,.28,13,.001,.005)
  box(p,m.concrete,center,y-drop-.035,end-.046,13,.07,.105)
  for(const side of [-1,1]) {
    const x=center+side*38
    box(p,m.paving,x,y-.204,24.535,63,.21,2.37)
    box(p,m.concrete,x,y-.184,25.785,63,.174,.13)
  }
}
