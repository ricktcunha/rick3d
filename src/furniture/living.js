import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { cushion, disk, feet, oval, pillow, print, reflection, shade, sheet, tube } from './parts.js'
import { entertainment } from './gaming.js'

export function rug(p,m,{w,d}) {
  const geo=new T.PlaneGeometry(w,d,85,120)
  const v=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<v.count;i++) {
    const r=Math.sin(i*43.98)
    v.setXYZ(i,v.getX(i)+.005*r,v.getY(i)+.005*Math.cos(i*23),.001*r)
    uv.setXY(i,uv.getX(i)*2,uv.getY(i)*2.8)
  }
  geo.computeVertexNormals()
  mesh(p,geo,m.pile,0,.015,0).rotation.x=-Math.PI/2
  box(p,m.pile,0,.007,0,w-.009,.014,d-.009,.006)
  const tips=[]
  for(let i=0;i<3600;i++) {
    const side=i%2?1:-1,t=Math.sin(23*i)*.014
    const x=i%4<2?side*w/2:w*((i*1.618)%1-.5)
    const z=i%4<2?d*((i*1.618)%1-.5):side*d/2
    tips.push(x-.005,.005,z-.005,x+t,.02+t*.38,z+.01*Math.sin(i),x+.005,.006,z+.005)
  }
  const hem=new T.BufferGeometry()
  hem.setAttribute('position',new T.Float32BufferAttribute(tips,3))
  hem.computeVertexNormals()
  mesh(p,hem,surface(0x998877,{roughness:1,side:T.DoubleSide})).castShadow=false
}

function tray(p,m) {
  const g=group(p,.32,.704,.247)
  g.rotation.y=-.1
  const outline=new T.Shape()
  outline.moveTo(-.266,-.198)
  outline.lineTo(.266,-.198).quadraticCurveTo(.3,-.198,.3,-.164)
  outline.lineTo(.3,.164).quadraticCurveTo(.3,.198,.266,.198)
  outline.lineTo(-.266,.198).quadraticCurveTo(-.3,.198,-.3,.164)
  outline.lineTo(-.3,-.164).quadraticCurveTo(-.3,-.198,-.266,-.198)
  const top=new T.ExtrudeGeometry(outline,{depth:.013,bevelThickness:.003,bevelSize:.003,bevelSegments:3})
  mesh(g,top,m.honey,0,-.006,0).rotation.x=-Math.PI/2
  box(g,m.ink,.029,.01,-.142,.282,.005,.023,.002)
  cylinder(g,m.black,-.219,.011,-.118,.044,.004)
  for(const s of [-1,1]) {
    const x=s*.255
    tube(g,m.enamel,.009,[x,0,-.145],[x,-.196,-.154],[x,-.246,-.126],
      [x,-.246,.124],[x,-.20,.151],[x,0,.14])
    for(const a of [-1,1])box(g,m.rubber,x,-.232,a*.126,.026,.039,.074,.012)
  }
}
function slipcover(p,m,w) {
  // Perfis do assento e do braço percorridos da barra dianteira até atrás do encosto.
  const curve=pts=>new T.CatmullRomCurve3(pts.map(([y,z])=>new T.Vector3(0,y,z)))
  const seat=curve([[.052,.546],[.26,.544],[.412,.532],[.463,.465],[.461,.238],[.45,.008],
    [.469,-.022],[.622,-.049],[.906,-.127],[1.005,-.21],[1.014,-.361],[.935,-.507],[.62,-.53],[.068,-.529]])
  const arm=curve([[.046,.502],[.312,.487],[.582,.474],[.66,.438],[.689,.276],[.695,.116],
    [.698,.042],[.696,-.041],[.714,-.166],[.72,-.255],[.708,-.408],[.672,-.489],[.521,-.525],[.05,-.522]])
  const smooth=T.MathUtils.smoothstep
  function cloth(u,v) {
    const x=(u-.5)*w,a=Math.abs(x)
    const s=seat.getPoint(v).lerp(arm.getPoint(v),smooth(a,.745,.824))
    const crease=.004*Math.sin(36*x+11*v+1.8*Math.sin(9*x+6*v))+.002*Math.sin(75*x-17*v)
    const gather=Math.exp(-((a-.736)**2)/.013)+.6*Math.exp(-x*x/.009)
    const ripple=.004*Math.sin(15*x+8*v)+crease*(.19+gather)
    const drop=.045*smooth(a,.907,.95)
    const join=Math.exp(-x*x/.0018)
    return [x,s.y-drop+ripple-.025*join*smooth(v,.18,.6)-.012*Math.cos(8*x)*Math.sin(6*v),
      s.z+ripple+crease*(1-smooth(v,0,.16))-.027*join*(1-smooth(v,.16,.32))-.036*join*smooth(v,.39,.62),u*3,v*4]
  }
  sheet(p,m.dark,176,105,cloth)
  for(const side of [0,1])sheet(p,m.dark,76,32,(u,v)=>{
    const [x,y,z]=cloth(side,u)
    return [x+(2*side-1)*.011*Math.sin(v*Math.PI)*Math.sin(37*z+3*v),y*(1-v)+v*(.044+.009*Math.sin(z*34)),z]
  })
  for(const t of [0,.219,.692])tube(p,m.cloth,.0025,...Array.from({length:76},(_,i)=>cloth(i/75,t).slice(0,3)))
}
export function sofa(p,m,{w,d}) {
  feet(p,m.black,w-.21,d-.19,.081)
  shade(p,m,0,0,2.65,1.58)
  box(p,m.dark,0,.196,0,w-.105,.27,d-.18,.063)
  slipcover(p,m,w)
  box(p,m.walnut,-.864,.694,.1,.157,.023,.34,.009)
  for(const a of [0,.15]) cylinder(p,m.black,-.864,.707,a,.049,.004)
  for(const [x,y,z,rz] of [[-.415,.696,.007,.126],[-.572,.694,.081,.265]]) {
    const pad=pillow(p,m.cream,m.cream,.476,.443,.146,true)
    pad.position.set(x,y,z)
    pad.rotation.set(-.28,.65,rz)
  }
  cushion(p,m.slate,.846,.727,.077,.225,.048,.365,.28)
  cushion(p,m.slate,.945,.573,.077,.047,.328,.363,.27)
  oval(p,m.ink,.85,.77,.123,.058,.036,.081)
  tray(p,m)
}

function rackDecor(p,m) {
  // Lembranças, palheta e controles organizados na borda frontal.
  const toy=group(p,-.734,.54,.095)
  box(toy,m.black,0,.047,0,.041,.079,.034,.009)
  box(toy,m.dark,0,.103,0,.075,.069,.066,.022)
  box(toy,m.hat,0,.099,.018,.064,.05,.045,.018)
  for(const s of [-1,1]) disk(toy,m.ink,.017*s,.098,.041,.006,.004)
  box(p,m.ash,-.614,.565,.111,.084,.05,.067,.006)
  box(p,m.honey,-.614,.593,.111,.088,.009,.073,.002)
  const frog=group(p,-.468,.576,.113)
  oval(frog,m.green,0,0,0,.114,.061,.076)
  for (const s of [-1,1]) {
    oval(frog,m.green,s*.031,.021,.005,.038,.041,.046)
    oval(frog,m.enamel,s*.031,.022,.027,.019,.018,.01)
    disk(frog,m.black,s*.031,.022,.033,.005,.003)
    oval(frog,m.green,s*.046,-.026,0,.04,.014,.056)
  }
  box(p,m.black,-.305,.551,.11,.161,.022,.042,.009)
  for(let i=0;i<7;i++) for(const s of [-1,1]) box(p,m.slate,-.358+i*.017,.563,.111+s*.009,.011,.004,.009)
  cylinder(p,m.iron,-.165,.552,.108,.029,.021)
  for(const s of [-1,1]) {
    oval(p,m.ink,-.031+s*.035,.55,.111,.066,.017,.043)
    box(p,m.enamel,-.031+s*.035,.561,.113,.074,.007,.009)
  }
  cylinder(p,m.gold,.094,.542,.105,.017,.003).scale.x=.83
  box(p,m.leather,.184,.554,.109,.099,.026,.048,.011)
  entertainment(p,m)
  // Nichos e cabos recolhidos junto ao fundo.
  box(p,m.ink,.105,.366,-.02,.325,.065,.223,.012)
  box(p,m.led,.216,.371,.093,.017,.004,.002)
  for(let i=0;i<4;i++) box(p,i%2?m.blue:m.slate,.128,.17+.015*i,.015,.191,.014,.183,.003)
  for(let i=0;i<7;i++) box(p,[m.red,m.cream,m.black,m.ash][i%4],.391+.024*i,.315,-.027,.021,.306,.251)
  plane(p,m.album,.665,.302,.063,.272,.279).rotation.x=-.14
  for(const [x,y,z,w,d] of [[.105,.333,-.02,.49,.29],[.589,.162,0,.45,.26],[-.51,.542,.09,.52,.17],[.42,.542,.04,.57,.25]])
    shade(p,m,x,z,w,d,y)
  tube(p,m.rubber,.004,[.28,.54,-.167],[.277,.305,-.135],[.215,.285,-.127],[.195,.33,-.113])
}
export function rack(p,m,{w,d}) {
  feet(p,m.walnut,w-.21,d-.11,.139)
  shade(p,m,0,0,2.35,.75)
  for(const y of [.15,.53]) box(p,m.walnut,0,y,0,w,.021,d,.003)
  for(const x of [-.82,-.179,.352,.82]) box(p,m.walnut,x,.341,0,.018,.36,d-.012)
  box(p,m.black,0,.34,-.169,w-.022,.366,.014)
  box(p,m.walnut,.084,.323,-.024,.519,.018,.304,.003)
  box(p,m.black,-.503,.34,.173,.628,.359,.017,.004)
  const badge=new T.MeshBasicMaterial({map:canvasMap((c,n)=>{
    c.fillStyle='#131418'
    c.fillRect(0,0,n,n)
    c.strokeStyle=c.fillStyle='#f7efdf'
    c.lineWidth=7
    c.beginPath(); c.arc(128,128,112,0,2*Math.PI); c.stroke()
    c.font='bold 68px Georgia';c.textAlign='center'
    c.fillText('DEAD',128,122,178);c.fillText('FISH',128,183,174)
  })})
  plane(p,badge,-.5,.345,.182,.107,.107)
  const tv=group(p,-.152,.899,-.047)
  tv.userData.product='tv'
  for(const s of [-1,1])for(const a of [-1,1])
    tube(tv,m.black,.009,[s*.328,-.26,0],[s*.37,-.351,.126*a])
  box(tv,m.black,0,0,0,.974,.564,.046,.009)
  box(tv,m.ink,0,0,-.036,.688,.386,.064,.02)
  plane(tv,surface(0x060810,{roughness:.115,metalness:.55,envMapIntensity:.42}),0,.004,.0236,.951,.537)
  reflection(tv,3,.004,.0245,.951,.537,.045)
  const picture=plane(tv,m.display,0,.004,.024,.951,.537)
  picture.name='tv-ligada'
  picture.visible=false
  box(tv,m.led,0,-.278,.024,.022,.002,.002)
  print(p,m.covers,-.152,1.667,-.201,.733,.427,3)
  rackDecor(p,m)
}

