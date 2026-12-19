import * as T from 'three'
import { box, cylinder, group, mesh, surface } from '../materials.js'
import { countertop } from '../plumbing.js'
import { counter } from '../plan.js'
import { airFryer, fridge, kettle, oven } from './kitchen.js'
import { cushion, disk, oval, ring, shade, sheet, tube } from './parts.js'
import { art, pendant, plant } from './decor.js'
import { part, tag } from './product.js'

function cabinets(p,m,x,y,z,w,h,d,n,mat,drawers=1) {
  // Fundo recuado e laterais deixam o volume interno livre para cuba e sifão.
  box(p,m.moss,x,y,z-d/2+.012,w,h,.024)
  for(const s of [-1,1]) {
    box(p,m.moss,x+s*(w/2-.009),y,z-.015,.018,h,d-.03)
    if(s<0 || y>1)box(p,m.moss,x,y+s*(h/2-.01),z-.015,w,.02,d-.03)
  }
  const front=z+d/2
  for(let i=0;i<n;i++)for(let j=0;j<drawers;j++) {
    const a=x+w*((i+.5)/n-.5),b=y+h*((j+.5)/drawers-.5)
    box(p,mat,a,b,front-.014,w/n-.006,h/drawers-.006,.028,.003)
    if(drawers>1) box(p,m.gold,a,b+h/drawers/2-.034,front+.009,.163,.01,.019,.003)
    else box(p,m.gold,a+(i%2?-1:1)*(w/n/2-.034),y+(y>1?-1:1)*(h/2-.134),front+.009,.009,.17,.018,.003)
  }
}
function washer(p,m,{w,d}) {
  const white=surface(0xedece9,{roughness:.25,metalness:.18})
  box(p,m.black,0,.04,0,.56,.066,.57)
  box(p,white,0,.444,-.016,w,.805,d-.032,.014)
  box(p,m.iron,0,.715,.305,w-.005,.004,.005)
  box(p,white,-.205,.773,.306,.164,.083,.007,.005)
  box(p,m.steel,-.205,.761,.311,.117,.007,.004)
  disk(p,m.chrome,-.053,.778,.315,.045,.029)
  disk(p,m.graphite,-.053,.778,.331,.041,.006)
  box(p,m.ivory,-.053,.809,.336,.003,.012,.003)
  box(p,m.ink,.161,.774,.306,.237,.084,.012,.006)
  for(let i=0;i<5;i++)box(p,i===2?m.led:m.steel,.081+i*.038,.759,.313,.017,.004,.003)
  disk(p,m.steel,.261,.776,.314,.013,.003)
  for(const [mat,r,z] of [[m.steel,.239,.308],[m.ink,.228,.317],[m.graphite,.184,.319],[m.black,.165,.322]])
    disk(p,mat,0,.406,z,r,.012)
  ring(p,m.chrome,0,.406,.333,.232,.007)
  ring(p,m.iron,0,.406,.334,.174,.014)
  const glass=surface(0x1d2c3c,{roughness:.075,metalness:.67,envMapIntensity:1.56})
  oval(p,glass,0,.406,.328,.335,.335,.055)
  box(p,m.iron,.208,.408,.332,.018,.096,.022,.008)
  tag(box(p,m.stone,0,.884,-.01,.63,.037,.676,.004),'washerTop')
  for(let i=0;i<3;i++) tag(cushion(p,i===1?m.sage:m.cream,.034,.932+i*.054,-.08,.336,.062,.269,.24),'cloth')
}
function sink(p,m,{w}) {
  countertop(part(p.parent,'stone'),{...m,granite:m.stone},{...counter,x:5.576,w:.674,z:7.2575,d:w})
  cabinets(p,m,0,.485,0,w,.748,.608,2,m.sage)
  box(p,m.moss,0,.061,-.022,w,.122,.52)
  const board=part(p,'board',.433,.898,-.203)
  board.rotation.x=-.17
  box(board,m.wood,0,.147,0,.204,.3,.018,.009)
  box(board,m.wood,0,.333,0,.047,.122,.018,.009)
  const soap=part(p,'soap')
  for(const x of [.331,.441]) {
    cylinder(soap,x>.4?m.moss:m.ivory,x,.986,.025,.042,.185)
    cylinder(soap,m.gold,x,1.093,.025,.016,.038)
    box(soap,m.gold,x-.019,1.118,.025,.056,.01,.01)
  }
  for(let i=0;i<4;i++)tag(cylinder(p,m.enamel,-.395,.897+i*.012,-.002,.105,.012,.09),'plates')
}
function cooker(root,m,{w}) {
  let p=part(root,'cooker')
  const base=part(p,'base')
  box(base,m.moss,0,.48,-.012,w,.766,.59)
  box(base,m.sage,0,.48,.295,w-.008,.759,.024,.003)
  box(base,m.moss,0,.055,-.032,w,.11,.5)
  tag(box(p,m.stone,0,.884,0,w,.037,.675,.004),'cookTop')
  box(p,m.ink,0,.91,0,.581,.017,.518,.006)
  for(const x of [-.142,.142]) for(const z of [-.123,.101]) {
    const r=x*z<0?.098:.081
    ring(p,m.steel,x,.92,z,r,.00165).rotation.x=Math.PI/2
    box(p,m.steel,x,.92,z,.025,.001,.001)
    box(p,m.steel,x,.92,z,.001,.001,.025)
  }
  for(let i=-3;i<=3;i++)cylinder(p,m.alu,i*.031,.921,.222,.004,.002)
  p=part(root,'hood')
  box(p,m.steel,0,1.686,-.065,.624,.066,.49,.01)
  box(p,m.black,0,1.69,.183,.618,.045,.009)
  box(p,m.lights.cozinha,0,1.65,.121,.508,.007,.02)
  for(let j=0;j<12;j++) box(p,m.graphite,0,1.652,-.216+.024*j,.53,.006,.009)
}
function prep(p,m,{w,d}) {
  // O forno abre na direção da circulação, afastado do canto da bancada em L.
  const gap=.61, drawers=(w-gap)/2
  for(const s of [-1,1]) cabinets(part(p,'drawers'),m,s*(gap+drawers)/2,.49,0,drawers,.768,d-.036,1,m.sage,3)
  const frame=part(p,'ovenCase'),appliance=part(p,'oven')
  box(frame,m.moss,0,.49,-.048,gap,.768,.486)
  oven(group(appliance,0,.02,.017),m,.603)
  box(appliance,m.black,0,.801,.279,.601,.137,.025,.005)
  for(const x of [-.215,.215])disk(appliance,m.steel,x,.807,.312,.032,.041)
  box(frame,m.moss,0,.056,-.032,w,.112,d-.115)
  box(p,m.stone,0,.89,0,w+.012,.04,d,.005)
  const tools=part(p,'jars',0,.91,.008)
  airFryer(part(tools,'air'),m)
  kettle(part(tools,'kettle',-.156,0,0),m)
  for(let j=0;j<3;j++) {
    cylinder(tools,m.ivory,.088+j*.106,.076,-.122,.045,.152)
    cylinder(tools,m.wood,.088+j*.106,.156,-.122,.046,.014)
  }
}
function buffet(p,m,{w,d}) {
  cabinets(p,m,0,.493,0,w,.76,d-.025,3,m.wood)
  box(p,m.walnut,0,.059,-.02,w-.054,.118,d-.079)
  tag(box(p,m.stone,0,.892,0,w,.04,d,.005),'coffeeTop')
  const coffee=part(p,'coffee',.411,.913,0)
  box(coffee,m.ink,0,.174,-.051,.264,.346,.211,.028)
  box(coffee,m.steel,0,.263,.022,.265,.172,.264,.025)
  box(coffee,m.ink,0,.292,.155,.231,.08,.008,.005)
  for(let i=-2;i<=2;i++)disk(coffee,m.ivory,i*.038,.295,.161,.006,.005)
  box(coffee,m.black,0,.019,.067,.249,.036,.202,.01)
  cylinder(coffee,m.chrome,0,.163,.106,.028,.048)
  tag(cylinder(coffee,m.ivory,0,.079,.111,.043,.085,.034),'cup')
  tag(ring(coffee,m.ivory,.044,.078,.111,.024,.005),'cup')
  plant(part(p,'coffeePlant'),m,-.557,.916,0,.56,m.clay)
  const jars=part(p,'jars')
  for(let i=0;i<2;i++) {
    const x=-.222+i*.173,h=.201+i*.076
    cylinder(jars,m.ivory,x,.914+h/2,-.045,.068,h)
    cylinder(jars,m.wood,x,.926+h,-.045,.069,.025)
  }
  tag(box(p,m.wood,0,1.597,-.091,w,.04,.215),'shelf')
  tag(box(p,m.lights.cozinha,0,1.574,-.006,w-.08,.009,.012),'strip-cozinha')
  art(part(p,'coffeeArt'),m,-.39,1.884,-.164,.45,.548,1)
  const mugs=part(p,'mugs')
  for(let i=0;i<4;i++) {
    const x=.103+i*.15
    cylinder(mugs,i%2?m.sage:m.ivory,x,1.675,-.084,.05,.11,.041)
    ring(mugs,m.wood,x+.05,1.68,-.084,.032,.006)
  }
}
function table(root,m,{w,d}) {
  const p=part(root,'table')
  shade(p,m,0,0,w*1.27,d*1.15)
  const outline=new T.Shape(),r=.198,a=w/2-r,b=d/2-r
  for(const [i,[x,y]] of [[a,b],[-a,b],[-a,-b],[a,-b]].entries())
    outline.absarc(x,y,r,i*Math.PI/2,(i+1)*Math.PI/2,false)
  const top=new T.ExtrudeGeometry(outline,{depth:.03,bevelThickness:.006,bevelSize:.006,bevelSegments:3})
  top.rotateX(-Math.PI/2)
  mesh(p,top,m.wood,0,.729,0)
  cylinder(p,m.walnut,0,.37,0,.131,.712,.201)
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16
    const rib=group(p)
    rib.rotation.y=a
    cylinder(rib,m.wood,0,.37,.166,.011,.711,.017).rotation.x=-.099
  }
  const setting=group(root)
  setting.name='louça'
  for(const side of [-1,1]) {
    const x=side*.32
    tag(cylinder(setting,m.linen,x,.769,.101,.171,.006),'mat')
    tag(cylinder(setting,m.ivory,x,.781,.101,.127,.019,.087),'plate')
    tag(cylinder(setting,m.sage,x,.794,.101,.09,.013,.064),'dessert')
    for(const s of [-1,1]) tag(box(setting,m.gold,x+s*.144,.777,.107,.009,.007,.16,.003),'cutlery')
    tag(cylinder(setting,m.moss,x+.094,.827,-.103,.039,.121,.033),'glass')
  }
  plant(part(setting,'tablePlant'),m,0,.767,-.075,.422,m.clay)
  pendant(part(root,'pendant-cozinha'),m,0,1.66,0,.205,'cozinha')
  art(part(root,'tableArt'),m,0,1.545,-.403,.875,.81,2)
}
function diningChair(p,m) {
  shade(p,m,0,0,.67,.615)
  for(const s of [-1,1])for(const a of [-1,1])
    tube(p,m.walnut,.021,[s*.19,0,a*.211],[s*.152,.437,a*.155])
  cushion(p,m.linen,0,.452,.012,.445,.092,.445,.4)
  for(const s of [-1,1])tube(p,m.walnut,.017,[s*.183,.413,-.125],[s*.186,.73,-.166])
  const curve=(u,v)=>[(u-.5)*.427,.633+v*.207,-.211+.317*(u-.5)**2-.036*v]
  sheet(p,m.olive,24,8,curve)
  for(const v of [0,1])tube(p,m.walnut,.014,...Array.from({length:9},(_,i)=>curve(i/8,v)))
}
function builtInFridge(p,m,item) {
  fridge(part(p,'fridge'),m,item)
  for(const s of [-1,1])box(p,m.wood,s*.378,1.327,-.063,.026,2.65,.662)
  cabinets(p,m,0,2.252,-.076,.732,.793,.631,2,m.wood)
}

export function kitchenWall(p,m) {
  const g=part(p,'shelves',6.241,0,6.63)
  g.rotation.y=-Math.PI/2
  cabinets(part(g,'upper'),m,.872,2.079,.178,1.725,1.082,.344,4,m.wood)
  cabinets(part(g,'hoodCase'),m,2.076,2.17,.178,.666,.9,.344,2,m.wood)
  tag(box(g,m.lights.cozinha,.865,1.527,.308,1.645,.018,.025),'strip-cozinha')
  box(g,m.walnut,2.549,1.42,.343,.262,2.36,.319)
  for(const y of [.941,1.311,1.684,2.05,2.421]) box(g,m.wood,2.549,y,.525,.261,.022,.22)
  plant(part(g,'herb'),m,2.55,1.325,.517,.348)
  const jars=part(g,'jars')
  for(const y of [.955,1.699,2.065]) {
    cylinder(jars,m.ivory,2.549,y+.1,.534,.076,.2)
    cylinder(jars,m.wood,2.549,y+.206,.534,.08,.019)
  }
}
export const kitchenModels={fridge:builtInFridge,table,diningLeft:diningChair,diningRight:diningChair,
  washer,sink,cooker,prep,buffet}
