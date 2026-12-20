import { PlaneGeometry } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { box, cylinder, group, plane, surface } from '../materials.js'
import { shower, basin, toilet } from '../plan.js'
import { disk, oval, tube } from './parts.js'
import { tag, part } from './product.js'

function bottles(p,m,n) {
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*.078,h=.139+.039*(i%3)
    cylinder(p,[m.ink,m.blue,m.green,m.steel,m.leather][i%5],x,h/2,0,.029,h,.035)
    cylinder(p,i%2?m.enamel:m.black,x,h+.012,0,.019,.027)
    cylinder(p,m.enamel,x,h*.42,0,.034,.032)
  }
}
export function bathroom(p,m,planned=false) {
  // A ducha trazida do apartamento atual se encaixa no ponto da parede direita.
  const g=part(p,'shower',1.194,shower.floor+2.015,shower.depth/2-.19)
  g.rotation.y=-Math.PI/2
  disk(g,m.enamel,0,0,.091,.068,.164)
  oval(g,m.enamel,0,0,.161,.137,.138,.208)
  box(g,m.enamel,0,0,.269,.079,.047,.182,.018)
  box(g,m.enamel,0,0,.391,.158,.041,.189,.014)
  box(g,m.alu,0,-.021,.391,.149,.009,.178,.004)
  for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++)
    cylinder(g,m.rubber,i*.019,-.028,.391+j*.018,.0025,.007)
  tube(g,m.enamel,.006,[0,.043,.061],[.047,.162,.095],[.217,.285,.072],[.313,.392,.015])
  disk(g,m.chrome,.19,-.855,.048,.026,.082)
  disk(g,m.chrome,.19,-.855,.092,.035,.012)
  box(g,m.chrome,.19,-.855,.106,.075,.014,.021,.005)
  const holder=group(p,.996,1.157,.101)
  for(const rack of [holder,group(p,.23,.936,.101)]) {
    tag(rack,'holder')
    for(const y of [0,.072]) {
      for(const z of [-.088,.088])box(rack,m.steel,0,y,z,.314,.006,.006)
      for(const x of [-.154,.154])box(rack,m.steel,x,y,0,.006,.006,.183)
    }
    for(let i=-5;i<=5;i++)box(rack,m.steel,i*.027,0,0,.004,.005,.175)
    for(const x of [-.154,.154]) for(const z of [-.088,.088]) box(rack,m.steel,x,.034,z,.006,.082,.006)
  }
  const shampoo=part(holder,'shampoo')
  cylinder(shampoo,m.enamel,.038,.128,0,.036,.25)
  cylinder(shampoo,m.blue,.038,.255,0,.036,.016)
  cylinder(shampoo,m.blue,.029,.272,0,.009,.023)
  box(shampoo,m.blue,.009,.283,0,.061,.011,.014,.004)
  const sink=group(p,1.194,0,basin.z+basin.d/2)
  sink.rotation.y=-Math.PI/2
  const wall=part(sink,'mirror')
  box(wall,m.chrome,0,1.588,.054,.392,.536,.107,.012)
  plane(wall,surface(0xc1cdd0,{metalness:.65,roughness:.12,envMapIntensity:.77}),0,1.588,.109,.363,.505)
  const mirror=new Reflector(new PlaneGeometry(.363,.505),{color:0xb3b7bc,multisample:0,clipBias:.001,textureWidth:1024,textureHeight:768})
  mirror.name='espelho'
  mirror.camera.layers.enable(2)
  mirror.position.set(0,1.588,.11)
  mirror.layers.set(1)
  wall.add(mirror)
  for(const x of [-.185,.185])box(wall,m.alu,x,1.588,.113,.01,.518,.012,.003)
  for(const y of [1.332,1.844])box(wall,m.alu,0,y,.113,.373,.01,.012,.003)
  bottles(part(wall,'shampoo',-.069,1.857,.056),m,3)
  if(!planned) {
    box(wall,m.enamel,0,.218,.192,.489,.028,.381,.005)
    bottles(group(wall,0,.235,.296),m,6)
  }
  bottles(part(sink,'dispenser',-.197,.834,.068),m,1)
  tag(box(sink,m.enamel,.163,.879,.108,.092,.104,.067,.012),'brush')
  for(const s of [-1,1])tag(box(sink,s>0?m.blue:m.green,.16+s*.028,1,.11,.009,.165,.008),'brush')
  tag(oval(p,m.enamel,toilet.x+.233,.408,toilet.z+toilet.d/2,.459,.043,.35),'seat')
  const towel=surface(planned?0x514f4d:0x30666a,{roughness:1,bumpMap:m.cloth.map,bumpScale:.002})
  tag(box(p,m.chrome,.078,1.643,1.221,.136,.024,.365,.009),'bar')
  for(let i=0;i<9;i++)tag(box(p,towel,.091+.013*Math.cos(i*2),1.289,1.095+.032*i,.03,.725+.018*Math.sin(i),.046,.014),'towel')
  tag(box(p,planned?m.linen:m.slate,.477,-.016,1.961,.476,.008,.638),'bathmat')
}
