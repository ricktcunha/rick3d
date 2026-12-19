import * as T from 'three'
import { box, canvasMap, cylinder, group, mesh, plane, surface } from '../materials.js'
import { disk, oval, ring, tube } from './parts.js'

function decal(p,x,y,z,w,h,draw) {
  const map=canvasMap((c,n)=>{c.scale(n/100,n/100); draw(c)})
  return plane(p,surface(0xffffff,{map,alphaTest:.45}),x,y,z,w,h)
}
function xboxLogo(p,m,x,y,z,r) {
  disk(p,m.ink,x,y,z,r,.001)
  decal(p,x,y,z+.0006,r*1.9,r*1.9,c=>{
    c.fillStyle='white'
    c.fill(new Path2D('M9 80 Q16 57 40 32 Q29 15 15 13 Q27 6 50 20 Q73 6 85 13 Q71 15 60 32 Q84 57 91 80 Q71 57 50 42 Q29 57 9 80'))
  })
}
function mini(p,m) {
  const g=group(p,.351,.541,.06)
  g.name='Mac mini'
  cylinder(g,m.ink,0,.002,0,.081,.004)
  const outline=new T.Shape()
  const a=.096,r=.024
  outline.moveTo(-a+r,-a)
  outline.lineTo(a-r,-a); outline.quadraticCurveTo(a,-a,a,-a+r)
  outline.lineTo(a,a-r); outline.quadraticCurveTo(a,a,a-r,a)
  outline.lineTo(-a+r,a); outline.quadraticCurveTo(-a,a,-a,a-r)
  outline.lineTo(-a,-a+r); outline.quadraticCurveTo(-a,-a,-a+r,-a)
  const body=new T.ExtrudeGeometry(outline,{depth:.029,bevelSegments:4,bevelSize:.0025,bevelThickness:.002})
  mesh(g,body,surface(0xd5d6d8,{metalness:.47,roughness:.35}),0,.005,0).rotation.x=-Math.PI/2
  disk(g,m.led,.081,.018,.099,.0013,.001)
  decal(g,0,.0362,0,.053,.053,c=>{
    c.fillStyle='#111114'
    c.fill(new Path2D('M51 24 Q51 6 70 3 Q69 21 51 24 M50 30 C31 19 12 29 12 52 C12 70 26 95 36 95 C42 95 46 91 52 91 C58 91 62 95 68 95 Q79 94 88 73 C70 66 69 44 84 36 Q74 19 50 30'))
  }).rotation.x=-Math.PI/2
  for(let i=0;i<5;i++)box(g,m.ink,-.06+i*.025,.017,-.098,.017,.007,.002)
}
function seriesS(p,m) {
  const g=group(p,.674,.541,-.085)
  g.name='Xbox Series S'
  g.rotation.y=.63
  box(g,m.enamel,0,.138,0,.151,.275,.065,.002)
  disk(g,m.ink,0,.186,.033,.063,.003)
  const meshMap=canvasMap((c,n)=>{
    c.fillStyle='#535458';c.fillRect(0,0,n,n)
    c.fillStyle='#050607'
    for(let i=0;i<46;i++)for(let j=0;j<46;j++){
      c.beginPath();c.arc((i+(j%2)*.5)*n/45,j*n/45,4.6,0,Math.PI*2);c.fill()
    }
  },512)
  mesh(g,new T.CircleGeometry(.0617,72),surface(0xffffff,{map:meshMap}),0,.186,.0346)
  const perforated=meshMap.clone()
  perforated.wrapS=perforated.wrapT=T.RepeatWrapping
  perforated.repeat.set(1.1,.47)
  perforated.needsUpdate=true
  const vents=canvasMap((c,n)=>{
    c.fillStyle='#f7f7f7';c.fillRect(0,0,n,n)
    c.fillStyle='#34363a'
    for(let i=0;i<43;i++)for(let j=0;j<18;j++){
      c.beginPath()
      c.ellipse((i+.5)*n/43,(j+.5)*n/18,4.2,10,0,0,Math.PI*2)
      c.fill()
    }
  },512)
  plane(g,surface(0xffffff,{map:vents,bumpMap:perforated,bumpScale:.002}),0,.2759,0,.144,.059,0,-Math.PI/2)
  const face=group(g,-.0756,0,0)
  face.rotation.y=-Math.PI/2
  xboxLogo(face,m,0,.253,0,.008)
  disk(face,m.rubber,0,.047,.0005,.004,.001)
  box(face,m.ink,0,.026,.0006,.006,.015,.001)
  box(face,m.steel,0,.026,.0013,.002,.012,.001)
}
export function controller(p,m,ps=false) {
  const body=ps?m.rubber:m.enamel
  p.name=ps?'DualShock 4':'Controle Xbox'
  const path=new T.Shape()
  path.moveTo(0,.031)
  path.bezierCurveTo(.044,.03,.057,.045,.066,.012)
  path.bezierCurveTo(.085,-.059,.066,-.068,.047,-.043)
  const inner=ps?-.017:-.025
  path.quadraticCurveTo(.039,inner,.024,inner)
  path.lineTo(-.024,inner)
  path.quadraticCurveTo(-.039,inner,-.047,-.043)
  path.bezierCurveTo(-.066,-.068,-.085,-.059,-.066,.012)
  path.bezierCurveTo(-.057,.045,-.044,.03,0,.031)
  const geom=new T.ExtrudeGeometry(path,{depth:.019,bevelThickness:.012,bevelSize:.0055,bevelSegments:5})
  mesh(p,geom,body,0,0,-.011)
  for(const s of [-1,1]) {
    box(p,m.ink,s*.043,.033,-.012,.035,.015,.023,.006)
    oval(p,body,s*.055,-.027,-.009,.041,.077,.046).rotation.z=.35*s
    const [x,y]=s===1?[.022,-.014]:ps?[-.022,-.014]:[-.044,.011]
    if(ps) {
      disk(p,body,x,y,.011,.016,.021)
      disk(p,body,s*.047,.01,.016,.023,.012)
    }
    disk(p,m.ink,x,y,.021,.012,.004)
    disk(p,m.rubber,x,y,.025,.006,.009)
    disk(p,m.black,x,y,.032,.009,.005)
    ring(p,m.rubber,x,y,.035,.008,.001)
    box(p,m.ink,s*(ps?.03:.014),.009,.021,.006,.003,.002,.001)
  }
  const dx=ps?-.046:-.021,dy=ps?.009:-.012
  disk(p,m.ink,dx,dy,.022,.012,.003)
  for(const s of [-1,1])box(p,m.rubber,dx,dy,.024,s>0?.023:.007,s>0?.007:.023,.005,.001)
  for(const [i,[dx,dy]] of [[0,.012],[.012,0],[0,-.012],[-.012,0]].entries()) {
    const x=.046+dx,y=.01+dy
    disk(p,m.ink,x,y,.023,.0055,.004)
    decal(p,x,y,.0253,.01,.01,c=>{
      if(ps) {
        c.strokeStyle=['#59e4b0','#ff636c','#68baff','#ff91d0'][i]
        c.lineWidth=12
        if(i===1) {
          c.beginPath();c.arc(50,50,33,0,Math.PI*2);c.stroke()
        } else c.stroke(new Path2D(['M50 14L86 81H14Z','','M20 20L80 80M20 80L80 20','M20 20H80V80H20Z'][i]))
        return
      }
      c.fillStyle=['#ffdd31','#ff5054','#6de78a','#58b6ff'][i]
      c.font='bold 81px Arial';c.textAlign='center'
      c.fillText('YBAX'[i],50,79)
    })
  }
  if(ps) {
    box(p,m.black,0,.019,.021,.049,.028,.003,.001)
    disk(p,m.ink,0,-.011,.021,.005,.003)
  } else {
    xboxLogo(p,m,0,.022,.021,.006)
    box(p,m.black,0,-.004,.021,.01,.005,.003,.0015)
  }
}
export function entertainment(p,m) {
  mini(p,m)
  seriesS(p,m)
  for(const x of [.542,.718]) {
    const pad=group(p,x,.596,.086)
    pad.rotation.x=-.71
    controller(pad,m)
    box(p,m.enamel,x,.551,.087,.128,.019,.081,.009)
    tube(p,m.black,.002,[x,.551,.049],[x-.026,.544,-.065],[x-.046,.544,-.169],[x-.046,.537,-.185],[x-.046,.433,-.19])
  }
}
