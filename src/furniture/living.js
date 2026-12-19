import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { cushion, disk, feet, oval, print, ring, shade, tube } from './parts.js'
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
}

function tray(p,m) {
  const g=group(p,.32,.704,.247)
  g.rotation.y=-.1
  box(g,m.honey,0,0,0,.6,.019,.397,.009)
  box(g,m.ink,.029,.01,-.142,.282,.005,.023,.002)
  cylinder(g,m.black,-.219,.011,-.118,.044,.004)
  for(const s of [-1,1]) {
    const x=s*.255
    tube(g,m.enamel,.009,[x,0,-.145],[x,-.196,-.154],[x,-.246,-.126],
      [x,-.246,.124],[x,-.20,.151],[x,0,.14])
    for(const a of [-1,1])box(g,m.rubber,x,-.232,a*.126,.026,.039,.074,.012)
  }
}
export function sofa(p,m,{w,d}) {
  feet(p,m.black,w-.21,d-.19,.081)
  shade(p,m,0,0,2.65,1.58)
  box(p,m.dark,0,.188,0,w-.045,.266,d-.04,.065)
  box(p,m.cloth,0,.574,-.397,w-.068,.709,.272,.08).rotation.x=-.1
  for(const s of [-1,1]) {
    const x=s*.388
    box(p,m.cloth,x,.352,.125,.768,.212,.839,.071)
    box(p,m.dark,x,.29,.475,.764,.404,.144,.049)
    cushion(p,m.cloth,x,.743,-.213,.79,.59,.285,.34).rotation.x=-.25
    const arm=group(p,s*.858,0,0)
    box(arm,m.dark,0,.364,-.045,.184,.625,.97,.066)
    box(arm,m.cloth,0,.65,-.019,.188,.115,.928,.047)
    tube(p,m.dark,.003,[x-.343,.446,.511],[x-.29,.455,.523],[x+.29,.455,.523],[x+.343,.446,.511])
  }
  box(p,m.walnut,-.857,.711,.1,.177,.021,.34,.009)
  for(const a of [0,.15]) cylinder(p,m.black,-.857,.722,a,.049,.004)
  for(const [x,y,z,rz] of [[.51,.692,.015,-.24],[.661,.696,.095,-.41]]) {
    const pillow=cushion(p,m.cream,x,y,z,.477,.47,.174,.56)
    pillow.rotation.set(-.26,-.72,rz)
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
  plane(p,m.album,.665,.302,.111,.272,.279).rotation.x=-.14
  tube(p,m.rubber,.004,[.28,.54,-.167],[.277,.305,-.135],[.215,.285,-.127],[.195,.33,-.113])
}
export function rack(p,m,{w,d}) {
  feet(p,m.walnut,w-.21,d-.11,.139)
  shade(p,m,0,0,2.35,.75)
  for(const y of [.15,.53]) box(p,m.walnut,0,y,0,w,.021,d,.003)
  for(const x of [-.82,-.179,.352,.82]) box(p,m.walnut,x,.341,0,.018,.36,d-.012)
  box(p,m.walnut,0,.34,-.169,w-.022,.366,.014)
  box(p,m.walnut,.084,.323,-.009,.519,.018,.328)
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
  for(const s of [-1,1])for(const a of [-1,1])
    tube(tv,m.black,.009,[s*.328,-.26,0],[s*.37,-.351,.126*a])
  box(tv,m.black,0,0,0,.974,.564,.046,.009)
  box(tv,m.ink,0,0,-.036,.688,.386,.064,.02)
  plane(tv,surface(0x060810,{roughness:.115,metalness:.55,envMapIntensity:.42}),0,.004,.0236,.951,.537)
  box(tv,m.led,0,-.278,.024,.022,.002,.002)
  print(p,m.covers,-.152,1.667,-.201,.733,.427,3)
  rackDecor(p,m)
}

